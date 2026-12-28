// Las 26 cartas nuevas en los juegos de mesa (reglas aprobadas por Elías, 27 dic 2026; ALV_CATALOGO_CARTAS.md).
// Solo cuentan en partidas con `cfg.cartasNuevas`: sin eso, todo sale igual que antes. Como comodines.ts, usa los valores de
// partida.ts solo dentro de funciones (ciclo de importación).
// «1 ronda» de estas cartas es una vuelta en los juegos por turno: a cada quien le toca una vez.
import { crearAzar } from "./azar";
import { cartasPermitidas } from "./filtros";
import { CONTENIDO } from "../content";
import { CARTAS_NUEVAS, DAN_CARTA, LEGENDARIAS, MOTORES_DE_TURNO, REGLAS, esComodinPartida, type IdComodinPartida, type IdCartaNueva } from "../content/comodinesPartida";
import { type Contenido, type Duraderos, type EfectosRonda, type EstadoPartida, armarRonda, conVerdadReto, ids, registrar, seleccionVR } from "./partida";
import { rearmar } from "./ajustes";
import { admitePareja, anularCastigo, candadoDe, castigoDe, comodinesUsables, contraMi, deTurno, enJuego, esContacto, numeroDe, objetivoComodin, otrosDe, sinTrampa, turnoA } from "./comodines";

/** Lo que las cartas nuevas guardan y nadie más debe ver: qué comodines trae cada quien y los que puede usar gratis. */
export interface PrivadoCartas {
  /** Lo que dijo tener cada celular al empezar (solo sirve para Campo magnético y Cambio de humor; nadie gana nada mintiendo). */
  tienen: Record<string, Record<string, number>>;
  /** Cartas gratis: «*» es la que quiera, menos una legendaria (Dragon Ball). `hasta`: última ronda en que sirve. */
  gratis: Record<string, { carta: string; hasta?: number }[]>;
}
/** Reto extra (Penitencia, El Kraken, Jumanji): lo que cada quien dijo; quien no lo cumple pierde 1 punto, menos en El Kraken. */
export interface RetoExtra { tipo: "penitencia" | "kraken" | "jumanji"; texto: string; para: string[]; de: string; hechos: Record<string, boolean> }

const nombre = (e: EstadoPartida, j?: string) => e.cfg.jugadores.find(x => x.id === j)?.nombre ?? "Alguien";
const porTurnos = (e: EstadoPartida) => MOTORES_DE_TURNO.includes(e.motor);
/** ¿Esta ronda le toca? Por turnos, solo a quien hace la carta; en los demás juegos, a todos. */
const leToca = (e: EstadoPartida, j: string) => (porTurnos(e) ? objetivoComodin(e) === j : enJuego(e, j));
/** Última ronda de «una ronda» de carta que empieza ahora. */
const finVuelta = (e: EstadoPartida) => e.ronda + (porTurnos(e) ? e.cfg.jugadores.length - 1 : 0);
const puntosA = (e: EstadoPartida, cambios: Record<string, number>): EstadoPartida => {
  const puntos = { ...e.puntos };
  for (const [j, n] of Object.entries(cambios)) puntos[j] = (puntos[j] ?? 0) + n;
  return { ...e, puntos };
};
const cartasDe = (e: EstadoPartida): PrivadoCartas => e.cartas40 ?? { tienen: {}, gratis: {} };
/** Se puede copiar, prestar o regalar: ni legendarias, ni las que dan otra carta, ni monedas (esas las paga el servidor). */
const copiable = (id: string) => esComodinPartida(id) && !LEGENDARIAS.includes(id) && !DAN_CARTA.includes(id) && id !== "anillos";
const prestables = (e: EstadoPartida, j: string) => Object.entries(cartasDe(e).tienen[j] ?? {}).flatMap(([id, n]) => (n > 0 && copiable(id) ? [id] : []));
export const protegido = (e: EstadoPartida, j: string) => !!e.duraderos?.reliquias?.some(x => x.jugador === j && x.hasta >= e.ronda);
export const sinComodines = (e: EstadoPartida, j: string) => !!e.duraderos?.sinComodines?.some(x => x.jugador === j && x.hasta >= e.ronda) || !!e.efectos?.telarana?.includes(j);
/** Le prestaron a otro su última copia: hasta que acabe la partida no la puede usar. */
export const prestada = (e: EstadoPartida, j: string, carta: string) => cartasDe(e).tienen[j]?.[carta] === 0;

