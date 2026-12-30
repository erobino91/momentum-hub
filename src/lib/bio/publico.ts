import { cache } from "react";

import { paginaSobMedida, type PaginaSobMedida } from "@/lib/bio/sob-medida";
import { clienteSecreto } from "@/lib/supabase/secreto";
import {
  botaoNoAr,
  temaCompleto,
  type LinkButton,
  type LinkPage,
  type PaginaPublica,
} from "@/types/bio";

/**
 * Leitura da página pública do bio. Roda com a chave secreta porque as tabelas
 * são fechadas para `anon` — quem enxerga o banco é este servidor, nunca o
 * navegador do visitante.
 */

type LinhaPagina = Pick<
  LinkPage,
  "id" | "slug" | "title" | "bio" | "avatar_url" | "theme" | "pixel_id"
>;

/**
 * Memoizada no `cache` do React porque a rota chama isto três vezes por
 * requisição — `generateMetadata`, `generateViewport` e a própria página — e
 * eram três idas ao banco para a mesma resposta.
 */
export const carregarPaginaPublica = cache(async function carregarPaginaPublica(
  slug: string,
): Promise<PaginaPublica | null> {
  const db = clienteSecreto();

  const { data: pagina } = await db
    .from("link_pages")
    .select("id, slug, title, bio, avatar_url, theme, pixel_id")
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle<LinhaPagina>();

  if (!pagina) return null;

  const { data: botoes } = await db
    .from("link_buttons")
    .select("id, label, icon, destaque, active, starts_at, ends_at")
    .eq("page_id", pagina.id)
    .order("position")
    .returns<
      (Pick<
        LinkButton,
        "id" | "label" | "icon" | "destaque" | "active" | "starts_at" | "ends_at"
      >)[]
    >();

  return {
    slug: pagina.slug,
    title: pagina.title,
    bio: pagina.bio,
    avatarUrl: pagina.avatar_url,
    tema: temaCompleto(pagina.theme),
    pixelId: pagina.pixel_id,
    // A URL de destino fica no servidor: o clique passa por /r/<id> para ser
    // contado e virar evento de CAPI.
    botoes: (botoes ?? [])
      .filter((b) => botaoNoAr(b))
      .map((b) => ({ id: b.id, label: b.label, icon: b.icon, destaque: b.destaque })),
  };
});

/**
 * A página sob medida do slug, se houver uma (`src/lib/bio/sob-medida`) e a
 * linha de `link_pages` estiver no ar. Nulo = segue para o renderer antigo.
 * É uma consulta pequena por visita — o desenho e os links não vêm do banco.
 *
 * `BIO_PREVIA_RASCUNHO=1` mostra a página ainda em rascunho, para conferir o
 * desenho antes de ir ao ar — e só fora da Vercel (`VERCEL` ausente), para a
 * variável nunca publicar um rascunho por engano. Na prévia não há Pixel.
 */
export const carregarSobMedida = cache(async function carregarSobMedida(
  slug: string,
): Promise<{ dados: PaginaSobMedida; pixelId: string | null } | null> {
  const dados = paginaSobMedida(slug);
  if (!dados) return null;

  // Sempre do banco, sem o cache de 60s: ligar ou tirar a bio do ar vale na hora.
  // O supabase-js já repete sozinho em falha de rede; o sinal limita a soma.
  const { data: linha, error } = await clienteSecreto({ semCache: true })
    .from("link_pages")
    .select("pixel_id, active")
    .eq("slug", dados.slug)
    .abortSignal(AbortSignal.timeout(3000))
    .maybeSingle<{ pixel_id: string | null; active: boolean }>();

  // Banco falhou não é "fora do ar": o link da bio do cliente não pode dar 404
  // por um soluço. Abre sem Pixel; `/r/<slug>/<chave>` segue a mesma regra.
  // Preço aceito: uma bio desligada reaparece enquanto o banco estiver fora.
  if (error) {
    console.error(`bio ${dados.slug}: consulta falhou`, error.message);
    return { dados, pixelId: null };
  }

  if (!linha) return null;
  if (linha.active) return { dados, pixelId: linha.pixel_id };

  const previa = process.env.BIO_PREVIA_RASCUNHO === "1" && !process.env.VERCEL;
  return previa ? { dados, pixelId: null } : null;
});

/** Snippet oficial do Pixel + o `event_id` que a CAPI vai repetir. */
export function snippetPixel(pixelId: string): string {
  return `
window.__bioEventId=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(16).slice(2);
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${pixelId.replace(/[^0-9]/g, "")}');
fbq('track','PageView',{},{eventID:window.__bioEventId});
`.trim();
}
