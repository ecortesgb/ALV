// Comodines de la colección (Elías, 27 nov, Maestro v1.72): quién puede usar cuál, a quién y qué efecto tiene en la partida.
// Salió de partida.ts (que sigue re-exportando lo público). Este archivo usa los valores de partida.ts solo dentro de funciones
// (hay un ciclo de importación, como con aldeanos.ts): nada se evalúa al cargar el módulo.
import { crearAzar } from "./azar";
import { CON_OBJETIVO, CONTRA_OTRO, MOTORES_CON_COMODINES, MOTORES_DE_TURNO, PRORROGA_S, SUERTES, type IdComodinPartida } from "../content/comodinesPartida";
import { DAN_CARTA, LEGENDARIAS, esCartaNueva } from "../content/comodinesPartida";
import { CONTENIDO } from "../content";
import { ablandar, efectoNuevo, nuevasUsables, objetivosNuevos, prestada, protegido, sinComodines } from "./comodinesNuevos";
import type { Carta } from "./types";
import { type CastigoNave, type Contenido, type Duraderos, type EfectosRonda, type EstadoPartida, cartaVR, conEliminacion, conVerdadReto, enCarga, esImpostor, etapaImpostor, etapaVR, ids, mecanica, registrar, seleccionVR, vivos } from "./partida";

// ---------- Comodines de la colección (Elías, 27 nov, Maestro v1.72) ----------

/** Quién hace el reto ahora: quien responde en Verdad o reto, o quien tiene el turno. */
export function objetivoComodin(e: EstadoPartida): string | undefined {
  return conVerdadReto(e) ? seleccionVR(e).responde : e.turnoDe;
}

/** Quienes pueden usar comodines o recibirlos: los que siguen en juego. Al castigo final de la nave entran todos (también
 * los expulsados, que son los que lo cumplen). */
export const enMesa = (e: EstadoPartida) => (castigosNaveDe(e) ? ids(e) : vivos(e));
export const enJuego = (e: EstadoPartida, j: string) => enMesa(e).includes(j);
export const otrosDe = (e: EstadoPartida, j: string) => enMesa(e).filter(x => x !== j);
export const cartaDeMesa = (e: EstadoPartida, c: Contenido) => (e.carta ? c.cartas.find(x => x.id === e.carta!.id) : undefined);
/** Retos de contacto: nunca pasan a otra persona, ni a toda la mesa, ni llevan ayuda (consentimiento). Dados HOT es todo contacto. */
export const esContacto = (e: EstadoPartida, c: Contenido) => e.motor === "dados" || !!cartaDeMesa(e, c)?.contacto;

/** ¿El reto admite que otra persona lo haga contigo (Mano amiga)? La marca de la carta manda; sin ella, retos sin contacto
 * que no piden pareja ni nombran a otra persona. */
export function admitePareja(x: Carta): boolean {
  return x.admitePareja ?? (x.mazo === "reto" && !x.contacto && !x.pidePareja && !/\{(pareja|alguien)\}/.test(x.texto));
}

export const castigosNaveDe = (e: EstadoPartida) => (e.fase === "revelada" ? (e.revelado as { castigos?: Record<string, CastigoNave> } | undefined)?.castigos : undefined);
/** El castigo vivo de esta persona: el de la ruleta del anfitrión en esta ronda, o el final de la nave. */
export function castigoDe(e: EstadoPartida, j: string): "ruleta" | "nave" | null {
  const r = e.ruletaExtra;
  if (r && r.jugador === j && r.ronda === e.ronda && !r.anulado) return "ruleta";
  const c = castigosNaveDe(e)?.[j];
  return c && !c.anulado ? "nave" : null;
}
export const castigoContacto = (e: EstadoPartida, j: string) => (castigoDe(e, j) === "ruleta" ? !!e.ruletaExtra?.contacto : !!castigosNaveDe(e)?.[j]?.contacto);

