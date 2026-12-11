import { aurora } from "./aurora";
import { bbonca } from "./bbonca";
import { villaburguer } from "./villaburguer";
import { verificacao } from "./verificacao";

/**
 * As bios sob medida: uma página desenhada por cliente, no código, em vez da
 * lista de botões do construtor. Aqui moram os DADOS de cada uma — título e os
 * links com destino —, lidos pelo servidor; o desenho mora em
 * `src/components/bio/sob-medida/`.
 *
 * O destino de cada link só existe neste registro. O clique vai para
 * `/r/<slug>/<chave>` e é o servidor que acha a URL aqui: se ela viesse na
 * própria URL do clique, `bio.mmtdigital.com.br` viraria um redirecionamento
 * aberto para qualquer site de golpe.
 *
 * Se o slug está aqui, a página no ar é esta; a linha de `link_pages` continua
 * decidindo rascunho/no ar (`active`), o Pixel e a empresa do relatório.
 */

export type LinkSobMedida = {
  /** Vai para o relatório de cliques e para o `content_name` do BioClick. */
  rotulo: string;
  url: string;
  /** Janela opcional, ISO com fuso (`2026-12-24T23:59:59-03:00`). */
  inicio?: string;
  fim?: string;
};

export type PaginaSobMedida = {
  slug: string;
  /** Título da aba e da prévia do link (WhatsApp, Instagram). */
  titulo: string;
  descricao: string;
  /** Cor da barra do navegador no celular. */
  corTema: string;
  /** Caminho em `public/` da imagem da prévia do link. */
  imagem?: string;
  links: Record<string, LinkSobMedida>;
};

const PAGINAS: Record<string, PaginaSobMedida> = {
  [aurora.slug]: aurora,
  [bbonca.slug]: bbonca,
  [villaburguer.slug]: villaburguer,
  [verificacao.slug]: verificacao,
};

/** `hasOwn`, não `PAGINAS[slug]`: `/r/constructor/...` acharia o protótipo. */
export function paginaSobMedida(slug: string): PaginaSobMedida | null {
  return Object.hasOwn(PAGINAS, slug) ? PAGINAS[slug] : null;
}

export function linkSobMedida(
  pagina: PaginaSobMedida,
  chave: string,
): LinkSobMedida | null {
  return Object.hasOwn(pagina.links, chave) ? pagina.links[chave] : null;
}

/** Fora da janela, o link volta para a bio em vez de levar ao destino. */
export function linkNoAr(link: LinkSobMedida, agora = new Date()): boolean {
  if (link.inicio && new Date(link.inicio) > agora) return false;
  if (link.fim && new Date(link.fim) < agora) return false;
  return true;
}