/** Retos para la mesa: pasan los filtros de lugar y nivel, sin contacto, sin parejas y sin trago. */
const retosDeMesa = (e: EstadoPartida, c: Contenido) => cartasPermitidas(e.cfg, c.cartas, ["reto"]).filter(x => admitePareja(x) && !x.contacto && !x.pidePareja && !x.drunk && !x.adulto);

// ---------- Qué se puede usar ----------

export function nuevasUsables(e: EstadoPartida, j: string, c: Contenido, viejas: readonly IdComodinPartida[]): IdComodinPartida[] {
  if (!e.cfg.cartasNuevas) return [];
  const otros = otrosDe(e, j), d = e.duraderos ?? {}, abierta = e.fase === "contestando", miTurno = deTurno(e, j, c).length > 0;
  if (!otros.length) return [];
  const puede: Record<IdCartaNueva, () => boolean> = {
    congelado: () => objetivosNuevos(e, j, "congelado").length > 0,
    regenera: () => !!castigoDe(e, j) || d.mesero?.jugador === j || !!d.trampas?.some(t => t.a === j),
    velocidad: () => miTurno && e.motor !== "dados" && !e.efectos?.velocidad && !e.efectos?.turnoExtra,
    thor: () => objetivosNuevos(e, j, "thor").length > 0,
    furia: () => !d.furia?.includes(j),
    telarana: () => objetivosNuevos(e, j, "telarana").length > 0,
    chasquido: () => porTurnos(e) && objetivosNuevos(e, j, "congelado").length > 0,
    magnetico: () => objetivosNuevos(e, j, "magnetico").length > 0,
    penitencia: () => abierta && !d.reto && objetivosNuevos(e, j, "penitencia").length > 0 && retosDeMesa(e, c).length > 0,
    simbiosis: () => !!d.ultimo && d.ultimo.jugador !== j && (viejas.includes(d.ultimo.carta) || lista.includes(d.ultimo.carta)),
    "lado-oscuro": () => objetivosNuevos(e, j, "lado-oscuro").length > 0,
    kriptonita: () => objetivosNuevos(e, j, "kriptonita").length > 0,
    desaparicion: () => !!contraMi(e, j),
    repulsor: () => !!d.ataque?.[j] && enJuego(e, d.ataque[j]!),
    pirata: () => !!castigoDe(e, j),
    piedra: () => !d.piedra?.includes(j),
    "cuarta-pared": () => !d.regla,
    marejada: () => true,
    anillos: () => true,
    humor: () => [j, ...otros].some(x => prestables(e, x).length > 0),
    kraken: () => abierta && !d.reto && retosDeMesa(e, c).length > 0,
    jumanji: () => abierta && !d.reto && retosDeMesa(e, c).length > 0,
    guantelete: () => !d.guantelete?.some(x => x.jugador === j),
    dragon: () => !cartasDe(e).gratis[j]?.some(x => x.carta === "*"),
    anillo: () => abierta && porTurnos(e) && e.motor !== "dados" && !d.anillo,
    reliquias: () => !protegido(e, j),
  };
  const lista: IdComodinPartida[] = [];
  // Simbiosis va al final: mira si lo último que se jugó sirve ahora.
  for (const id of [...CARTAS_NUEVAS.filter(x => x !== "simbiosis"), "simbiosis" as const]) if (puede[id]()) lista.push(id);
  return lista;
}

export function objetivosNuevos(e: EstadoPartida, j: string, carta: IdComodinPartida): string[] {
  const otros = otrosDe(e, j), d = e.duraderos;
  switch (carta) {
    case "congelado": case "telarana": case "lado-oscuro":
      return carta === "congelado" && !porTurnos(e) ? [] : otros.filter(x => !d?.trampas?.some(t => t.carta === carta && t.a === x));
    case "thor": return otros.filter(x => (d?.ganado?.[x] ?? 0) > 0);
    case "magnetico": return otros.filter(x => prestables(e, x).length > 0);
    case "penitencia": return otros.filter(x => !protegido(e, x));
    case "kriptonita": return otros.filter(x => !sinComodines(e, x));
    case "cuarta-pared": return REGLAS.map(r => r.id);
    default: return [];
  }
}

