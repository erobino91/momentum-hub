/**
 * Prints de uma bio no tamanho de celular (390x844, tela 2x) e as conferências
 * que pegaram defeito na Aurora. Só lê — não clica em link nenhum (clique
 * conta no relatório do cliente).
 *
 *   npm run bio:prints -- <slug>              # hub local (next start em :3000)
 *   npm run bio:prints -- <slug> producao     # bio.mmtdigital.com.br
 *
 * Local mostra rascunho só com o hub subido com BIO_PREVIA_RASCUNHO=1.
 * Prints em %TEMP%\prints-bio\<slug> (fora do repo, para não ir em commit).
 *
 * Confere: status, rolagem lateral, destino de link vazando no HTML, links que
 * não passam pelo desvio /r/<slug>/, erros no console (o 404 do favicon é do hub
 * inteiro, já era assim) e o seletor de dias, se a página tiver um.
 */
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { abrirNavegador } from "./playwright.mjs";

const [slug, modo] = process.argv.slice(2);
if (!slug) {
  console.error("uso: npm run bio:prints -- <slug> [producao]");
  process.exit(1);
}
const base = modo === "producao" ? "https://bio.mmtdigital.com.br" : "http://bio.localhost:3000";
const pasta = join(tmpdir(), "prints-bio", slug);
mkdirSync(pasta, { recursive: true });

const b = await abrirNavegador();
const ctx = await b.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const p = await ctx.newPage();
const erros = [];
p.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") erros.push(m.text().slice(0, 200));
});
p.on("pageerror", (e) => erros.push(`pageerror: ${e.message}`));

const resp = await p.goto(`${base}/${slug}`, { waitUntil: "networkidle" });

// Rola tudo antes do print: foto com loading="lazy" abaixo da dobra só carrega
// quando chega perto da tela, e o print de página inteira não rola sozinho —
// na Aurora o logo do rodapé "sumiu" por isso.
const altura0 = await p.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < altura0; y += 400) {
  await p.evaluate((y) => window.scrollTo(0, y), y);
  await p.waitForTimeout(150);
}
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(1200);

const altura = await p.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0, i = 0; y < altura; y += 844, i++) {
  await p.screenshot({
    path: join(pasta, `tela-${String(i).padStart(2, "0")}.png`),
    fullPage: true,
    clip: { x: 0, y, width: 390, height: Math.min(844, altura - y) },
  });
}

const html = await p.content();
const info = await p.evaluate((slug) => {
  const hrefs = [...document.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");
  return {
    titulo: document.title,
    rolagemLateral: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    links: hrefs.length,
    linksForaDoDesvio: hrefs.filter((h) => !h.startsWith(`/r/${slug}/`)),
    diaSelecionado: document.querySelector('button[aria-pressed="true"]')?.getAttribute("aria-label") ?? null,
  };
}, slug);

// Destino nenhum pode estar no HTML: o clique tem de passar pelo /r/ para contar.
const destinos = ["wa.me", "api.whatsapp", "cardapioweb.com", "google.com/maps", "instagram.com/", "ifood.com"].filter(
  (d) => html.includes(d),
);

// Seletor de dias (se houver): um print do cartão por dia.
const dias = await p.locator('button[aria-pressed]').all();
for (const [i, botao] of dias.entries()) {
  const nome = ((await botao.getAttribute("aria-label")) ?? `dia-${i}`).split(",")[0];
  await botao.click();
  await p.waitForTimeout(300);
  const cartao = p.locator('[aria-live="polite"]');
  if (await cartao.count()) {
    await cartao.first().scrollIntoViewIfNeeded();
    await cartao.first().screenshot({ path: join(pasta, `dia-${nome}.png`) });
  }
}
await b.close();

const problemas = [];
if (resp?.status() !== 200) problemas.push(`status ${resp?.status()}`);
if (info.rolagemLateral) problemas.push("tem rolagem lateral no celular");
if (destinos.length) problemas.push(`destino no HTML: ${destinos.join(", ")}`);
if (info.linksForaDoDesvio.length) problemas.push(`links fora do /r/${slug}/: ${info.linksForaDoDesvio.join(", ")}`);

console.log(`${info.titulo} — ${altura}px, ${info.links} links, ${dias.length} dias no seletor`);
console.log(`prints em ${pasta}`);
if (erros.length) console.log(`console: ${erros.join(" | ")}`);
console.log(problemas.length ? `PROBLEMAS:\n- ${problemas.join("\n- ")}` : "Nada de errado no que dá para medir.");
process.exit(problemas.length ? 1 : 0);
