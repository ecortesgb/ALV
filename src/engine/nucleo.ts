// Núcleo del motor de la sala, sin React, sin navegador y sin Supabase: se puede correr en el navegador o en Deno
// (Edge Function, Fase 1 del motor en el servidor). Antes vivía dentro de roles/pantalla/motor.ts; ese archivo lo
// reexporta y conserva solo lo que necesita el navegador (useMotor, timers, enlace con la base).
// Las reglas no se cambian aquí: siguen en partida.ts y vistas.ts. Este archivo solo traduce filas guardadas a
// acciones, reconstruye la partida, arma lo que se publica y calcula las señales del reloj lógico.
import { CONTENIDO } from "../content";
import { ESCENARIOS, JUEGOS } from "../content/catalogo";
import { aplicar, conEliminacion, conVerdadReto, crearPartida, enCarga, etapaImpostor, etapaVR, HERRAMIENTAS_VR, maxImpostores, parejasPorDecidir, limpiarTrivia, SEGUNDOS_TRIVIA, type Accion, type EstadoPartida, type HerramientaVR } from "./partida";
import { adultoPorEjes } from "./filtros";
import { limpiarSalieron } from "./yaSalieron";
import { MOTORES_CON_COMODINES } from "../content/comodinesPartida";
import type { Configuracion, EjesPartida, Jugador, NivelEje, OpcionesPartida } from "./types";
import { CONTROLES_TABLERO, limpiarOpcionesTablero, rondasDeTablero } from "./tablero/enPartida";
import { CONTROLES_NAVIDAD, esNavidad } from "./navidad/enPartida";
import { CONTROLES_ADMIN, type ControlAdmin } from "./ajustes";
import type { ControlTablero } from "./tablero/tablero";
import { vistaJugador, vistaPublica } from "./vistas";

/** Misma forma que la fila de `servicios/enlace.ts` (se repite aquí para no depender de servicios). */
export type TipoFila = "contestar" | "carta" | "pista" | "control" | "comodin";
export interface FilaAccion { id: string; jugador: string; tipo: TipoFila; datos: Record<string, unknown>; creada: string }

export interface Arranque { semilla: number; juego: string; rondas: number; cfg: Configuracion }
export const SUSPENSO_MS = 2000;
/** P-03: sin respuesta de alguien, a los 20 s el anfitrión elige esperar o seguir sin él. «Esperar» rearma el mismo intervalo. */
export const ESPERA_MS = 20000;
export const CONTROL_SIMPLE = new Set(["pausar", "reanudar", "saltar", "seguir-sin", "esperar", "revelar", "siguiente", "terminar", "ruleta", "tiempo", "comenzar", "discutir"]);

/** Parejas por orden de llegada (1 con 2, 3 con 4…). Solo si son pares. */
export function conParejas(miembros: { id: string; nombre: string }[]) {
  return miembros.map((m, i) => ({ id: m.id, nombre: m.nombre, ...(miembros.length % 2 === 0 ? { parejaDe: miembros[i % 2 === 0 ? i + 1 : i - 1]!.id } : {}) }));
}

/** Nivel 1 a 3 válido (lo que llega del navegador no es confiable). */
const nivelEje = (x: unknown): NivelEje => (x === 2 || x === 3 ? x : 1);
/** Temperatura + Voltaje del configurador, ya revisados. */
export function ejesDe(op: OpcionesPartida): (EjesPartida & { drunk: boolean }) | null {
  if (!op.ejes || typeof op.ejes !== "object") return null;
  return { temperatura: nivelEje(op.ejes.temperatura), voltaje: nivelEje(op.ejes.voltaje), drunk: op.ejes.drunk === true };
}
/** Equivalente en la escala vieja de 4 niveles (solo para el rango de cada juego): 1 → 1, 2 → 3, 3 → 4. */
export const intensidadVieja = (e: EjesPartida) => ([1, 1, 3, 4] as const)[Math.max(e.temperatura, e.voltaje)]!;

/** Juegos donde el temporizador por turno funciona hoy. */
export const JUEGOS_CON_TEMPORIZADOR = ["impostor", "verdad-reto", "aldeanos"];

