import { NextResponse, type NextRequest } from "next/server";
import { clienteSecreto } from "@/lib/supabase/secreto";
import { idVisitanteValido, lerVisitante } from "@/lib/bio/rastreio";
import { paginaSobMedida } from "@/lib/bio/sob-medida";

/**
 * Conta uma visita da bio sob medida em `link_views`. Quem chama é o
 * `ContaVisita` do kit, uma vez por aba (o navegador segura recarregar e voltar
 * do destino).
 *
 * Aberta como a rota de clique: só aceita slug do registro e no ar. Robô e
 * navegador automatizado (os prints do `bio:prints`) não contam.
 */

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

const ROBO = /bot|crawl|spider|facebookexternalhit|headless|preview|lighthouse/i;

export async function POST(request: NextRequest) {
  let corpo: {
    slug?: unknown;
    visitante?: unknown;
    origem?: unknown;
    fbclid?: unknown;
    referrer?: unknown;
  };
  try {
    corpo = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const dados = typeof corpo.slug === "string" ? paginaSobMedida(corpo.slug) : null;
  if (!dados) return new NextResponse(null, { status: 204 });

  const visitante = lerVisitante(
    request.headers,
    request.cookies,
    typeof corpo.fbclid === "string" ? corpo.fbclid.slice(0, 500) : null,
  );
  if (!visitante.ua || ROBO.test(visitante.ua)) {
    return new NextResponse(null, { status: 204 });
  }

  const db = clienteSecreto({ semCache: true });
  const { data: pagina } = await db
    .from("link_pages")
    .select("id")
    .eq("slug", dados.slug)
    .eq("active", true)
    .maybeSingle<{ id: string }>();
  if (!pagina) return new NextResponse(null, { status: 204 });

  const origem =
    typeof corpo.origem === "string" && /^[a-z0-9-]{1,20}$/.test(corpo.origem)
      ? corpo.origem
      : null;

  await db
    .from("link_views")
    .insert({
      page_id: pagina.id,
      visitante: idVisitanteValido(corpo.visitante),
      origem,
      ip_hash: visitante.ipHash,
      ua: visitante.ua,
      // O `referer` deste POST é a própria bio; o de verdade vem do navegador.
      referrer: typeof corpo.referrer === "string" && corpo.referrer ? corpo.referrer.slice(0, 500) : null,
      fbclid: visitante.fbclid,
      country: visitante.country,
      city: visitante.city,
    })
    .then(
      () => undefined,
      () => undefined,
    );

  return new NextResponse(null, { status: 204 });
}
