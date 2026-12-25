// Navidad en familia dentro del motor de ALV (22 dic 2026): Robo de regalos y Jeopardy navideño viven en
// `EstadoPartida.navidad` (público). Todo lo decide el anfitrión con filas `control` («navidad-abrir», «navidad-elegir»…).
// La respuesta del Jeopardy va solo en el privado de quien tiene el control mientras la pregunta está abierta.
// Solo importa tipos de `../partida`: así no hay ciclo al cargar (igual que el tablero).
import { crearAzar } from "../azar";
import type { Contenido, EstadoPartida, Mecanica } from "../partida";
import type { Configuracion } from "../types";
import { controlJeopardy, crearJeopardy, lugaresJeopardy, respuestaDe, terminarJeopardy, type ControlJeopardy, type EstadoJeopardy } from "./jeopardy";
import { controlRegalos, crearRegalos, type ControlRegalos, type EstadoRegalos } from "./regalos";

export type EstadoNavidad = EstadoRegalos | EstadoJeopardy;
export const MOTORES_NAVIDAD = ["regalos", "jeopardy"] as const;
export const esNavidad = (motor: string | undefined): motor is (typeof MOTORES_NAVIDAD)[number] => motor === "regalos" || motor === "jeopardy";
/** Lo que el anfitrión puede mandar (fila `control` con `que: "navidad-<esto>"`). */
export const CONTROLES_NAVIDAD = ["abrir", "robar", "quedarse", "deshacer", "elegir", "acerto", "fallo", "nadie", "seguir"] as const;
const DE_REGALOS: readonly string[] = ["abrir", "robar", "quedarse", "deshacer"];
const DE_JEOPARDY: readonly string[] = ["elegir", "acerto", "fallo", "nadie", "seguir"];
/** Acciones de siempre que sí valen aquí; las demás (revelar, saltar…) no aplican. «siguiente» cierra el final. */
export const GENERICAS_NAVIDAD = new Set(["terminar", "pausar", "reanudar", "comenzar", "pasar-control", "siguiente"]);

/** Opciones que llegan del navegador, ya revisadas. */
export const limpiarOpcionesNavidad = (o: unknown): { primeroCambia: boolean } =>
  ({ primeroCambia: !(o && typeof o === "object" && (o as { primeroCambia?: unknown }).primeroCambia === false) });

const conEquipos = (cfg: Configuracion) => !!cfg.modalidad && cfg.modalidad !== "individual" && !!cfg.equipos?.length && cfg.jugadores.some(j => j.equipo);

/** Quiénes juegan el Jeopardy: los equipos si hay; si no, cada jugador. */
export const participantesJeopardy = (cfg: Configuracion) =>
  conEquipos(cfg) ? cfg.equipos!.filter(g => cfg.jugadores.some(j => j.equipo === g.id)).map(g => ({ id: g.id, nombre: g.nombre })) : cfg.jugadores.map(j => ({ id: j.id, nombre: j.nombre }));

/** Crea el estado navideño de una partida recién armada. */
export function crearNavidad(motor: "regalos" | "jeopardy", cfg: Configuracion, semilla: number, c: Contenido): { navidad: EstadoNavidad; totalRondas: number } {
  const az = crearAzar(semilla * 7 + 3);
  if (motor === "regalos") return { navidad: crearRegalos(cfg.jugadores.map(j => j.id), az, cfg.navidad?.primeroCambia !== false), totalRondas: cfg.jugadores.length };
  const t = crearJeopardy(participantesJeopardy(cfg), c.jeopardy ?? [], az);
  return { navidad: t, totalRondas: t.casillas.length };
}

