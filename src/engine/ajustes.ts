// Control del anfitrión sobre una partida en curso (Elías, 25 dic 2026): puntos, turno, equipos, entrar o sacar gente,
// cambiar la pregunta y reabrir casillas. Llegan como filas `control` («admin-puntos»…), que solo valen si las mandó quien
// tiene el control. «Deshacer» no está aquí: necesita el historial y vive en `crearCinta` (nucleo.ts); «herramienta» vive en partida.ts.
// Puro. Lo que no vale devuelve el mismo estado.
import { crearAzar } from "./azar";
import type { Contenido, EstadoPartida } from "./partida";
import { alDiaNavidad } from "./navidad/enPartida";
import { agregarJeopardy, cambiarPregunta, quitarJeopardy, type EstadoJeopardy } from "./navidad/jeopardy";
import { agregarRegalos, quitarRegalos, turnoRegalos } from "./navidad/regalos";

export const CONTROLES_ADMIN = ["puntos", "equipo", "quitar", "agregar", "turno", "carta", "casilla", "deshacer", "herramienta"] as const;
export type ControlAdmin = (typeof CONTROLES_ADMIN)[number];
export const TOPE_PUNTOS = 100000;
const MAX_JUGADORES = 16;

/** Juegos con papeles secretos o tablero propio: ahí cambiar gente o cartas rompería la partida (el tablero ya tiene «Sacar»). */
const CERRADOS = new Set(["rol-secreto", "aldeanos", "tablero"]);
type Forma = Pick<EstadoPartida, "motor"> & { cfg?: { modalidad?: string } };
export const puedeCambiarGente = (e: Forma) => !CERRADOS.has(e.motor) && e.cfg?.modalidad !== "parejas" && e.motor !== "pareja" && e.motor !== "dados";
export const puedeCambiarCarta = (e: Pick<EstadoPartida, "motor">) => !CERRADOS.has(e.motor) && e.motor !== "regalos";

const texto = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");
const enEquipos = (e: EstadoPartida) => (e.cfg.modalidad === "equipos" || e.cfg.modalidad === "sexos") && !!e.cfg.equipos?.length && e.cfg.jugadores.some(j => j.equipo);
const sin = <T,>(m: Record<string, T>, j: string) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== j));

/**
 * Vuelve a armar la ronda abierta y deja el turno en `de`. Para que salga esa persona se pone por un momento en el lugar de
 * la que tocaba; el orden de la mesa (y con él los colores) no cambia.
 */
export function rearmar(e: EstadoPartida, preparar: (e: EstadoPartida) => EstadoPartida, de?: string): EstadoPartida {
  const n = preparar(e);
  if (!de || !n.turnoDe || n.turnoDe === de) return n;
  const js = [...e.cfg.jugadores], i = js.findIndex(j => j.id === n.turnoDe), k = js.findIndex(j => j.id === de);
  if (i < 0 || k < 0) return n;
  [js[i], js[k]] = [js[k]!, js[i]!];
  const m = preparar({ ...e, cfg: { ...e.cfg, jugadores: js } });
  return m.turnoDe === de ? { ...m, cfg: e.cfg } : n;
}

