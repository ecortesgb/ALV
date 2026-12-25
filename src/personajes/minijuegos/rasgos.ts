// Qué hace cada personaje con su poder cuando se pelea (Elías, 24 dic 2026: «lanzar rayos, saltar más alto, o la
// característica que tenga cada personaje»). Sale de los efectos que ya trae su ficha; sin DOM ni 3D.
import type { Rasgo } from "./cuarto";

export const NOMBRE_RASGO: Record<Rasgo, string> = { rayo: "Rayo", salto: "Supersalto", onda: "Onda", velocidad: "Velocidad" };
const DE_EFECTO: Record<string, Rasgo> = {
  rayo: "rayo", electrico: "rayo", fuego: "rayo", disparo: "rayo", hielo: "rayo", telarana: "rayo", hechizo: "rayo", hormigas: "rayo",
  volar: "salto", velocidad: "velocidad", invisible: "velocidad", encoger: "velocidad", puf: "velocidad",
  onda: "onda", golpe: "onda", escudo: "onda", campo: "onda", estirar: "onda",
};
export interface PoderFicha { id: string; nombre?: string; efectos?: readonly { tipo?: string }[] }

/** Un rasgo por poder (hasta dos). Sin poderes: los grandes hacen temblar el piso y los demás saltan más alto. */
export function rasgosDe(poderes: readonly PoderFicha[] | undefined, grande: boolean): Rasgo[] {
  const l = (poderes ?? []).slice(0, 2).map((p): Rasgo => {
    if (p.id === "volar" || p.id === "levitar") return "salto";
    for (const e of p.efectos ?? []) { const r = e.tipo && Object.hasOwn(DE_EFECTO, e.tipo) ? DE_EFECTO[e.tipo] : undefined; if (r) return r; }
    return grande ? "onda" : "rayo";
  });
  return l.length ? l : [grande ? "onda" : "salto"];
}
