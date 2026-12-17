// Calificar cartas (Elías, 16 dic): el anfitrión toca 👍 o 👎 en una carta de la mesa y este aparato lo recuerda; luego, en
// «Revisar mazo», se ven las 👎 y se quitan de una vez. Solo vive en el navegador (sin base).
import { CONTENIDO } from "../content";
import { puedeQuitar } from "./cartasQuitadas";

export type Voto = "mas" | "menos";
const CLAVE = "alv-cartas-calificadas";
const CONOCIDAS = new Set(CONTENIDO.cartas.map(c => c.id));

/** ¿Es una carta del contenido? (los dados o las palabras sorteadas no se califican). */
export const esCalificable = (id: string | undefined): id is string => !!id && CONOCIDAS.has(id);

export function leerCalificadas(): Map<string, Voto> {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as unknown;
    const m = new Map<string, Voto>();
    if (v && typeof v === "object") for (const [id, x] of Object.entries(v)) if ((x === "mas" || x === "menos") && CONOCIDAS.has(id)) m.set(id, x);
    return m;
  } catch { return new Map(); }
}

function guardar(m: ReadonlyMap<string, Voto>) {
  try { localStorage.setItem(CLAVE, JSON.stringify(Object.fromEntries(m))); } catch { /* sin almacenamiento: no se recuerda */ }
}

/** Marca la carta con ese voto; tocar el mismo voto otra vez lo quita. Devuelve lo que quedó guardado. */
export function calificar(id: string, voto: Voto, actuales: ReadonlyMap<string, Voto> = leerCalificadas()): Map<string, Voto> {
  const m = new Map(actuales);
  if (m.get(id) === voto) m.delete(id); else m.set(id, voto);
  guardar(m);
  return m;
}

/** Suma a lo ya quitado las cartas 👎, sin dejar ningún mazo con menos del mínimo. */
export function quitarMalas(cartas: { id: string; mazo: string }[], quitadas: ReadonlySet<string>, calificadas: ReadonlyMap<string, Voto>): Set<string> {
  const q = new Set(quitadas);
  for (const c of cartas) if (calificadas.get(c.id) === "menos" && !q.has(c.id) && puedeQuitar(cartas, q, c)) q.add(c.id);
  return q;
}
