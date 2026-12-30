// Los transeúntes de la Arena: por dónde caminan y qué hacen a cada hora. Puro: sale de la semilla y la hora, así todos ven lo mismo sin mandar datos.
import { azarDe } from "./arena";
import { cajasEn, LUGARES, MAPA, MEDIO } from "./arena-mapa";
import { rioX } from "./arena-mapa-valle";

export const CUANTOS = 30;
export interface Ruta { x0: number; z0: number; x1: number; z1: number; l: number }
/** ¿Cabe una persona parada ahí? Sin paredes, muebles, lomas altas ni río. */
export const libre = (x: number, z: number) => Math.abs(x) < MEDIO - 3 && Math.abs(z) < MEDIO - 3 && !(MAPA === "valle" && Math.abs(x - rioX(z)) < 6)
  && !cajasEn(x, z).some(c => c.y < 2 && c.y + c.h > 0.6 && Math.abs(x - c.x) < c.w / 2 + 0.7 && Math.abs(z - c.z) < c.d / 2 + 0.7);
const tramoLibre = (r: Ruta) => { for (let d = 0; d <= r.l + 0.2; d += 0.2) if (!libre(r.x0 + (r.x1 - r.x0) * d / r.l, r.z0 + (r.z1 - r.z0) * d / r.l)) return false; return true; };

/** Una ruta despejada cerca de cada lugar con nombre, por turnos, hasta juntar las de todos. */
export function rutasDe(semilla: number): Ruta[] {
  const azar = azarDe(semilla), l: Ruta[] = [];
  for (let i = 0; l.length < CUANTOS && i < CUANTOS * 60; i++) {
    const sitio = LUGARES[l.length % LUGARES.length]!, x0 = sitio.x + (azar() - 0.5) * 44, z0 = sitio.z + (azar() - 0.5) * 44, largo = 8 + azar() * 16, a = Math.floor(azar() * 4) * Math.PI / 2; // derecho, como banqueta
    const r = { x0, z0, x1: x0 + Math.sin(a) * largo, z1: z0 + Math.cos(a) * largo, l: largo };
    if (tramoLibre(r)) l.push(r);
  }
  return l;
}

export interface Anda { x: number; z: number; yaw: number; pose: "camina" | "platica" | "saluda" | "quieto" }
const VEL = 1.5, PARA = 5;
/** Dónde va la persona `n` de la ruta `r` a los `t` segundos: va, se detiene, regresa. Uno de cada cinco se queda a platicar con su pareja. */
export function dondeAnda(rutas: readonly Ruta[], n: number, t: number): Anda {
  const charla = n % 10 < 2, r = rutas[charla ? n - (n % 10) : n]!, rumbo = Math.atan2(r.x1 - r.x0, r.z1 - r.z0);
  if (charla) { const d = n % 10 ? 1.7 : 0; return { x: r.x0 + Math.sin(rumbo) * d, z: r.z0 + Math.cos(rumbo) * d, yaw: rumbo + (d ? Math.PI : 0), pose: Math.floor(t / 3 + n) % 2 ? "platica" : "quieto" }; }
  const viaje = r.l / VEL, d = (t + n * 7.7) % (2 * (viaje + PARA)), ida = d < viaje + PARA, s = ida ? d : d - viaje - PARA, anda = s < viaje, k = (anda ? s / viaje : 1) * (ida ? 1 : -1) + (ida ? 0 : 1);
  return { x: r.x0 + (r.x1 - r.x0) * k, z: r.z0 + (r.z1 - r.z0) * k, yaw: rumbo + (ida ? 0 : Math.PI), pose: anda ? "camina" : n % 3 === 0 ? "saluda" : "quieto" };
}
