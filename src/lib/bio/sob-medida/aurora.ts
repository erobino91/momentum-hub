import type { PaginaSobMedida } from "./index";

/** WhatsApp de reserva da Aurora — confirmado pelo Luis em 10/12/2026. */
const WHATSAPP = "5517997323925";
const CARDAPIO = "https://app.cardapioweb.com/restaurante_e_pizzaria_aurora";

function zap(texto: string) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

/** Cada foto da cozinha é um link próprio: o relatório mostra qual chamou mais. */
function foto(categoria: string) {
  return { rotulo: `Foto · ${categoria}`, url: CARDAPIO };
}

export const aurora: PaginaSobMedida = {
  slug: "aurora",
  titulo: "Aurora · Restaurante & Pizzaria em Olímpia",
  descricao:
    "Almoço com buffet, jantar à la carte e rodízio de pizza, a 1 minuto do Thermas dos Laranjais.",
  corTema: "#2B1A12",
  imagem: "/bio/aurora/hero.jpg",
  links: {
    reservar: {
      rotulo: "Reservar mesa",
      url: zap(
        "Olá, Aurora! Vim pelo Instagram e quero reservar uma mesa.\nData:\nHorário:\nNúmero de pessoas:",
      ),
    },
    rodizio: {
      rotulo: "Reservar rodízio",
      url: zap(
        "Olá, Aurora! Quero reservar para o rodízio de pizza.\nDia:\nNúmero de pessoas:",
      ),
    },
    "como-chegar": {
      rotulo: "Como chegar",
      url: "https://www.google.com/maps/dir/?api=1&destination=Aurora%20Restaurante%20e%20Pizzaria%20Ol%C3%ADmpia&destination_place_id=ChIJS3f7JQBvvJQRTYSqmSBpG4k",
    },
    cardapio: { rotulo: "Ver o cardápio", url: CARDAPIO },
    delivery: { rotulo: "Pedir delivery", url: CARDAPIO },
    drinks: { rotulo: "Ver os drinks", url: CARDAPIO },
    "foto-entradas": foto("Entradas"),
    "foto-massas": foto("Massas"),
    "foto-tabuas": foto("Tábuas"),
    "foto-pescados": foto("Pescados"),
    "foto-porcoes": foto("Porções"),
    avaliacoes: {
      rotulo: "Avaliações no Google",
      url: "https://search.google.com/local/reviews?placeid=ChIJS3f7JQBvvJQRTYSqmSBpG4k",
    },
    instagram: { rotulo: "Instagram", url: "https://instagram.com/auroraolimpia" },
  },
};