/** Nombres de los grupos de cada tipo de partida. */
export const GRUPOS_EQUIPOS = [{ id: "a", nombre: "Equipo A" }, { id: "b", nombre: "Equipo B" }, { id: "c", nombre: "Equipo C" }, { id: "d", nombre: "Equipo D" }] as const;
export const GRUPOS_SEXOS = [{ id: "ellas", nombre: "Ellas" }, { id: "ellos", nombre: "Ellos" }] as const;

/**
 * Grupos de la partida según el tipo. Parejas: por orden de llegada (1 con 2, 3 con 4…), pide número par.
 * Equipos y guerra de sexos: cada jugador con su grupo en `grupos`; pide al menos dos grupos con gente.
 * Devuelve null si no se puede armar.
 */
/** Nombre de grupo que puso el anfitrión, limpio (sin saltos ni controles, 1 a 20 letras), o undefined. */
export function nombreGrupo(op: OpcionesPartida, id: string): string | undefined {
  const n = op.nombres?.[id];
  if (typeof n !== "string") return undefined;
  const sinControl = [...n].filter(c => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127).join("");
  const limpio = sinControl.replace(/\s+/g, " ").trim().slice(0, 20);
  return limpio || undefined;
}

/** `soloParejas`: juegos hechos para parejas; ahí dos personas bastan y juegan sin rivales (no se arma ningún grupo). */
export function armarGrupos(jugadores: Jugador[], op: OpcionesPartida, soloParejas = false): { jugadores: Jugador[]; equipos?: { id: string; nombre: string }[] } | null {
  if (soloParejas && op.modalidad === "parejas" && jugadores.length === 2) return { jugadores };
  const r = armarGruposBase(jugadores, op);
  if (!r?.equipos || !op.nombres) return r;
  return { ...r, equipos: r.equipos.map(g => ({ ...g, nombre: nombreGrupo(op, g.id) ?? g.nombre })) };
}

function armarGruposBase(jugadores: Jugador[], op: OpcionesPartida): { jugadores: Jugador[]; equipos?: { id: string; nombre: string }[] } | null {
  const tipo = op.modalidad ?? "individual";
  if (tipo === "individual") return { jugadores };
  if (tipo === "parejas") {
    if (jugadores.length < 4 || jugadores.length % 2 !== 0) return null;
    // Parejas que eligió el anfitrión (p1, p2…, dos por pareja). Sin ellas, por orden de llegada como siempre.
    const elegidas = op.grupos && jugadores.every(j => /^p\d+$/.test(op.grupos![j.id] ?? "")) ? op.grupos : null;
    if (elegidas) {
      const ids = [...new Set(jugadores.map(j => elegidas[j.id]!))];
      const de = (g: string) => jugadores.filter(j => elegidas[j.id] === g);
      if (ids.some(g => de(g).length !== 2)) return null;
      const orden = ids.sort((x, y) => Number(x.slice(1)) - Number(y.slice(1)));
      // La pareja del motor (¿Cuánto conoces?, Dados HOT, {pareja}) es la que eligió el anfitrión, no la del orden de llegada
      // (auditoría 28 nov: antes se quedaba `parejaDe` por llegada y la pregunta y los puntos iban a parejas distintas).
      return {
        jugadores: jugadores.map(j => ({ ...j, equipo: elegidas[j.id]!, parejaDe: de(elegidas[j.id]!).find(o => o.id !== j.id)!.id })),
        equipos: orden.map(g => ({ id: g, nombre: de(g).map(j => j.nombre).join(" y ") })),
      };
    }
    const equipos: { id: string; nombre: string }[] = [];
    const con = jugadores.map((j, i) => ({ ...j, equipo: `p${Math.floor(i / 2) + 1}` }));
    for (let i = 0; i < jugadores.length; i += 2) equipos.push({ id: `p${i / 2 + 1}`, nombre: `${jugadores[i]!.nombre} y ${jugadores[i + 1]!.nombre}` });
    return { jugadores: con, equipos };
  }
  const posibles: readonly { id: string; nombre: string }[] = tipo === "sexos" ? GRUPOS_SEXOS : GRUPOS_EQUIPOS;
  const de = (id: string) => op.grupos?.[id];
  if (jugadores.some(j => !posibles.some(g => g.id === de(j.id)))) return null;
  const usados = posibles.filter(g => jugadores.some(j => de(j.id) === g.id));
  if (usados.length < 2) return null;
  return { jugadores: jugadores.map(j => ({ ...j, equipo: de(j.id)! })), equipos: usados.map(g => ({ ...g })) };
}

