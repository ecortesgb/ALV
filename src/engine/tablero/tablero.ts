// ALV Tablero (Elías, 18 dic 2026): el plato fuerte de la noche. Motor puro del tablero: turnos, dado, movimiento por el
// mapa de la ciudad, compras (corona y objetos), casillas y cierre de ronda con minijuego. El dado lo tira el motor con la
// semilla de la partida (nunca el celular). Las monedas y coronas son de la partida, no de la cuenta.
// Diseño: docs/superpowers/specs/2026-12-18-alv-tablero-design.md · Plan: docs/superpowers/plans/2026-12-18-alv-tablero.md

import type { Azar } from "../azar";
import { CASILLA_SALIDA, MAPA_CIUDAD, casillasPosiblesCorona, paso, type TipoCasilla } from "./mapa";

export type IdMiniTablero = "bala" | "desenfunda" | "martillazo" | "alto" | "paracaidas" | "plataforma";
export interface OpcionesTablero { largo: "corta" | "normal" | "larga"; social: boolean; minijuegos: IdMiniTablero[]; /** Un solo aparato sin controles: «Para el reloj» en lugar del minijuego. */ sinControles?: boolean }

export type Objeto = "dado-doble" | "intercambio" | "comodin";
export const OBJETOS: Objeto[] = ["dado-doble", "intercambio", "comodin"];
export const PRECIOS: Record<Objeto, number> = { "dado-doble": 8, intercambio: 12, comodin: 5 };
export const PRECIO_CORONA = 20;
export const MONEDAS_INICIALES = 10;
export const MAX_OBJETOS = 3;
export const AZUL = 3, ROJA = 3;

export interface JugadorTablero { casilla: number; monedas: number; coronas: number; objetos: Objeto[]; sociales: number; ganadoMj: number; ganadoTotal: number; fuera?: boolean }

export type EtapaTablero =
  | { e: "tirar" }
  | { e: "moviendo"; quedan: number; pregunta: "desvio" | "corona" | "tienda" }
  | { e: "casilla"; tipo: TipoCasilla; carta?: string; rival?: string; evento?: string; consentimiento?: "pendiente" | "si" | "no"; ya?: number; tiempos?: Record<string, number> }
  | { e: "minijuego"; mini: IdMiniTablero | "reloj"; tiempos?: Record<string, number> }
  | { e: "final" };

export interface EstadoTablero {
  op: OpcionesTablero;
  jugadores: Record<string, JugadorTablero>;
  orden: string[];
  /** Índice en `orden` de quien tiene el turno. */
  turno: number;
  /** Quiénes ya tiraron en esta ronda. */
  tiraron: string[];
  etapa: EtapaTablero;
  corona: number;
  dado?: number[];
  ronda: number;
  totalRondas: number;
  miniUsados: IdMiniTablero[];
  /** Reloj lógico (ms) cuando empezó el turno actual: para «Tirar por él». */
  desdeTurno: number;
  /** Cartas sociales ya salidas en la partida (no se repiten). */
  cartasUsadas: string[];
  /** Rondas cuyo minijuego ya se pagó (un podio repetido no paga dos veces). */
  pagadas: number[];
  premios?: { masMj: string[]; masSociales: string[] };
}

export type JugadaTablero =
  | { que: "tirar"; objeto?: "dado-doble" | "intercambio"; a?: string }
  | { que: "desvio"; i: 0 | 1 }
  | { que: "corona"; si: boolean }
  | { que: "tienda"; objeto?: Objeto }
  | { que: "rival"; a: string }
  | { que: "comodin" }
  | { que: "consiente"; si: boolean }
  | { que: "reloj"; ms: number }
  | { que: "duelo"; ms: number };

export function rondasTablero(n: number, largo: OpcionesTablero["largo"]): number {
  const normal = n <= 4 ? 12 : n <= 6 ? 10 : 8;
  return largo === "corta" ? Math.round((normal * 2) / 3) : largo === "larga" ? Math.round(normal * 1.33) : normal;
}

export function crearTablero(ids: string[], op: OpcionesTablero, azar: Azar): EstadoTablero {
  const orden = azar.mezclar(ids);
  const jugadores = Object.fromEntries(orden.map(j => [j, { casilla: CASILLA_SALIDA, monedas: MONEDAS_INICIALES, coronas: 0, objetos: [], sociales: 0, ganadoMj: 0, ganadoTotal: 0 } as JugadorTablero]));
  return {
    op, jugadores, orden, turno: 0, tiraron: [], etapa: { e: "tirar" },
    corona: azar.elegir(casillasPosiblesCorona(MAPA_CIUDAD, [CASILLA_SALIDA])),
    ronda: 1, totalRondas: rondasTablero(ids.length, op.largo), miniUsados: [], desdeTurno: 0, cartasUsadas: [], pagadas: [],
  };
}

