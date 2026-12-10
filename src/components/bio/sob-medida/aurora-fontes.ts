import { Figtree, Fraunces } from "next/font/google";

/**
 * As fontes da bio da Aurora. Fraunces é a serifa que conversa com a logo; Figtree
 * o texto corrido. `next/font` baixa no build e serve pelo próprio domínio — sem
 * ida ao Google na hora e sem salto de layout.
 */
export const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
  variable: "--aurora-titulo",
});

export const figtree = Figtree({
  subsets: ["latin"],
  display: "swap",
  variable: "--aurora-texto",
});