/**
 * Configuración y arranque de una partida. La semilla la pone quien llama (el navegador hoy, el servidor después).
 * `op` trae lo del configurador (tipo de partida, escenario, instrumento y opciones del juego). El impostor siempre
 * arranca con eliminación (Maestro v1.44); el modo clásico solo queda para reconstruir partidas guardadas antes.
 * Devuelve null si el juego no corre en el motor, faltan jugadores o los grupos no se pueden armar.
 */
export function armarArranque(miembros: { id: string; nombre: string }[], juego: string, rondas: number, intensidad: 1 | 2 | 3 | 4, semilla: number, op: OpcionesPartida = {}): Arranque | null {
  const def = JUEGOS.find(j => j.id === juego);
  if (!def?.motor || miembros.length < def.minJugadores || (def.motor === "regalos" && miembros.length > 14)) return null;
  const grupos = armarGrupos(conParejas(miembros), op, !!def.soloParejas);
  if (!grupos) return null;
  const escenario = op.escenario ? ESCENARIOS.find(x => x.id === op.escenario && x.activo) : undefined;
  // Temperatura + Voltaje (Maestro v1.52): con ejes, el nivel viejo se calcula de ellos, Drunk es su propio interruptor
  // y lo adulto se abre con Extremo o Sobrecarga. Sin ejes, todo como antes (partidas guardadas iguales).
  const ejes = ejesDe(op);
  const viejo = ejes ? intensidadVieja(ejes) : intensidad;
  const salieron = limpiarSalieron(op.yaSalieron);
  const quitadas = limpiarSalieron(op.quitadas);
  const trivia = def.motor === "trivia" ? limpiarTrivia(op.trivia) : undefined;
  const cfg: Configuracion = {
    jugadores: grupos.jugadores, lugar: escenario?.lugar ?? "cualquiera", intensidad: Math.max(def.intensidadMin, Math.min(def.intensidadMax, viejo)) as 1 | 2 | 3 | 4,
    dificultad: 2, adulto: ejes ? adultoPorEjes(ejes) || !!def.adulto : intensidad >= 3 || !!def.adulto, drunk: ejes ? ejes.drunk : intensidad >= 2, turno: op.turno === "ruleta" ? "ruleta" : "orden",
    ...(ejes ? { ejes: { temperatura: ejes.temperatura, voltaje: ejes.voltaje } } : {}),
    ...(escenario ? { escenario: escenario.id } : {}),
    ...(op.modalidad && op.modalidad !== "individual" && grupos.equipos ? { modalidad: op.modalidad, equipos: grupos.equipos } : {}),
    ...(op.explicar ? { explicar: true } : {}),
    // Temporizador por turno: solo en los juegos que tienen turnos con tiempo (6A.11 C6), entre 10 y 180 s.
    ...(op.temporizador && JUEGOS_CON_TEMPORIZADOR.includes(juego) ? { temporizador: Math.round(Math.min(180, Math.max(10, op.temporizador))) } : {}),
    // Sin repetir entre noches y voto secreto (Elías, 27 nov): solo si el configurador los manda; sin ellos, todo igual.
    ...(salieron ? { yaSalieron: salieron } : {}),
    ...(quitadas ? { quitadas } : {}),
    ...(trivia && Object.keys(trivia).length ? { trivia } : {}),
    // Trivia: 15 s por pregunta. En un solo teléfono no hay reloj: cada quien contesta a su turno.
    ...(def.motor === "trivia" && !trivia?.sinRapidez ? { temporizador: SEGUNDOS_TRIVIA } : {}),
    ...(op.votoSecreto === true && def.motor === "senalar" ? { votoSecreto: true } : {}),
    ...(op.minoriaBebe === true && def.motor === "votacion" ? { minoriaBebe: true } : {}),
    // Comodines de la colección (Maestro v1.72): solo en los juegos donde ya sirven y si el anfitrión no los apagó.
    ...(op.comodines !== false && MOTORES_CON_COMODINES.includes(def.motor) ? { comodines: true, ...(op.cartasNuevas ? { cartasNuevas: true } : {}) } : {}),
  };
  if (juego === "verdad-reto") {
    // Verdad o reto siempre arranca con elección y herramienta (Maestro 6A.6 B); el modo anterior queda para partidas guardadas.
    const h = HERRAMIENTAS_VR.includes(op.herramienta as HerramientaVR) ? (op.herramienta as HerramientaVR) : "orden";
    cfg.verdadReto = { herramienta: h };
  }
  if (def.motor === "rol-secreto") {
    cfg.impostor = {
      cantidad: Math.min(Math.max(1, Math.floor(op.impostor?.cantidad ?? 1)), maxImpostores(miembros.length)),
      tema: typeof op.impostor?.tema === "string" ? op.impostor.tema.slice(0, 40) : null,
      // Reglas de la nave (Elías, 24 nov): solo si el configurador las pide; sin ellas, la partida es la de v1.44.
      ...(op.impostor?.nave ? {
        nave: true, votos: op.impostor.votos === "secretos" ? "secretos" as const : "visibles" as const,
        revelar: op.impostor.revelar !== false, castigo: op.impostor.castigo !== false,
      } : {}),
      // Última oportunidad del impostor atrapado (Elías, 16 dic): solo si el configurador la pide.
      ...((op.impostor?.nave || op.impostor?.papeles) && op.impostor.adivina === true ? { adivina: true } : {}),
      ...((op.impostor?.nave || op.impostor?.papeles) && op.impostor.bufon === true ? { bufon: true } : {}),
      // Papeles en la mesa (Elías, 24 nov): implica la nave; usa las categorías de la nave.
      ...(op.impostor?.papeles ? {
        nave: true, papeles: true, pista: op.impostor.pista === true,
        votos: op.impostor.votos === "secretos" ? "secretos" as const : "visibles" as const,
        revelar: op.impostor.revelar !== false, castigo: op.impostor.castigo !== false,
      } : {}),
    };
    // Se juega hasta atrapar a los impostores: una vuelta por jugador alcanza (cada vuelta sale uno, salvo empate).
    return { semilla, juego, rondas: Math.max(3, miembros.length), cfg };
  }
  if (esNavidad(def.motor)) {
    // Navidad en familia: sin niveles ni cartas; Robo de regalos individual, Jeopardy individual o por equipos.
    return { semilla, juego, rondas: def.motor === "regalos" ? grupos.jugadores.length * 3 : 25, cfg };
  }
  if (def.motor === "tablero") {
    // ALV Tablero: individual; las rondas salen del número de jugadores y del largo elegido.
    cfg.tablero = limpiarOpcionesTablero(op.tablero);
    return { semilla, juego, rondas: rondasDeTablero(grupos.jugadores.length, cfg.tablero), cfg };
  }
  if (def.motor === "aldeanos") {
    // Opciones validadas: lo que llega del navegador no es confiable. Cada ronda es una noche, un día o un disparo.
    const a = op.aldeanos && typeof op.aldeanos === "object" ? op.aldeanos : {};
    cfg.aldeanos = {
      revelar: a.revelar !== false, votos: a.votos === "secretos" ? "secretos" : "visibles",
      castigo: a.castigo !== false, especiales: a.especiales !== false,
    };
    return { semilla, juego, rondas: 4 * miembros.length, cfg };
  }
  const base = Math.max(3, Math.min(20, rondas));
  // Turnos parejos (Elías, 28 nov): en los juegos donde el turno va en orden, las rondas se redondean a un múltiplo del
  // número de jugadores para que a todos les toque lo mismo. Con ruleta o botella el turno es al azar y no se toca.
  const enOrden = (def.motor === "conteo" || def.motor === "turnos-cartas") && cfg.turno !== "ruleta"
    && (!cfg.verdadReto || cfg.verdadReto.herramienta === "orden");
  return { semilla, juego, rondas: enOrden ? rondasParejas(base, grupos.jugadores.length) : base, cfg };
}

