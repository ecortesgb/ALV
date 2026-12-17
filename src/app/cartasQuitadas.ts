// «Revisar mazo» (Elías, 16 dic): este aparato recuerda las cartas que su anfitrión quitó, para todas las noches,
// hasta que toque «Restaurar todas». Solo vive en el navegador (sin base).
import { codificarSalieron, type YaSalieron } from "../engine/yaSalieron";

const CLAVE = "alv-cartas-quitadas";
/** Cuántas cartas de cada mazo deben quedar como mínimo. */
export const MIN_CARTAS = 5;

export function leerQuitadas(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? "[]") as unknown;
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  } catch { return new Set(); }
}

export function guardarQuitadas(ids: ReadonlySet<string>) {
  try { localStorage.setItem(CLAVE, JSON.stringify([...ids])); } catch { /* sin almacenamiento: no se recuerda */ }
}

/** Lo que va a la partida: solo los mazos de este juego, para que el arranque siga siendo chico. */
export function mascaraQuitadas(mazos: string[], ids: ReadonlySet<string> = leerQuitadas()): YaSalieron | undefined {
  return codificarSalieron([...ids].filter(id => mazos.some(m => id.startsWith(`${m}-`) && /^\d+$/.test(id.slice(m.length + 1)))));
}

/** Lo quitado sin las cartas de estos mazos (todas sus cartas, de cualquier nivel). No toca el conjunto original. */
export function sinMazos(quitadas: ReadonlySet<string>, mazos: string[]): Set<string> {
  return new Set([...quitadas].filter(id => !mazos.some(m => id.startsWith(`${m}-`) && /^\d+$/.test(id.slice(m.length + 1)))));
}

/** ¿Se puede quitar sin que su mazo quede con menos del mínimo? `pool`: las que pueden salir en esta partida. */
export function puedeQuitar(pool: { id: string; mazo: string }[], quitadas: ReadonlySet<string>, carta: { mazo: string }): boolean {
  return pool.filter(c => c.mazo === carta.mazo && !quitadas.has(c.id)).length > MIN_CARTAS;
}
