// Lo que pasa cuando ya no juegas o la partida se acaba: a quién ves, el relevo y la revancha. Reglas puras.
import type { Arena } from "./arena";

export const RELEVO = { espera: 20000 };
/** `plazo`: lo que se espera a que contesten; `minimo`: que se alcance a ver quién ganó. */
export const REVANCHA = { plazo: 20000, minimo: 4000 };
export const esCpu = (quien: string) => quien.startsWith("cpu");

/** En equipo, solo los tuyos mientras viva alguno; sin equipos o sin nadie tuyo en pie, cualquiera. */
export function aQuienVer<T extends { vivo: boolean }>(jugadores: readonly T[], aliado: (j: T) => boolean): T[] {
  const vivos = jugadores.filter(j => j.vivo), suyos = vivos.filter(aliado);
  return suyos.length ? suyos : vivos;
}

// ---------- Relevo ----------
// Los cuerpos no cambian de id (figuras, poderes y equipo siguen igual): cambia quién maneja cada uno.
/** cuerpo -> quién lo maneja, solo de los cambiados. */
export type Conduce = Map<string, string>;
export const conductor = (r: Conduce, cuerpo: string) => r.get(cuerpo) ?? cuerpo;
export function cuerpoDe(r: Conduce, quien: string) {
  for (const [c, q] of r) if (q === quien) return c;
  return quien;
}
export interface Puesto { id: string; equipo: unknown; vivo: boolean; noq: boolean; enNave: boolean; enAire: boolean }
/** ¿Puede quien maneja `mio` pasarse a `otro`? `hasta`: cuándo se le acaba la espera del último cambio. */
export function puedeRelevar(p: { relevo: string; fase: string; t: number }, mio: Puesto, otro: Puesto, otroConduce: string, hasta = 0): boolean {
  if (p.relevo !== "si" || p.fase !== "juego" || mio.id === otro.id || mio.equipo !== otro.equipo) return false;
  if (!esCpu(otroConduce) || !otro.vivo || otro.noq || otro.enNave) return false;
  // Muerto entra de inmediato; en vida no sirve para zafarse de un noqueo ni de una caída.
  return !mio.vivo || (!mio.noq && !mio.enAire && p.t >= hasta);
}
export function relevar(e: Arena, r: Conduce, esperas: Map<string, number>, quien: string, destino: string): boolean {
  const mio = e.jugadores.find(j => j.id === cuerpoDe(r, quien)), otro = e.jugadores.find(j => j.id === destino);
  if (!mio || !otro || esCpu(quien)) return false;
  const puesto = (j: typeof mio): Puesto => ({ id: j.id, equipo: j.equipo, vivo: j.vivo, noq: j.noq, enNave: j.cae === 1, enAire: !!j.cae });
  if (!puedeRelevar({ relevo: e.reglas.relevo, fase: e.fase, t: e.t }, puesto(mio), puesto(otro), conductor(r, otro.id), esperas.get(quien))) return false;
  const cpu = conductor(r, otro.id);
  for (const [cuerpo, q] of [[otro.id, quien], [mio.id, cpu]] as const) if (cuerpo === q) r.delete(cuerpo); else r.set(cuerpo, q);
  // Los dos quedan con el CPU hasta que llegue tu mando: así tus contadores no cuentan como toques nuevos.
  for (const j of [mio, otro]) { j.cpu = true; j.mente = null; }
  esperas.set(quien, e.t + RELEVO.espera);
  return true;
}

// ---------- Revancha ----------
/**
 * Qué toca al acabar. `personas`: las que siguen conectadas (quien salió ya no cuenta); `jefes`: quienes llevan la
 * partida; sin ellos no hay otra. `pasado`: ms desde que terminó.
 */
export function revancha(personas: readonly string[], si: ReadonlySet<string>, jefes: readonly string[], pasado: number): "espera" | "empieza" | "cierra" {
  if (!personas.length) return "cierra";
  const todos = personas.every(p => si.has(p));
  if (pasado < REVANCHA.minimo || (!todos && pasado < REVANCHA.plazo)) return "espera";
  return jefes.every(j => si.has(j)) && personas.some(p => si.has(p)) ? "empieza" : "cierra";
}
