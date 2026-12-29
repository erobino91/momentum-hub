import { FUSO } from "@/lib/data";

/**
 * Data (`2027-01-01`), dia da semana (0 = domingo) e minuto do dia em São Paulo. A Vercel roda em
 * UTC: sem o fuso explícito, a bio diria "fechado" e mostraria o dia seguinte
 * a partir das 21h de Brasília.
 *
 * Roda nos dois lados: o servidor calcula para o primeiro HTML e o navegador
 * recalcula ao montar — a página é cacheada por 60s e a pessoa pode deixá-la
 * aberta, então o valor do servidor envelhece.
 */
export type Agora = { data: string; dia: number; minutos: number };

const DIAS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function agoraEmSaoPaulo(data = new Date()): Agora {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(data);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return {
    data: `${valor("year")}-${valor("month")}-${valor("day")}`,
    dia: Math.max(0, DIAS.indexOf(valor("weekday"))),
    minutos: Number(valor("hour")) * 60 + Number(valor("minute")),
  };
}