export function aplicarAjuste(e: EstadoPartida, que: ControlAdmin, d: Record<string, unknown>, c: Contenido, preparar: (e: EstadoPartida) => EstadoPartida): EstadoPartida {
  const abierta = e.fase === "contestando", ids = e.cfg.jugadores.map(j => j.id), nav = e.navidad;
  const jeo = nav?.juego === "jeopardy" ? nav : null, reg = nav?.juego === "regalos" ? nav : null;
  const jeopardy = (t: EstadoJeopardy, base: EstadoPartida = e) => (t === jeo && base === e ? e : alDiaNavidad(base, t, c));
  switch (que) {
    case "puntos": {
      const quien = texto(d.quien, 60), n = d.puntos;
      if (typeof n !== "number" || !Number.isInteger(n) || n === 0 || Math.abs(n) > 10000) return e;
      const suma = (x: number) => Math.min(TOPE_PUNTOS, Math.max(0, x + n));
      if (jeo) return quien in jeo.puntos ? jeopardy({ ...jeo, puntos: { ...jeo.puntos, [quien]: suma(jeo.puntos[quien]!) } }) : e;
      if (reg || e.motor === "tablero" || !ids.includes(quien)) return e;
      return { ...e, puntos: { ...e.puntos, [quien]: suma(e.puntos[quien] ?? 0) } };
    }
    case "turno": {
      const quien = texto(d.quien, 60);
      if (jeo) {
        const i = jeo.participantes.findIndex(p => p.id === quien), et = jeo.etapa;
        if (i < 0 || et.e === "final") return e;
        if (et.e === "pregunta") return et.fallaron?.includes(quien) || et.responde === quien ? e : jeopardy({ ...jeo, etapa: { ...et, responde: quien } });
        return i === jeo.turno ? e : jeopardy({ ...jeo, turno: i });
      }
      if (reg) { const t = turnoRegalos(reg, quien); return t === reg ? e : alDiaNavidad(e, t, c); }
      if (!abierta || CERRADOS.has(e.motor) || !e.turnoDe || e.turnoDe === quien || !ids.includes(quien)) return e;
      const n = rearmar(e, preparar, quien);
      return n.turnoDe === quien ? n : e;
    }
    case "carta": {
      if (jeo) return jeopardy(cambiarPregunta(jeo, c.jeopardy ?? [], crearAzar(e.semilla * 13 + e.version * 101)));
      if (!abierta || !puedeCambiarCarta(e)) return e;
      return rearmar({ ...e, cambios: e.cambios + 1 }, preparar, e.turnoDe);
    }
    case "casilla": {
      const i = d.casilla;
      if (!jeo || jeo.etapa.e !== "elegir" || typeof i !== "number" || !jeo.casillas[i]) return e;
      const casillas = jeo.casillas.map((x, k) => (k === i ? { ...x, usada: !x.usada, acerto: undefined } : x));
      return casillas.every(x => x.usada) ? e : jeopardy({ ...jeo, casillas });
    }
    case "equipo": {
      const jugador = texto(d.jugador, 60), equipo = texto(d.equipo, 60), j = e.cfg.jugadores.find(x => x.id === jugador);
      if (!enEquipos(e) || !j || j.equipo === equipo || !e.cfg.equipos!.some(g => g.id === equipo) || !puedeCambiarGente(e)) return e;
      // Un equipo no se puede quedar sin nadie.
      if (e.cfg.jugadores.filter(x => x.equipo === j.equipo).length < 2) return e;
      const n: EstadoPartida = { ...e, cfg: { ...e.cfg, jugadores: e.cfg.jugadores.map(x => (x === j ? { ...x, equipo } : x)) } };
      return nav ? alDiaNavidad(n, nav, c) : n;
    }
    case "quitar": {
      const jugador = texto(d.jugador, 60), j = e.cfg.jugadores.find(x => x.id === jugador);
      if (!j || ids.length < 3 || jugador === e.control || !puedeCambiarGente(e)) return e;
      // Fuera del Jeopardy (que saca al equipo completo), un equipo no se puede quedar sin nadie.
      if (!jeo && enEquipos(e) && !e.cfg.jugadores.some(x => x !== j && x.equipo === j.equipo)) return e;
      const cfg = { ...e.cfg, jugadores: e.cfg.jugadores.filter(x => x !== j) };
      const n: EstadoPartida = { ...e, cfg, puntos: sin(e.puntos, jugador), retos: sin(e.retos, jugador), manos: sin(e.manos, jugador), respuestas: sin(e.respuestas, jugador) };
      if (reg) return alDiaNavidad(n, quitarRegalos(reg, jugador), c);
      if (jeo) {
        const suyo = enEquipos(e) ? j.equipo! : jugador;
        if (enEquipos(e) && cfg.jugadores.some(x => x.equipo === suyo)) return alDiaNavidad(n, jeo, c);
        const t = quitarJeopardy(jeo, suyo);
        return t === jeo ? e : alDiaNavidad(n, t, c);
      }
      return abierta ? rearmar(n, preparar, e.turnoDe === jugador ? undefined : e.turnoDe) : n;
    }
    case "agregar": {
      const jugador = texto(d.jugador, 60), nombre = texto(d.nombre, 40);
      if (jugador.length < 1 || !nombre || ids.includes(jugador) || ids.length >= MAX_JUGADORES || !puedeCambiarGente(e)) return e;
      let equipo: string | undefined;
      if (enEquipos(e)) {
        const cuantos = (g: string) => e.cfg.jugadores.filter(x => x.equipo === g).length;
        equipo = e.cfg.equipos!.find(g => g.id === d.equipo)?.id ?? [...e.cfg.equipos!].sort((a, b) => cuantos(a.id) - cuantos(b.id))[0]!.id;
      }
      const n: EstadoPartida = {
        ...e, cfg: { ...e.cfg, jugadores: [...e.cfg.jugadores, { id: jugador, nombre, ...(equipo ? { equipo } : {}) }] },
        puntos: { ...e.puntos, [jugador]: 0 }, retos: { ...e.retos, [jugador]: 0 }, manos: { ...e.manos, [jugador]: [] },
      };
      if (reg) { const t = agregarRegalos(reg, jugador); return t === reg ? e : alDiaNavidad(n, t, c); }
      if (jeo) return alDiaNavidad(n, equipo ? agregarJeopardy(jeo, { id: equipo, nombre: e.cfg.equipos!.find(g => g.id === equipo)!.nombre }) : agregarJeopardy(jeo, { id: jugador, nombre }), c);
      return abierta ? rearmar(n, preparar, e.turnoDe) : n;
    }
    default: return e;
  }
}
