// ALV Tablero dentro del motor de ALV (Elías, 18 dic 2026). El tablero vive en `EstadoPartida.tablero`; las jugadas de cada
// jugador llegan como «contestar» y lo que decide el anfitrión como acción `tablero` (fila `control` con `que: "tablero-…"`).
// Aquí se traduce de un lado al otro y se mantienen al día los campos que leen las pantallas de siempre (ronda, puntos, carta).
// Solo importa tipos de `../partida`: así no hay ciclo al cargar (igual que `aldeanos.ts`).

import { crearAzar, type Azar } from "../azar";
import { cartasPermitidas } from "../filtros";
import type { AccionSinId, Contenido, EstadoPartida, Mecanica } from "../partida";
import type { Configuracion } from "../types";
import {
  aplicarJugada, controlTablero, crearTablero, enTurno, ordenFinal, retosParaXp, rondasTablero, validaJugada,
  type ContextoTablero, type ControlTablero, type EstadoTablero, type IdMiniTablero, type OpcionesTablero,
} from "./tablero";
import { JUEGOS_TABLERO } from "./juegos";

export { JUEGOS_TABLERO, sirveEnTablero } from "./juegos";
export const MINIS_TABLERO: IdMiniTablero[] = ["bala", "desenfunda", "martillazo", "alto", "paracaidas", "plataforma"];
/** Todo lo que se puede elegir en `tablero.juegos`. */
export const TODOS_TABLERO: string[] = [...Object.keys(JUEGOS_TABLERO).map(x => `juego:${x}`), ...MINIS_TABLERO.map(x => `mini:${x}`)];
/** Lo que el anfitrión puede mandar al tablero (fila `control` con `que: "tablero-<esto>"`). */
export const CONTROLES_TABLERO: ControlTablero[] = ["cumplio", "tirar-por", "salio", "mj-podio", "mj-saltar", "mj-manual"];
/** Acciones de siempre que sí valen en el tablero; las demás (revelar, siguiente, saltar…) no aplican. */
export const GENERICAS_TABLERO = new Set(["terminar", "pausar", "reanudar", "comenzar", "pasar-control"]);

/** Opciones que llegan del navegador, ya revisadas. */
export function limpiarOpcionesTablero(o: unknown): OpcionesTablero {
  const x = (o && typeof o === "object" ? o : {}) as Record<string, unknown>;
  const largo = x.largo === "corta" || x.largo === "larga" ? x.largo : "normal";
  const minis = Array.isArray(x.minijuegos) ? MINIS_TABLERO.filter(m => (x.minijuegos as unknown[]).includes(m)) : MINIS_TABLERO;
  const base = { largo, social: x.social !== false, ...(x.sinControles === true ? { sinControles: true } : {}) } as const;
  const juegos = Array.isArray(x.juegos) ? TODOS_TABLERO.filter(j => (x.juegos as unknown[]).includes(j)) : [];
  if (juegos.length) return { ...base, minijuegos: MINIS_TABLERO.filter(m => juegos.includes(`mini:${m}`)), juegos };
  return { ...base, minijuegos: minis.length ? minis : MINIS_TABLERO };
}

export const rondasDeTablero = (n: number, o: OpcionesTablero) => rondasTablero(n, o.largo);

export function crearTableroPartida(cfg: Configuracion, semilla: number): EstadoTablero {
  return crearTablero(cfg.jugadores.map(j => j.id), cfg.tablero ?? limpiarOpcionesTablero(undefined), crearAzar(semilla));
}

/** Azar de cada paso: el mismo en cada aparato al reconstruir (la versión sube igual con las mismas acciones). */
const azarDe = (e: EstadoPartida): Azar => crearAzar(e.semilla * 1009 + e.version * 31 + 17);

/** Cartas sociales permitidas: Verdad o reto con los filtros de la sala (lugar, Temperatura, Voltaje, Drunk, quitadas). */
function sociales(e: EstadoPartida, c: Contenido): ContextoTablero["sociales"] {
  if (!e.cfg.tablero?.social) return [];
  const n = e.cfg.jugadores.length;
  return cartasPermitidas(e.cfg, c.cartas, ["verdad", "reto"])
    .filter(x => !x.pidePareja && x.minJugadores <= n)
    .map(x => ({ id: x.id, ...(x.contacto ? { contacto: true } : {}), ...(x.drunk ? { trago: true } : {}), ...(/\{(alguien|pareja)\}/.test(x.texto) ? { nombra: true } : {}) }));
}

const nombre = (e: EstadoPartida, id?: string) => e.cfg.jugadores.find(j => j.id === id)?.nombre ?? "alguien";

/** Pone al día lo que leen las pantallas de siempre. */
function alDia(e: EstadoPartida, t: EstadoTablero, c: Contenido, cerrar = false): EstadoPartida {
  const et = t.etapa;
  let carta: EstadoPartida["carta"];
  if (et.e === "casilla" && et.tipo === "social" && et.carta) {
    const x = c.cartas.find(k => k.id === et.carta);
    if (x) carta = { id: x.id, texto: x.texto.replaceAll("{alguien}", nombre(e, et.receptor)).replaceAll("{pareja}", nombre(e, et.receptor)), tipo: x.mazo };
  }
  const puntos = Object.fromEntries(e.cfg.jugadores.map(j => [j.id, t.jugadores[j.id]?.coronas ?? 0]));
  const retos = Object.fromEntries(e.cfg.jugadores.map(j => { const x = t.jugadores[j.id]; return [j.id, x ? retosParaXp(x) : 0]; }));
  // Al llegar al final se queda en pantalla (con los premios sorpresa) hasta que el anfitrión toca «Ver resultados»;
  // «Terminar» antes de tiempo cierra de una vez.
  const fin = et.e === "final" && cerrar;
  const fase: EstadoPartida["fase"] = fin ? "terminada" : et.e === "final" ? "revelada" : "contestando";
  return {
    ...e, tablero: t, ronda: Math.min(t.ronda, e.totalRondas), puntos, retos, turnoDe: enTurno(t),
    fase, ...(fase === "revelada" ? { revelado: { fin: true } } : {}), ...(carta ? { carta } : { carta: undefined }),
    ...(fin && e.fase !== "terminada" ? { bitacora: [...e.bitacora, { n: e.bitacora.length + 1, tipo: "terminada" }] } : {}),
  };
}

