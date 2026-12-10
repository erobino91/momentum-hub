import type { PaginaSobMedida } from "./index";

/**
 * Página que só existe para o `verify:fase3` exercitar o caminho sob medida de
 * ponta a ponta. A linha de `link_pages` com este slug nasce e morre dentro do
 * verify, numa empresa de teste — fora dele o slug não tem linha e dá 404.
 */
export const verificacao: PaginaSobMedida = {
  slug: "verify-sob-medida",
  titulo: "Verificação · bio sob medida",
  descricao: "Página de teste automático.",
  corTema: "#000000",
  links: {
    destino: { rotulo: "Destino do verify", url: "https://example.com/destino-verify" },
    vencido: {
      rotulo: "Link vencido do verify",
      url: "https://example.com/vencido-verify",
      fim: "2020-01-01T00:00:00-03:00",
    },
  },
};