export function trampaContra(e: EstadoPartida, carta: "doble-castigo" | "contrarreloj", a: string) {
  return e.duraderos?.trampas?.find(t => t.carta === carta && t.a === a);
}
export const sinTrampa = (d: Duraderos | undefined, t: NonNullable<Duraderos["trampas"]>[number]): Duraderos => ({ ...(d ?? {}), trampas: (d?.trampas ?? []).filter(x => x !== t) });
export const candadoDe = (e: EstadoPartida, j: string) => e.duraderos?.candados?.find(c => c.jugador === j && c.ronda === e.ronda);

/** Lo último que alguien te lanzó y sigue vivo (para el Rebote): una trampa que espera o el delantal de mesero. */
export function contraMi(e: EstadoPartida, j: string): { trampa: NonNullable<Duraderos["trampas"]>[number] } | { mesero: NonNullable<Duraderos["mesero"]> } | null {
  const t = [...(e.duraderos?.trampas ?? [])].filter(x => x.a === j && x.de !== j && enJuego(e, x.de)).sort((a, b) => b.n - a.n)[0];
  const m = e.duraderos?.mesero;
  const mes = m && m.jugador === j && m.de !== j && enJuego(e, m.de) ? m : undefined;
  if (mes && (!t || mes.n > t.n)) return { mesero: mes };
  return t ? { trampa: t } : null;
}

/** Contrarreloj: si el turno nuevo es de alguien con la trampa puesta, empieza con la mitad del tiempo. */
export function conContrarreloj(n: EstadoPartida): EstadoPartida {
  if (!n.cfg.comodines || !n.cfg.temporizador || !n.duraderos?.trampas?.length) return n;
  const obj = objetivoComodin(n);
  const t = obj ? trampaContra(n, "contrarreloj", obj) : undefined;
  if (!t) return n;
  return { ...n, duraderos: sinTrampa(n.duraderos, t), efectos: { usados: [], contrarreloj: true } };
}

/** Segundos del temporizador para el turno que empieza: la mitad si le pusieron Contrarreloj. */
export const segundosTurno = (e: EstadoPartida) => (e.efectos?.contrarreloj ? Math.ceil((e.cfg.temporizador ?? 0) / 2) : e.cfg.temporizador ?? 0);

/** Doble castigo en la nave: los castigos finales de quien tenía la trampa se cumplen dos veces. */
export function dobleEnNave(e: EstadoPartida, revelado: unknown): { revelado: unknown; duraderos?: Duraderos } {
  const cs = (revelado as { castigos?: Record<string, CastigoNave> } | undefined)?.castigos;
  if (!e.cfg.comodines || !cs || (!e.duraderos?.trampas?.length && !e.cfg.cartasNuevas)) return { revelado, duraderos: e.duraderos };
  let d = e.duraderos, cambia = false;
  const nuevos = { ...cs };
  for (const j of Object.keys(cs)) {
    const t = d?.trampas?.find(x => x.carta === "doble-castigo" && x.a === j);
    if (t) { nuevos[j] = { ...cs[j]!, doble: true }; d = sinTrampa(d, t); }
    const x = ablandar(e, d, j, nuevos[j]!);
    if (x.castigo !== cs[j]) cambia = true;
    nuevos[j] = x.castigo; d = x.duraderos;
  }
  return !cambia ? { revelado, duraderos: d } : { revelado: { ...(revelado as object), castigos: nuevos }, duraderos: d };
}

/** Qué comodines puede usar este jugador en este momento. Uno por persona y por ronda. Los de turno solo quien hace el reto;
 * los de castigo, mesero y trampa, cualquiera que siga en juego (Maestro v1.74). */
