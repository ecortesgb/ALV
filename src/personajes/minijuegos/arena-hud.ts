/** Medios corazones llenos (0 a `corazones * 2`). Con algo de vida siempre queda al menos medio. */
export function medios(valor: number, tope: number, corazones = 10): number {
  return valor > 0 && tope > 0 ? Math.min(corazones * 2, Math.ceil((valor / tope) * corazones * 2)) : 0;
}
/** Placas que quedan puestas de una tira (aguante, impulso, tanque). */
export function placas(k: number, total = 10): number {
  return Math.max(0, Math.min(total, Math.ceil(k * total - 1e-6)));
}