/** Múltiplo de `n` más cercano a `rondas` (al menos una vuelta), sin pasar de 20 rondas. */
export function rondasParejas(rondas: number, n: number): number {
  if (n < 2) return rondas;
  const tope = Math.floor(20 / n) * n;
  return Math.min(tope, Math.max(n, Math.round(rondas / n) * n));
}

/** Traduce una fila guardada a una acción del motor. Lo de control solo vale si lo mandó quien tiene el control. */
export function aAccion(f: FilaAccion, controlan: string[]): Accion | null {
  const d = f.datos, id = f.id;
  if (f.tipo === "control" && d.que === "por" && controlan.includes(f.jugador)) {
    const jugador = d.jugador, tipo = d.tipo, datos = d.datos;
    if (typeof jugador !== "string" || !/^(?:cpu|inv)-[a-z0-9]{10}$/.test(jugador) || !datos || typeof datos !== "object" || Array.isArray(datos)) return null;
    const jugada = datos as Record<string, unknown>;
    if (tipo === "contestar") return { id, tipo, jugador, valor: jugada.valor };
    if (tipo === "carta") {
      if (jugada.que === "visto") return { id, tipo: "visto", jugador };
      if (jugada.que === "apunta" && typeof jugada.a === "string") return { id, tipo: "apuntar", jugador, a: jugada.a };
      if (jugada.que === "camino" && (jugada.i === 0 || jugada.i === 1)) return { id, tipo: "camino", jugador, i: jugada.i };
      if (typeof jugada.carta === "string") return { id, tipo: "usar-carta", jugador, carta: jugada.carta };
      return null;
    }
    if (tipo === "pista" && typeof jugada.texto === "string") return { id, tipo, jugador, texto: jugada.texto };
    return null;
  }
  if (f.tipo === "contestar") return { id, tipo: "contestar", jugador: f.jugador, valor: d.valor };
  // Papeles en la mesa: «Ya lo vi» viaja como fila `carta` (tipo que la base ya acepta, sin migración).
  if (f.tipo === "carta" && d.que === "visto") return { id, tipo: "visto", jugador: f.jugador };
  // Comodín dirigido (Maestro v1.74): a quién va, justo antes de pagarlo (fila `carta`, no cuesta nada).
  if (f.tipo === "carta" && d.que === "apunta" && typeof d.a === "string") return { id, tipo: "apuntar", jugador: f.jugador, a: d.a };
  // Dos caminos: quien lo usó elige una de las dos cartas (fila `carta`, no cuesta nada).
  if (f.tipo === "carta" && d.que === "camino" && (d.i === 0 || d.i === 1)) return { id, tipo: "camino", jugador: f.jugador, i: d.i };
  // Cartas nuevas: lo que trae, el reto extra, El Anillo Único y las gratis (filas `carta`: no se pagan, las valida el motor).
  if (f.tipo === "carta" && d.que === "tengo" && d.lista && typeof d.lista === "object" && !Array.isArray(d.lista)) return { id, tipo: "tengo", jugador: f.jugador, lista: d.lista as Record<string, unknown> };
  if (f.tipo === "carta" && d.que === "reto" && typeof d.cumplio === "boolean") return { id, tipo: "reto-extra", jugador: f.jugador, cumplio: d.cumplio };
  if (f.tipo === "carta" && d.que === "manda" && typeof d.a === "string") return { id, tipo: "manda", jugador: f.jugador, a: d.a };
  if (f.tipo === "carta" && d.que === "gratis" && typeof d.carta === "string") return { id, tipo: "usar-carta", jugador: f.jugador, carta: d.carta, gratis: true };
  if (f.tipo === "carta" && typeof d.carta === "string") return { id, tipo: "usar-carta", jugador: f.jugador, carta: d.carta };
  // Comodín de la colección: esta fila solo la escribe el servidor después de descontar la copia o cobrarla (migración 056).
  if (f.tipo === "comodin" && typeof d.carta === "string") return { id, tipo: "usar-carta", jugador: f.jugador, carta: d.carta, cuenta: true };
  if (f.tipo === "pista" && typeof d.texto === "string") return { id, tipo: "pista", jugador: f.jugador, texto: d.texto };
  if (f.tipo !== "control" || !controlan.includes(f.jugador)) return null;
  const que = String(d.que ?? "");
  if (CONTROL_SIMPLE.has(que)) return { id, tipo: que } as Accion;
  if (que === "xp-reto" && typeof d.jugador === "string" && typeof d.xp === "number") return { id, tipo: "xp-reto", jugador: d.jugador, xp: d.xp };
  if (que === "pasar-control" && typeof d.jugador === "string") return { id, tipo: "pasar-control", jugador: d.jugador };
  // ALV Tablero: lo que decide el anfitrión (podio del minijuego, «Lo cumplió», «Tirar por él», alguien salió…).
  // Navidad en familia: lo que decide el anfitrión (abrir, robar, elegir casilla, quién acertó…).
  if (que.startsWith("admin-") && (CONTROLES_ADMIN as readonly string[]).includes(que.slice(6))) {
    const { que: _q, ...datos } = d;
    return { id, tipo: "ajuste", que: que.slice(6) as ControlAdmin, datos };
  }
  if (que.startsWith("navidad-") && (CONTROLES_NAVIDAD as readonly string[]).includes(que.slice(8))) {
    const { que: _q, ...datos } = d;
    return { id, tipo: "navidad", que: que.slice(8), datos };
  }
  if (que.startsWith("tablero-") && (CONTROLES_TABLERO as string[]).includes(que.slice(8))) {
    const { que: _q, ...datos } = d;
    return { id, tipo: "tablero", que: que.slice(8) as ControlTablero, datos };
  }
  return null;
}