export function comodinesUsables(e: EstadoPartida, jugador: string, c: Contenido = CONTENIDO): IdComodinPartida[] {
  if (!e.cfg.comodines || !MOTORES_CON_COMODINES.includes(e.motor) || e.fase === "terminada" || e.pausada || enCarga(e) || e.naveEtapa) return [];
  const ef = e.efectos;
  if (!enJuego(e, jugador) || ef?.usados.includes(jugador) || ef?.caminos || sinComodines(e, jugador)) return [];
  const lista = deTurno(e, jugador, c);
  for (const x of sociales(e, jugador, c)) if (!lista.includes(x)) lista.push(x);
  if (!e.cfg.cartasNuevas) return lista;
  lista.push(...nuevasUsables(e, jugador, c, lista));
  return lista.filter(x => !prestada(e, jugador, x));
}

/** Los 8 de la primera tanda, más Mano amiga y Duelo de dados: solo quien hace el reto, en los juegos por turno. */
export function deTurno(e: EstadoPartida, jugador: string, c: Contenido): IdComodinPartida[] {
  if (!MOTORES_DE_TURNO.includes(e.motor) || e.fase !== "contestando" || jugador !== objetivoComodin(e)) return [];
  const ef = e.efectos;
  const lista: IdComodinPartida[] = [];
  const temporizador = !!e.cfg.temporizador;
  // Mano amiga y Duelo: con la carta de la app a la vista y nunca en retos de contacto.
  const extras = (cartaVisible: boolean, esReto: boolean) => {
    if (!cartaVisible || esContacto(e, c)) return;
    const carta = cartaDeMesa(e, c);
    if (esReto && carta && admitePareja(carta) && !ef?.ayuda && objetivosComodin(e, jugador, "mano-amiga", c).length) lista.push("mano-amiga");
    if (!ef?.duelo && objetivosComodin(e, jugador, "duelo-dados", c).length) lista.push("duelo-dados");
  };
  if (conVerdadReto(e)) {
    const et = etapaVR(e);
    if (et === "listo") return [];
    const conCartaApp = et === "calificar" && e.vr?.fuente === "app" && !!e.carta;
    const esReto = e.vr?.eleccion === "reto";
    lista.push("turno", "escudo");
    if (conCartaApp) lista.push("cambio", "dos-caminos");
    if (esReto && !ef?.rebaja) lista.push("rebaja");
    if (esReto && !ef?.segundo) lista.push("segundo-intento");
    if (temporizador) lista.push("prorroga");
    if (e.vr?.eleccion && !ef?.suerte) lista.push("suerte");
    extras(conCartaApp, esReto);
    return lista;
  }
  if (jugador in e.respuestas) return [];
  lista.push("turno", "escudo");
  if (e.carta) lista.push("cambio", "dos-caminos");
  if (e.carta && !ef?.rebaja) lista.push("rebaja");
  if (!ef?.segundo) lista.push("segundo-intento");
  if (temporizador) lista.push("prorroga");
  if (e.carta && !ef?.suerte) lista.push("suerte");
  extras(!!e.carta, e.carta?.tipo === "reto");
  return lista;
}

/** Castigos, mesero, trampas y pista: cualquiera que siga en juego, en cualquier juego. */
export function sociales(e: EstadoPartida, jugador: string, c: Contenido): IdComodinPartida[] {
  const lista: IdComodinPartida[] = [];
  if (!otrosDe(e, jugador).length) return lista;
  if (castigoDe(e, jugador)) lista.push("escudo");
  for (const x of ["salvavidas", "relevo", "mesero", "doble-castigo"] as const) if (objetivosComodin(e, jugador, x, c).length) lista.push(x);
  if (e.cfg.temporizador && MOTORES_DE_TURNO.includes(e.motor) && objetivosComodin(e, jugador, "contrarreloj", c).length) lista.push("contrarreloj");
  if (contraMi(e, jugador)) lista.push("rebote");
  if (!candadoDe(e, jugador)) lista.push("candado");
  if (conEliminacion(e) && e.fase === "contestando" && etapaImpostor(e) === "pistas" && !(e.privado[jugador] as { pistaExtra?: boolean } | undefined)?.pistaExtra) lista.push("pista-extra");
  return lista;
}

