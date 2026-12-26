// ALV Tablero (Elías, 18 dic 2026): el plato fuerte de la noche. Motor puro del tablero: turnos, dado, movimiento por el
// mapa de la ciudad, compras (corona y objetos), casillas y cierre de ronda con minijuego. El dado lo tira el motor con la
// semilla de la partida (nunca el celular). Las monedas y coronas son de la partida, no de la cuenta.
// Diseño: docs/superpowers/specs/2026-12-18-alv-tablero-design.md · Plan: docs/superpowers/plans/2026-12-18-alv-tablero.md

import type { Azar } from "../azar";
import { EVENTOS } from "./eventos";
import { sirveEnTablero } from "./juegos";
import { CASILLA_SALIDA, MAPA_CIUDAD, casillasPosiblesCorona, paso, type TipoCasilla } from "./mapa";

export type IdMiniTablero = "bala" | "desenfunda" | "martillazo" | "alto" | "paracaidas" | "plataforma";
export interface OpcionesTablero { largo: "corta" | "normal" | "larga"; social: boolean; minijuegos: IdMiniTablero[]; /** Un solo aparato sin controles: «Para el reloj» en lugar del minijuego. */ sinControles?: boolean;
  /** Todo lo que puede salir al cerrar la ronda: «juego:<id>» y «mini:<id>». Sin ella, solo `minijuegos` (partidas viejas). */ juegos?: string[] }

export type Objeto = "dado-doble" | "intercambio" | "comodin";
export const OBJETOS: Objeto[] = ["dado-doble", "intercambio", "comodin"];
export const PRECIOS: Record<Objeto, number> = { "dado-doble": 8, intercambio: 12, comodin: 5 };
export const PRECIO_CORONA = 20;
export const MONEDAS_INICIALES = 10;
export const MAX_OBJETOS = 3;
export const AZUL = 3, ROJA = 3;

export interface JugadorTablero { casilla: number; monedas: number; coronas: number; objetos: Objeto[]; sociales: number; /** De esas, cuántas eran de trago. */ tragos?: number; ganadoMj: number; ganadoTotal: number; fuera?: boolean }
/** Sociales que cuentan como reto para la XP: las de trago no (tomar nunca da XP). */
export const retosParaXp = (x: JugadorTablero) => Math.max(0, x.sociales - (x.tragos ?? 0));

export type EtapaTablero =
  | { e: "tirar" }
  | { e: "moviendo"; quedan: number; pregunta: "desvio" | "corona" | "tienda" }
  | { e: "casilla"; tipo: TipoCasilla; carta?: string; rival?: string; consentimiento?: "pendiente" | "si" | "no"; receptor?: string; tiempos?: Record<string, number> }
  /** `mini: "partida"`: el juego `juego` se juega ahí mismo como partida anidada (`EstadoPartida.partida`). */
  | { e: "minijuego"; mini: IdMiniTablero | "reloj" | "partida"; juego?: string; tiempos?: Record<string, number> }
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
  /** Con `op.juegos`: lo que ya salió, para no repetir hasta agotar la lista. */
  juegosUsados?: string[];
  /** Cartas sociales ya salidas en la partida (no se repiten). */
  cartasUsadas: string[];
  /** Rondas cuyo minijuego ya se pagó (un podio repetido no paga dos veces). */
  pagadas: number[];
  premios?: { masMj: string[]; masSociales: string[] };
  /** Casillas por las que pasó quien tiró en este turno, en orden (la escena anima la caminata). Se reinicia al tirar. */
  camino?: { jugador: string; casillas: number[]; /** Sube con cada tirada de la partida. */ n: number };
  /** Lo último que pasó, para que la TV lo enseñe (evento o resultado del duelo). Se borra al tirar. */
  aviso?: { tipo: "evento"; id: string; quien: string } | { tipo: "duelo"; quien: string; contra: string; gana: string | null };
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

/**
 * Minutos que dura, para el configurador: por ronda, unos 45 s por turno y minuto y medio de minijuego.
 * Con Normal da 54 min con 4, 60 con 6 y 60 con 8 (meta del diseño: 45–60).
 */
export function minutosTablero(n: number, largo: OpcionesTablero["largo"]): number {
  return Math.round(rondasTablero(n, largo) * (n * 0.75 + 1.5));
}