export const enTurno = (t: EstadoTablero) => t.orden[t.turno]!;
const tipoDe = (id: number) => MAPA_CIUDAD.find(c => c.id === id)!.tipo;
const esObjeto = (v: unknown): v is Objeto => typeof v === "string" && (OBJETOS as string[]).includes(v);

/** Cambia a un jugador sin tocar a los demás. */
export function conJugador(t: EstadoTablero, j: string, cambio: (x: JugadorTablero) => Partial<JugadorTablero>): EstadoTablero {
  const x = t.jugadores[j]!;
  return { ...t, jugadores: { ...t.jugadores, [j]: { ...x, ...cambio(x) } } };
}
/** Suma o resta monedas sin bajar de 0; lo ganado cuenta para el premio sorpresa sin lo social. */
export const sumar = (t: EstadoTablero, j: string, n: number) =>
  conJugador(t, j, x => ({ monedas: Math.max(0, x.monedas + n), ganadoTotal: x.ganadoTotal + Math.max(0, n) }));

export function validaJugada(t: EstadoTablero, jugador: string, v: unknown): v is JugadaTablero {
  if (!v || typeof v !== "object" || !t.jugadores[jugador] || t.jugadores[jugador]!.fuera) return false;
  const x = v as Record<string, unknown>, yo = t.jugadores[jugador]!, mio = enTurno(t) === jugador, e = t.etapa;
  switch (x.que) {
    case "tirar": {
      if (!mio || e.e !== "tirar") return false;
      if (x.objeto === undefined) return true;
      if (x.objeto !== "dado-doble" && x.objeto !== "intercambio") return false;
      if (!yo.objetos.includes(x.objeto)) return false;
      return x.objeto === "dado-doble" || (typeof x.a === "string" && x.a !== jugador && !!t.jugadores[x.a] && !t.jugadores[x.a]!.fuera);
    }
    case "desvio": return mio && e.e === "moviendo" && e.pregunta === "desvio" && (x.i === 0 || x.i === 1);
    case "corona": return mio && e.e === "moviendo" && e.pregunta === "corona" && typeof x.si === "boolean";
    case "tienda": return mio && e.e === "moviendo" && e.pregunta === "tienda" && (x.objeto === undefined || (esObjeto(x.objeto) && yo.monedas >= PRECIOS[x.objeto] && yo.objetos.length < MAX_OBJETOS));
    default: return validaJugadaCasilla(t, jugador, x);
  }
}

/** Jugadas de las casillas (social, duelo) y del cierre de ronda: se completan en las tareas 4 y 5. */
let validaJugadaCasilla = (_t: EstadoTablero, _j: string, _x: Record<string, unknown>): boolean => false;
let aplicarJugadaCasilla = (t: EstadoTablero, _j: string, _x: JugadaTablero, _azar: Azar): EstadoTablero => t;
/** Resolver la casilla donde cayó (social, duelo, evento): se completan en la tarea 4. */
let resolverEspecial = (t: EstadoTablero, _j: string, _tipo: TipoCasilla, _azar: Azar): EstadoTablero => terminarTurno(t, _azar);
/** Qué pasa cuando todos tiraron: se completa en la tarea 5. */
let cerrarRonda = (t: EstadoTablero, _azar: Azar): EstadoTablero => ({ ...t, etapa: { e: "minijuego", mini: "reloj" } });

/** Para las tareas 4 y 5: conectan sus casillas y el cierre de ronda. */
export function conectarTablero(p: {
  valida?: typeof validaJugadaCasilla; aplica?: typeof aplicarJugadaCasilla; resolver?: typeof resolverEspecial; cerrar?: typeof cerrarRonda;
}) {
  if (p.valida) validaJugadaCasilla = p.valida;
  if (p.aplica) aplicarJugadaCasilla = p.aplica;
  if (p.resolver) resolverEspecial = p.resolver;
  if (p.cerrar) cerrarRonda = p.cerrar;
}

