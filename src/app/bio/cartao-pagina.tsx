import Link from "next/link";
import { Selo } from "@/components/ui";
import { paginaSobMedida } from "@/lib/bio/sob-medida";
import { URL_BIO } from "@/lib/bio/url";
import type { LinkPage } from "@/types/bio";

export type Visitas = {
  page_id: string;
  visitas: number;
  pelo_qr: number;
  visitantes: number;
  clicaram: number;
};
export type Cliques = { page_id: string; rotulo: string | null; cliques: number };

/** Foto e vitrine somam num número só: um por prato viraria 15 quadrinhos. */
function grupo(rotulo: string) {
  return /^(Vitrine|Foto) · /.test(rotulo) ? "Produtos" : rotulo;
}

/**
 * Os quadrinhos de clique, na ordem dos links do registro (zerado também
 * aparece: é informação). Rótulo antigo que só existe no banco vem depois.
 */
function quadrinhos(slug: string, cliques: Cliques[]) {
  const soma = new Map<string, number>();
  for (const l of Object.values(paginaSobMedida(slug)?.links ?? {})) {
    soma.set(grupo(l.rotulo), 0);
  }
  for (const c of cliques) {
    const g = grupo(c.rotulo ?? "(botão apagado)");
    soma.set(g, (soma.get(g) ?? 0) + Number(c.cliques));
  }
  return Array.from(soma, ([nome, n]) => ({ nome, valor: n.toLocaleString("pt-BR") }));
}

/**
 * Uma página de bio no painel: visitas, QR, % de visitantes que clicaram e os
 * cliques por link. Visita só existe na sob medida (o construtor não conta).
 */
export function CartaoPagina({
  pagina: p,
  empresa,
  dias,
  visitas: v,
  cliques,
}: {
  pagina: Pick<LinkPage, "id" | "slug" | "title" | "active">;
  empresa: string | null;
  dias: number;
  visitas: Visitas | undefined;
  cliques: Cliques[];
}) {
  const sobMedida = Boolean(paginaSobMedida(p.slug));
  const visitantes = Number(v?.visitantes ?? 0);
  const numeros = [
    ...(sobMedida
      ? [
          { nome: "Visitas", valor: Number(v?.visitas ?? 0).toLocaleString("pt-BR") },
          { nome: "Pelo QR Code", valor: Number(v?.pelo_qr ?? 0).toLocaleString("pt-BR") },
          {
            nome: "Visitantes que clicaram",
            valor: visitantes
              ? `${Math.round((Number(v?.clicaram ?? 0) / visitantes) * 100)}%`
              : "—",
            destaque: true,
          },
        ]
      : []),
    ...quadrinhos(p.slug, cliques),
  ];

  return (
    <div className="rounded-lg border border-line bg-surface-1 px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {empresa ? (
            <p className="text-[11px] uppercase tracking-wider text-muted">{empresa}</p>
          ) : null}
          <Link href={`/bio/${p.id}`} className="block truncate font-medium hover:underline">
            {p.title}
          </Link>
          <a
            href={`https://${URL_BIO}/${p.slug}`}
            target="_blank"
            rel="noreferrer"
            className="block truncate text-xs text-brand-ink hover:underline"
          >
            {URL_BIO}/{p.slug}
          </a>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href={`/bio/${p.id}/relatorio?d=${dias}`}
            className="text-sm text-muted hover:text-foreground"
          >
            Relatório
          </Link>
          <Selo tom={p.active ? "pronto" : "neutro"}>{p.active ? "no ar" : "rascunho"}</Selo>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {numeros.map((q) => (
          <div
            key={q.nome}
            className={`rounded-md border bg-surface-2 px-3 py-2 ${
              "destaque" in q ? "border-line-strong" : "border-line"
            }`}
            title={
              "destaque" in q
                ? "Das pessoas que abriram a página, quantas clicaram em alguma coisa"
                : undefined
            }
          >
            <p className="text-lg font-medium tabular-nums">{q.valor}</p>
            <p className="line-clamp-2 text-xs text-muted">{q.nome}</p>
          </div>
        ))}
      </div>

      {sobMedida ? (
        <p className="mt-3 text-xs text-muted">
          Link do QR Code:{" "}
          <span className="select-all text-foreground">
            https://{URL_BIO}/{p.slug}?o=qr
          </span>
        </p>
      ) : null}
    </div>
  );
}