export function crearTablero(ids: string[], op: OpcionesTablero, azar: Azar): EstadoTablero {
  const orden = azar.mezclar(ids);
  const jugadores = Object.fromEntries(orden.map(j => [j, { casilla: CASILLA_SALIDA, monedas: MONEDAS_INICIALES, coronas: 0, objetos: [], sociales: 0, ganadoMj: 0, ganadoTotal: 0 } as JugadorTablero]));
  return {
    op, jugadores, orden, turno: 0, tiraron: [], etapa: { e: "tirar" },
    corona: azar.elegir(casillasPosiblesCorona(MAPA_CIUDAD, [CASILLA_SALIDA])),
    ronda: 1, totalRondas: rondasTablero(ids.length, op.largo), miniUsados: [], cartasUsadas: [], pagadas: [],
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

export const SOCIAL_CUMPLIDA = 5;
export const APUESTA_DUELO = 5;
/** «Tirar por él»: el anfitrión puede jugar el turno de quien lleva este tiempo sin hacer nada. La espera la cuenta su pantalla. */
export const ESPERA_TIRAR_POR = 60_000;
/** Un toque del duelo antes de esto es adelantarse: cuenta como el más lento. */
const ADELANTADO_MS = 80;
/** Tope del duelo: tocar después cuenta como el más lento. */
export const LENTO_MS = 10_000;

/** Carta social ya filtrada por lugar, Temperatura, Voltaje y Drunk (la arma el motor de ALV con `cartasPermitidas`). */
export interface CartaSocial { id: string; contacto?: boolean; /** Carta de trago (Drunk). */ trago?: boolean; /** El texto nombra a alguien ({alguien} o {pareja}). */ nombra?: boolean }
/** Lo que el motor de ALV pasa en cada jugada: el montón social permitido. */
export interface ContextoTablero { sociales?: CartaSocial[] }

function validaJugadaCasilla(t: EstadoTablero, jugador: string, x: Record<string, unknown>): boolean {
  const e = t.etapa, mio = enTurno(t) === jugador, yo = t.jugadores[jugador]!;
  if (e.e !== "casilla") return validaJugadaCierre(t, jugador, x);
  switch (x.que) {
    case "comodin": return mio && e.tipo === "social" && e.consentimiento !== "pendiente" && yo.objetos.includes("comodin");
    case "consiente": return e.tipo === "social" && e.consentimiento === "pendiente" && e.receptor === jugador && typeof x.si === "boolean";
    case "rival": return mio && e.tipo === "duelo" && !e.rival && typeof x.a === "string" && x.a !== jugador && !!t.jugadores[x.a] && !t.jugadores[x.a]!.fuera;
    case "duelo": return e.tipo === "duelo" && !!e.rival && (jugador === enTurno(t) || jugador === e.rival) && !(e.tiempos && jugador in e.tiempos)
      && typeof x.ms === "number" && Number.isFinite(x.ms) && x.ms >= 0 && x.ms <= LENTO_MS;
    default: return false;
  }
}

function aplicarJugadaCasilla(t: EstadoTablero, jugador: string, v: JugadaTablero, azar: Azar, ctx: ContextoTablero): EstadoTablero {
  const e = t.etapa;
  if (e.e !== "casilla") return aplicarJugadaCierre(t, jugador, v, azar);
  switch (v.que) {
    case "comodin":
      return terminarTurno(conJugador(t, jugador, x => ({ objetos: quitarUno(x.objetos, "comodin") })), azar);
    case "consiente": {
      if (v.si) return { ...t, etapa: { ...e, consentimiento: "si" } };
      const sin = (ctx.sociales ?? []).filter(c => !c.contacto && !t.cartasUsadas.includes(c.id));
      if (sin.length === 0) return terminarTurno(t, azar); // no hay otra: se salta sin monedas
      const nueva = azar.elegir(sin), carta = nueva.id;
      const otros = t.orden.filter(x => x !== enTurno(t) && !t.jugadores[x]!.fuera);
      const nombrado = nueva.nombra && otros.length > 0 ? { receptor: azar.elegir(otros) } : {};
      return { ...t, cartasUsadas: [...t.cartasUsadas, carta], etapa: { e: "casilla", tipo: "social", carta, consentimiento: "no", ...nombrado } };
    }
    case "rival":
      return { ...t, etapa: { ...e, rival: v.a, tiempos: {} } };
    case "duelo": {
      const tiempos = { ...(e.tiempos ?? {}), [jugador]: v.ms < ADELANTADO_MS ? LENTO_MS : v.ms };
      const s = { ...t, etapa: { ...e, tiempos } };
      return Object.keys(tiempos).length === 2 ? cerrarDuelo(s, azar) : s;
    }
    default: return t;
  }
}

/** Reparte el bote del duelo: cada uno apuesta hasta 5; el más rápido se lo lleva; empate, cada quien recupera lo suyo. */
function cerrarDuelo(t: EstadoTablero, azar: Azar): EstadoTablero {
  const e = t.etapa;
  if (e.e !== "casilla" || !e.rival) return terminarTurno(t, azar);
  const a = enTurno(t), b = e.rival, ta = e.tiempos?.[a] ?? LENTO_MS, tb = e.tiempos?.[b] ?? LENTO_MS;
  if (ta === tb) return terminarTurno({ ...t, aviso: { tipo: "duelo", quien: a, contra: b, gana: null } }, azar);
  const [gana, pierde] = ta < tb ? [a, b] : [b, a];
  const pa = Math.min(APUESTA_DUELO, t.jugadores[pierde]!.monedas);
  const s = sumar(conJugador(t, pierde, x => ({ monedas: x.monedas - pa })), gana, pa);
  return terminarTurno({ ...s, aviso: { tipo: "duelo", quien: a, contra: b, gana } }, azar);
}

/** Cae en social, duelo o evento. */
function resolverEspecial(t: EstadoTablero, j: string, tipo: TipoCasilla, azar: Azar, ctx: ContextoTablero): EstadoTablero {
  if (tipo === "duelo") {
    // Sin nadie más en juego no hay contra quién: paga como azul y sigue (si no, el turno se quedaría esperando un rival).
    if (!t.orden.some(x => x !== j && !t.jugadores[x]!.fuera)) return terminarTurno(sumar(t, j, AZUL), azar);
    return { ...t, etapa: { e: "casilla", tipo: "duelo" } };
  }
  if (tipo === "evento") {
    const ev = elegirEvento(azar);
    return terminarTurno({ ...ev.aplicar(t, j, azar), aviso: { tipo: "evento", id: ev.id, quien: j } }, azar);
  }
  let monton = (ctx.sociales ?? []).filter(c => !t.cartasUsadas.includes(c.id));
  let usadas = t.cartasUsadas;
  if (monton.length === 0 && (ctx.sociales ?? []).length > 0) { monton = ctx.sociales!; usadas = []; } // se acabó: se vuelve a barajar
  if (monton.length === 0) return terminarTurno(sumar(t, j, AZUL), azar); // sin cartas posibles: paga como azul
  const c = azar.elegir(monton);
  const otros = t.orden.filter(x => x !== j && !t.jugadores[x]!.fuera);
  const usar = (etapa: EtapaTablero): EstadoTablero => ({ ...t, cartasUsadas: [...usadas, c.id], etapa });
  if (c.contacto) {
    // Contacto «con el grupo» (no nombra a nadie): lo recibe quien está en turno, así que el sí es suyo.
    if (!c.nombra) return usar({ e: "casilla", tipo: "social", carta: c.id, consentimiento: "pendiente", receptor: j });
    if (otros.length > 0) return usar({ e: "casilla", tipo: "social", carta: c.id, consentimiento: "pendiente", receptor: azar.elegir(otros) });
    // Nadie más en juego para el contacto: nunca sale sin consentimiento, se cambia por una sin contacto.
    const sin = (ctx.sociales ?? []).filter(x => !x.contacto && !x.nombra && !usadas.includes(x.id));
    if (sin.length === 0) return terminarTurno(sumar(t, j, AZUL), azar);
    const otra = azar.elegir(sin).id;
    return { ...t, cartasUsadas: [...usadas, otra], etapa: { e: "casilla", tipo: "social", carta: otra } };
  }
  // Sin contacto pero nombra a alguien: se elige a otro solo para el nombre (sin pedir permiso).
  if (c.nombra && otros.length > 0) return usar({ e: "casilla", tipo: "social", carta: c.id, receptor: azar.elegir(otros) });
  return usar({ e: "casilla", tipo: "social", carta: c.id });
}

function elegirEvento(azar: Azar) {
  const total = EVENTOS.reduce((a, e) => a + e.peso, 0);
  let r = azar.siguiente() * total;
  for (const e of EVENTOS) { r -= e.peso; if (r < 0) return e; }
  return EVENTOS[EVENTOS.length - 1]!;
}

/** Acciones del anfitrión (o de quien lleva la partida). */
export type ControlTablero = "cumplio" | "tirar-por" | "salio" | "mj-podio" | "mj-saltar" | "mj-manual";

export function controlTablero(t: EstadoTablero, que: ControlTablero, datos: Record<string, unknown>, azar: Azar, ctx: ContextoTablero = {}): EstadoTablero {
  const e = t.etapa;
  switch (que) {
    case "cumplio": {
      if (e.e !== "casilla" || e.tipo !== "social" || e.consentimiento === "pendiente") return t;
      const j = enTurno(t);
      const trago = !!ctx.sociales?.find(c => c.id === e.carta)?.trago;
      return terminarTurno(conJugador(sumar(t, j, SOCIAL_CUMPLIDA), j, x => ({ sociales: x.sociales + 1, ...(trago ? { tragos: (x.tragos ?? 0) + 1 } : {}) })), azar);
    }
    case "tirar-por": {
      // La espera de ESPERA_TIRAR_POR la cuenta la pantalla del anfitrión: reconstruir desde las filas no puede depender de la hora.
      if (e.e === "minijuego" || e.e === "final") return t;
      return porOmision(t, azar, ctx);
    }
    case "salio": {
      const j = typeof datos.jugador === "string" ? datos.jugador : "";
      if (!t.jugadores[j] || t.jugadores[j]!.fuera) return t;
      let s = conJugador(t, j, () => ({ fuera: true }));
      if (e.e === "casilla" && e.tipo === "duelo" && e.rival === j) return cerrarDuelo({ ...s, etapa: { ...e, tiempos: { ...e.tiempos, [j]: LENTO_MS } } }, azar);
      if (e.e === "casilla" && e.receptor === j && e.consentimiento === "pendiente") return terminarTurno(s, azar);
      if (enTurno(s) === j && e.e !== "minijuego" && e.e !== "final") return terminarTurno({ ...s, tiraron: s.tiraron.filter(x => x !== j) }, azar);
      if (s.orden.every(x => s.jugadores[x]!.fuera)) return { ...s, etapa: { e: "final" } };
      // «Para el reloj»: si los que quedan ya pararon, se paga la ronda.
      if (e.e === "minijuego" && e.mini === "reloj" && !s.pagadas.includes(s.ronda)) return cerrarReloj(s, azar);
      return s;
    }
    default:
      return controlCierre(t, que, datos, azar);
  }
}

/** Juega el turno de quien no responde con las opciones por omisión: desvío 0, sin compras, social y duelo sin monedas. */
function porOmision(t: EstadoTablero, azar: Azar, ctx: ContextoTablero): EstadoTablero {
  const j = enTurno(t);
  let s = t;
  for (let n = 0; n < 12 && enTurno(s) === j && s.etapa.e !== "minijuego" && s.etapa.e !== "final"; n++) {
    const e = s.etapa;
    if (e.e === "tirar") s = aplicarJugada(s, j, { que: "tirar" }, azar, ctx);
    else if (e.e === "moviendo") s = aplicarJugada(s, j, e.pregunta === "desvio" ? { que: "desvio", i: 0 } : e.pregunta === "corona" ? { que: "corona", si: false } : { que: "tienda" }, azar, ctx);
    else if (e.e === "casilla" && e.tipo === "duelo" && e.rival) s = cerrarDuelo({ ...s, etapa: { ...e, tiempos: { [j]: LENTO_MS, [e.rival]: e.tiempos?.[e.rival] ?? LENTO_MS, ...e.tiempos } } }, azar);
    else s = terminarTurno(s, azar);
  }
  return s;
}

// ---------- Cierre de ronda: minijuego (o «Para el reloj») y final ----------

/** Monedas por lugar en el minijuego: 1.º, 2.º, 3.º; los demás, PAGO_RESTO. */
export const PAGO_MJ = [10, 6, 4] as const;
export const PAGO_RESTO = 2, PAGO_SALTAR = 2;
/** «Para el reloj»: parar el cronómetro lo más cerca posible de 5 s. */
export const RELOJ_META_MS = 5000;
export const RELOJ_MAX_MS = 60_000;

const activosDe = (t: EstadoTablero) => t.orden.filter(j => !t.jugadores[j]!.fuera);

/** Minijuego para cerrar la ronda: de los permitidos, sin repetir hasta agotarlos. */
export function elegirMinijuego(t: EstadoTablero, permitidos: IdMiniTablero[], azar: Azar): IdMiniTablero {
  const quedan = permitidos.filter(m => !t.miniUsados.includes(m));
  return azar.elegir(quedan.length ? quedan : permitidos);
}

function cerrarRonda(t: EstadoTablero, azar: Azar): EstadoTablero {
  if (t.op.juegos) {
    const n = activosDe(t).length, posibles = t.op.juegos.filter(x => sirveEnTablero(x, n, t.op.sinControles));
    if (posibles.length === 0) return { ...t, etapa: { e: "minijuego", mini: "reloj", tiempos: {} } };
    const antes = t.juegosUsados ?? [], quedan = posibles.filter(x => !antes.includes(x));
    const x = azar.elegir(quedan.length ? quedan : posibles), juegosUsados = [...(quedan.length ? antes : []), x];
    return { ...t, juegosUsados, etapa: x.startsWith("mini:") ? { e: "minijuego", mini: x.slice(5) as IdMiniTablero } : { e: "minijuego", mini: "partida", juego: x.slice(6) } };
  }
  if (t.op.sinControles || t.op.minijuegos.length === 0) return { ...t, etapa: { e: "minijuego", mini: "reloj", tiempos: {} } };
  const mini = elegirMinijuego(t, t.op.minijuegos, azar);
  const usados = t.op.minijuegos.every(m => t.miniUsados.includes(m)) ? [] : t.miniUsados;
  return { ...t, miniUsados: [...usados, mini], etapa: { e: "minijuego", mini } };
}

function validaJugadaCierre(t: EstadoTablero, jugador: string, x: Record<string, unknown>): boolean {
  const e = t.etapa;
  return x.que === "reloj" && e.e === "minijuego" && e.mini === "reloj" && !(e.tiempos && jugador in e.tiempos)
    && typeof x.ms === "number" && Number.isFinite(x.ms) && x.ms >= 0 && x.ms <= RELOJ_MAX_MS;
}

function aplicarJugadaCierre(t: EstadoTablero, jugador: string, v: JugadaTablero, azar: Azar): EstadoTablero {
  const e = t.etapa;
  if (v.que !== "reloj" || e.e !== "minijuego") return t;
  return cerrarReloj({ ...t, etapa: { ...e, tiempos: { ...(e.tiempos ?? {}), [jugador]: v.ms } } }, azar);
}

/** «Para el reloj»: cuando todos los que siguen en juego pararon, paga por cercanía a 5 s. Si falta alguien, no cambia. */
function cerrarReloj(s: EstadoTablero, azar: Azar): EstadoTablero {
  const e = s.etapa;
  if (e.e !== "minijuego" || e.mini !== "reloj") return s;
  const tiempos = e.tiempos ?? {};
  if (!activosDe(s).every(j => j in tiempos)) return s;
  const lejos = (j: string) => Math.abs(tiempos[j]! - RELOJ_META_MS);
  return pagarRonda(s, lugaresPor(activosDe(s), (a, b) => lejos(a) - lejos(b)), azar);
}

/** Lugares de competencia (1, 1, 3…) según una comparación. */
function lugaresPor(ids: string[], cmp: (a: string, b: string) => number): { jugador: string; lugar: number }[] {
  const orden = [...ids].sort(cmp);
  return orden.map((j, i) => ({ jugador: j, lugar: orden.findIndex(x => cmp(x, j) === 0) + 1 || i + 1 }));
}

function leerPodio(t: EstadoTablero, d: Record<string, unknown>): { jugador: string; lugar: number }[] | null {
  if (d.ronda !== t.ronda || !Array.isArray(d.podio)) return null;
  const activos = activosDe(t), vistos = new Set<string>(), podio: { jugador: string; lugar: number }[] = [];
  for (const p of d.podio.slice(0, 16)) {
    const x = p as Record<string, unknown>;
    if (!x || typeof x.jugador !== "string" || !activos.includes(x.jugador) || vistos.has(x.jugador)) continue;
    if (typeof x.lugar !== "number" || !Number.isInteger(x.lugar) || x.lugar < 1 || x.lugar > activos.length) continue;
    vistos.add(x.jugador);
    podio.push({ jugador: x.jugador, lugar: x.lugar });
  }
  return podio.length > 0 ? podio : null; // sin nadie de la partida no cierra la ronda: queda para ponerlo a mano o saltar
}

function controlCierre(t: EstadoTablero, que: ControlTablero, d: Record<string, unknown>, azar: Azar): EstadoTablero {
  const e = t.etapa;
  if (e.e !== "minijuego" || t.pagadas.includes(t.ronda)) return t;
  if (que === "mj-saltar") {
    if (d.ronda !== t.ronda) return t;
    return siguienteRonda(activosDe(t).reduce((s, j) => conJugador(sumar(s, j, PAGO_SALTAR), j, x => ({ ganadoMj: x.ganadoMj + PAGO_SALTAR })), t), azar);
  }
  if (que === "mj-podio" || que === "mj-manual") {
    const podio = leerPodio(t, d);
    return podio ? pagarRonda(t, podio, azar) : t;
  }
  return t;
}

/** Paga por lugar (los que no salen en el podio cobran lo de «los demás») y pasa a la siguiente ronda. */
function pagarRonda(t: EstadoTablero, podio: { jugador: string; lugar: number }[], azar: Azar): EstadoTablero {
  const lugar = new Map(podio.map(p => [p.jugador, p.lugar]));
  const s = activosDe(t).reduce((x, j) => {
    const l = lugar.get(j), pago = l !== undefined && l <= PAGO_MJ.length ? PAGO_MJ[l - 1]! : PAGO_RESTO;
    return conJugador(sumar(x, j, pago), j, y => ({ ganadoMj: y.ganadoMj + pago }));
  }, t);
  return siguienteRonda(s, azar);
}

function siguienteRonda(t: EstadoTablero, _azar: Azar): EstadoTablero {
  const pagadas = [...t.pagadas, t.ronda];
  if (t.ronda >= t.totalRondas) {
    const premios = premiosFinales(t);
    let s: EstadoTablero = { ...t, pagadas, premios };
    for (const j of [...premios.masMj, ...premios.masSociales]) s = conJugador(s, j, x => ({ coronas: x.coronas + 1 }));
    return { ...s, etapa: { e: "final" } };
  }
  const activos = activosDe(t);
  return { ...t, pagadas, ronda: t.ronda + 1, tiraron: [], turno: Math.max(0, t.orden.indexOf(activos[0] ?? t.orden[0]!)), etapa: { e: "tirar" } };
}

/** Los dos premios sorpresa: más ganado en minijuegos y más sociales cumplidas (sin lo social: más monedas juntadas). */
export function premiosFinales(t: EstadoTablero): { masMj: string[]; masSociales: string[] } {
  const activos = activosDe(t);
  const mejores = (valor: (j: string) => number) => {
    const max = Math.max(0, ...activos.map(valor));
    return max > 0 ? activos.filter(j => valor(j) === max) : [];
  };
  return {
    masMj: mejores(j => t.jugadores[j]!.ganadoMj),
    masSociales: mejores(j => (t.op.social ? t.jugadores[j]!.sociales : t.jugadores[j]!.ganadoTotal)),
  };
}

/** Orden final: más coronas; a igualdad, más monedas; si siguen iguales, comparten lugar. */
export function ordenFinal(t: EstadoTablero): { jugador: string; lugar: number }[] {
  const x = (j: string) => t.jugadores[j]!;
  return lugaresPor(t.orden, (a, b) => x(b).coronas - x(a).coronas || x(b).monedas - x(a).monedas);
}

export function aplicarJugada(t: EstadoTablero, jugador: string, v: unknown, azar: Azar, ctx: ContextoTablero = {}): EstadoTablero {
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
      return avanzar({ ...s, dado, aviso: undefined, camino: { jugador, casillas: [], n: (s.camino?.n ?? 0) + 1 } }, jugador, dado.reduce((a, b) => a + b, 0), undefined, azar, ctx);
    }
    case "desvio":
      return e.e === "moviendo" ? avanzar(t, jugador, e.quedan, v.i, azar, ctx) : t;
    case "corona": {
      if (e.e !== "moviendo") return t;
      let s = t;
      if (v.si && s.jugadores[jugador]!.monedas >= PRECIO_CORONA) {
        s = conJugador(s, jugador, x => ({ monedas: x.monedas - PRECIO_CORONA, coronas: x.coronas + 1 }));
        const ocupadas = Object.values(s.jugadores).map(x => x.casilla);
        s = { ...s, corona: azar.elegir(casillasPosiblesCorona(MAPA_CIUDAD, [...ocupadas, s.corona])) };
      }
      // El puesto puede estar sobre una tienda: después de la corona también se ofrece la tienda.
      if (tipoDe(s.jugadores[jugador]!.casilla) === "tienda" && puedeComprar(s.jugadores[jugador]!)) return { ...s, etapa: { e: "moviendo", quedan: e.quedan, pregunta: "tienda" } };
      return seguir(s, jugador, e.quedan, azar, ctx);
    }
    case "tienda": {
      if (e.e !== "moviendo") return t;
      const s = v.objeto ? conJugador(t, jugador, x => ({ monedas: x.monedas - PRECIOS[v.objeto!], objetos: [...x.objetos, v.objeto!] })) : t;
      return seguir(s, jugador, e.quedan, azar, ctx);
    }
    default:
      return aplicarJugadaCasilla(t, jugador, v, azar, ctx);
  }
}

