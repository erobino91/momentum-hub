/**
 * ClickUp — contrato assinado abre o onboarding do cliente, como a skill
 * `/operacao` (fluxo 6) faz à mão: tag do cliente, `[CLIENTE] Onboarding` com
 * as subtasks dos serviços contratados + calendário de 3 meses, e a
 * recapitulação de 90 dias em Mensal. Os textos vêm dos modelos no próprio
 * ClickUp — eles são a fonte, não este arquivo.
 *
 * Chave pessoal (`CLICKUP_API_TOKEN`): as tasks aparecem criadas pelo Luis.
 * Sem imports `@/`: o script de verificação importa direto no Node.
 */

const BASE = "https://api.clickup.com/api/v2";
const SPACE = "90177584653"; // MMT Operação
const LISTA_ONBOARDING = "901717055186";
const LISTA_MENSAL = "901717055189";
const MODELO_ONBOARDING = "86e38yr0b";
const MODELO_RECAP = "86e3g3m9c";
const SUB_CALENDARIO = "86e3g3m8j";

/** Serviço do contrato → subtask do modelo de onboarding. Relatório não tem frente própria. */
export const SUBTASK_DO_SERVICO: Record<string, string> = {
  gmn: "86e38yr7t",
  crm: "86e38yr8u",
  cardapio: "86e38yr9b",
  marketplaces: "86e38yr9u",
  ofertas: "86e38yrbw",
  meta: "86e38yrcx",
  google: "86e38yrdg",
};

async function clickup<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const chave = process.env.CLICKUP_API_TOKEN;
  if (!chave) throw new Error("CLICKUP_API_TOKEN não configurada.");
  const r = await fetch(BASE + caminho, {
    ...init,
    headers: { Authorization: chave, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  const json = await r.json().catch(() => null);
  if (!r.ok) throw new Error(json?.err ? `ClickUp: ${json.err}` : `ClickUp respondeu ${r.status}`);
  return json as T;
}

type Task = { id: string; name: string; url: string; markdown_description?: string; subtasks?: { id: string; name: string }[] };

const lerTask = (id: string) =>
  clickup<Task>(`/task/${id}?include_subtasks=true&include_markdown_description=true`);

/** Tira o aviso "Modelo — não duplicar" (bloco de citação do topo) do texto do modelo. */
export function semAvisoDeModelo(md: string) {
  const linhas = md.split("\n");
  let i = 0;
  while (i < linhas.length && linhas[i].startsWith(">")) i++;
  while (i < linhas.length && !linhas[i].trim()) i++;
  return linhas.slice(i).join("\n");
}

/** `inicio` (AAAA-MM-DD) + n dias, ao meio-dia de Brasília, em ms — o que o ClickUp quer. */
export function diaEmMs(inicio: string, dias = 0) {
  const [a, m, d] = inicio.split("-").map(Number);
  return Date.UTC(a, m - 1, d + dias, 15);
}

async function garantirTag(nome: string) {
  const { tags } = await clickup<{ tags: { name: string }[] }>(`/space/${SPACE}/tag`);
  if (tags.some((t) => t.name.toLowerCase() === nome)) return;
  await clickup(`/space/${SPACE}/tag`, {
    method: "POST",
    body: JSON.stringify({ tag: { name: nome, tag_fg: "#ffffff", tag_bg: "#E31B1B" } }),
  });
}

async function criarTask(lista: string, corpo: Record<string, unknown>) {
  return clickup<Task>(`/list/${lista}/task`, { method: "POST", body: JSON.stringify(corpo) });
}

/**
 * Abre o onboarding. `existente` = id de uma volta anterior que caiu no meio:
 * aí só cria as subtasks que faltam (pelo nome) e a recapitulação, se faltar.
 * Devolve o id da task de onboarding.
 */
export async function abrirOnboarding(p: {
  cliente: string;
  inicio: string;
  servicos: string[];
  existente?: string | null;
  /** Chamado logo que a task de onboarding nasce, antes das subtasks. */
  aoCriar?: (id: string) => Promise<void>;
}) {
  const tag = p.cliente.trim().toLowerCase();
  const rotulo = `[${p.cliente.trim().toUpperCase()}]`;
  await garantirTag(tag);

  const modelo = await lerTask(MODELO_ONBOARDING);
  const onboarding = p.existente
    ? await lerTask(p.existente)
    : await criarTask(LISTA_ONBOARDING, {
        name: `${rotulo} Onboarding`,
        markdown_content: semAvisoDeModelo(modelo.markdown_description ?? ""),
        tags: [tag],
        start_date: diaEmMs(p.inicio),
        start_date_time: false,
      });
  if (!p.existente) await p.aoCriar?.(onboarding.id);

  const ja = new Set((onboarding.subtasks ?? []).map((s) => s.name));
  const subs = [
    ...(modelo.subtasks ?? []).filter((s) => p.servicos.some((k) => SUBTASK_DO_SERVICO[k] === s.id)),
    ...(modelo.subtasks ?? []).filter((s) => s.id === SUB_CALENDARIO),
  ];
  for (const s of subs) {
    if (ja.has(s.name)) continue;
    const m = await lerTask(s.id);
    await criarTask(LISTA_ONBOARDING, {
      name: m.name,
      markdown_content: semAvisoDeModelo(m.markdown_description ?? ""),
      tags: [tag],
      parent: onboarding.id,
    });
  }

  const nomeRecap = `${rotulo} Recapitulação 90 dias — agendar`;
  const { tasks } = await clickup<{ tasks: { name: string }[] }>(
    `/list/${LISTA_MENSAL}/task?tags[]=${encodeURIComponent(tag)}&include_closed=true`,
  );
  if (!tasks.some((t) => t.name === nomeRecap)) {
    const recap = await lerTask(MODELO_RECAP);
    await criarTask(LISTA_MENSAL, {
      name: nomeRecap,
      markdown_content: semAvisoDeModelo(recap.markdown_description ?? ""),
      tags: [tag],
      due_date: diaEmMs(p.inicio, 90),
      due_date_time: false,
    });
  }

  return { id: onboarding.id, url: onboarding.url };
}
