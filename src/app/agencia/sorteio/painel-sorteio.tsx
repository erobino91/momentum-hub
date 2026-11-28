"use client";

import { useMemo, useState } from "react";
import { Aviso, Botao, Campo, Cartao, Entrada, Selecao, Vazio } from "@/components/ui";
import {
  acharColuna,
  aleatorio,
  lerCsv,
  participantes,
  sortear,
  type Participante,
} from "@/lib/sorteio";

export function PainelSorteio() {
  const [arquivo, setArquivo] = useState("");
  const [linhas, setLinhas] = useState<string[][]>([]);
  const [erro, setErro] = useState("");
  const [colUsuario, setColUsuario] = useState(-1);
  const [colComentario, setColComentario] = useState(-1);
  const [minMencoes, setMinMencoes] = useState(3);
  const [umaChance, setUmaChance] = useState(true);
  const [excluir, setExcluir] = useState("");
  const [qtd, setQtd] = useState(1);
  const [rolando, setRolando] = useState("");
  const [ganhadores, setGanhadores] = useState<Participante[]>([]);
  const [quando, setQuando] = useState("");

  const cabecalho = linhas[0] ?? [];
  const resultado = useMemo(
    () =>
      colUsuario < 0 || colComentario < 0
        ? null
        : participantes(linhas.slice(1), colUsuario, colComentario, {
            minMencoes,
            umaChancePorPessoa: umaChance,
            excluir: excluir.split(/[\s,]+/),
          }),
    [linhas, colUsuario, colComentario, minMencoes, umaChance, excluir],
  );
  const pessoas = resultado ? new Set(resultado.validos.map((p) => p.usuario)).size : 0;

  async function carregar(f: File | undefined) {
    setGanhadores([]);
    setErro("");
    if (!f) return;
    if (!/\.(csv|tsv|txt)$/i.test(f.name)) {
      setErro("Envie a planilha em CSV (no Excel: Salvar como → CSV).");
      return;
    }
    const l = lerCsv(await f.text());
    if (l.length < 2) {
      setErro("A planilha está vazia ou sem cabeçalho.");
      return;
    }
    setArquivo(f.name);
    setLinhas(l);
    setColUsuario(acharColuna(l[0], ["username", "usuário", "usuario", "user", "perfil", "autor", "nome", "name"]));
    setColComentario(acharColuna(l[0], ["comentário", "comentario", "comment", "texto", "text", "mensagem"]));
  }

  function sortearAgora() {
    if (!resultado?.validos.length) return;
    const lista = resultado.validos;
    setGanhadores([]);
    let n = 0;
    const id = setInterval(() => {
      setRolando("@" + lista[aleatorio(lista.length)].usuario);
      if (++n >= 25) {
        clearInterval(id);
        setRolando("");
        setGanhadores(sortear(lista, qtd));
        setQuando(new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }));
      }
    }, 80);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_1fr]">
      <div className="flex flex-col gap-5">
        <Cartao titulo="1. Planilha" descricao="CSV exportado da ferramenta de comentários.">
          <Entrada type="file" accept=".csv,.tsv,.txt" onChange={(e) => carregar(e.target.files?.[0])} />
          {arquivo ? (
            <p className="mt-2 text-xs text-dim">
              {arquivo} · {linhas.length - 1} linhas
            </p>
          ) : null}
          {erro ? (
            <div className="mt-3">
              <Aviso tom="erro">{erro}</Aviso>
            </div>
          ) : null}
        </Cartao>

        {linhas.length ? (
          <Cartao titulo="2. Regras">
            <div className="flex flex-col gap-3.5">
              <Campo rotulo="Coluna do usuário">
                <Selecao value={colUsuario} onChange={(e) => setColUsuario(+e.target.value)}>
                  <option value={-1}>Escolha…</option>
                  {cabecalho.map((c, i) => (
                    <option key={i} value={i}>
                      {c || `Coluna ${i + 1}`}
                    </option>
                  ))}
                </Selecao>
              </Campo>
              <Campo rotulo="Coluna do comentário">
                <Selecao value={colComentario} onChange={(e) => setColComentario(+e.target.value)}>
                  <option value={-1}>Escolha…</option>
                  {cabecalho.map((c, i) => (
                    <option key={i} value={i}>
                      {c || `Coluna ${i + 1}`}
                    </option>
                  ))}
                </Selecao>
              </Campo>
              <Campo rotulo="Mínimo de marcações por comentário" ajuda="Perfis diferentes; marcar a si mesmo não conta.">
                <Entrada type="number" min={0} value={minMencoes} onChange={(e) => setMinMencoes(Math.max(0, +e.target.value))} />
              </Campo>
              <Campo rotulo="Chances">
                <Selecao value={umaChance ? "1" : "n"} onChange={(e) => setUmaChance(e.target.value === "1")}>
                  <option value="1">1 chance por pessoa</option>
                  <option value="n">1 chance por comentário válido</option>
                </Selecao>
              </Campo>
              <Campo rotulo="Excluir perfis" ajuda="A própria loja, equipe… separados por espaço ou vírgula.">
                <Entrada value={excluir} onChange={(e) => setExcluir(e.target.value)} placeholder="@villaburguerolimpia" />
              </Campo>
              <Campo rotulo="Quantos ganhadores">
                <Entrada type="number" min={1} value={qtd} onChange={(e) => setQtd(Math.max(1, +e.target.value))} />
              </Campo>
            </div>
          </Cartao>
        ) : null}
      </div>

      <div className="flex flex-col gap-5">
        {!resultado ? (
          <Vazio titulo="Suba a planilha para começar" descricao="Precisa ter uma coluna com o @ de quem comentou e outra com o comentário." />
        ) : (
          <>
            <Cartao
              titulo="3. Sortear"
              descricao={`${pessoas} pessoas · ${resultado.validos.length} chances válidas · ${resultado.semRegra} comentários fora da regra`}
              acao={
                <Botao onClick={sortearAgora} disabled={!resultado.validos.length || Boolean(rolando)}>
                  {ganhadores.length ? "Sortear de novo" : "Sortear"}
                </Botao>
              }
            >
              <div className="flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-md bg-surface-2 p-6 text-center">
                {rolando ? (
                  <p className="text-2xl font-bold text-muted">{rolando}</p>
                ) : ganhadores.length ? (
                  ganhadores.map((g, i) => (
                    <div key={g.usuario}>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-dim">
                        {ganhadores.length > 1 ? `${i + 1}º ganhador` : "Ganhador"}
                      </p>
                      <a
                        href={`https://instagram.com/${g.usuario}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-3xl font-extrabold text-brand-ink hover:underline"
                      >
                        @{g.usuario}
                      </a>
                      <p className="mt-1 text-sm text-muted">“{g.comentario}”</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-dim">Clique em Sortear.</p>
                )}
              </div>
              {ganhadores.length ? (
                <p className="mt-2 text-xs text-dim">
                  Sorteado em {quando} entre {resultado.validos.length} chances de {pessoas} pessoas.
                </p>
              ) : null}
            </Cartao>

            <Cartao titulo={`Participantes válidos (${resultado.validos.length})`}>
              <div className="max-h-[420px] overflow-y-auto text-sm">
                {resultado.validos.map((p, i) => (
                  <div key={i} className="flex gap-3 border-b border-line py-1.5 last:border-0">
                    <span className="w-44 flex-none truncate font-semibold">@{p.usuario}</span>
                    <span className="truncate text-muted">{p.mencoes.map((m) => "@" + m).join(" ")}</span>
                  </div>
                ))}
              </div>
            </Cartao>
          </>
        )}
      </div>
    </div>
  );
}