/** A quién puede ir un comodín dirigido. Vacío si no tiene a quién. */
export function objetivosComodin(e: EstadoPartida, jugador: string, carta: IdComodinPartida, _c: Contenido = CONTENIDO): string[] {
  const otros = otrosDe(e, jugador), d = e.duraderos;
  switch (carta) {
    case "mesero": return otros.filter(x => x !== d?.mesero?.jugador);
    case "salvavidas": return otros.filter(x => !!castigoDe(e, x) || d?.mesero?.jugador === x);
    case "relevo": return castigoDe(e, jugador) && !castigoContacto(e, jugador) ? otros.filter(x => !castigoDe(e, x) && !protegido(e, x)) : [];
    case "doble-castigo": case "contrarreloj": return otros.filter(x => !(carta === "doble-castigo" && protegido(e, x)) && !d?.trampas?.some(t => t.carta === carta && t.a === x));
    case "mano-amiga": case "duelo-dados": {
      const pregunta = conVerdadReto(e) ? seleccionVR(e).pregunta : undefined;
      return otros.filter(x => x !== pregunta);
    }
    default: return e.cfg.cartasNuevas ? objetivosNuevos(e, jugador, carta) : [];
  }
}

/** Otra carta para la misma ronda (Cambio y Dos caminos). En los juegos por turno solo cambia la carta, no el turno. */
export function otraCarta(e: EstadoPartida, c: Contenido, cambios: number): EstadoPartida["carta"] {
  if (conVerdadReto(e)) return e.vr?.eleccion ? cartaVR(e, c, e.vr.eleccion, cambios) : undefined;
  return mecanica(e).preparar({ ...e, cambios }, c).carta;
}

