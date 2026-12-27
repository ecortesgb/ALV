// Reglas de «Juego rápido»: cuántos faltan y quién los puede llevar.
import { JUEGOS } from "../../content/catalogo";
import type { Tarjeta } from "../mando/catalogoMando";

export type Quien = "cpu" | "yo" | "celulares";
type T = Pick<Tarjeta, "p" | "min" | "max" | "pares">;
/** Lo que se actúa, se dice en voz alta o se hace con cosas de la casa pide gente presente: el CPU no puede. Se revisa «tipo:id». */
const EN_PERSONA = new Set(JUEGOS.filter(j => ["fisico", "competencia", "conteo"].includes(j.motor ?? "")).map(j => `juego:${j.id}`));
export const itemConCpu = (x: string) => !x.startsWith("reto:") && !EN_PERSONA.has(x);
export const conCpu = (t: T) => (t.p.modo === "torneo" ? t.p.lista! : [`${t.p.tipo}:${t.p.id}`]).every(itemConCpu);
/** Cuántos pueden acompañar: de dónde a dónde y de cuánto en cuánto. */
export function rango(t: T) {
  const paso = t.pares ? 2 : 1; let min = Math.max(1, t.min - 1), max = Math.min(13, t.max - 1);
  if (t.pares) { if (min % 2 === 0) min++; if (max % 2 === 0) max--; }
  return { min, max: Math.max(min, max), paso };
}
export const deInicio = (t: T) => { const r = rango(t), n = Math.min(r.max, Math.max(r.min, 3)); return t.pares && n % 2 === 0 ? n - 1 : n; };

/** Cuántos deben quedar para jugar esto completando con el CPU, o null si no hace falta (ya alcanzan) o el CPU no puede. */
export function conRivales(t: T, n: number, modo?: string | null): number | null {
  if (!conCpu(t)) return null;
  const bandos = (modo === "parejas" || modo === "equipos") && t.p.tipo === "juego" && !(t.pares && n <= 2), par = t.pares || (modo === "parejas" && bandos);
  const min = Math.max(2, t.min, bandos ? 4 : 0);
  if (n >= min && !(par && n % 2)) return null;
  const tot = n >= min ? n + 1 : Math.max(min, par || t.max < 4 ? min : 4), r = par && tot % 2 ? tot + 1 : tot;
  return r <= t.max ? r : null;
}
