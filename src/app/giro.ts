// Girar al personaje que se ve con la palanca derecha del mando (Elías, 26 dic 2026). Cada escena avisa si es suyo.
type Oyente = (jugador: string | null, cuanto: number) => boolean;
const oyentes = new Set<Oyente>();
export const alPedirGiro = (f: Oyente) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
const a = (jugador: string | null, cuanto: number) => { let si = false; oyentes.forEach(f => { if (f(jugador, cuanto)) si = true; }); return si; };

/** Las flechas animan a tu personaje cuando en la pantalla no hay nada que elegir: abren su círculo ya en esa flecha. */
type Anima = (flecha: "arr" | "aba" | "izq" | "der") => boolean;
const animan = new Set<Anima>();
export const alAnimar = (f: Anima) => { animan.add(f); return () => { animan.delete(f); }; };
export const pedirAnimar: Anima = flecha => [...animan].some(f => f(flecha));

const PASOS = 6;
/** Gira a `jugador`; si no se ve y `cualquiera`, a quien esté en la pantalla. El celular repite cada 170 ms: se reparte
 *  en pasos chicos para que no brinque. Devuelve si había a quién girar. */
export function pedirGiro(jugador: string | null, cuanto: number, cualquiera = true): boolean {
  const paso = cuanto / PASOS, quien = jugador !== null && a(jugador, paso) ? jugador : null;
  if (quien === null && !(cualquiera && a(null, paso))) return false;
  for (let i = 1; i < PASOS; i++) setTimeout(() => a(quien, paso), i * 28);
  return true;
}