/** Número estable a partir del id de la acción: el sorteo sale igual cada vez que se reconstruye la partida. */
export function numeroDe(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** El turno pasa a otra persona (la suerte o el duelo): en Verdad o reto, también quien responde. */
export const turnoA = (n: EstadoPartida, otro: string): EstadoPartida =>
  conVerdadReto(n) ? { ...n, turnoDe: otro, seleccion: { ...(n.seleccion ?? {}), responde: otro } } : { ...n, turnoDe: otro };

/** Salvavidas o Escudo: el castigo vivo de esta persona queda cancelado. */
export function anularCastigo(n: EstadoPartida, j: string): EstadoPartida {
  const tipo = castigoDe(n, j);
  if (tipo === "ruleta") return { ...n, ruletaExtra: { ...n.ruletaExtra!, anulado: true } };
  if (tipo === "nave") {
    const cs = castigosNaveDe(n)!;
    return { ...n, revelado: { ...(n.revelado as object), castigos: { ...cs, [j]: { ...cs[j]!, anulado: true } } } };
  }
  return n;
}

/** Relevo: el castigo de `de` lo cumple `a`. */
export function pasarCastigo(n: EstadoPartida, de: string, a: string): EstadoPartida {
  const tipo = castigoDe(n, de);
  if (tipo === "ruleta") return { ...n, ruletaExtra: { ...n.ruletaExtra!, jugador: a, de } };
  if (tipo === "nave") {
    const { [de]: suyo, ...resto } = castigosNaveDe(n)!;
    return { ...n, revelado: { ...(n.revelado as object), castigos: { ...resto, [a]: { ...suyo!, de } } } };
  }
  return n;
}

export function efectoComodin(e: EstadoPartida, idAccion: string, jugador: string, carta: IdComodinPartida, c: Contenido): EstadoPartida {
  let ef: EfectosRonda = { ...(e.efectos ?? { usados: [] }), usados: [...(e.efectos?.usados ?? []), ...(DAN_CARTA.includes(carta) ? [] : [jugador])] };
  const num = e.bitacora.length + 1;
  const obj = CON_OBJETIVO.includes(carta) ? e.apuntado?.[jugador] : undefined;
  const { [jugador]: _apunto, ...apuntado } = e.apuntado ?? {};
  let n: EstadoPartida = { ...e, ...(e.apuntado ? { apuntado } : {}), cartaUsada: { jugador, carta, ronda: e.ronda, n: num, ...(obj ? { a: obj } : {}) } };
  let dur: Duraderos = { ...(e.duraderos ?? {}) };
  const pasar = () => { n = { ...n, respuestas: { ...n.respuestas, [jugador]: "paso" } }; };
  // Candado: el siguiente comodín que va contra esa persona en esta ronda no hace nada (y el candado se gasta).
  const rebote = carta === "rebote" ? contraMi(e, jugador) : null;
  const contra = carta === "rebote" ? (rebote && ("mesero" in rebote ? rebote.mesero.de : rebote.trampa.de)) : CONTRA_OTRO.includes(carta) ? obj : undefined;
  const candado = contra ? candadoDe(e, contra) : undefined;
  if (contra && candado) {
    dur = { ...dur, candados: (dur.candados ?? []).filter(x => x !== candado) };
    ef = { ...ef, bloqueo: { de: jugador, a: contra, carta } };
    return { ...n, efectos: ef, duraderos: dur, bitacora: registrar(e, "carta-usada", jugador, { carta, cuenta: true, bloqueada: contra }) };
  }
  if (e.cfg.cartasNuevas) {
    // Para Repulsor (quién te atacó) y Simbiosis (lo último que se jugó; la pista del impostor no se delata).
    if (contra) dur = { ...dur, ataque: { ...(dur.ataque ?? {}), [contra]: jugador } };
    if (carta !== "pista-extra" && carta !== "anillos" && !DAN_CARTA.includes(carta) && !LEGENDARIAS.includes(carta)) dur = { ...dur, ultimo: { jugador, carta } };
  }
  if (esCartaNueva(carta)) {
    const x = efectoNuevo({ ...n, duraderos: dur, efectos: ef }, idAccion, jugador, carta, obj, c, num);
    return { ...x, bitacora: registrar(e, "carta-usada", jugador, { carta, cuenta: true, ...(obj ? { a: obj } : {}) }) };
  }
  switch (carta) {
    case "turno": pasar(); break;
    case "escudo":
      // En su turno, pasa sin cumplir; fuera de su turno, cancela su castigo.
      if (deTurno(e, jugador, c).includes("escudo")) pasar(); else n = anularCastigo(n, jugador);
      break;
    case "cambio": {
      const nueva = otraCarta(e, c, e.cambios + 1);
      n = { ...n, cambios: e.cambios + 1, ...(nueva ? { carta: nueva } : {}) };
      break;
    }
    case "dos-caminos": {
      const otra = otraCarta(e, c, e.cambios + 1);
      n = { ...n, cambios: e.cambios + 1 };
      if (e.carta && otra && otra.id !== e.carta.id) ef = { ...ef, caminos: [e.carta, otra] };
      break;
    }
    case "rebaja": ef = { ...ef, rebaja: true }; break;
    case "segundo-intento": ef = { ...ef, segundo: "listo" }; break;
    case "prorroga": ef = { ...ef, extra: (ef.extra ?? 0) + PRORROGA_S }; break;
    case "suerte": {
      const azar = crearAzar(e.semilla ^ numeroDe(idAccion));
      const pregunta = conVerdadReto(e) ? seleccionVR(e).pregunta : undefined;
      const otros = ids(e).filter(j => j !== jugador && j !== pregunta && !(e.eliminados ?? []).includes(j));
      // Retos de contacto: nunca pasan a otra persona ni a toda la mesa (consentimiento). «Toda la mesa» solo con la carta a la vista.
      const contacto = esContacto(e, c);
      const cartaVisible = conVerdadReto(e) ? e.vr?.fuente === "app" && !!e.carta : !!e.carta;
      const posibles = SUERTES.filter(x => (x !== "pasa" || (otros.length > 0 && !contacto)) && (x !== "mesa" || (cartaVisible && !contacto)));
      const sale = azar.elegir(posibles);
      ef = { ...ef, suerte: sale };
      if (sale === "suaviza") ef = { ...ef, rebaja: true };
      else if (sale === "duplica") ef = { ...ef, duplica: true };
      else if (sale === "mesa") ef = { ...ef, mesa: true };
      else if (sale === "anula") pasar();
      else {
        const otro = azar.elegir(otros);
        ef = { ...ef, pasoA: otro };
        n = turnoA(n, otro);
      }
      n = { ...n, cartaUsada: { ...n.cartaUsada!, suerte: sale } };
      break;
    }
    case "salvavidas":
      if (castigoDe(e, obj!)) n = anularCastigo(n, obj!);
      else { const { mesero: _m, ...resto } = dur; dur = resto; }
      break;
    case "relevo": n = pasarCastigo(n, jugador, obj!); break;
    case "mesero": dur = { ...dur, mesero: { jugador: obj!, de: jugador, n: num } }; break;
    case "doble-castigo": case "contrarreloj":
      dur = { ...dur, trampas: [...(dur.trampas ?? []), { carta, a: obj!, de: jugador, n: num }] };
      break;
    case "rebote":
      if (rebote && "mesero" in rebote) dur = { ...dur, mesero: { jugador: rebote.mesero.de, de: jugador, n: num } };
      else if (rebote) dur = { ...dur, trampas: (dur.trampas ?? []).map(t => (t === rebote.trampa ? { ...t, a: t.de, de: jugador, n: num } : t)) };
      if (contra) n = { ...n, cartaUsada: { ...n.cartaUsada!, a: contra } };
      break;
    case "candado": dur = { ...dur, candados: [...(dur.candados ?? []).filter(x => x.ronda === e.ronda), { jugador, ronda: e.ronda }] }; break;
    case "mano-amiga": ef = { ...ef, ayuda: obj! }; break;
    case "duelo-dados": {
      // Cada quien tira un dado; empate, se vuelve a tirar. Quien saque menos cumple la carta (y se lleva sus puntos si la cumple).
      const azar = crearAzar(e.semilla ^ numeroDe(idAccion));
      let a = 0, b = 0;
      for (let t = 0; t < 20 && a === b; t++) { a = azar.entero(6) + 1; b = azar.entero(6) + 1; }
      const pierde = a > b ? obj! : jugador;
      ef = { ...ef, duelo: { reta: jugador, rival: obj!, dados: [a, b], pierde } };
      if (pierde !== jugador) n = turnoA(n, pierde);
      break;
    }
    case "pista-extra": {
      // Solo el impostor recibe algo: la pista de la palabra o, si ya la tenía, con qué letra empieza. A los civiles no les
      // da nada, pero en la TV sale como comodín secreto: así nadie sabe quién lo usó de verdad.
      const p = (e.privado[jugador] ?? {}) as { rol?: string; pista?: string };
      let mio: Record<string, unknown> = { ...p, pistaExtra: true };
      if (p.rol === "impostor") {
        const civil = ids(e).find(x => !esImpostor(e, x));
        const palabra = (e.privado[civil ?? ""] as { palabra?: string } | undefined)?.palabra ?? "";
        const tema = c.temas.find(t => "tema-" + t.id === e.carta?.id);
        const deTema = tema?.pistas?.[palabra];
        const letra = palabra ? `Empieza con «${palabra.charAt(0).toUpperCase()}»` : "";
        const pista = !p.pista && deTema ? deTema : [p.pista, letra].filter(Boolean).join(" · ");
        if (pista) mio = { ...mio, pista };
      }
      n = { ...n, privado: { ...n.privado, [jugador]: mio }, cartaUsada: { ...n.cartaUsada!, carta: "secreto" } };
      break;
    }
  }
  const conDur = Object.keys(dur).length || e.duraderos ? { duraderos: dur } : {};
  return { ...n, ...conDur, efectos: ef, bitacora: registrar(e, "carta-usada", jugador, { carta, cuenta: true, ...(obj ? { a: obj } : {}), ...(ef.suerte && carta === "suerte" ? { suerte: ef.suerte } : {}) }) };
}
