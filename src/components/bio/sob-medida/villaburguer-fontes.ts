import { Exo_2 } from "next/font/google";

/** Exo 2, a fonte da marca Villa Burguer (design system), variável com itálico. */
export const exo = Exo_2({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--villa-exo",
});
