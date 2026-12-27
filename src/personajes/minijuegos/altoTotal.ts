// Centinelas (antes Alto total): solo la TV juzga; todas las horas y duraciones están en milisegundos.
import { azarCon } from "./bala";

export interface ConfigAltoTotal {
  verdeMinMs: number; verdeMaxMs: number; rojoMinMs: number; rojoMaxMs: number;
  graciaMs: number; margenMs: number; esperaJuicioMs: number;
  sinLatidoMs: number; koMs: number; metaMs: number; limiteMs: number;
  /** Con cuánta frecuencia amaga en verde (0 a 1) y cuánto antes de la roja empieza a voltear, para que se note. */
  amaga: number; avisoMs: number;
  /** Cuántos deben cruzar para que acabe (con menos jugadores, todos) y cuántos Centinelas vigilan. */
  cupo: number; centinelas: number;
  /** Cuántas veces lo pueden cachar en un nivel antes de quedar eliminado (Elías, 27 dic 2026). */
  vidas: number;
}
export const CONFIG_ALTO_TOTAL: ConfigAltoTotal = {
  verdeMinMs: 1500, verdeMaxMs: 4000, rojoMinMs: 2000, rojoMaxMs: 3500,
  graciaMs: 300, margenMs: 70, esperaJuicioMs: 250,
  sinLatidoMs: 600, koMs: 1000, metaMs: 7000, limiteMs: 60000,
  amaga: 0, avisoMs: 0, cupo: 1, centinelas: 1, vidas: 3,
};
/** Los tres niveles de una partida (Elías, 26 y 27 dic 2026): en cada uno llega otro Centinela y voltean más rápido y sin aviso.
 *  Se relevan: cuando uno te da la espalda, otro ya está volteando. El nivel acaba con los tres primeros en la meta. */
export interface Nivel { nombre: string; /** Qué tan rápido giran. */ gira: number; cfg: Partial<ConfigAltoTotal> }
const LARGO = { metaMs: 9000, limiteMs: 75000, cupo: 3 };
export const NIVELES: readonly Nivel[] = [
  { nombre: "Un Centinela", gira: 12, cfg: { ...LARGO, centinelas: 1, verdeMaxMs: 3400, avisoMs: 380 } },
  { nombre: "Dos Centinelas", gira: 20, cfg: { ...LARGO, centinelas: 2, verdeMinMs: 1000, verdeMaxMs: 3000, rojoMinMs: 1700, rojoMaxMs: 3600, graciaMs: 280, amaga: 0.45 } },
  { nombre: "Tres Centinelas", gira: 34, cfg: { ...LARGO, centinelas: 3, verdeMinMs: 750, verdeMaxMs: 2700, rojoMinMs: 1800, rojoMaxMs: 4000, graciaMs: 260, amaga: 0.7 } },
];
/** Puntos de un nivel: 3, 2 y 1 a los tres primeros que avanzaron algo. */
export const puntosDeNivel = (l: Pick<Lugar, "lugar" | "distancia">) => (l.distancia > 0 ? Math.max(0, 4 - l.lugar) : 0);
export interface Total { puntos: number; distancia: number }
/** Tabla final: por puntos y, si empatan, por lo que corrieron en total. */
export function rankingTotal(total: Readonly<Record<string, Total>>): (Total & { id: string; lugar: number })[] {
  const va = (a: Total, b: Total) => b.puntos - a.puntos || b.distancia - a.distancia;
  const filas = Object.entries(total).map(([id, t]) => ({ id, ...t })).sort(va);
  return filas.map(f => ({ ...f, lugar: 1 + filas.filter(o => va(o, f) < 0).length }));
}
export type Entrada = { a: "aprieta" | "suelta" | "latido"; s: number };
export interface Lugar { id: string; lugar: number; distancia: number; cruce: number | null }
export type Evento = { tipo: "luz"; color: "verde" | "rojo" }
  | { tipo: "atrapado"; id: string } | /** Se quedó sin vidas: fuera de este nivel. */ { tipo: "elimina"; id: string } | { tipo: "cruza"; id: string }
  | { tipo: "fin"; ranking: Lugar[]; porTiempo: boolean };