/**
 * Relevo del anfitrión (Elías, 17 dic): el celular del anfitrión nombra por adelantado a quien lleva la partida si el suyo se
 * cae. Viaja como fila `control` y solo cuenta si la mandó el anfitrión; no cambia la partida ni su versión.
 */
export const relevoNombrado = (f: FilaAccion, anfitrion: string): string | null =>
  f.tipo === "control" && f.jugador === anfitrion && f.datos.que === "relevo" && typeof f.datos.jugador === "string" ? f.datos.jugador : null;

/** Cuántos pasos se pueden deshacer. */
const PASOS_ATRAS = 20;
/** Lo que no es una jugada: deshacer no lo cuenta como paso. */
const SIN_PASO = new Set(["pausar", "reanudar", "comenzar", "pasar-control", "esperar"]);

/**
 * Aplica acciones en orden y recuerda los últimos estados, para que el anfitrión pueda deshacer. El estado recuperado sigue
 * subiendo de versión (si no, nadie lo publicaría) y conserva la pausa y quién lleva la partida.
 */
export function crearCinta(inicio: EstadoPartida) {
  let e = inicio, pila: EstadoPartida[] = [];
  return {
    get estado() { return e; },
    dar(a: Accion): EstadoPartida {
      if (a.tipo === "ajuste" && a.que === "deshacer") {
        if (e.fase === "terminada" || e.accionesVistas.includes(a.id)) return e;
        // Con todos ya contestados la ronda se revelaría sola otra vez: se regresa hasta que falte alguien.
        let p = pila.pop();
        while (p && pila.length && relojLogico(p).listos) p = pila.pop();
        if (p) e = { ...p, version: e.version + 1, accionesVistas: [...p.accionesVistas, a.id], pausada: e.pausada, control: e.control, comenzada: e.comenzada, ajustes: (e.ajustes ?? 0) + 1 };
        return e;
      }
      const n = aplicar(e, a, CONTENIDO);
      if (n !== e && !SIN_PASO.has(a.tipo)) pila = [...pila, e].slice(-PASOS_ATRAS);
      return (e = n);
    },
  };
}

