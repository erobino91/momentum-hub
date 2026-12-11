import type { ComponentType } from "react";

import type { Agora } from "@/lib/bio/sob-medida/agora";
import { AuroraBio } from "./aurora";
import { BbOncaBio } from "./bbonca";
import { VillaBurguerBio } from "./villaburguer";
import { VerificacaoBio } from "./verificacao";

/**
 * O desenho de cada bio sob medida, pelo slug. Os dados (título e links com
 * destino) ficam em `src/lib/bio/sob-medida`; cliente novo entra nos dois.
 */
export type PropsSobMedida = {
  slug: string;
  /** chave → rótulo, para o evento do Pixel. O destino nunca vem para o navegador. */
  rotulos: Record<string, string>;
  /** Calculado no servidor; o navegador corrige ao montar (`useAgora`). */
  agoraInicial: Agora;
};

const DESENHOS: Record<string, ComponentType<PropsSobMedida>> = {
  aurora: AuroraBio,
  bbonca: BbOncaBio,
  villaburguer: VillaBurguerBio,
  "verify-sob-medida": VerificacaoBio,
};

export function desenhoSobMedida(slug: string): ComponentType<PropsSobMedida> | null {
  return Object.hasOwn(DESENHOS, slug) ? DESENHOS[slug] : null;
}
