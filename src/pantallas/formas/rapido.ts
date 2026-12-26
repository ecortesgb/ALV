// Reglas de «Juego rápido»: cuántos faltan y quién los puede llevar.
import { JUEGOS_FISICO } from "../../content/configurar";
import type { Tarjeta } from "../mando/catalogoMando";

export type Quien = "cpu" | "yo" | "celulares";
type T = Pick<Tarjeta, "p" | "min" | "max" | "pares">;
/** Lo que se hace con el cuerpo o con cosas de la casa no lo puede jugar el CPU. */
export const conCpu = (t: T) => t.p.tipo !== "reto" && !(t.p.tipo === "juego" && JUEGOS_FISICO.includes(t.p.id));
/** Cuántos pueden acompañar: de dónde a dónde y de cuánto en cuánto. */
export function rango(t: T) {
  const paso = t.pares ? 2 : 1; let min = Math.max(1, t.min - 1), max = Math.min(13, t.max - 1);
  if (t.pares) { if (min % 2 === 0) min++; if (max % 2 === 0) max--; }
  return { min, max: Math.max(min, max), paso };
}
export const deInicio = (t: T) => { const r = rango(t), n = Math.min(r.max, Math.max(r.min, 3)); return t.pares && n % 2 === 0 ? n - 1 : n; };
