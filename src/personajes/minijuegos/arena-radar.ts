// Radar de la Arena: a quién se ve en el mapa, a quién se le oyen los pasos, las marcas del equipo y los nombres sin encimarse. Puro, sin DOM.
import { escondido } from "./arena-mapa";

export const RADAR = { cerca: 25, tiro: 60, dura: 2000, pasos: 18, agachado: 6, anda: 1, marcas: 3 };

/** Lo que hace falta saber de alguien (sale de la vista). `invisible` incluye humo y quien se quedó quieto sin verse. */
export interface Visto { x: number; y: number; z: number; vx: number; vz: number; al: number; ta: number; ca: number; vivo: boolean; piso: boolean; vo?: unknown; invisible: boolean }
export interface Disparo { x: number; z: number; t: number }

// La misma talla con la que la CPU decide que alguien va agachado.
const agachado = (j: Visto) => j.al < 2.2 * j.ta;
const anda = (j: Visto) => Math.hypot(j.vx, j.vz) > RADAR.anda;

/** Dónde pintar a un rival, o nulo. `fuerza` baja mientras se borra el punto de un disparo. */
export function enRadar(yo: { x: number; z: number }, j: Visto, disparo: Disparo | undefined, t: number): { x: number; z: number; fuerza: number } | null {
  if (!j.vivo || j.ca || j.invisible || (agachado(j) && escondido(j))) return null;
  if (!agachado(j) && anda(j) && Math.hypot(j.x - yo.x, j.z - yo.z) < RADAR.cerca) return { x: j.x, z: j.z, fuerza: 1 };
  if (disparo && t - disparo.t < RADAR.dura && Math.hypot(disparo.x - yo.x, disparo.z - yo.z) < RADAR.tiro) return { x: disparo.x, z: disparo.z, fuerza: 1 - Math.max(0, t - disparo.t) / RADAR.dura };
  return null;
}

/** Qué tan fuerte (0 a 1) se le oyen los pasos; 0, no se oye. Invisible sí suena: se esconde de la vista, no del oído. */
export function oyePaso(yo: { x: number; y: number; z: number }, j: Visto): number {
  if (!j.vivo || j.ca || !j.piso || j.vo || !anda(j)) return 0;
  const tope = agachado(j) ? RADAR.agachado : RADAR.pasos, d = Math.hypot(j.x - yo.x, j.y - yo.y, j.z - yo.z);
  return d < tope ? 1 - d / tope : 0;
}

/** Hacia dónde queda en la pantalla: 0 al frente, positivo a la derecha (radianes, -PI a PI). El rumbo 0 mira a +z y la derecha es -x. */
export function haciaDonde(yo: { x: number; z: number }, yaw: number, o: { x: number; z: number }): number {
  const a = yaw - Math.atan2(o.x - yo.x, o.z - yo.z);
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export type Punto = [number, number];
/** Marcas y punto de reunión de un equipo. */
export interface Marcas { m: Punto[]; r: Punto | null }
export const sinMarcas = (): Marcas => ({ m: [], r: null });

const punto = (x: unknown, z: unknown, medio: number): Punto | null => (typeof x === "number" && typeof z === "number" && Math.abs(x) <= medio && Math.abs(z) <= medio ? [Math.round(x * 10) / 10, Math.round(z * 10) / 10] : null);

/** Lo que pide un jugador. Con la cuarta marca se va la más vieja. «borra» quita lo que esté a menos de `radio`. */
export function pideMarca(a: Marcas, d: Record<string, unknown>, medio: number): Marcas {
  if (d.op === "limpia") return sinMarcas();
  const p = punto(d.x, d.z, medio); if (!p) return a;
  if (d.op === "marca") return { ...a, m: [...a.m, p].slice(-RADAR.marcas) };
  if (d.op === "reunion") return { ...a, r: p };
  if (d.op !== "borra") return a;
  const radio = typeof d.radio === "number" && d.radio > 0 ? d.radio : 0, lejos = (q: Punto) => Math.hypot(q[0] - p[0], q[1] - p[1]) > radio;
  return { m: a.m.filter(lejos), r: a.r && lejos(a.r) ? a.r : null };
}

/** Lo que manda quien lleva la partida: lo que llega de otro aparato no es confiable. */
export function leeMarcas(d: Record<string, unknown>, medio: number): Marcas {
  const uno = (v: unknown) => (Array.isArray(v) ? punto(v[0], v[1], medio) : null);
  return { m: (Array.isArray(d.m) ? d.m : []).slice(0, RADAR.marcas).map(uno).filter(p => p !== null), r: uno(d.r) };
}

export interface Letrero { x: number; y: number; w: number; h: number }
const encima = (a: Letrero, b: Letrero) => Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) * Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));

/** Mueve cada nombre (centro x, y) lo menos posible para que no se encime con otro ni con `evita`. Van en orden: el primero manda. */
export function acomodaNombres(nombres: readonly Letrero[], evita: readonly Letrero[] = []): Letrero[] {
  const puestos = [...evita];
  return nombres.map(n => {
    let mejor = n, menos = Infinity;
    for (const [dx, dy] of [[0, 0], [0, -1], [0, 1], [0, -2], [0, 2], [0.6, 0], [-0.6, 0], [0.6, -1], [-0.6, 1], [0, -3], [0, 3]] as const) {
      const p = { ...n, x: n.x + dx * n.w, y: n.y + dy * n.h * 1.05 }, s = puestos.reduce((t, o) => t + encima(p, o), 0);
      if (s < menos) { mejor = p; menos = s; }
      if (!s) break;
    }
    puestos.push(mejor); return mejor;
  });
}
