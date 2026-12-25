// Piso falso (Elías, 24 dic 2026): el piso es de losas de cuatro colores. La TV dice un color, todos corren a una losa de
// ese color y las demás se caen. Cada ronda hay menos tiempo y menos losas buenas. Gana el último en pie.
// Lógica pura (sin DOM ni 3D): el cuerpo de cada quien lo mueve cuarto.ts, que pregunta aquí si hay piso (`hayPisoEn`).

/** Cada color lleva la figura de su botón: se distingue sin depender del color. */
export const COLORES_PISO = [
  { id: "equis", nombre: "Azul", color: "#2f7bff" },
  { id: "circulo", nombre: "Rojo", color: "#ea2f3a" },
  { id: "triangulo", nombre: "Verde", color: "#1fb35c" },
  { id: "cuadro", nombre: "Amarillo", color: "#ffc21a" },
] as const;
/** Losa sin color: siempre se cae. */
export const LISA = -1;

export interface ConfigPiso {
  /** Losas por lado y cuánto mide cada una. */
  lado: number; casilla: number;
  /** Ver el piso antes de que salga el color (ms), en la ronda 1 y como mínimo. */
  miraMs: number; miraMin: number;
  /** Para llegar a la losa (ms): ronda 1, cuánto baja por ronda y mínimo. */
  correMs: number; correBaja: number; correMin: number;
  caeMs: number; vuelveMs: number;
  /** Quien cae en estos ms después del derrumbe se fue con él (empata con los demás que se fueron). */
  derrumbeMs: number;
  /** Cuando queda uno o nadie, cuánto se espera por si otro viene cayendo. */
  cierreMs: number;
  /** Tope de rondas: si alguien sigue en pie, empatan. */
  rondas: number;
}
export const CONFIG_PISO: ConfigPiso = {
  lado: 6, casilla: 2.3, miraMs: 1700, miraMin: 900, correMs: 3600, correBaja: 340, correMin: 1350,
  caeMs: 2100, vuelveMs: 700, derrumbeMs: 900, cierreMs: 700, rondas: 14,
};
/** Losas de cada color por ronda (después, siempre la última). */
const BUENAS = [8, 7, 6, 5, 4, 3, 2, 2, 1];

export type FasePiso = "espera" | "mira" | "corre" | "cae" | "vuelve" | "fin";
export interface PartidaPiso {
  cfg: ConfigPiso; ids: string[]; vivos: Set<string>; ronda: number; fase: FasePiso;
  /** ms en que empezó la fase y en que termina (reloj de la TV). */
  desde: number; hasta: number;
  /** Color de cada losa (índice de COLORES_PISO o LISA), fila por fila desde el fondo. */
  losas: number[];
  /** El color que salió en esta ronda; null mientras no se ha dicho. */
  buena: number | null;
  /** Qué tan lejos llegó cada quien que ya cayó: ronda y momento (más alto = mejor). */
  cayo: Record<string, { ronda: number; momento: number }>;
  /** Hora en que se cierra la partida porque ya solo queda uno (o nadie). */
  cierra: number | null;
  azar: () => number;
}
export interface LugarPiso { id: string; lugar: number; rondas: number }
export type EventoPiso =
  | { tipo: "ronda"; n: number }
  | { tipo: "color"; color: number }
  | { tipo: "cae" }
  | { tipo: "vuelve" }
  | { tipo: "fuera"; id: string }
  | { tipo: "fin"; ranking: LugarPiso[] };

export function crearPiso(ids: readonly string[], t: number, cfg: Partial<ConfigPiso> = {}, azar: () => number = Math.random): PartidaPiso | null {
  const lista = [...new Set(ids)].slice(0, 14);
  if (lista.length < 2) return null;
  const c = { ...CONFIG_PISO, ...cfg };
  return { cfg: c, ids: lista, vivos: new Set(lista), ronda: 0, fase: "espera", desde: t, hasta: t, losas: Array<number>(c.lado * c.lado).fill(LISA), buena: null, cayo: {}, cierra: null, azar };
}

export const tiempoCorre = (c: ConfigPiso, ronda: number) => Math.max(c.correMin, c.correMs - c.correBaja * (ronda - 1));
export const tiempoMira = (c: ConfigPiso, ronda: number) => Math.max(c.miraMin, c.miraMs - 120 * (ronda - 1));
/** Cuántas losas de cada color hay en esa ronda. */
export const buenasEn = (_c: ConfigPiso, ronda: number) => BUENAS[Math.min(ronda, BUENAS.length) - 1]!;

