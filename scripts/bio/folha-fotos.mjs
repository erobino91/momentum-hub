/**
 * Folha de contato: junta as fotos de uma pasta numa imagem só, com o nome de
 * cada uma, para escolher as da bio sem abrir foto por foto (e sem gastar uma
 * leitura de imagem por arquivo).
 *
 *   npm run bio:folha -- "<pasta de fotos>" [saida.png] [colunas] [largura]
 *
 * Padrão: 6 colunas de 230px. Pasta com muitas fotos (Captação tem 100+): use
 * 10 colunas de 140px e confira por lotes. Frame de vídeo sai com ffmpeg:
 *   ffmpeg -ss 2.5 -i video.mov -frames:v 1 frame.jpg
 */
import { readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { abrirNavegador } from "./playwright.mjs";

const [pastaArg, saidaArg, colArg, largArg] = process.argv.slice(2);
if (!pastaArg) {
  console.error('uso: npm run bio:folha -- "<pasta>" [saida.png] [colunas] [largura]');
  process.exit(1);
}
const pasta = resolve(pastaArg);
const saida = resolve(saidaArg || join(tmpdir(), `folha-${basename(pasta)}.png`));
const colunas = Number(colArg ?? 6);
const w = Number(largArg ?? 230);
const h = Math.round(w * 0.75);

const fotos = readdirSync(pasta).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).map((f) => join(pasta, f));
if (!fotos.length) {
  console.error("nenhuma foto (jpg/png/webp) na pasta");
  process.exit(1);
}

const celulas = fotos
  .map((f, i) => `<figure><img src="${pathToFileURL(f).href}"><figcaption>${i + 1}. ${basename(f)}</figcaption></figure>`)
  .join("");
const html = `<!doctype html><meta charset=utf-8><style>
body{margin:0;background:#222;font:11px system-ui;color:#eee}
main{display:grid;grid-template-columns:repeat(${colunas},${w}px);gap:6px;padding:6px}
figure{margin:0}img{width:${w}px;height:${h}px;object-fit:cover;display:block;background:#444}
figcaption{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:2px 0}
</style><main>${celulas}</main>`;

// Precisa ser um arquivo: página aberta com setContent (about:blank) não
// carrega imagem por file:// — a folha sai com quadros cinza vazios.
const temp = saida.replace(/\.png$/i, ".html");
writeFileSync(temp, html);

const b = await abrirNavegador();
const p = await b.newPage({ viewport: { width: colunas * (w + 6) + 6, height: 600 } });
await p.goto(pathToFileURL(temp).href, { waitUntil: "load", timeout: 120_000 });
await p.screenshot({ path: saida, fullPage: true });
await b.close();
console.log(`${fotos.length} fotos → ${saida}`);