/** Cartas gratis que puede usar ahora, de las que ya sirven en este momento. */
export function gratisUsables(e: EstadoPartida, j: string, usables: readonly string[]): string[] {
  const g = (cartasDe(e).gratis[j] ?? []).filter(x => (x.hasta ?? e.ronda) >= e.ronda), todas = g.some(x => x.carta === "*");
  return usables.filter(id => g.some(x => x.carta === id) || (todas && !LEGENDARIAS.includes(id as IdComodinPartida) && id !== "anillos"));
}
/** Gasta la carta gratis: primero la que le dieron, y si no, el deseo de Dragon Ball. */
export function gastarGratis(e: EstadoPartida, j: string, carta: string): EstadoPartida {
  const k = cartasDe(e), mias = (k.gratis[j] ?? []).filter(x => (x.hasta ?? e.ronda) >= e.ronda);
  const i = mias.findIndex(x => x.carta === carta), quita = i >= 0 ? i : mias.findIndex(x => x.carta === "*");
  return { ...e, cartas40: { ...k, gratis: { ...k.gratis, [j]: mias.filter((_, n) => n !== quita) } } };
}
/** Usó una copia suya: ya no se le puede pedir prestada. */
export function gastarMia(e: EstadoPartida, j: string, carta: string): EstadoPartida {
  const k = cartasDe(e), n = k.tienen[j]?.[carta];
  if (!n) return e;
  const { [carta]: _x, ...resto } = k.tienen[j]!;
  return { ...e, cartas40: { ...k, tienen: { ...k.tienen, [j]: n > 1 ? { ...resto, [carta]: n - 1 } : resto } } };
}
const regalar = (k: PrivadoCartas, j: string, carta: string, hasta?: number): PrivadoCartas => ({ ...k, gratis: { ...k.gratis, [j]: [...(k.gratis[j] ?? []), { carta, ...(hasta ? { hasta } : {}) }] } });
const prestar = (k: PrivadoCartas, de: string, a: string, carta: string): PrivadoCartas =>
  regalar({ ...k, tienen: { ...k.tienen, [de]: { ...k.tienen[de], [carta]: (k.tienen[de]?.[carta] ?? 1) - 1 } } }, a, carta);

/** ¿Trae al menos una copia, o se la dieron gratis? Solo se sabe si su celular ya dijo qué trae. */
export const trae = (e: EstadoPartida, j: string, carta: string) => (cartasDe(e).tienen[j]?.[carta] ?? 0) > 0 || gratisUsables(e, j, [carta]).length > 0;

/** El celular dice una sola vez qué comodines trae. */
export function anotarColeccion(e: EstadoPartida, j: string, lista: Record<string, unknown>): EstadoPartida {
  const k = cartasDe(e);
  if (!e.cfg.cartasNuevas || !ids(e).includes(j) || k.tienen[j]) return e;
  const suyas = Object.fromEntries(Object.entries(lista).filter((x): x is [string, number] => esComodinPartida(x[0]) && Number.isInteger(x[1]) && (x[1] as number) > 0 && (x[1] as number) <= 9));
  return { ...e, cartas40: { ...k, tienen: { ...k.tienen, [j]: suyas } } };
}

// ---------- Al empezar y al cerrar la ronda ----------

