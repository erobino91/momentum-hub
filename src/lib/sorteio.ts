/**
 * Sorteio de comentários do Instagram, a partir da planilha exportada por
 * ferramenta de terceiros. Tudo roda no navegador: nada é gravado.
 */

export type Participante = { usuario: string; comentario: string; mencoes: string[] };

/** CSV com `;`, `,` ou tab, aspas e quebra de linha dentro de aspas; ignora BOM e `sep=`. */
export function lerCsv(texto: string): string[][] {
  let t = texto.replace(/^﻿/, "");
  let sep = "";
  const m = t.match(/^sep=(.)\r?\n/i);
  if (m) {
    sep = m[1];
    t = t.slice(m[0].length);
  }
  if (!sep) {
    const l1 = t.split(/\r?\n/, 1)[0];
    sep = [";", "\t", ","].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
  }
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = "";
  let aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') (campo += '"'), i++;
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) linha.push(campo), (campo = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo), linhas.push(linha), (linha = []), (campo = "");
    } else campo += c;
  }
  if (campo || linha.length) linha.push(campo), linhas.push(linha);
  return linhas.filter((l) => l.some((c) => c.trim()));
}

/** Índice da primeira coluna cujo cabeçalho contém um dos termos. */
export function acharColuna(cabecalho: string[], termos: string[]): number {
  const h = cabecalho.map((c) => c.toLowerCase());
  for (const t of termos) {
    const i = h.findIndex((c) => c.includes(t));
    if (i >= 0) return i;
  }
  return -1;
}

const normUser = (u: string) => u.trim().replace(/^@/, "").toLowerCase();

export function mencoes(texto: string, autor = ""): string[] {
  const eu = normUser(autor);
  const achadas = (texto.match(/@[\w.]+/g) ?? []).map((s) => normUser(s.replace(/\.+$/, "")));
  return Array.from(new Set(achadas)).filter((m) => m && m !== eu);
}

export type Regras = {
  minMencoes: number;
  /** true = 1 chance por pessoa; false = cada comentário válido é uma chance. */
  umaChancePorPessoa: boolean;
  excluir: string[];
};

export function participantes(
  linhas: string[][],
  colUsuario: number,
  colComentario: number,
  regras: Regras,
): { validos: Participante[]; total: number; semRegra: number } {
  const fora = new Set(regras.excluir.map(normUser).filter(Boolean));
  const vistos = new Set<string>();
  const validos: Participante[] = [];
  let semRegra = 0;
  for (const l of linhas) {
    const usuario = normUser(l[colUsuario] ?? "");
    const comentario = (l[colComentario] ?? "").trim();
    if (!usuario || fora.has(usuario)) continue;
    const m = mencoes(comentario, usuario);
    if (m.length < regras.minMencoes) {
      semRegra++;
      continue;
    }
    if (regras.umaChancePorPessoa && vistos.has(usuario)) continue;
    vistos.add(usuario);
    validos.push({ usuario, comentario, mencoes: m });
  }
  return { validos, total: linhas.length, semRegra };
}

/** Inteiro uniforme em [0, n) via crypto, sem viés de módulo. */
export function aleatorio(n: number): number {
  const limite = Math.floor(0x1_0000_0000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limite);
  return buf[0] % n;
}

/** Sorteia `qtd` pessoas distintas (por usuário). */
export function sortear(lista: Participante[], qtd: number): Participante[] {
  const pool = [...lista];
  const ganhadores: Participante[] = [];
  while (ganhadores.length < qtd && pool.length) {
    const g = pool.splice(aleatorio(pool.length), 1)[0];
    ganhadores.push(g);
    for (let i = pool.length - 1; i >= 0; i--) if (pool[i].usuario === g.usuario) pool.splice(i, 1);
  }
  return ganhadores;
}
