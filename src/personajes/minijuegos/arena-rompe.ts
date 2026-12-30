// Lo que se rompe en la Arena: árboles, arbustos, faroles, letreros, bancas, puestos, bardas, cajas y carretas. Puro, sin DOM ni 3D.
// Lo llaman los choques de autos, las explosiones, los golpes y los sables. Edificios, escaleras y pisos no se rompen.
import { ADORNOS, CAJAS, MAPA, romper, sinEsconder, type Caja } from "./arena-mapa";
import type { Arena } from "./arena";

export type Clase = "arbol" | "arbusto" | "farol" | "letrero" | "banca" | "puesto" | "paca" | "carreta" | "barda" | "caja";
/** Aguante de cada cosa; lo frágil es lo único que rompen los disparos comunes. */
export const COSAS: Readonly<Record<Clase, { vida: number; fragil?: true }>> = {
  arbusto: { vida: 10, fragil: true }, farol: { vida: 30, fragil: true }, banca: { vida: 50, fragil: true }, caja: { vida: 60, fragil: true },
  letrero: { vida: 60, fragil: true }, paca: { vida: 80 }, puesto: { vida: 90 }, carreta: { vida: 120 }, barda: { vida: 160 }, arbol: { vida: 200 },
};
/** Probabilidad de que suelte algo al romperse. */
export const SUELTA: Partial<Record<Clase, number>> = { caja: 0.5, puesto: 0.5, carreta: 0.35, paca: 0.2 };
const cerca = (a: number, b: number) => Math.abs(a - b) < 0.05;
/** Color del barandal de los puentes del valle: es parte del puente. */
const BARANDAL = 21;

/** Qué es la caja `c`, por su forma; null: no se rompe. Los autos son del chat de autos. */
export function claseDe(c: Caja): Clase | null {
  if (c.tipo === "arbol" || c.tipo === "caja") return c.tipo;
  const largo = Math.max(c.w, c.d), ancho = Math.min(c.w, c.d);
  // Bardas y barreras: largas, delgadas y bajas, paradas en el suelo.
  if (c.tipo === "bloque") return c.y === 0 && largo >= 4.9 && ancho <= 1.21 && c.h >= 1 && c.h <= 1.75 && c.color !== BARANDAL ? "barda" : null;
  if (c.tipo !== "oculta" || c.y !== 0) return null;
  if (largo <= 0.32 && c.h >= 3) return "farol";
  if (cerca(c.h, 0.55) && cerca(largo, 2.4)) return "banca";
  if (cerca(c.h, 1.15) && cerca(largo, 3.4)) return "puesto";
  if (cerca(c.h, 1.4) && cerca(largo, 2.2)) return "paca";
  if (cerca(c.h, 1.7) && cerca(largo, 3.2)) return "carreta";
  if (cerca(c.h, 1.9) && cerca(ancho, 0.8)) return "letrero";
  return null;
}

/** Faroles de México que solo son dibujo (no estorban); arena-mexico.js los pone en estos puntos. */
export const FAROLES_MEXICO: readonly (readonly [number, number])[] = [[-8, 20], [8, 20], [-8, -20], [8, -20], [-8, 37], [8, 37], [-20, 68], [16, 68], [54.4, 46], [59, 8], [59, -12], [56, -70], [-26.5, -62], [-60, 45], [-56, 16], [-57, -20], [-70, 82], [70, 82.5]];
/** Lo que se rompe sin estar en CAJAS. `i` es su lugar en `podadas`; `caja`, el volumen que se borra del dibujo. */
export interface Suelto { clase: Clase; x: number; z: number; caja: Caja; /** Nombre con el que lo conoce la vegetación. */ id?: string }
let hechos: { de: unknown; l: Suelto[] } | null = null;
export function sueltos(): readonly Suelto[] {
  if (hechos?.de === CAJAS) return hechos.l;
  const caja = (x: number, z: number, w: number, h: number): Caja => ({ tipo: "oculta", x, z, w, d: w, h, y: 0, color: 0 });
  const l: Suelto[] = MAPA === "mexico" ? FAROLES_MEXICO.map(([x, z]) => ({ clase: "farol", x, z, caja: caja(x, z, 0.5, 5) })) : ADORNOS.filter(a => a.que === "arbusto").map((a, n) => ({ clase: "arbusto", x: a.x, z: a.z, caja: caja(a.x, a.z, 2.4, 2.4), id: "arbusto:" + n }));
  hechos = { de: CAJAS, l }; return l;
}