/** Índice de la losa en ese punto, o -1 si queda fuera del piso. */
export function casillaEn(c: ConfigPiso, x: number, z: number): number {
  const i = Math.floor(x / c.casilla + c.lado / 2), k = Math.floor(z / c.casilla + c.lado / 2);
  return i < 0 || k < 0 || i >= c.lado || k >= c.lado ? -1 : k * c.lado + i;
}
export function centroCasilla(c: ConfigPiso, i: number): { x: number; z: number } {
  const m = (c.lado - 1) / 2;
  return { x: ((i % c.lado) - m) * c.casilla, z: (Math.floor(i / c.lado) - m) * c.casilla };
}
/** ¿Se puede pisar ahí ahora? */
export function hayPisoEn(p: PartidaPiso, x: number, z: number): boolean {
  const i = casillaEn(p.cfg, x, z);
  return i >= 0 && (p.fase !== "cae" || p.losas[i] === p.buena);
}

function repartir(p: PartidaPiso) {
  const n = buenasEn(p.cfg, p.ronda), l = p.losas.map((_, i) => (i < n * COLORES_PISO.length ? i % COLORES_PISO.length : LISA));
  for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(p.azar() * (i + 1)); [l[i], l[k]] = [l[k]!, l[i]!]; }
  p.losas = l;
}
function pasar(p: PartidaPiso, fase: FasePiso, t: number, ms: number) { p.fase = fase; p.desde = t; p.hasta = t + ms; }

/** Pasa a la siguiente fase cuando toca. Devuelve lo que pasó. */
export function avanzarPiso(p: PartidaPiso, t: number): EventoPiso[] {
  if (p.fase === "fin") return [];
  if (p.cierra !== null && t >= p.cierra) return terminar(p);
  if (t < p.hasta) return [];
  switch (p.fase) {
    case "mira":
      p.buena = Math.floor(p.azar() * COLORES_PISO.length) % COLORES_PISO.length;
      pasar(p, "corre", t, tiempoCorre(p.cfg, p.ronda));
      return [{ tipo: "color", color: p.buena }];
    case "corre": pasar(p, "cae", t, p.cfg.caeMs); return [{ tipo: "cae" }];
    case "cae": pasar(p, "vuelve", t, p.cfg.vuelveMs); return [{ tipo: "vuelve" }];
    default: // espera o vuelve
      if (p.ronda >= p.cfg.rondas) return terminar(p);
      p.ronda += 1; p.buena = null; repartir(p);
      pasar(p, "mira", t, tiempoMira(p.cfg, p.ronda));
      return [{ tipo: "ronda", n: p.ronda }];
  }
}
function terminar(p: PartidaPiso): EventoPiso[] {
  p.fase = "fin";
  return [{ tipo: "fin", ranking: rankingPiso(p) }];
}

/** Cayó del piso. Los que se van con el mismo derrumbe quedan parejos; a quien tiran después le va mejor. */
export function alCaerPiso(p: PartidaPiso, id: string, t: number): EventoPiso[] {
  if (p.fase === "fin" || !p.vivos.has(id)) return [];
  p.vivos.delete(id);
  const momento = p.fase === "cae" ? (t - p.desde < p.cfg.derrumbeMs ? 1 : 2) : p.fase === "vuelve" ? 3 : 0;
  p.cayo[id] = { ronda: p.ronda, momento };
  if (p.vivos.size <= 1 && p.cierra === null) p.cierra = t + p.cfg.cierreMs;
  return [{ tipo: "fuera", id }];
}
/** Quien se va a media partida cuenta como caído en ese momento. */
export const salioDePiso = alCaerPiso;

/** Lugares: primero quien sigue en pie; luego, quien cayó más tarde. Los empates comparten lugar (1, 1, 3…). */
export function rankingPiso(p: PartidaPiso): LugarPiso[] {
  const vale = (id: string) => { const c = p.cayo[id]; return c ? c.ronda * 10 + c.momento : Infinity; };
  const orden = [...p.ids].sort((a, b) => (vale(a) === vale(b) ? 0 : vale(b) - vale(a)));
  return orden.map(id => ({ id, lugar: orden.findIndex(o => vale(o) === vale(id)) + 1, rondas: p.cayo[id]?.ronda ?? p.ronda }));
}