/** Reconstruye la partida con su arranque y sus acciones en orden. Sin arranque válido devuelve null. */
export function reconstruir(filas: FilaAccion[], anfitrion: string): EstadoPartida | null {
  const a = filas.find(f => f.tipo === "control" && f.jugador === anfitrion && f.datos.que === "arranque");
  if (!a) return null;
  const d = a.datos as unknown as Arranque & { que: string };
  const def = JUEGOS.find(j => j.id === d.juego);
  if (!def?.motor || typeof d.semilla !== "number" || !Array.isArray(d.cfg?.jugadores)) return null;
  const cinta = crearCinta({ ...crearPartida(def, d.cfg, d.semilla, CONTENIDO, d.rondas), control: anfitrion });
  let relevo = anfitrion;
  for (const f of filas) {
    if (f === a) continue;
    relevo = relevoNombrado(f, anfitrion) ?? relevo;
    const acc = aAccion(f, [anfitrion, relevo, cinta.estado.control ?? anfitrion]);
    if (acc) cinta.dar(acc);
  }
  return cinta.estado;
}

/** Lo que se publica: la vista pública (con el reloj) y, por jugador, solo lo suyo. */
export function paraPublicar(e0: EstadoPartida, relojFin: number | null, esperaFin: number | null = null, turnoFin: number | null = null, turnoTotal?: number) {
  // Robo de regalos: las pantallas solo preguntan si hay algo que deshacer. El historial entero, con 13 personas, pasaba de
  // los 50,000 bytes que acepta la base y la partida se congelaba (Elías, 25 dic).
  const e: EstadoPartida = e0.navidad?.juego === "regalos" && Array.isArray(e0.navidad.historial) ? { ...e0, navidad: { ...e0.navidad, historial: e0.navidad.historial.slice(-1) } } : e0;
  const publico = {
    ...vistaPublica(e), reloj: relojFin && e.segundos ? { fin: relojFin, total: e.segundos } : null, espera: esperaFin ? { fin: esperaFin } : null,
    // Temporizador por turno: solo existe si el anfitrión lo eligió (así las partidas sin él publican lo mismo que antes).
    ...(turnoFin && (e.partida ?? e).cfg.temporizador ? { turnoReloj: { fin: turnoFin, total: turnoTotal ?? (e.partida ?? e).cfg.temporizador! } } : {}),
  };
  const privados: Record<string, unknown> = {};
  // El anfitrión que solo conduce también recibe lo suyo (la respuesta del Jeopardy o del juego en persona).
  if (e.control && e.privado[e.control] && !e.cfg.jugadores.some(j => j.id === e.control)) privados[e.control] = { mio: e.privado[e.control], miRespuesta: e.respuestas[e.control] ?? null, miMano: [] };
  for (const j of e.cfg.jugadores) { const v = vistaJugador(e, j.id); privados[j.id] = { mio: v.mio ?? null, miRespuesta: v.miRespuesta ?? null, miMano: v.miMano, ...(v.misComodines.length ? { misComodines: v.misComodines } : {}), ...(Object.keys(v.misObjetivos).length ? { misObjetivos: e.cfg.cartasNuevas ? enCorto(e, v.misObjetivos) : v.misObjetivos } : {}), ...(v.misGratis?.length ? { misGratis: v.misGratis } : {}), ...(v.puedoMandar?.length ? { puedoMandar: v.puedoMandar } : {}) }; }
  return { publico, privados };
}