let pelado: { de: unknown; l: readonly number[] } = { de: null, l: [] };
/** Pone al día los escondites según los arbustos ya rotos de esta partida. */
export function pelar(podadas: readonly number[]) {
  if (pelado.de === CAJAS && (pelado.l === podadas || (!pelado.l.length && !podadas.length))) return;
  pelado = { de: CAJAS, l: podadas }; const s = sueltos(), r = podadas.flatMap(i => (s[i]?.clase === "arbusto" ? [s[i]!] : []));
  sinEsconder((x, z) => r.some(a => Math.hypot(a.x - x, a.z - z) < 0.1));
}

/** Junta lo golpeado, le resta aguante y rompe lo que ya no aguanta. Regresa cuántas cosas se rompieron. */
function pega(e: Arena, x: number, y: number, z: number, radio: number, fuerza: number, soloFragil: boolean, quien: string) {
  if (!(fuerza > 0)) return 0;
  const toca = (c: Caja) => c.y < y + radio && c.y + c.h > y - radio && Math.hypot(x - Math.max(c.x - c.w / 2, Math.min(c.x + c.w / 2, x)), z - Math.max(c.z - c.d / 2, Math.min(c.z + c.d / 2, z))) <= radio;
  const rompe = (llave: string, clase: Clase) => {
    if (soloFragil && !COSAS[clase].fragil) return false;
    const n = (e.golpes[llave] ?? 0) + fuerza; e.golpes[llave] = n; return n >= COSAS[clase].vida;
  };
  const b: number[] = [], s: number[] = [], sueltan: [Clase, Caja][] = []; let cosas = 0;
  CAJAS.forEach((c, i) => {
    if (b.includes(i) || e.rotas.includes(i) || !toca(c)) return; const clase = claseDe(c); if (!clase || !rompe("c" + i, clase)) return;
    b.push(i); cosas++; sueltan.push([clase, c]);
  });
  sueltos().forEach((o, i) => { if (!e.podadas.includes(i) && toca(o.caja) && rompe("s" + i, o.clase)) { s.push(i); cosas++; } });
  if (!cosas) return 0;
  if (b.length) { e.rotas = [...e.rotas, ...b]; romper(e.rotas); for (const o of e.jugadores) if (o.cubre && b.includes(o.cubre.b)) o.cubre = null; }
  if (s.length) e.podadas = [...e.podadas, ...s];
  for (const [clase, c] of sueltan) if (e.azar() < (SUELTA[clase] ?? 0)) {
    const cura = e.azar() < 0.4;
    e.paquetes.push({ id: ++e.cuenta, x: c.x, y: c.y, z: c.z, ...(cura ? { balas: {}, cura: 20 } : { balas: e.reglas.municion === "cartuchos" ? { pistola: 8, fusil: 10 } : {}, ...(e.reglas.municion !== "cartuchos" && { cura: 20 }) }) });
  }
  e.eventos.push({ k: "derriba", j: quien, b, s, o: [Math.round(x * 10) / 10, Math.round(z * 10) / 10] });
  return cosas;
}

/** Golpea lo que haya a menos de `radio` del punto. `fuerza` en puntos de daño. Regresa cuántas cosas se rompieron. */
export function golpeaObjetos(e: Arena, x: number, y: number, z: number, radio: number, fuerza: number, quien = ""): number { return pega(e, x, y, z, radio, fuerza, false, quien); }
/** Un disparo común: solo le hace algo a lo frágil. */
export function balazoObjetos(e: Arena, x: number, y: number, z: number, fuerza: number, quien = ""): number { return pega(e, x, y, z, 0.3, fuerza, true, quien); }
