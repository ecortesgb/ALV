// Nivel y aro de cada jugador para TODOS los medallones de la partida (burbujas, marcadores, votos, resultados, TV).
// La sala (celular o TV) publica cómo saber el nivel de cada quien; las burbujas lo leen sin pasarlo juego por juego.
// Sin sala publicada, cada quien sale con el aro blanco y sin medalla (Elías, 22 dic: «todos deben traer los aros nuevos»).
import { useEffect, useSyncExternalStore } from "react";
import type { Saga } from "../../app/medallon";

export type NivelDe = (id: string) => { nivel: number | null; aro: Saga | null };

const SIN: NivelDe = () => ({ nivel: null, aro: null });
let actual: NivelDe = SIN;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach(f => f());

/** Publica cómo saber el nivel de cada quien; devuelve con qué quitarlo (solo quita si sigue siendo el suyo). */
export function publicarNiveles(fn: NivelDe): () => void {
  actual = fn; avisar();
  return () => { if (actual === fn) { actual = SIN; avisar(); } };
}

export const leerNivelDe = (): NivelDe => actual;

/** Para la sala: publica mientras está montada. `fn` debe ser estable (useMemo). */
export function usePublicarNiveles(fn: NivelDe) {
  useEffect(() => publicarNiveles(fn), [fn]);
}

/** Para los medallones: el nivel de cada quien según la sala abierta. */
export function useNivelDe(): NivelDe {
  return useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f); }, leerNivelDe);
}