/** Con 14 jugadores y todas las cartas, los ids no cabían en lo que acepta la base: a quién va cada una viaja como número de la mesa. */
const enCorto = (e: EstadoPartida, o: Record<string, string[]>) => Object.fromEntries(Object.entries(o).map(([c, l]) => [c, l.map(j => { const i = e.cfg.jugadores.findIndex(x => x.id === j); return i < 0 ? j : i; })]));
/** Lo contrario, en el celular. Acepta también los ids completos. */
export const objetivosLargos = (o: unknown, jugadores: readonly { id: string }[]): Record<string, string[]> => (!o || typeof o !== "object" ? {}
  : Object.fromEntries(Object.entries(o as Record<string, unknown>).map(([c, l]) => [c, (Array.isArray(l) ? l : []).flatMap(x => (typeof x === "number" ? jugadores[x]?.id ?? [] : typeof x === "string" ? x : []))])));

/** Tras un ajuste del anfitrión, los avisos automáticos de esa ronda son otros (los de antes ya se gastaron). */
const marcaAjuste = (e: EstadoPartida) => (e.ajustes ? `-a${e.ajustes}` : "");

/**
 * Reloj lógico: lo que el motor decide sin mirar la hora. Quien corre el motor pone la hora (Date.now en el navegador,
 * la hora del servidor después) y los temporizadores.
 * - `claveReloj`: si cambia, se rearma el reloj de la ronda (solo si `conReloj`).
 * - `listos`: todos contestaron; tras `SUSPENSO_MS` se manda «revelar» con el id `idAutoRevelar`.
 * - `hayEspera` y `claveEspera`: P-03, corre la espera de `ESPERA_MS`; si la clave cambia, se rearma.
 */
