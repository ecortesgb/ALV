// Don ALVur como anfitrión del Jeopardy navideño (Elías, 24 dic 2026): lo que suelta cuando aciertan, cuando fallan y cuando
// nadie supo. Son frases ya grabadas (narradorVoz.ts) que caen bien ahí; ninguna lleva nombres.
import { GRABADAS, type Grabada } from "./narradorVoz";

export type HechoJeopardy = "acierto" | "fallo" | "nadie" | "final";
export const FRASES_JEOPARDY: Record<HechoJeopardy, readonly string[]> = {
  acierto: ["gana-4", "gana-1", "gana-3", "punta-1", "punta-2", "vivo-golpe-1", "vivo-charla-4", "copa-3", "punta-4"],
  fallo: ["vivo-cae-1", "vivo-cae-2", "vivo-cae-3", "trampa-2", "vivo-golpe-2", "vivo-golpe-4", "vivo-charla-2", "ultimo-7", "ultimo-6", "adelantado-1", "ultimo-1"],
  nadie: ["nadieDispara-1", "nadieDigno-1", "todosCaen-2", "todosCaen-1", "parejos-2"],
  final: ["gana-2", "gana-5", "navidad-2", "navidad-3"],
};
const DE = new Map(GRABADAS.map(g => [g.v, g]));

/** Una frase para ese hecho, sin repetir la anterior. Las pícaras, solo en ese tono. */
export function fraseJeopardy(hecho: HechoJeopardy, tono: "familiar" | "picaro", anterior?: string, azar: () => number = Math.random): Grabada {
  const todas = FRASES_JEOPARDY[hecho].map(v => DE.get(v)!).filter(g => tono === "picaro" || !g.p), quedan = todas.filter(g => g.v !== anterior);
  return quedan[Math.min(quedan.length - 1, Math.floor(azar() * quedan.length))]!;
}
