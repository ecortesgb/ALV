// Don ALVur como anfitrión del Jeopardy navideño (Elías, 24 dic 2026): lo que suelta cuando aciertan, cuando fallan y cuando
// nadie supo. Son frases ya grabadas (narradorVoz.ts) que caen bien ahí; ninguna lleva nombres.
import { GRABADAS, type Grabada } from "./narradorVoz";

export type HechoJeopardy = "acierto" | "fallo" | "nadie" | "final" | "empate" | "punta" | "remontada" | "parejos" | "relleno";
export const FRASES_JEOPARDY: Record<HechoJeopardy, readonly string[]> = {
  acierto: ["gana-4", "vivo-golpe-1", "vivo-golpe-3", "vivo-charla-4", "vivo-charla-1", "copa-3", "punta-4"],
  fallo: ["vivo-cae-1", "vivo-cae-2", "vivo-cae-3", "trampa-2", "vivo-golpe-2", "vivo-golpe-4", "vivo-charla-2", "ultimo-7", "ultimo-6", "adelantado-1", "ultimo-1"],
  nadie: ["nadieDispara-1", "nadieDigno-1", "todosCaen-2", "todosCaen-1", "parejos-2"],
  empate: ["empate-1", "empate-2"],
  // Cómo va el marcador, después de unos puntos.
  punta: ["punta-1", "punta-2", "punta-3"],
  remontada: ["remontada-1", "remontada-2", "remontada-3", "navidad-1"],
  parejos: ["parejos-1", "parejos-2"],
  // Plática mientras lo piensan.
  relleno: ["vivo-dato-1", "vivo-dato-2", "vivo-dato-3", "vivo-dato-4", "vivo-canto-3", "vivo-charla-1", "vivo-charla-2", "vivo-charla-3", "vivo-charla-4"],
  final: ["gana-2", "gana-5", "navidad-2", "navidad-3"],
};
const DE = new Map(GRABADAS.map(g => [g.v, g]));

/** Qué comentar del marcador después de unos puntos: cambió el líder, van iguales o alguien se despegó. */
export function comoVan(antes: Record<string, number>, ahora: Record<string, number>): "remontada" | "parejos" | "punta" | null {
  const ids = Object.keys(ahora), top = (p: Record<string, number>) => { const m = Math.max(0, ...ids.map(i => p[i] ?? 0)); return m ? ids.filter(i => (p[i] ?? 0) === m) : []; };
  const a = top(antes), b = top(ahora);
  if (ids.length < 2 || !a.length || !b.length) return null;
  if (b.length > 1) return "parejos";
  return a.includes(b[0]!) ? "punta" : "remontada";
}

/** Una frase para ese hecho, sin repetir la anterior. Las pícaras, solo en ese tono. */
export function fraseJeopardy(hecho: HechoJeopardy, tono: "familiar" | "picaro", anterior?: string, azar: () => number = Math.random): Grabada {
  const todas = FRASES_JEOPARDY[hecho].map(v => DE.get(v)!).filter(g => tono === "picaro" || !g.p), quedan = todas.filter(g => g.v !== anterior);
  return quedan[Math.min(quedan.length - 1, Math.floor(azar() * quedan.length))]!;
}
