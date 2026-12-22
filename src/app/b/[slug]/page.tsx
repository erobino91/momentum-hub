import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { BeaconPageview, BioRender } from "@/components/bio-render";
import { desenhoSobMedida } from "@/components/bio/sob-medida";
import { ContaVisita } from "@/components/bio/sob-medida/kit";
import { paginaSobMedida } from "@/lib/bio/sob-medida";
import { agoraEmSaoPaulo } from "@/lib/bio/sob-medida/agora";
import { carregarPaginaPublica, carregarSobMedida, snippetPixel } from "@/lib/bio/publico";
import { URL_BIO } from "@/lib/bio/url";
import { temaCompleto } from "@/types/bio";

/**
 * A página pública do bio — `bio.mmtdigital.com.br/<slug>`, reescrita para cá
 * pelo middleware.
 *
 * Duas origens: a **página sob medida** do cliente, quando o slug tem uma em
 * `src/lib/bio/sob-medida`, e senão a lista de botões do construtor antigo
 * (`BioRender`), que segue no ar até cada cliente ganhar a sua.
 *
 * Cache de 60s: é uma página de campanha, pode tomar pico de tráfego de anúncio.
 * Nada aqui depende da requisição, porque o `event_id` do PageView é gerado no
 * navegador (ver `snippetPixel`) — se fosse gerado no servidor, todo visitante
 * cacheado receberia o mesmo id e a Meta trataria vários pageviews como um só.
 * Pelo mesmo motivo o "agora" que vai para a página sob medida é só o ponto de
 * partida: o navegador recalcula ao montar.
 */
export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  // Slug com página sob medida nunca cai no renderer antigo — nem fora do ar.
  if (paginaSobMedida(params.slug)) {
    const sob = await carregarSobMedida(params.slug);
    if (!sob) return { title: "Página não encontrada" };
    const { titulo, descricao, imagem } = sob.dados;
    return {
      metadataBase: new URL(`https://${URL_BIO}`),
      // `absolute`: a bio é do cliente, não leva o "· Momentum Hub" do portal.
      title: { absolute: titulo },
      description: descricao,
      openGraph: {
        title: titulo,
        description: descricao,
        images: imagem ? [imagem] : undefined,
        type: "website",
      },
      robots: { index: true, follow: true },
    };
  }

  const pagina = await carregarPaginaPublica(params.slug);
  if (!pagina) return { title: "Página não encontrada" };

  return {
    title: pagina.title,
    description: pagina.bio ?? undefined,
    openGraph: {
      title: pagina.title,
      description: pagina.bio ?? undefined,
      images: pagina.avatarUrl ? [pagina.avatarUrl] : undefined,
      type: "website",
    },
    robots: { index: true, follow: true },
  };
}

/**
 * A barra do navegador no celular acompanha o fundo da página. Fica em
 * `generateViewport` e não em `generateMetadata`: no Next 14 `themeColor` saiu
 * do metadata e lá vira aviso de build, sem efeito nenhum.
 */
export async function generateViewport({
  params,
}: {
  params: { slug: string };
}): Promise<Viewport> {
  if (paginaSobMedida(params.slug)) {
    const sob = await carregarSobMedida(params.slug);
    return { themeColor: sob?.dados.corTema };
  }
  const pagina = await carregarPaginaPublica(params.slug);
  return { themeColor: temaCompleto(pagina?.tema).fundo };
}

export default async function BioPage({ params }: { params: { slug: string } }) {
  if (paginaSobMedida(params.slug)) {
    // Fora do ar dá 404 aqui mesmo: cair no renderer antigo mostraria a linha
    // dele, ainda no cache de 60s, como uma bio vazia.
    const sob = await carregarSobMedida(params.slug);
    const Desenho = sob ? desenhoSobMedida(sob.dados.slug) : null;
    if (!sob || !Desenho) notFound();
    const rotulos = Object.fromEntries(
      Object.entries(sob.dados.links).map(([chave, link]) => [chave, link.rotulo]),
    );
    return (
      <>
        <PixelDaPagina pixelId={sob.pixelId} />
        <Desenho slug={sob.dados.slug} rotulos={rotulos} agoraInicial={agoraEmSaoPaulo()} />
        {sob.pixelId ? <BeaconPageview slug={sob.dados.slug} /> : null}
        <ContaVisita slug={sob.dados.slug} />
      </>
    );
  }

  const pagina = await carregarPaginaPublica(params.slug);
  if (!pagina) notFound();

  return (
    <>
      <PixelDaPagina pixelId={pagina.pixelId} />
      <BioRender pagina={pagina} />
      {pagina.pixelId ? <BeaconPageview slug={pagina.slug} /> : null}
    </>
  );
}

function PixelDaPagina({ pixelId }: { pixelId: string | null }) {
  if (!pixelId) return null;
  return (
    <script
      // Inline e no corpo do HTML de propósito: roda antes da hidratação,
      // então `window.__bioEventId` já existe quando o beacon procura por ele.
      dangerouslySetInnerHTML={{ __html: snippetPixel(pixelId) }}
    />
  );
}
