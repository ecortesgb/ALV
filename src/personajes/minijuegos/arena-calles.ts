// Las calles de los tres mapas: dos carriles, continuas y sin cajas encima. Puro: las usan el dibujo, el radar, la siembra y los autos.
import type { MapaId } from "../../content/arenaMapas";

export interface Calle { ancho: number; pts: readonly (readonly [number, number])[] }
/** El punto de calle más cercano. `d`: qué tan lejos; (dx, dz): hacia dónde corre ese tramo; `calle` y `tramo`: cuál es. */
export interface EnCalle { x: number; z: number; d: number; dx: number; dz: number; ancho: number; calle: number; tramo: number }

/** Cuadro de orillas redondas de medio lado `m` y curva de radio `r`, cerrado. */
function anillo(m: number, r: number): [number, number][] {
  const pts: [number, number][] = [], k = m - r;
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], q) => { for (let i = 0; i <= 6; i++) { const a = (q + i / 6) * (Math.PI / 2); pts.push([Math.round((sx! * k + Math.cos(a) * r) * 100) / 100, Math.round((sz! * k + Math.sin(a) * r) * 100) / 100]); } });
  return [...pts, pts[0]!];
}
const recta = (ancho: number, x0: number, z0: number, x1: number, z1: number): Calle => ({ ancho, pts: [[x0, z0], [x1, z1]] });
/** El puerto y México: las cuatro calles de siempre, alargadas hasta la carretera que da la vuelta. */
const CUADRICULA: readonly Calle[] = [{ ancho: 9, pts: anillo(160, 24) }, ...[-50, 50].flatMap(v => [recta(7.6, v, -160, v, 160), recta(7.6, -160, v, 160, v)])];
/** El valle: la carretera de siempre, otra más afuera y cuatro ramales que las unen. */
const VALLE: readonly Calle[] = [{ ancho: 10, pts: anillo(140, 40) }, { ancho: 10, pts: anillo(290, 60) }, recta(10, 20, 140, 20, 290), recta(10, 50, -140, 50, -290), recta(10, 140, 0, 290, 0), recta(10, -140, 10, -290, 10)];

export const callesDe = (mapa: MapaId) => (mapa === "valle" ? VALLE : CUADRICULA);
export function masCercana(calles: readonly Calle[], x: number, z: number): EnCalle {
  let mejor: EnCalle = { x: 0, z: 0, d: Infinity, dx: 1, dz: 0, ancho: 0, calle: 0, tramo: 0 };
  calles.forEach((c, calle) => {
    for (let tramo = 0; tramo < c.pts.length - 1; tramo++) {
      const [ax, az] = c.pts[tramo]!, [bx, bz] = c.pts[tramo + 1]!, vx = bx - ax, vz = bz - az, l = vx * vx + vz * vz; if (!l) continue;
      const k = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l)), px = ax + vx * k, pz = az + vz * k, d = Math.hypot(x - px, z - pz);
      if (d < mejor.d) mejor = { x: px, z: pz, d, dx: vx / Math.sqrt(l), dz: vz / Math.sqrt(l), ancho: c.ancho, calle, tramo };
    }
  });
  return mejor;
}
/** ¿Alguna parte de esa caja cae sobre una calle? */
export function sobreCalle(calles: readonly Calle[], c: { x: number; z: number; w: number; d: number }): boolean {
  const nx = Math.ceil(c.w), nz = Math.ceil(c.d);
  for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const p = masCercana(calles, c.x - c.w / 2 + (c.w * i) / nx, c.z - c.d / 2 + (c.d * k) / nz); if (p.d < p.ancho / 2) return true; }
  return false;
}
