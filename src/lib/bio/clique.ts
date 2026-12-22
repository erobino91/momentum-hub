import { NextResponse, type NextRequest } from "next/server";

import { enviarCapi, idVisitanteValido, lerVisitante } from "@/lib/bio/rastreio";
import { clienteSecreto } from "@/lib/supabase/secreto";

/**
 * O que todo clique da bio faz antes do 302, venha do botão do construtor
 * (`/r/<id>`) ou do link de uma página sob medida (`/r/<slug>/<chave>`):
 * grava em `link_clicks` e repete o `BioClick` do Pixel pela CAPI, com o mesmo
 * `event_id` (`?e=`) — é o que faz a Meta deduplicar.
 *
 * Nunca lança e nunca segura o visitante: se a gravação falhar ou a Meta
 * demorar, quem chamou redireciona do mesmo jeito.
 */
export async function registrarClique({
  request,
  pagina,
  botaoId,
  rotulo,
}: {
  request: NextRequest;
  pagina: { id: string; slug: string; pixel_id: string | null };
  /** Nulo no link sob medida: ele não mora em `link_buttons`. */
  botaoId: string | null;
  /**
   * O texto do link no momento do clique. É por ele que o relatório agrupa, então
   * renomear ou apagar o link depois não reescreve o mês passado.
   */
  rotulo: string;
}): Promise<void> {
  const db = clienteSecreto();
  const url = new URL(request.url);
  const eventId = url.searchParams.get("e");
  const visitante = lerVisitante(
    request.headers,
    request.cookies,
    url.searchParams.get("fbclid"),
  );

  await db
    .from("link_clicks")
    .insert({
      page_id: pagina.id,
      button_id: botaoId,
      rotulo,
      // Só a sob medida manda `?v=`; o botão do construtor grava nulo.
      visitante: idVisitanteValido(url.searchParams.get("v")),
      ip_hash: visitante.ipHash,
      ua: visitante.ua,
      referrer: visitante.referrer,
      fbclid: visitante.fbclid,
      country: visitante.country,
      city: visitante.city,
    })
    .then(
      () => undefined,
      () => undefined,
    );

  if (!pagina.pixel_id || !eventId) return;

  const { data: segredo } = await db
    .from("link_secrets")
    .select("capi_token")
    .eq("page_id", pagina.id)
    .maybeSingle<{ capi_token: string }>();

  if (!segredo?.capi_token) return;

  await enviarCapi({
    pixelId: pagina.pixel_id,
    token: segredo.capi_token,
    eventName: "BioClick",
    eventId,
    eventSourceUrl: new URL(`/b/${pagina.slug}`, request.url).toString(),
    visitante,
    customData: { content_name: rotulo },
  });
}

export function redirecionar(destino: string) {
  const r = NextResponse.redirect(destino, 302);
  r.headers.set("Cache-Control", "no-store");
  return r;
}
