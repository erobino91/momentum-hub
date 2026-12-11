import { URL_BIO } from "@/lib/bio/url";
import type { PaginaSobMedida } from "./index";

/**
 * WhatsApp da loja — o mesmo do CW e do "Faça sua reserva" do Linktree antigo.
 * O SAC é outro número, também tirado do Linktree (11/12/2026).
 */
const WHATSAPP = "551732344058";
const SAC = "5517997825470";
/** CW no domínio próprio; `?id=<item>#produto` abre o lanche direto. */
const SITE = "https://bbonca.com.br/bbonca";
const PLACE_ID = "ChIJEbNodwGzvZQR9MUH6jrzV84";

function zap(numero: string, texto: string) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

/** Cada lanche da vitrine é um link próprio: o relatório mostra qual chamou mais. */
function lanche(nome: string, idCw: number) {
  return { rotulo: `Vitrine · ${nome}`, url: `${SITE}?id=${idCw}#produto` };
}

export const bbonca: PaginaSobMedida = {
  slug: "bbonca",
  titulo: "BB Onça Burguer's · Hamburgueria em Rio Preto",
  descricao:
    "Bem-vindos à selva, famintos! A mais premiada hamburgueria de São José do Rio Preto. Peça pelo site ou venha pra toca.",
  corTema: "#F59013",
  imagem: "/bio/bbonca/hero.jpg",
  links: {
    /** O texto muda com o horário (Pedir agora / Ver o cardápio); o destino é o mesmo. */
    pedir: { rotulo: "Botão principal (pedir / ver cardápio)", url: SITE },
    "pedir-segunda": { rotulo: "Pedir com 20% OFF (segunda)", url: SITE },
    reservar: {
      rotulo: "Reservar mesa",
      url: zap(
        WHATSAPP,
        "Olá, BB Onça! Vim pelo Instagram e quero reservar uma mesa.\nDia:\nHorário:\nNúmero de pessoas:",
      ),
    },
    "como-chegar": {
      rotulo: "Como chegar",
      url: `https://www.google.com/maps/dir/?api=1&destination=BB%20On%C3%A7a%20Burguer%27s&destination_place_id=${PLACE_ID}`,
    },
    /**
     * O cardápio do salão, servido pelo hub (o `.pdf` passa fora do middleware).
     * É o do Linktree de 06/11/2026, comprimido de 17 para 4 MB; ainda fala em
     * "brasa" e vai ser trocado quando o cliente mandar o novo — arquivo novo
     * com nome novo, o navegador guarda o antigo.
     */
    "cardapio-toca": {
      rotulo: "Menu da toca (PDF)",
      url: `https://${URL_BIO}/bio/bbonca/menu-da-toca.pdf`,
    },
    cardapio: { rotulo: "Cardápio do delivery (site)", url: SITE },
    "vitrine-mufasa": lanche("Seu Mufasa", 5665535),
    "vitrine-rei": lanche("Combo do REI", 5665533),
    "vitrine-salada": lanche("BB Salada", 5665534),
    "vitrine-dona-onca": lanche("Dona Onça", 5665541),
    "vitrine-smash": lanche("Smash Martin 2.0", 5665572),
    "vitrine-ursula": lanche("Dona Úrsula", 5665539),
    ifood: {
      rotulo: "Pedir pelo iFood",
      url: "https://www.ifood.com.br/delivery/sao-jose-do-rio-preto-sp/bb-onca-burguers-vila-diniz/1ec4e861-b00c-4bc7-bd27-8bcf6920a0c8",
    },
    whatsapp: {
      rotulo: "Fale com a gente",
      url: zap(WHATSAPP, "Olá, BB Onça! Vim pelo Instagram e tenho uma dúvida:"),
    },
    sac: {
      rotulo: "SAC",
      url: zap(SAC, "Olá, BB Onça! Vim pelo Instagram e preciso falar com o SAC sobre:"),
    },
    avaliacoes: {
      rotulo: "Avaliações no Google",
      url: `https://search.google.com/local/reviews?placeid=${PLACE_ID}`,
    },
    instagram: { rotulo: "Instagram", url: "https://instagram.com/bboncaburguers" },
    tiktok: { rotulo: "TikTok", url: "https://tiktok.com/@bboncaburguers" },
    youtube: { rotulo: "YouTube", url: "https://www.youtube.com/@bboncaburguers" },
    facebook: { rotulo: "Facebook", url: "https://www.facebook.com/bboncaburguers" },
  },
};
