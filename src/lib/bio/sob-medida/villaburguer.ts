import type { PaginaSobMedida } from "./index";

/** WhatsApp da loja — o mesmo do CW e do design system (11/12/2026). */
const WHATSAPP = "5517996000239";
/** CW no domínio próprio; `?id=<item>#produto` abre o item direto. */
const SITE = "https://villaburguer.com";
const PLACE_ID = "ChIJtz6Y4mVvvJQRsZ74rQvImts";

function zap(texto: string) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

/** Cada prato da vitrine é um link próprio: o relatório mostra qual chamou mais. */
function prato(nome: string, idCw: number) {
  return { rotulo: `Vitrine · ${nome}`, url: `${SITE}/?id=${idCw}#produto` };
}

export const villaburguer: PaginaSobMedida = {
  slug: "villaburguer",
  titulo: "Villa Burguer · Hamburgueria em Olímpia",
  descricao:
    "Gostinho bom de tradição. Burguer com autoridade de vó, em Olímpia. Pede pelo site ou vem pro Villa.",
  corTema: "#bc4d2c",
  imagem: "/bio/villaburguer/hero.jpg",
  links: {
    /** O texto muda com o horário (Pedir agora / Ver o cardápio); o destino é o mesmo. */
    pedir: { rotulo: "Botão principal (pedir / ver cardápio)", url: SITE },
    whatsapp: {
      rotulo: "WhatsApp",
      url: zap("Olá, Villa Burguer! Vim pelo Instagram e tenho uma dúvida:"),
    },
    "como-chegar": {
      rotulo: "Como chegar",
      url: `https://www.google.com/maps/dir/?api=1&destination=Villa%20Burguer%20Ol%C3%ADmpia&destination_place_id=${PLACE_ID}`,
    },
    /** Os 9 combos individuais têm preço promocional no site, todo dia (CW, 11/12/2026). */
    combos: { rotulo: "Combos individuais (a partir de R$ 39,99)", url: SITE },
    "vitrine-batata": prato("Batata Pancada", 974755),
    "vitrine-bolinho": prato("Bolinho de Pernil", 3032481),
    "vitrine-churros": prato("Churros da Vó", 5598694),
    avaliar: {
      rotulo: "Deixar avaliação no Google",
      url: `https://search.google.com/local/writereview?placeid=${PLACE_ID}`,
    },
    instagram: { rotulo: "Instagram", url: "https://instagram.com/villaburguerolimpia" },
  },
};