/** La ronda nueva: se vencen las que ya acabaron y caen las trampas de quien le toca. */
export function alEmpezar(n: EstadoPartida, c: Contenido): EstadoPartida {
  if (!n.cfg.cartasNuevas) return n;
  let d: Duraderos = { ...(n.duraderos ?? {}) }, k = n.cartas40, ef: EfectosRonda | undefined = n.efectos, respuestas = n.respuestas;
  const efecto = (x: Partial<EfectosRonda>) => { ef = { ...(ef ?? { usados: [] }), ...x }; };
  if (d.sinComodines) d = { ...d, sinComodines: d.sinComodines.filter(x => x.hasta >= n.ronda) };
  if (d.reliquias) d = { ...d, reliquias: d.reliquias.filter(x => x.hasta >= n.ronda) };
  if (d.anillo && d.anillo.hasta < n.ronda) { const { anillo: _a, ...r } = d; d = r; }
  if (d.regla && d.regla.hasta < n.ronda) { const { regla: _r, ...r } = d; d = r; }
  for (const t of d.trampas ?? []) {
    if (!leToca(n, t.a)) continue;
    if (t.carta === "congelado") { respuestas = { ...respuestas, [t.a]: "paso" }; efecto({ congelado: t.a }); }
    else if (t.carta === "telarana") efecto({ telarana: [...(ef?.telarana ?? []), t.a] });
    else if (t.carta === "lado-oscuro") efecto({ ladoOscuro: { ...(ef?.ladoOscuro ?? {}), [t.a]: t.de } });
    else continue;
    d = sinTrampa(d, t);
  }
  let e: EstadoPartida = { ...n, respuestas, efectos: ef, duraderos: d };
  // Infinity Gauntlet: una carta al azar de las que sirven en su turno, tres turnos.
  for (const g of d.guantelete ?? []) {
    if (g.ronda === n.ronda || !leToca(e, g.jugador)) continue;
    const sirven = comodinesUsables(e, g.jugador, c).filter(copiable);
    if (!sirven.length) continue;
    k = regalar(k ?? cartasDe(n), g.jugador, crearAzar(n.semilla * 13 + n.ronda * 101 + numeroDe(g.jugador) % 9973).elegir(sirven), n.ronda);
    d = { ...d, guantelete: d.guantelete!.flatMap(x => (x !== g ? [x] : x.quedan > 1 ? [{ ...x, quedan: x.quedan - 1, ronda: n.ronda }] : [])) };
  }
  e = { ...e, duraderos: d, ...(k ? { cartas40: k } : {}) };
  return e;
}

/** Los puntos de la ronda con Furia verde, Lado oscuro y lo que Ira de Thor puede quitar después. */
export function repartir(e: EstadoPartida, ganan: Record<string, number>): { puntos: Record<string, number>; duraderos: Duraderos | undefined; furia: string[] } {
  if (!e.cfg.cartasNuevas) return { puntos: ganan, duraderos: e.duraderos, furia: [] };
  const d = e.duraderos ?? {}, puntos: Record<string, number> = {}, ganado = { ...(d.ganado ?? {}) };
  const furia = (d.furia ?? []).filter(j => leToca(e, j));
  for (const [j, v0] of Object.entries(ganan)) {
    const v = v0 > 0 && furia.includes(j) ? v0 * 2 : v0, jefe = v > 0 ? e.efectos?.ladoOscuro?.[j] : undefined;
    puntos[jefe ?? j] = (puntos[jefe ?? j] ?? 0) + v;
    ganado[j] = jefe ? 0 : v;
  }
  return { puntos, furia: furia.filter(j => (ganan[j] ?? 0) > 0), duraderos: { ...d, ganado, ...(d.furia ? { furia: d.furia.filter(j => !furia.includes(j)) } : {}) } };
}

/** Al pasar de ronda, el reto extra se cobra: quien no lo cumplió pierde 1 punto (en El Kraken nadie pierde). */
export function cobrarReto(e: EstadoPartida): EstadoPartida {
  const r = e.duraderos?.reto;
  if (!r) return e;
  const { reto: _r, ...duraderos } = e.duraderos!;
  return puntosA({ ...e, duraderos }, r.tipo === "kraken" ? {} : Object.fromEntries(r.para.filter(j => !(r.hechos[j] ?? j.startsWith("inv-"))).map(j => [j, -1])));
}
export function contestarReto(e: EstadoPartida, j: string, cumplio: boolean): EstadoPartida {
  const r = e.duraderos?.reto;
  if (!r || r.tipo === "kraken" || e.pausada || e.fase === "terminada" || !r.para.includes(j) || j in r.hechos) return e;
  return { ...e, duraderos: { ...e.duraderos, reto: { ...r, hechos: { ...r.hechos, [j]: cumplio } } } };
}

/** Castigos que caen en alguien con Las Reliquias (no le tocan) o con Piel de piedra (a la mitad). */
export function ablandar<T extends { anulado?: boolean; doble?: boolean; mitad?: boolean }>(e: EstadoPartida, d: Duraderos | undefined, j: string, castigo: T): { castigo: T; duraderos: Duraderos | undefined } {
  if (protegido(e, j)) return { castigo: { ...castigo, anulado: true }, duraderos: d };
  if (!d?.piedra?.includes(j)) return { castigo, duraderos: d };
  const { doble, ...resto } = castigo;
  return { castigo: (doble ? resto : { ...resto, mitad: true }) as T, duraderos: { ...d, piedra: d.piedra.filter(x => x !== j) } };
}

