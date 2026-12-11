import { Archivo, Barlow_Condensed, Caveat } from "next/font/google";

/**
 * As três vozes do manual da BB Onça: o rugido (Barlow Condensed 900 itálico),
 * o sussurro (Caveat, sempre dentro da cápsula oval) e a conversa (Archivo).
 */
export const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["900"],
  style: ["italic"],
  display: "swap",
  variable: "--bbo-rugido",
});

export const caveat = Caveat({
  subsets: ["latin"],
  weight: ["700"],
  display: "swap",
  variable: "--bbo-sussurro",
});

export const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
  display: "swap",
  variable: "--bbo-conversa",
});