export function relojLogico(e: EstadoPartida): { claveReloj: string; conReloj: boolean; listos: boolean; hayEspera: boolean; claveEspera: string; claveTurno?: string } {
  // ALV Tablero con un juego en curso: mandan sus relojes, con claves propias de la ronda del tablero.
  if (e.partida) {
    const r = relojLogico(e.partida), t = `t${e.ronda}-`;
    return { ...r, claveReloj: t + r.claveReloj, claveEspera: t + r.claveEspera, ...(r.claveTurno ? { claveTurno: t + r.claveTurno } : {}) };
  }
  const vp = vistaPublica(e);
  // Pareja: si alguna no se puso de acuerdo, se espera la decisión del anfitrión antes de revelar.
  // El tablero y Navidad en familia no revelan rondas (su cierre lo manda el anfitrión): sin «revelar» automático.
  const listos = e.fase === "contestando" && !e.pausada && !e.naveEtapa && e.motor !== "tablero" && !esNavidad(e.motor) && vp.esperados.every(j => vp.contestaron.includes(j)) && parejasPorDecidir(e).length === 0;
  const hayEspera = e.fase === "contestando" && !e.pausada && !listos && vp.contestaron.length > 0;
  return {
    claveReloj: `${e.ronda}-${e.cambios}${marcaAjuste(e)}`,
    conReloj: !!(e.segundos && e.fase === "contestando" && !enCarga(e) && !e.naveEtapa),
    listos,
    hayEspera,
    claveEspera: `${e.ronda}-${e.cambios}-${e.esperas ?? 0}${marcaAjuste(e)}`,
    // Temporizador por turno (6A.11 C6): si hay clave, corre el tiempo del turno; si cambia, se rearma. Solo aparece con temporizador.
    ...(claveTurno(e) ? { claveTurno: claveTurno(e)! + marcaAjuste(e) } : {}),
  };
}

/** Clave del turno que corre con temporizador (quién habla en El impostor, o la etapa en Verdad o reto). null: no corre tiempo. */
export function claveTurno(e: EstadoPartida): string | null {
  if (e.partida) { const c = claveTurno(e.partida); return c && `t${e.ronda}-${c}`; }
  if (!e.cfg.temporizador || e.fase !== "contestando" || e.pausada || enCarga(e)) return null;
  if (e.motor === "trivia") return `${e.ronda}-tr-${e.cambios}`;
  // Aldeanos: el temporizador es el de la discusión del día.
  if (e.motor === "aldeanos") return e.naveEtapa === "discusion" ? `${e.ronda}-al-disc-${e.esperas ?? 0}` : null;
  if (e.naveEtapa) return null;
  if (conEliminacion(e) && etapaImpostor(e) === "pistas" && e.turnoDe) return `${e.ronda}-i-${e.turnoDe}-${e.esperas ?? 0}`;
  if (conVerdadReto(e) && etapaVR(e) !== "listo") return `${e.ronda}-vr-${etapaVR(e)}-${e.cambios}`;
  return null;
}

/** Id del aviso «se acabó el tiempo»: el mismo en cada aparato para que no cuente dos veces. */
export const idTiempo = (partida: string, clave: string) => `tiempo-${partida.slice(0, 18)}-${clave}`.slice(0, 60);

/** Id de la revelación automática: el mismo en cada aparato, así una repetida no cuenta dos veces. */
// La segunda vuelta de una votación (`desempate`) es la misma ronda y los mismos `cambios`: lleva su propia marca para que la sala
// no descarte su revelación como repetida de la primera.
export const idAutoRevelar = (partida: string, e: EstadoPartida): string => {
  const x = e.partida ?? e;
  return `auto-rev-${partida.slice(0, 18)}-${e.ronda}${e.partida ? `p${x.ronda}` : ""}-${x.cambios}${x.desempate ? "-d" : ""}${marcaAjuste(x)}`;
};
