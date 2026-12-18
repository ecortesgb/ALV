// Calificar cartas (Elías, 16 dic; desde cada celular, 18 dic): 👍/👎 a la carta de la mesa. Este aparato lo recuerda y, en línea,
// también va a la nube (`servicios/votosCarta.ts`). En «Revisar mazo» se ven y se quitan las malas de una vez.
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

/** Una carta es mala si tiene más 👎 que 👍 (totales de todas las cuentas). */
export const esMala = (t: { mas: number; menos: number }): boolean => t.menos > t.mas;

/** Ids malos de las 👎 locales (sin nube). */
export const malasLocales = (calificadas: ReadonlyMap<string, Voto>): Set<string> =>
  new Set([...calificadas].filter(([, v]) => v === "menos").map(([id]) => id));

/** Ids malos según los totales de la nube. */
export const malasDeTotales = (totales: ReadonlyMap<string, { mas: number; menos: number }>): Set<string> =>
  new Set([...totales].filter(([, t]) => esMala(t)).map(([id]) => id));

/** Suma a lo ya quitado las cartas malas, sin dejar ningún mazo con menos del mínimo. */
export function quitarMalas(cartas: { id: string; mazo: string }[], quitadas: ReadonlySet<string>, malas: ReadonlySet<string>): Set<string> {
  const q = new Set(quitadas);
  for (const c of cartas) if (malas.has(c.id) && !q.has(c.id) && puedeQuitar(cartas, q, c)) q.add(c.id);
  return q;
}

const CLAVE_SUBIDAS = "alv-cartas-calificadas-subidas";

/** Calificaciones locales que aún no se han subido a la nube (solo la primera vez): mas = 1, menos = -1. */
export function pendientesDeSubir(local: ReadonlyMap<string, Voto>): { carta: string; voto: 1 | -1 }[] {
  try { if (localStorage.getItem(CLAVE_SUBIDAS)) return []; } catch { return []; }
  return [...local].map(([carta, v]) => ({ carta, voto: v === "mas" ? 1 as const : -1 as const }));
}

/** Anota que lo local ya se subió (no se vuelve a subir). */
export function marcarSubidas(): void {
  try { localStorage.setItem(CLAVE_SUBIDAS, "1"); } catch { /* sin almacenamiento: se intentará otra vez */ }
}