export function aplicarJugada(t: EstadoTablero, jugador: string, v: unknown, azar: Azar, _ahora = 0): EstadoTablero {
  if (!validaJugada(t, jugador, v)) return t;
  const e = t.etapa;
  switch (v.que) {
    case "tirar": {
      let s = t;
      if (v.objeto === "intercambio" && v.a) {
        const mia = s.jugadores[jugador]!.casilla, suya = s.jugadores[v.a]!.casilla;
        s = conJugador(conJugador(s, v.a, () => ({ casilla: mia })), jugador, () => ({ casilla: suya }));
      }
      if (v.objeto) s = conJugador(s, jugador, x => ({ objetos: quitarUno(x.objetos, v.objeto!) }));
      const dado = v.objeto === "dado-doble" ? [azar.entero(6) + 1, azar.entero(6) + 1] : [azar.entero(6) + 1];
      return avanzar({ ...s, dado }, jugador, dado.reduce((a, b) => a + b, 0), undefined, azar);
    }
    case "desvio":
      return e.e === "moviendo" ? avanzar(t, jugador, e.quedan, v.i, azar) : t;
    case "corona": {
      if (e.e !== "moviendo") return t;
      let s = t;
      if (v.si && s.jugadores[jugador]!.monedas >= PRECIO_CORONA) {
        s = conJugador(s, jugador, x => ({ monedas: x.monedas - PRECIO_CORONA, coronas: x.coronas + 1 }));
        const ocupadas = Object.values(s.jugadores).map(x => x.casilla);
        s = { ...s, corona: azar.elegir(casillasPosiblesCorona(MAPA_CIUDAD, [...ocupadas, s.corona])) };
      }
      return seguir(s, jugador, e.quedan, azar);
    }
    case "tienda": {
      if (e.e !== "moviendo") return t;
      const s = v.objeto ? conJugador(t, jugador, x => ({ monedas: x.monedas - PRECIOS[v.objeto!], objetos: [...x.objetos, v.objeto!] })) : t;
      return seguir(s, jugador, e.quedan, azar);
    }
    default:
      return aplicarJugadaCasilla(t, jugador, v, azar);
  }
}

function quitarUno<T>(l: T[], x: T): T[] { const i = l.indexOf(x); return i < 0 ? l : [...l.slice(0, i), ...l.slice(i + 1)]; }

/** Después de contestar una pregunta a mitad del camino: si quedan pasos se sigue; si no, se resuelve la casilla. */
function seguir(t: EstadoTablero, j: string, quedan: number, azar: Azar): EstadoTablero {
  return quedan > 0 ? avanzar(t, j, quedan, undefined, azar, true) : resolver(t, j, azar);
}

/**
 * Mueve `quedan` pasos. Se detiene a preguntar en un desvío (si quedan pasos), al pasar o caer en el puesto de corona
 * (con monedas para comprarla) y al pasar o caer en una tienda (con monedas y lugar en la mano).
 * `yaPregunto`: se acaba de contestar la pregunta de esta casilla; no se vuelve a hacer.
 */
function avanzar(t: EstadoTablero, j: string, quedan: number, eleccion: 0 | 1 | undefined, azar: Azar, yaPregunto = false): EstadoTablero {
  let s = t, n = quedan, elige = eleccion;
  while (n > 0) {
    const aqui = s.jugadores[j]!.casilla;
    const sig = paso(MAPA_CIUDAD, aqui, elige);
    if (sig === "elige") return { ...s, etapa: { e: "moviendo", quedan: n, pregunta: "desvio" } };
    elige = undefined;
    s = conJugador(s, j, () => ({ casilla: sig }));
    n--;
    const preg = pregunta(s, j);
    if (preg) return { ...s, etapa: { e: "moviendo", quedan: n, pregunta: preg } };
  }
  void yaPregunto;
  return resolver(s, j, azar);
}

function pregunta(t: EstadoTablero, j: string): "corona" | "tienda" | null {
  const x = t.jugadores[j]!;
  if (x.casilla === t.corona && x.monedas >= PRECIO_CORONA) return "corona";
  if (tipoDe(x.casilla) === "tienda" && x.objetos.length < MAX_OBJETOS && x.monedas >= Math.min(...Object.values(PRECIOS))) return "tienda";
  return null;
}

/** Resuelve la casilla donde terminó de mover. */
function resolver(t: EstadoTablero, j: string, azar: Azar): EstadoTablero {
  const tipo = tipoDe(t.jugadores[j]!.casilla);
  if (tipo === "azul" || (tipo === "social" && !t.op.social)) return terminarTurno(sumar(t, j, AZUL), azar);
  if (tipo === "roja") return terminarTurno(sumar(t, j, -ROJA), azar);
  if (tipo === "social" || tipo === "duelo" || tipo === "evento") return resolverEspecial(t, j, tipo, azar);
  return terminarTurno(t, azar);
}

/** Pasa el turno al siguiente que no esté fuera; si todos tiraron, cierra la ronda. */
export function terminarTurno(t: EstadoTablero, azar: Azar): EstadoTablero {
  const tiraron = t.tiraron.includes(enTurno(t)) ? t.tiraron : [...t.tiraron, enTurno(t)];
  const faltan = t.orden.filter(j => !t.jugadores[j]!.fuera && !tiraron.includes(j));
  if (faltan.length === 0) return cerrarRonda({ ...t, tiraron }, azar);
  let turno = t.turno;
  do turno = (turno + 1) % t.orden.length; while (!faltan.includes(t.orden[turno]!));
  return { ...t, tiraron, turno, etapa: { e: "tirar" } };
}