interface Jugador {
  id: string; entradas: (Entrada & { llegada: number })[];
  desde: number; koHasta: number; exigeSoltar: boolean; cruce: number | null;
  /** Las que le quedan en este nivel; en 0 está eliminado. */ vidas: number;
}
interface Tramo { color: "verde" | "rojo"; inicio: number; fin: number; /** Hora del amago, si hay. */ amago: number;
  /** En verde, quién amaga y voltea primero; en rojo, quién mira en cada rato. */ quien: number; turnos: Turno[] }
interface Turno { quien: number; desde: number; hasta: number }
/** Cuánto dura cada mirada, por lo menos, y cuánto se enciman dos al relevarse. */
const MIRADA_MS = 800, RELEVO_MS = 350;
const AMAGO_MS = 420;
interface Intervalo { inicio: number; fin: number }
export interface EstadoAltoTotal {
  cfg: ConfigAltoTotal; azar: () => number; jugadores: Jugador[];
  fase: "espera" | "juego" | "fin"; inicio: number; hora: number; fin: number;
  tramos: Tramo[]; color: "verde" | "rojo";
}
export function crearPartida(jugadores: { id: string }[], cfg: Partial<ConfigAltoTotal> = {},
  semilla: number | (() => number) = Date.now()): EstadoAltoTotal {
  return {
    cfg: { ...CONFIG_ALTO_TOTAL, ...cfg }, azar: typeof semilla === "function" ? semilla : azarCon(semilla),
    jugadores: jugadores.map(j => ({ id: j.id, entradas: [], desde: 0, koHasta: 0, exigeSoltar: false, cruce: null, vidas: cfg.vidas ?? CONFIG_ALTO_TOTAL.vidas })),
    fase: "espera", inicio: 0, hora: 0, fin: Infinity, tramos: [], color: "verde",
  };
}
function abrir(e: EstadoAltoTotal, inicio: number, color: Tramo["color"]): Evento {
  const c = e.cfg, min = color === "verde" ? c.verdeMinMs : c.rojoMinMs;
  const max = color === "verde" ? c.verdeMaxMs : c.rojoMaxMs;
  const dura = Math.max(1, min + e.azar() * (max - min));
  // Un amago necesita verde de sobra: nunca se junta con la roja de verdad.
  const amago = color === "verde" && c.amaga > 0 && dura > 1100 && e.azar() < c.amaga ? inicio + 250 + e.azar() * (dura - 250 - AMAGO_MS - 350) : Infinity;
  const n = c.centinelas, otro = (de: number) => n > 1 ? (de + 1 + Math.floor(e.azar() * (n - 1))) % n : 0;
  const quien = color === "rojo" ? e.tramos.at(-1)?.quien ?? 0 : otro(e.tramos.at(-1)?.quien ?? 0), turnos: Turno[] = [];
  if (color === "rojo") {
    const veces = n > 1 ? Math.max(1, Math.min(1 + Math.floor(e.azar() * n), Math.floor(dura / MIRADA_MS))) : 1, cada = dura / veces;
    for (let k = 0, q = quien; k < veces; k++, q = otro(q)) turnos.push({ quien: q, desde: inicio + k * cada, hasta: inicio + (k + 1) * cada + (k + 1 < veces ? RELEVO_MS : 0) });
  }
  e.tramos.push({ color, inicio, fin: inicio + dura, amago, quien, turnos });
  e.color = color;
  return { tipo: "luz", color };
}
/** Cuánto va volteado ese Centinela: 0 de espaldas, 1 de frente. En medio, el aviso del primer nivel o un amago. Solo para dibujarlo en la TV. */
export function volteado(e: EstadoAltoTotal, horaTv: number, quien = 0): number {
  const t = e.tramos.at(-1);
  if (e.fase !== "juego" || !t) return 0;
  if (t.color === "rojo") return t.turnos.some(u => u.quien === quien && horaTv >= u.desde && horaTv < u.hasta) ? 1 : 0;
  if (t.quien !== quien) return 0;
  return t.fin - horaTv < e.cfg.avisoMs ? 0.3 : horaTv >= t.amago && horaTv < t.amago + AMAGO_MS ? 0.45 : 0;
}
export function empezar(e: EstadoAltoTotal, horaTv: number): Evento[] {
  if (e.fase !== "espera" || !Number.isFinite(horaTv)) return [];
  e.fase = "juego"; e.inicio = e.hora = horaTv;
  e.jugadores.forEach(j => { j.desde = horaTv; });
  return [abrir(e, horaTv, "verde")];
}
/** Reconstrucción ordenada por s: una suelta atrasada recorta incluso un intervalo ya dibujado.
 * Sin mensajes durante 600 ms el extremo es el ÚLTIMO latido/aprieta, nunca el vencimiento.
 * Para juzgar solo usamos tiempo respaldado por mensajes, no la prolongación visual provisional.
 */
