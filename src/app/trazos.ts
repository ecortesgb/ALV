// La hoja de «Dibújalo navideño»: los trazos viven en memoria y viajan por difusión del aparato de quien dibuja a la TV y a
// los demás. Son solo un aviso visual: nunca deciden puntos. Lo que llega de otro aparato se revisa antes de pintarlo.
export const TINTAS = ["#15182b", "#e2364a", "#1fa35c", "#2f7fd6", "#f4a11d", "#8a5a2b", "#ffffff"] as const;
export const GROSORES = [7, 26] as const;
/** Coordenadas de 0 a 1000 (la hoja mide 1000 × 625). `t`: tinta. `g`: grosor. */
export interface Trazo { i: number; t: number; g: number; p: number[] }
export const ALTO_HOJA = 625;
const MAX_TRAZOS = 400, MAX_PUNTOS = 1200;

const entero = (x: unknown, max: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max;
/** Un pedazo de trazo que llega de fuera, o null si no tiene la forma correcta. */
export function leerTrazo(d: unknown): Trazo | null {
  if (!d || typeof d !== "object") return null;
  const { i, t, g, p } = d as Record<string, unknown>;
  if (!entero(i, 1e6) || !entero(t, TINTAS.length - 1) || !entero(g, GROSORES.length - 1) || !Array.isArray(p) || p.length < 2 || p.length > 400 || p.length % 2) return null;
  return p.every((n, k) => entero(n, k % 2 ? ALTO_HOJA : 1000)) ? { i: i as number, t: t as number, g: g as number, p: p as number[] } : null;
}
/** Suma un pedazo a la hoja: si el trazo ya existe, lo alarga. */
export function sumarTrazo(hoja: readonly Trazo[], x: Trazo): Trazo[] {
  const k = hoja.findIndex(h => h.i === x.i);
  if (k < 0) return hoja.length >= MAX_TRAZOS ? [...hoja] : [...hoja, { ...x, p: [...x.p] }];
  const ya = hoja[k]!; if (ya.p.length >= MAX_PUNTOS * 2) return [...hoja];
  return hoja.map((h, j) => (j === k ? { ...h, p: [...h.p, ...x.p] } : h));
}
/** Parte la hoja completa en pedazos que caben en un mensaje (para quien llega tarde). */
export const enPedazos = (hoja: readonly Trazo[]): Trazo[] => hoja.flatMap(h => { const l: Trazo[] = []; for (let k = 0; k < h.p.length; k += 400) l.push({ ...h, p: h.p.slice(k, k + 400) }); return l; });
