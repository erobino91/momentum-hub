import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * O Playwright não é dependência do hub (seria peso no deploy da Vercel à toa).
 * Usa o que já estiver na máquina: instalado, ou no cache do `npx`. O navegador
 * é o Edge instalado no Windows — o Chromium do Playwright não está baixado.
 */
export async function abrirNavegador() {
  let pw;
  try {
    pw = await import("playwright");
  } catch {
    const base = join(process.env.LOCALAPPDATA ?? "", "npm-cache", "_npx");
    const achado = existsSync(base)
      ? readdirSync(base)
          .map((d) => join(base, d, "node_modules", "playwright", "index.mjs"))
          .find((p) => existsSync(p))
      : null;
    if (!achado) {
      throw new Error("Playwright não encontrado. Rode uma vez: npx playwright --version");
    }
    pw = await import(pathToFileURL(achado).href);
  }
  return pw.chromium.launch({ channel: "msedge" });
}