function intervalos(e: EstadoAltoTotal, j: Jugador, hasta: number, provisional = false): Intervalo[] {
  const fuera: Intervalo[] = [];
  let inicio: number | null = null, ultimo = 0, llegada = 0;
  // Tras un KO: si seguía apretado, primero tiene que soltar (cualquier suelta llegada después del KO, aunque sea
  // durante él); y siempre vuelve a correr solo con una aprieta nueva hecha cuando ya acabó el KO.
  let bloqueado = j.exigeSoltar, requiereAprieta = j.koHasta > 0;
  const cerrar = (fin: number) => {
    if (inicio !== null) fuera.push({ inicio, fin }); inicio = null;
  };
  for (const x of [...j.entradas].sort((a, b) => a.s - b.s || Number(a.a === "suelta") - Number(b.a === "suelta"))) {
    if (x.s > hasta) continue;
    if (bloqueado) {
      // Las entradas se borran al dar el KO: toda suelta que hay aquí llegó después de él.
      if (x.a === "suelta") bloqueado = false;
      continue;
    }
    if (x.s < j.desde) continue;
    if (requiereAprieta && (x.a !== "aprieta" || x.s < j.koHasta)) continue;
    if (x.a === "aprieta") requiereAprieta = false;
    if (inicio !== null && x.s - ultimo > e.cfg.sinLatidoMs) cerrar(ultimo);
    if (x.a === "suelta") cerrar(x.s);
    else if (x.a === "aprieta" || inicio !== null) {
      if (inicio === null) inicio = x.s;
      ultimo = x.s; llegada = x.llegada;
    } else fuera.push({ inicio: x.s, fin: x.s }); // latido aislado: prueba puntual, no inventa una aprieta
  }
  if (inicio !== null) cerrar(provisional && hasta - llegada < e.cfg.sinLatidoMs ? hasta : ultimo);
  return fuera;
}
function verdes(e: EstadoAltoTotal, j: Jugador, hasta: number, provisional = false, reloj = hasta): [number, number][] {
  const partes: [number, number][] = [];
  for (const { inicio: a, fin: b } of intervalos(e, j, reloj, provisional)) for (const t of e.tramos) {
    const s = Math.max(a, t.inicio), fin = Math.min(b, t.fin, hasta);
    if (t.color === "verde" && fin > s) partes.push([s, fin]);
  }
  return partes.sort((a, b) => a[0] - b[0]);
}
/** Posición en segundos de carrera verde: misma velocidad para todas las figuras. */
export function posicion(e: EstadoAltoTotal, id: string, horaTv: number): number {
  const j = e.jugadores.find(x => x.id === id);
  if (!j || e.fase === "espera") return 0;
  const reloj = e.fase === "fin" ? e.hora : horaTv;
  return Math.min(e.cfg.metaMs, verdes(e, j, Math.min(reloj, e.fin, e.inicio + e.cfg.limiteMs), true, reloj)
    .reduce((n, [a, b]) => n + b - a, 0)) / 1000;
}
function cruce(e: EstadoAltoTotal, j: Jugador, hasta: number, reloj = hasta): number {
  let falta = e.cfg.metaMs;
  for (const [a, b] of verdes(e, j, hasta, false, reloj)) {
    if (b - a >= falta) return a + falta;
    falta -= b - a;
  }
  return Infinity;
}
function infraccion(e: EstadoAltoTotal, j: Jugador, hasta: number, reloj = hasta): number {
  let primera = Infinity;
  for (const { inicio: a, fin: b } of intervalos(e, j, reloj)) for (const t of e.tramos) {
    if (t.color !== "rojo") continue;
    const s = Math.max(a, t.inicio + e.cfg.graciaMs + e.cfg.margenMs);
    // Umbral inclusivo: el intervalo empezó antes y NO terminó antes de rojo + 370.
    // finRojo es exclusivo, también para una aprieta o un latido justo en ese borde.
    if (s < Math.min(t.fin, hasta) && s <= b) primera = Math.min(primera, s);
  }
  return primera;
}
export function ranking(e: EstadoAltoTotal): Lugar[] {
  const filas = e.jugadores.map(j => ({ id: j.id, cruce: j.cruce, distancia: posicion(e, j.id, e.hora) }));
  const comparar = (a: typeof filas[number], b: typeof filas[number]) =>
    a.cruce !== null ? b.cruce !== null ? a.cruce - b.cruce : -1 : b.cruce !== null ? 1 : b.distancia - a.distancia;
  filas.sort(comparar);
  return filas.map(f => ({ ...f, lugar: 1 + filas.filter(o => comparar(o, f) < 0).length }));
}
export function avanzar(e: EstadoAltoTotal, horaTv: number): Evento[] {
  if (e.fase !== "juego" || !Number.isFinite(horaTv)) return [];
  e.hora = Math.max(e.hora, horaTv);
  const ev: Evento[] = [], limite = e.inicio + e.cfg.limiteMs;
  while (e.tramos.at(-1)!.fin <= Math.min(horaTv, limite)) {
    const t = e.tramos.at(-1)!;
    if (t.fin >= limite) break;
    ev.push(abrir(e, t.fin, t.color === "verde" ? "rojo" : "verde"));
  }
  const hasta = Math.min(horaTv, limite);
  const vale = (m: number) => m + e.cfg.esperaJuicioMs <= horaTv;
  // Quien ya cruzó está a salvo y quien se quedó sin vidas ya no juega: no se les juzga.
  const enCarrera = (j: Jugador) => j.cruce === null && j.vidas > 0;
  const juicios = e.jugadores.filter(enCarrera).map(j => ({ j, falta: infraccion(e, j, hasta, horaTv), meta: cruce(e, j, hasta, horaTv) }));
  const metas = [...e.jugadores.flatMap(j => j.cruce ?? []), ...juicios.filter(x => x.meta < x.falta && vale(x.meta)).map(x => x.meta)].sort((a, b) => a - b);
  const ultimo = metas[Math.max(1, Math.min(e.cfg.cupo, e.jugadores.length)) - 1] ?? Infinity; // el que completa los lugares
  const cierre = Math.min(limite, ultimo + e.cfg.esperaJuicioMs);
  for (const { j, falta, meta } of juicios) {
    if (falta <= meta && falta <= cierre && vale(falta)) {
      // Si ya había soltado (lo normal: se da cuenta y suelta antes de que pasen los 250 ms del juicio), no se le
      // exige otra suelta; solo una aprieta nueva al acabar el KO.
      const ultima = [...j.entradas].sort((a, b) => a.s - b.s).at(-1);
      j.desde = horaTv; j.koHasta = horaTv + e.cfg.koMs; j.exigeSoltar = ultima?.a !== "suelta";
      j.entradas = []; ev.push({ tipo: "atrapado", id: j.id });
      if (--j.vidas <= 0) ev.push({ tipo: "elimina", id: j.id });
    }
    if (meta < falta && meta <= cierre && vale(meta)) {
      j.cruce = meta; ev.push({ tipo: "cruza", id: j.id });
    }
  }
  const nadie = !e.jugadores.some(enCarrera); // todos llegaron o quedaron eliminados
  if (nadie || Number.isFinite(ultimo) || horaTv >= limite + e.cfg.esperaJuicioMs) {
    e.fin = nadie ? Math.min(cierre, horaTv) : cierre;
    e.fase = "fin";
    ev.push({ tipo: "fin", ranking: ranking(e), porTiempo: !metas.length });
  }
  return ev;
}
export function recibir(e: EstadoAltoTotal, id: string, entrada: Entrada, llegada: number): Evento[] {
  const j = e.jugadores.find(x => x.id === id);
  if (e.fase !== "juego" || !j || j.vidas <= 0 || !Number.isFinite(entrada.s) || !Number.isFinite(llegada) ||
    entrada.s < e.inicio || entrada.s > llegada || !["aprieta", "suelta", "latido"].includes(entrada.a)) return [];
  // Se incorpora ANTES de resolver los juicios de esta llegada (incluido el borde de 250 ms).
  j.entradas.push({ ...entrada, llegada });
  return avanzar(e, llegada);
}