/** El Anillo Único: a quién puede mandar a hacer la carta de esta ronda. Nunca retos de contacto. */
export function puedeMandar(e: EstadoPartida, j: string, c: Contenido = CONTENIDO): string[] {
  const a = e.duraderos?.anillo;
  if (!a || a.de !== j || a.hasta < e.ronda || e.fase !== "contestando" || e.pausada || e.efectos?.mandado || e.efectos?.caminos || esContacto(e, c)) return [];
  const hace = objetivoComodin(e), pregunta = conVerdadReto(e) ? seleccionVR(e).pregunta : undefined;
  return !hace || Object.keys(e.respuestas).length ? [] : ids(e).filter(x => x !== hace && x !== pregunta);
}
export function mandar(e: EstadoPartida, j: string, a: string, c: Contenido): EstadoPartida {
  if (!puedeMandar(e, j, c).includes(a)) return e;
  return { ...turnoA(e, a), efectos: { ...(e.efectos ?? { usados: [] }), mandado: a }, bitacora: registrar(e, "manda", j, { a }) };
}

// ---------- Qué hace cada una ----------

/** Deja el efecto de una carta nueva. Quien llama ya revisó que se pueda usar, a quién va y el Campo de fuerza. */
export function efectoNuevo(e0: EstadoPartida, idAccion: string, j: string, carta: IdCartaNueva, obj: string | undefined, c: Contenido, num: number): EstadoPartida {
  let e = e0, d: Duraderos = { ...(e.duraderos ?? {}) }, ef: EfectosRonda = e.efectos ?? { usados: [] }, k = cartasDe(e), nota = "";
  const azar = crearAzar(e.semilla ^ numeroDe(idAccion)), otros = otrosDe(e, j);
  const trampa = (tipo: "congelado" | "telarana" | "lado-oscuro", a: string) => { d = { ...d, trampas: [...(d.trampas ?? []), { carta: tipo, a, de: j, n: num }] }; };
  /** Contra todos: a quien tiene Campo de fuerza no le hace nada (y lo gasta). */
  const aTodos = () => {
    const paran = otros.filter(x => candadoDe(e, x));
    if (paran.length) { d = { ...d, candados: d.candados!.filter(x => !paran.includes(x.jugador)) }; nota = `El Campo de fuerza cuidó a ${paran.map(x => nombre(e, x)).join(", ")}.`; }
    const caen = otros.filter(x => !paran.includes(x));
    d = { ...d, ataque: { ...(d.ataque ?? {}), ...Object.fromEntries(caen.map(x => [x, j])) } };
    return caen;
  };
  const reto = (tipo: RetoExtra["tipo"], para: string[]) => {
    const texto = azar.elegir(retosDeMesa(e, c)).texto;
    // La computadora no toca botones: su resultado sale al azar.
    d = { ...d, reto: { tipo, texto, para, de: j, hechos: Object.fromEntries(para.filter(x => x.startsWith("cpu-")).map(x => [x, azar.entero(2) === 0])) } };
    nota = texto;
  };
  switch (carta) {
    case "congelado": case "telarana": case "lado-oscuro": trampa(carta, obj!); break;
    case "chasquido": for (const x of aTodos()) if (!d.trampas?.some(t => t.carta === "congelado" && t.a === x)) trampa("congelado", x); break;
    case "regenera": {
      const t = (d.trampas ?? []).filter(x => x.a === j).at(-1);
      if (castigoDe(e, j)) e = anularCastigo(e, j);
      else if (d.mesero?.jugador === j) { const { mesero: _m, ...r } = d; d = r; }
      else if (t) d = sinTrampa(d, t);
      break;
    }
    case "velocidad": ef = { ...ef, velocidad: j }; break;
    case "thor": {
      const n = d.ganado?.[obj!] ?? 0;
      e = puntosA(e, { [obj!]: -n }); d = { ...d, ganado: { ...d.ganado, [obj!]: 0 } };
      nota = `${nombre(e, obj)} pierde ${n} ${n === 1 ? "punto" : "puntos"}.`;
      break;
    }
    case "furia": d = { ...d, furia: [...(d.furia ?? []), j] }; break;
    case "piedra": d = { ...d, piedra: [...(d.piedra ?? []), j] }; break;
    case "magnetico": {
      const suyas = prestables(e, obj!), sirven = comodinesUsables(e, j, c), id = azar.elegir(suyas.some(x => sirven.includes(x as IdComodinPartida)) ? suyas.filter(x => sirven.includes(x as IdComodinPartida)) : suyas);
      k = prestar(k, obj!, j, id);
      break;
    }
    case "humor": {
      // En círculo y al mismo tiempo: primero se escoge lo de todos y luego se pasa.
      const mesa = ids(e).filter(x => enJuego(e, x)), pasan = mesa.map(x => prestables(e, x)).map(l => (l.length ? azar.elegir(l) : null));
      pasan.forEach((id, i) => { if (id) k = prestar(k, mesa[i]!, mesa[(i + 1) % mesa.length]!, id); });
      break;
    }
    case "simbiosis": k = regalar(k, j, d.ultimo!.carta, e.ronda); break;
    case "dragon": k = regalar(k, j, "*"); break;
    case "guantelete": d = { ...d, guantelete: [...(d.guantelete ?? []), { jugador: j, quedan: 3, ronda: e.ronda }] }; break;
    case "penitencia": reto("penitencia", [obj!]); break;
    case "kraken": reto("kraken", [j, ...otros]); break;
    case "jumanji": reto("jumanji", [j, ...otros].filter(x => !protegido(e, x))); break;
    case "kriptonita": d = { ...d, sinComodines: [...(d.sinComodines ?? []), { jugador: obj!, hasta: finVuelta(e) + (ef.usados.includes(obj!) && !porTurnos(e) ? 1 : 0) }] }; break;
    case "repulsor": {
      const { [j]: quien, ...ataque } = d.ataque!;
      e = puntosA(e, { [quien!]: -1 }); d = { ...d, ataque };
      nota = `${nombre(e, quien)} pierde 1 punto.`;
      break;
    }
    case "pirata": {
      const n = azar.entero(3) + 1;
      e = puntosA(anularCastigo(e, j), { [j]: n });
      nota = `Sin castigo y +${n} ${n === 1 ? "punto" : "puntos"}.`;
      break;
    }
    case "cuarta-pared": d = { ...d, regla: { id: obj!, de: j, hasta: finVuelta(e) } }; nota = REGLAS.find(r => r.id === obj)!.texto; break;
    case "marejada": e = puntosA(e, Object.fromEntries(aTodos().map(x => [x, -1]))); break;
    case "anillos": nota = "+3 monedas."; break; // las paga el servidor al usarla
    case "anillo": d = { ...d, anillo: { de: j, hasta: finVuelta(e) } }; break;
    case "reliquias": d = { ...d, reliquias: [...(d.reliquias ?? []), { jugador: j, hasta: e.ronda + 2 }] }; break;
    case "desaparicion": {
      const x = contraMi(e, j)!;
      if ("mesero" in x) { const { mesero: _m, ...r } = d; d = r; } else d = sinTrampa(d, x.trampa);
      // Su turno pasa al final de la vuelta: hoy lo hace quien cerraba la vuelta y se cambian los lugares.
      if (deTurno(e, j, c).length && e.motor !== "dados") {
        const n = e.cfg.jugadores.length, ultima = e.ronda + n - 1 - (e.ronda - 1) % n, r = Math.min(ultima > e.ronda ? ultima : e.ronda + 1, e.totalRondas);
        const enOrden = e.cfg.jugadores[(r - 1) % n]!.id, otro = enOrden !== j && enJuego(e, enOrden) ? enOrden : azar.elegir(otros);
        const m = r > e.ronda ? rearmar({ ...e, duraderos: { ...d, turnos: [...(d.turnos ?? []).filter(t => t.ronda !== r), { ronda: r, jugador: j }] }, cambios: e.cambios + 1 }, y => armarRonda(y, c), otro) : e;
        if (m.turnoDe === otro) { e = m; d = m.duraderos ?? {}; k = cartasDe(m); ef = { ...(m.efectos ?? {}), usados: ef.usados }; nota = `Ahora le toca a ${nombre(e, otro)}.`; }
      }
      break;
    }
  }
  return { ...e, duraderos: d, efectos: ef, cartas40: k, cartaUsada: { ...e.cartaUsada!, ...(nota ? { nota } : {}) } };
}