/**
 * Aplica una acción a una partida de tablero. Devuelve el estado nuevo (sin subir versión: eso lo hace `aplicar`),
 * el mismo `e` si no vale, o `null` si es una acción de siempre que debe seguir por el camino normal.
 */
export function aplicarTablero(e: EstadoPartida, a: { tipo: string; jugador?: string; valor?: unknown; que?: string; datos?: Record<string, unknown> }, c: Contenido): EstadoPartida | null {
  if (GENERICAS_TABLERO.has(a.tipo)) {
    if (a.tipo !== "terminar") return null;
    // Terminar antes: el lugar sale de lo que hay (coronas y monedas), sin premios sorpresa.
    return e.tablero ? { ...alDia(e, { ...e.tablero, etapa: { e: "final" } }, c, true) } : null;
  }
  const t = e.tablero;
  if (t && a.tipo === "siguiente" && t.etapa.e === "final" && e.fase === "revelada") return alDia(e, t, c, true);
  if (!t || e.pausada || e.fase === "terminada" || (e.cfg.explicar && !e.comenzada)) return e;
  const ctx: ContextoTablero = { sociales: sociales(e, c) };
  let n = t;
  if (a.tipo === "contestar" && typeof a.jugador === "string") n = aplicarJugada(t, a.jugador, a.valor, azarDe(e), ctx);
  // «Tirar por él»: la espera de 60 s la cuenta la pantalla del anfitrión; el motor confía en su fila (solo él la manda).
  else if (a.tipo === "tablero" && CONTROLES_TABLERO.includes(a.que as ControlTablero)) n = controlTablero(t, a.que as ControlTablero, a.datos ?? {}, azarDe(e), ctx);
  return n === t ? e : alDia(e, n, c);
}

/** Lugares del final: por coronas y luego monedas (empates comparten lugar). */
export const lugaresTablero = (e: EstadoPartida) => (e.tablero ? ordenFinal(e.tablero) : []);

/** Quién debe hacer algo ahora (para «Esperando a…» y para los jugadores de prueba). */
function quienes(e: EstadoPartida): string[] {
  const t = e.tablero;
  if (!t || e.fase !== "contestando") return [];
  const et = t.etapa, vivo = (j: string) => !t.jugadores[j]?.fuera, yo = enTurno(t);
  switch (et.e) {
    case "tirar": case "moviendo": return [yo];
    case "casilla":
      if (et.tipo === "social") return et.consentimiento === "pendiente" && et.receptor ? [et.receptor] : [yo];
      if (et.tipo === "duelo") return et.rival ? [yo, et.rival].filter(j => vivo(j) && !(et.tiempos && j in et.tiempos)) : [yo];
      return [yo];
    case "minijuego": return et.mini === "reloj" ? t.orden.filter(j => vivo(j) && !(et.tiempos && j in et.tiempos)) : [];
    default: return [];
  }
}

/** La mecánica para las piezas generales del motor (vistas, falsos, «Esperando a…»). El tablero no usa rondas reveladas. */
export const mecanicaTablero: Mecanica = {
  preparar: () => ({ privado: {} }),
  quienes,
  valida: (e, j, v) => !!e.tablero && validaJugada(e.tablero, j, v),
  puntuar: () => ({ puntos: {}, revelado: null }),
};

/** Lo que juega un falso: tira, elige desvío al azar, compra la corona si puede, no compra objetos, acepta el contacto. */
export function respuestaTablero(e: EstadoPartida, j: string, az: Azar): AccionSinId | null {
  const t = e.tablero;
  if (!t || !quienes(e).includes(j)) return null;
  const et = t.etapa, mio = enTurno(t) === j;
  const contesta = (valor: unknown): AccionSinId | null => (validaJugada(t, j, valor) ? { tipo: "contestar", jugador: j, valor } : null);
  switch (et.e) {
    case "tirar": return mio ? contesta({ que: "tirar" }) : null;
    case "moviendo":
      return et.pregunta === "desvio" ? contesta({ que: "desvio", i: az.entero(2) }) : et.pregunta === "corona" ? contesta({ que: "corona", si: true }) : contesta({ que: "tienda" });
    case "casilla":
      if (et.tipo === "social") return et.receptor === j && et.consentimiento === "pendiente" ? contesta({ que: "consiente", si: az.siguiente() < 0.8 }) : null;
      if (et.tipo === "duelo") {
        if (!et.rival) return contesta({ que: "rival", a: az.elegir(t.orden.filter(x => x !== j && !t.jugadores[x]!.fuera)) });
        return contesta({ que: "duelo", ms: 200 + az.entero(400) });
      }
      return null;
    case "minijuego": return et.mini === "reloj" ? contesta({ que: "reloj", ms: 4000 + az.entero(2001) }) : null;
    default: return null;
  }
}