/** Pone al día lo que leen las pantallas de siempre (ronda, puntos, turno, fase) y el privado del anfitrión. */
export function alDiaNavidad(e: EstadoPartida, t: EstadoNavidad, c: Contenido, cerrar = false): EstadoPartida {
  let n: EstadoNavidad = t, privado: Record<string, unknown> = {}, ronda: number, turnoDe: string | undefined, puntos: Record<string, number>;
  const fin = t.juego === "regalos" ? t.etapa === "final" : t.etapa.e === "final";
  if (t.juego === "regalos") {
    ronda = Math.min(t.regalos.length + 1, e.totalRondas);
    turnoDe = t.activo ?? undefined;
    puntos = Object.fromEntries(e.cfg.jugadores.map(j => [j.id, 0]));
  } else {
    const et = t.etapa;
    if (et.e === "pregunta" && e.control) privado = { [e.control]: { respuesta: respuestaDe(c.jeopardy ?? [], t.casillas[et.casilla]!.id) } };
    if (et.e === "visto" && et.respuesta === undefined) n = { ...t, etapa: { ...et, respuesta: respuestaDe(c.jeopardy ?? [], t.casillas[et.casilla]!.id) } };
    ronda = Math.min(t.casillas.filter(x => x.usada).length + (et.e === "pregunta" ? 1 : 0), e.totalRondas) || 1;
    turnoDe = undefined;
    const equipo = (id: string) => e.cfg.jugadores.find(j => j.id === id)?.equipo;
    puntos = Object.fromEntries(e.cfg.jugadores.map(j => [j.id, t.puntos[conEquipos(e.cfg) ? equipo(j.id) ?? "" : j.id] ?? 0]));
  }
  const terminar = fin && cerrar;
  const fase: EstadoPartida["fase"] = terminar ? "terminada" : fin ? "revelada" : "contestando";
  return {
    ...e, navidad: n, ronda, puntos, turnoDe, privado, fase, ...(fase === "revelada" ? { revelado: { fin: true } } : { revelado: undefined }),
    ...(terminar && e.fase !== "terminada" ? { bitacora: [...e.bitacora, { n: e.bitacora.length + 1, tipo: "terminada" }] } : {}),
  };
}

/**
 * Aplica una acción a una partida navideña. Devuelve el estado nuevo (sin subir versión: eso lo hace `aplicar`), el mismo
 * `e` si no vale, o `null` si es una acción general que debe seguir por el camino normal (pausar, comenzar…).
 */
export function aplicarNavidad(e: EstadoPartida, a: { tipo: string; que?: string; datos?: Record<string, unknown> }, c: Contenido): EstadoPartida | null {
  const t = e.navidad;
  if (!t) return null;
  if (a.tipo === "terminar") return alDiaNavidad(e, t.juego === "regalos" ? { ...t, etapa: "final", activo: null, prohibido: null } : terminarJeopardy(t), c, true);
  if (a.tipo === "siguiente") return e.fase === "revelada" ? alDiaNavidad(e, t, c, true) : e;
  if (GENERICAS_NAVIDAD.has(a.tipo)) return null;
  if (a.tipo !== "navidad" || e.pausada || e.fase === "terminada" || (e.cfg.explicar && !e.comenzada)) return e;
  const que = a.que ?? "", datos = a.datos ?? {};
  let n: EstadoNavidad = t;
  if (t.juego === "regalos" && DE_REGALOS.includes(que)) n = controlRegalos(t, que as ControlRegalos, datos);
  else if (t.juego === "jeopardy" && DE_JEOPARDY.includes(que)) n = controlJeopardy(t, que as ControlJeopardy, datos);
  return n === t ? e : alDiaNavidad(e, n, c);
}

/** Lugares del final. Robo de regalos: todos comparten el primero. Jeopardy: por puntos (el equipo entero). */
export function lugaresNavidad(e: EstadoPartida): { jugador: string; lugar: number }[] {
  const t = e.navidad;
  if (!t) return [];
  if (t.juego === "regalos") return e.cfg.jugadores.map(j => ({ jugador: j.id, lugar: 1 }));
  const lug = new Map(lugaresJeopardy(t).map(x => [x.id, x.lugar] as const));
  const eq = conEquipos(e.cfg);
  return e.cfg.jugadores.map(j => ({ jugador: j.id, lugar: lug.get(eq ? j.equipo ?? "" : j.id) ?? e.cfg.jugadores.length }));
}

/** Rondas jugadas para la XP: regalos abiertos o casillas usadas. */
export const rondasNavidad = (e: EstadoPartida) => {
  const t = e.navidad;
  return !t ? 0 : t.juego === "regalos" ? t.regalos.length : t.casillas.filter(x => x.usada).length;
};

/** Para las piezas generales (vistas, falsos, «Esperando a…»): nadie contesta; todo lo hace el anfitrión. */
export const mecanicaNavidad: Mecanica = {
  preparar: () => ({ privado: {} }),
  quienes: () => [],
  valida: () => false,
  puntuar: () => ({ puntos: {}, revelado: null }),
};