function quitarUno<T>(l: T[], x: T): T[] { const i = l.indexOf(x); return i < 0 ? l : [...l.slice(0, i), ...l.slice(i + 1)]; }

/** Después de contestar una pregunta a mitad del camino: si quedan pasos se sigue; si no, se resuelve la casilla. */
function seguir(t: EstadoTablero, j: string, quedan: number, azar: Azar, ctx: ContextoTablero): EstadoTablero {
  return quedan > 0 ? avanzar(t, j, quedan, undefined, azar, ctx) : resolver(t, j, azar, ctx);
}

/**
 * Mueve `quedan` pasos. Se detiene a preguntar en un desvío (si quedan pasos), al pasar o caer en el puesto de corona
 * (con monedas para comprarla) y al pasar o caer en una tienda (con monedas y lugar en la mano).
 */
function avanzar(t: EstadoTablero, j: string, quedan: number, eleccion: 0 | 1 | undefined, azar: Azar, ctx: ContextoTablero): EstadoTablero {
  let s = t, n = quedan, elige = eleccion;
  while (n > 0) {
    const aqui = s.jugadores[j]!.casilla;
    const sig = paso(MAPA_CIUDAD, aqui, elige);
    if (sig === "elige") return { ...s, etapa: { e: "moviendo", quedan: n, pregunta: "desvio" } };
    elige = undefined;
    s = conJugador(s, j, () => ({ casilla: sig }));
    if (s.camino?.jugador === j) s = { ...s, camino: { ...s.camino, casillas: [...s.camino.casillas, sig].slice(-40) } };
    n--;
    const preg = pregunta(s, j);
    if (preg) return { ...s, etapa: { e: "moviendo", quedan: n, pregunta: preg } };
  }
  return resolver(s, j, azar, ctx);
}

function pregunta(t: EstadoTablero, j: string): "corona" | "tienda" | null {
  const x = t.jugadores[j]!;
  if (x.casilla === t.corona && x.monedas >= PRECIO_CORONA) return "corona";
  if (tipoDe(x.casilla) === "tienda" && puedeComprar(x)) return "tienda";
  return null;
}

/** Con lugar en la mano y monedas para lo más barato de la tienda. */
const puedeComprar = (x: JugadorTablero) => x.objetos.length < MAX_OBJETOS && x.monedas >= Math.min(...Object.values(PRECIOS));

/** Resuelve la casilla donde terminó de mover. */
function resolver(t: EstadoTablero, j: string, azar: Azar, ctx: ContextoTablero): EstadoTablero {
  const tipo = tipoDe(t.jugadores[j]!.casilla);
  if (tipo === "azul" || (tipo === "social" && !t.op.social)) return terminarTurno(sumar(t, j, AZUL), azar);
  if (tipo === "roja") return terminarTurno(sumar(t, j, -ROJA), azar);
  if (tipo === "social" || tipo === "duelo" || tipo === "evento") return resolverEspecial(t, j, tipo, azar, ctx);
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
