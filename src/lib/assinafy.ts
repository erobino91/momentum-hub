import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Assinafy — o contrato preenchido vira assinatura eletrônica.
 *
 * Referência: https://api.assinafy.com.br/v1/docs/openapi.json. A chave diz a
 * conta (`ASSINAFY_ACCOUNT_ID`); a chave de produção não vale no sandbox.
 *
 * Sem imports `@/`: `verify-contrato.mjs` importa este arquivo direto no Node.
 */

const BASE = "https://api.assinafy.com.br/v1";

type ErroAssinafy = Error & { status?: number };

async function assinafy<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const chave = process.env.ASSINAFY_API_KEY;
  if (!chave) throw new Error("ASSINAFY_API_KEY não configurada.");
  const r = await fetch(BASE + caminho, {
    ...init,
    headers: {
      "X-Api-Key": chave,
      Accept: "application/json",
      "User-Agent": "momentum-hub",
      ...(init.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    cache: "no-store",
  });
  const json = await r.json().catch(() => null);
  if (!r.ok) {
    const erro: ErroAssinafy = new Error(json?.message || `Assinafy respondeu ${r.status}`);
    erro.status = r.status;
    throw erro;
  }
  return json?.data as T;
}

const conta = () => {
  const id = process.env.ASSINAFY_ACCOUNT_ID;
  if (!id) throw new Error("ASSINAFY_ACCOUNT_ID não configurada.");
  return id;
};

export type Signatario = { nome: string; email: string; whatsapp?: string; cpf?: string };

/** O signatário com este e-mail, ou um novo. O Assinafy não deduplica sozinho. */
async function garantirSignatario(s: Signatario) {
  const achados = await assinafy<{ id: string; email: string }[]>(
    `/accounts/${conta()}/signers?search=${encodeURIComponent(s.email)}`,
  );
  const ja = achados.find((x) => x.email?.toLowerCase() === s.email.toLowerCase());
  if (ja) return ja.id;
  const novo = await assinafy<{ id: string }>(`/accounts/${conta()}/signers`, {
    method: "POST",
    body: JSON.stringify({
      full_name: s.nome,
      email: s.email,
      ...(s.whatsapp ? { whatsapp_phone_number: s.whatsapp } : {}),
      ...(s.cpf ? { government_id: s.cpf } : {}),
    }),
  });
  return novo.id;
}

/** Sobe o PDF. Devolve o id do documento no Assinafy. */
export async function subirDocumento(pdf: Uint8Array<ArrayBuffer>, nomeArquivo: string) {
  const form = new FormData();
  form.append("file", new Blob([pdf], { type: "application/pdf" }), nomeArquivo);
  const doc = await assinafy<{ id: string }>(`/accounts/${conta()}/documents`, {
    method: "POST",
    body: form,
  });
  return doc.id;
}

/**
 * Pede as assinaturas: todos no mesmo passo, código por e-mail (grátis). Um
 * documento aceita um pedido só — repetir responde 400 sem cobrar, e aí quem
 * chama confere o status do documento.
 */
export async function pedirAssinaturas(
  documentId: string,
  signatarios: Signatario[],
  mensagem = "Contrato de prestação de serviços de marketing digital com a Momentum Digital.",
) {
  const ids = [];
  for (const s of signatarios) ids.push(await garantirSignatario(s));
  await assinafy(`/documents/${documentId}/assignments`, {
    method: "POST",
    body: JSON.stringify({
      method: "virtual",
      signers: ids.map((id) => ({ id, verification_method: "Email", notification_methods: ["Email"] })),
      message: mensagem,
    }),
  });
}

export async function statusDocumento(documentId: string) {
  const d = await assinafy<{ status: string }>(`/documents/${documentId}`);
  return d.status;
}

/** O PDF assinado, com a página de certificação. */
export async function baixarAssinado(documentId: string) {
  const chave = process.env.ASSINAFY_API_KEY;
  if (!chave) throw new Error("ASSINAFY_API_KEY não configurada.");
  const r = await fetch(`${BASE}/documents/${documentId}/download/certificated`, {
    headers: { "X-Api-Key": chave, "User-Agent": "momentum-hub" },
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Download do assinado respondeu ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

/**
 * Standard Webhooks: HMAC-SHA256 de `{id}.{timestamp}.{corpo cru}` com o segredo
 * (base64 depois de `whsec_`), comparado com cada `v1,<assinatura>` do header.
 * Timestamp a mais de 5 minutos do relógio = recusa (replay).
 */
export function webhookValido(
  corpo: string,
  h: { id: string | null; timestamp: string | null; assinatura: string | null },
  segredo: string,
  agoraSeg = Math.floor(Date.now() / 1000),
) {
  if (!h.id || !h.timestamp || !h.assinatura || !segredo.startsWith("whsec_")) return false;
  const ts = Number(h.timestamp);
  if (!Number.isFinite(ts) || Math.abs(agoraSeg - ts) > 300) return false;
  const chave = Buffer.from(segredo.slice("whsec_".length), "base64");
  const esperado = Buffer.from(
    createHmac("sha256", chave).update(`${h.id}.${h.timestamp}.${corpo}`).digest("base64"),
  );
  return h.assinatura.split(" ").some((parte) => {
    const [versao, valor] = parte.split(",");
    if (versao !== "v1" || !valor) return false;
    const recebido = Buffer.from(valor);
    return recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
  });
}

export type EventoContrato =
  | { tipo: "assinado"; documentId: string }
  | { tipo: "recusado"; documentId: string }
  | null;

/** O que um evento do Assinafy muda no contrato. Quase tudo é nada. */
export function lerEventoAssinafy(corpo: unknown): EventoContrato {
  const ev = corpo as { event?: string; object?: { id?: unknown; type?: string } } | null;
  const id = ev?.object?.id;
  if (typeof id !== "string" || ev?.object?.type !== "Document") return null;
  if (ev.event === "document_ready") return { tipo: "assinado", documentId: id };
  if (ev.event === "signer_rejected_document" || ev.event === "user_rejected_document")
    return { tipo: "recusado", documentId: id };
  return null;
}
