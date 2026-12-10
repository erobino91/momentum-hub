/**
 * As 12 checagens do caminho sob medida, de ponta a ponta, sem o token de gestão
 * do Supabase (usa a chave secreta do `.env.local` pelo PostgREST). Serve para
 * conferir antes de publicar e logo depois do deploy. NÃO substitui o
 * `npm run verify:fase3`, que é o gate da fase.
 *
 *   npm run bio:checar                      # hub local (next start em :3000, SEM a prévia)
 *   npm run bio:checar -- producao          # portal + bio.mmtdigital.com.br
 *
 * Cria uma empresa e a página `verify-sob-medida` (registrada em
 * src/lib/bio/sob-medida/verificacao.ts) e apaga as duas no fim, mesmo se falhar.
 * Não imprime chave nenhuma.
 */
import { readFileSync } from "node:fs";
import { request as pedidoHttp } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const env = Object.fromEntries(
  readFileSync(join(raiz, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]),
);

const PRODUCAO = process.argv[2] === "producao";
const HUB = PRODUCAO ? "https://portal.mmtdigital.com.br" : "http://localhost:3000";
const SB = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SECRET_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Prefer: "return=representation" };
const SLUG = "verify-sob-medida";
const DESTINO = "https://example.com/destino-verify";
const MARCA = `checar-sm-${Date.now()}`;

let falhas = 0;
const checar = (ok, d, det = "") => {
  console.log(`${ok ? "  ok  " : "  FALHA"} ${d}${det ? ` — ${det}` : ""}`);
  if (!ok) falhas++;
};
const rest = async (caminho, opcoes = {}) => {
  const r = await fetch(`${SB}/rest/v1/${caminho}`, { ...opcoes, headers: { ...H, ...(opcoes.headers ?? {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
};

/**
 * Pedido no domínio bio. Em produção é o domínio de verdade. No local, o
 * `fetch` do Node IGNORA o header `host` — o pedido caía no portal e voltava
 * 307 para o login, parecendo defeito. `http.request` respeita o header.
 */
function noBio(caminho) {
  if (PRODUCAO) return fetch(`https://bio.mmtdigital.com.br${caminho}`, { redirect: "manual" });
  return new Promise((ok, erro) => {
    const r = pedidoHttp(
      { host: "localhost", port: 3000, path: caminho, headers: { host: "bio.localhost:3000" } },
      (res) => {
        let corpo = "";
        res.on("data", (d) => (corpo += d));
        res.on("end", () =>
          ok({ status: res.statusCode, headers: { get: (n) => res.headers[n] }, text: async () => corpo }),
        );
      },
    );
    r.on("error", erro);
    r.end();
  });
}

console.log(`Checando ${HUB}\n`);
let orgId;
try {
  // O slug de teste é fixo: apaga a sobra de uma rodada que morreu no meio.
  await rest(`link_pages?slug=eq.${SLUG}`, { method: "DELETE" });
  [{ id: orgId }] = await rest("orgs", { method: "POST", body: JSON.stringify({ name: `Bio SM ${MARCA}`, slug: MARCA }) });
  const [{ id: pag }] = await rest("link_pages", {
    method: "POST",
    body: JSON.stringify({ org_id: orgId, slug: SLUG, title: "Sob medida", active: false, pixel_id: "123456789012345" }),
  });

  const r1 = await fetch(`${HUB}/b/${SLUG}`);
  const c1 = await fetch(`${HUB}/r/${SLUG}/destino?e=x`, { redirect: "manual" });
  checar(r1.status === 404 && c1.status === 404, "rascunho dá 404 na página e no clique", `${r1.status}/${c1.status}`);

  await rest(`link_pages?id=eq.${pag}`, { method: "PATCH", body: JSON.stringify({ active: true }) });
  const p = await fetch(`${HUB}/b/${SLUG}`);
  const html = await p.text();
  checar(p.status === 200 && html.includes("Página de verificação"), "no ar mostra o desenho (na hora, sem cache)", `${p.status}`);
  checar(!html.includes(DESTINO) && html.includes(`href="/r/${SLUG}/destino"`), "destino fora do HTML, link pelo desvio");

  const c = await fetch(`${HUB}/r/${SLUG}/destino?e=evt-${MARCA}`, {
    redirect: "manual",
    headers: { "user-agent": "checar-sob-medida/1.0", "x-forwarded-for": "198.51.100.77" },
  });
  const g = await rest(`link_clicks?page_id=eq.${pag}&select=rotulo,button_id,ip_hash`);
  checar(
    c.status === 302 && c.headers.get("location") === DESTINO && g.length === 1 &&
      g[0].rotulo === "Destino do verify" && g[0].button_id === null && /^[0-9a-f]{64}$/.test(g[0].ip_hash ?? ""),
    "clique redireciona e grava com o rótulo (IP só em hash)",
    `${c.status} · ${g.length} linha(s)`,
  );

  const rs = await Promise.all(
    [`/r/${SLUG}/nao-existe`, `/r/${SLUG}/constructor`, `/r/constructor/destino`, `/r/${SLUG}/__proto__`].map((u) =>
      fetch(`${HUB}${u}`, { redirect: "manual" }),
    ),
  );
  checar(rs.every((r) => r.status === 404), "chave/slug fora do registro dá 404 (nem protótipo)", rs.map((r) => r.status).join("/"));

  const v = await fetch(`${HUB}/r/${SLUG}/vencido?e=x`, { redirect: "manual" });
  const g2 = await rest(`link_clicks?page_id=eq.${pag}&select=id`);
  checar(
    v.status === 302 && (v.headers.get("location") ?? "").endsWith(`/b/${SLUG}`) && g2.length === 1,
    "link vencido volta para a bio sem gravar",
    `${v.status} · ${g2.length}`,
  );

  const h = await noBio(`/${SLUG}`);
  checar(h.status === 200 && (await h.text()).includes("Página de verificação"), "domínio bio. resolve a página", `${h.status}`);
  const hc = await noBio(`/r/${SLUG}/destino?e=y`);
  checar(hc.status === 302 && hc.headers.get("location") === DESTINO, "domínio bio. resolve o clique", `${hc.status}`);

  await rest(`link_pages?id=eq.${pag}`, { method: "PATCH", body: JSON.stringify({ active: false }) });
  const f1 = await fetch(`${HUB}/b/${SLUG}`);
  const f2 = await fetch(`${HUB}/r/${SLUG}/destino?e=z`, { redirect: "manual" });
  checar(f1.status === 404 && f2.status === 404, "tirar do ar vale na hora (página e clique)", `${f1.status}/${f2.status}`);

  const antiga = await fetch(`${HUB}/b/esfirramania`);
  checar(antiga.status === 200, "bio antiga (construtor, Esfirra) continua no ar", `${antiga.status}`);
} catch (e) {
  console.log("ERRO:", e.message);
  falhas++;
} finally {
  if (orgId) await rest(`orgs?id=eq.${orgId}`, { method: "DELETE" }).catch((e) => console.log("falha ao limpar:", e.message));
  const sobra = await rest(`link_pages?slug=eq.${SLUG}&select=id`).catch(() => []);
  checar(!sobra.length, "limpeza (empresa e página de teste apagadas)");
}
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
