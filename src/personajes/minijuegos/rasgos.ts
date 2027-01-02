// Qué hace cada personaje con su poder cuando se pelea (Elías, 24 dic 2026: «lanzar rayos, saltar más alto, o la
// característica que tenga cada personaje»). Sale de los efectos que ya trae su ficha; sin DOM ni 3D.
import type { Estilo, Rasgo } from "./cuarto";

export const NOMBRE_RASGO: Record<Rasgo, string> = { rayo: "Rayo", jala: "Jalón", hielo: "Hielo", salto: "Supersalto", onda: "Onda", trueno: "Aplauso de trueno", portal: "Portal", grito: "Graznido", velocidad: "Velocidad",
  chico: "Encogerse", gigante: "Gigante", llamas: "En llamas", giro: "Torbellino" };
/** Poderes que se reconocen por su nombre antes que por su efecto. */
const DE_ID: Record<string, Rasgo> = { volar: "salto", levitar: "salto", encoger: "chico", gigante: "gigante", llamas: "llamas", encender: "llamas", giro: "giro", aplauso: "trueno", portal: "portal", graznido: "grito", iman: "jala", falda: "salto", brinco: "salto" };
const DE_EFECTO: Record<string, Rasgo> = {
  rayo: "rayo", electrico: "rayo", fuego: "rayo", disparo: "rayo", hielo: "hielo", telarana: "jala", hechizo: "rayo", hormigas: "rayo",
  volar: "salto", velocidad: "velocidad", invisible: "velocidad", encoger: "velocidad", puf: "velocidad",
  onda: "onda", golpe: "onda", escudo: "onda", campo: "onda", estirar: "onda",
};
export interface PoderFicha { id: string; nombre?: string; efectos?: readonly { tipo?: string }[] }

/** Un rasgo por poder (hasta dos). Sin poderes: los grandes hacen temblar el piso y los demás saltan más alto. */
export function rasgosDe(poderes: readonly PoderFicha[] | undefined, grande: boolean): Rasgo[] {
  const l = (poderes ?? []).slice(0, 2).map((p): Rasgo => {
    if (Object.hasOwn(DE_ID, p.id)) return DE_ID[p.id]!;
    for (const e of p.efectos ?? []) { const r = e.tipo && Object.hasOwn(DE_EFECTO, e.tipo) ? DE_EFECTO[e.tipo] : undefined; if (r) return r; }
    return grande ? "onda" : "rayo";
  });
  return l.length ? l : [grande ? "onda" : "salto"];
}

/** Los que brincan dando una vuelta en el aire. */
const PIRUETA = new Set(["spider-man", "spider-man-maguire", "spider-man-maguire-rota", "spider-man-maguire-sin-mascara", "spider-man-holland", "spider-man-holland-rojo-azul-rostro", "spider-man-holland-clasico", "spider-man-holland-clasico-rostro", "spider-man-holland-golpeado-mascara", "spider-man-holland-golpeado-lentes", "spider-man-holland-arana", "spider-man-holland-arana-rostro", "spider-man-holland-rojo-negro", "spider-man-holland-rojo-negro-lentes", "spider-man-holland-golpeado", "spider-man-cientifico", "spider-man-cientifico-mascara", "spider-man-cientifico-traje", "spider-man-negro", "superior-spider-man", "spider-gwen", "spider-woman", "miles-morales", "deadpool", "black-widow", "daredevil", "elektra",
  "gata-negra", "gambito", "gambito-pelicula", "gambito-pelicula-cargado", "psylocke", "black-panther", "robin", "robin-dimensions", "batgirl", "harley-quinn", "yoda", "darth-maul", "sonic", "taskmaster", "moon-knight"]);
/** Estos sí son de saltar, aunque sean enormes. */
const GIGANTE_SALTA = new Set(["hulk", "hulk-rojo", "bestia"]);
/** Cómo salta y esquiva cada quien (Elías, 26 dic 2026). Es solo cómo se ve en los juegos de reflejos: el tiempo es igual para todos. */
export function estiloDe(id: string, poderes: readonly PoderFicha[] | undefined, grande: boolean): Estilo {
  if (id === "profesor-x") return "silla";
  if (id === "modok") return "vuelo";
  if ((poderes ?? []).some(p => p.id === "volar" || p.id === "levitar" || p.id === "falda")) return "vuelo"; // Daisy cae despacio, aleteando
  if (PIRUETA.has(id)) return "pirueta";
  return grande && !GIGANTE_SALTA.has(id) ? "atras" : "salto";
}
