"use client";

import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from "react";

import { agoraEmSaoPaulo, type Agora } from "@/lib/bio/sob-medida/agora";
import { novoId } from "@/lib/bio/novo-id";

/**
 * O que toda bio sob medida usa, seja qual for o desenho. Bloco visual (seletor
 * de dias, trilho de fotos) mora na página do cliente até um segundo cliente
 * precisar dele.
 */

/**
 * O link da bio. O `href` já é o desvio `/r/<slug>/<chave>` — sem JavaScript,
 * ou abrindo em outra aba, o clique ainda é contado. Com JavaScript, o clique
 * comum ganha o `BioClick` do Pixel com um `event_id` que segue para o
 * servidor, e é por ele que a Meta deduplica o mesmo clique vindo da CAPI.
 */
export function LinkRastreado({
  slug,
  chave,
  rotulo,
  children,
  ...resto
}: {
  slug: string;
  chave: string;
  /** O mesmo rótulo do registro: vira `content_name` do evento. */
  rotulo: string;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const href = `/r/${slug}/${encodeURIComponent(chave)}`;

  function aoClicar(e: MouseEvent<HTMLAnchorElement>) {
    // Nova aba / nova janela: o navegador segue o `href` e o servidor conta.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();

    const eventId = novoId();
    window.fbq?.("trackCustom", "BioClick", { content_name: rotulo }, { eventID: eventId });

    const fbclid = new URLSearchParams(window.location.search).get("fbclid");
    const destino =
      `${href}?e=${encodeURIComponent(eventId)}` +
      (fbclid ? `&fbclid=${encodeURIComponent(fbclid)}` : "");
    // Respiro para o Pixel despachar antes da navegação cancelar a requisição.
    // A CAPI não depende disto — só a deduplicação.
    window.setTimeout(() => {
      window.location.href = destino;
    }, 120);
  }

  return (
    <a {...resto} href={href} onClick={aoClicar}>
      {children}
    </a>
  );
}

/**
 * O "agora" em São Paulo. Começa no valor que o servidor mandou (o HTML e a
 * hidratação batem) e se corrige ao montar e a cada minuto: a página é cacheada
 * e pode ficar aberta, então "aberto agora" e "hoje" não podem envelhecer.
 */
export function useAgora(inicial: Agora): Agora {
  const [agora, setAgora] = useState(inicial);
  useEffect(() => {
    const atualizar = () => setAgora(agoraEmSaoPaulo());
    atualizar();
    const t = window.setInterval(atualizar, 60_000);
    return () => window.clearInterval(t);
  }, []);
  return agora;
}
