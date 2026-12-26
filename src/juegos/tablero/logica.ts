// ALV Tablero en las pantallas: textos y cálculos puros que comparten la TV y el celular. Solo leen la vista pública.
import { MINIJUEGOS } from "../../content/party";
import { EVENTOS } from "../../engine/tablero/eventos";
import { MAPA_CIUDAD, type TipoCasilla } from "../../engine/tablero/mapa";
import { LENTO_MS, PRECIOS, PRECIO_CORONA, RELOJ_MAX_MS, enTurno, ordenFinal, type EstadoTablero, type Objeto } from "../../engine/tablero/tablero";
import type { CasillaEscena } from "../../app/figura3d";
import type { Publico } from "../general/texto";

type Nombre = (id?: string) => string;

/** Íconos del tablero (Gemini, 18 dic): uno por tipo de casilla, uno por objeto, la moneda y la corona. */
export type IconoTablero = TipoCasilla | Objeto | "moneda" | "corona";
export const ICONOS_TABLERO: IconoTablero[] = ["azul", "roja", "social", "duelo", "evento", "tienda", "desvio", "dado-doble", "intercambio", "comodin", "moneda", "corona"];
/** Archivo dentro de `public/arte/`. */
export const archivoIcono = (n: IconoTablero) => `tablero/tb-${n}.webp`;

/** El mapa como lo dibuja la escena 3D (modo «ciudad»). */
export const CASILLAS_ESCENA: CasillaEscena[] = MAPA_CIUDAD.map(c => ({ id: c.id, tipo: c.tipo, pos: c.pos, sig: c.siguiente }));

export interface FilaMarcador { id: string; lugar: number; coronas: number; monedas: number; objetos: number; fuera: boolean }
/** Marcador: por coronas y luego monedas (los empates comparten lugar). */
export function marcadorTablero(t: EstadoTablero): FilaMarcador[] {
  return ordenFinal(t).map(({ jugador, lugar }) => {
    const x = t.jugadores[jugador]!;
    return { id: jugador, lugar, coronas: x.coronas, monedas: x.monedas, objetos: x.objetos.length, fuera: !!x.fuera };
  });
}

export const nombreMini = (id: string) => MINIJUEGOS.find(m => m.id === id)?.nombre ?? "Minijuego";

/** Qué pasa ahora: título grande y una línea abajo. */
export function textoEtapa(t: EstadoTablero, nombre: Nombre): { titulo: string; sub: string } {
  const yo = nombre(enTurno(t)), e = t.etapa;
  switch (e.e) {
    case "tirar": return { titulo: `Le toca a ${yo}`, sub: "Tira el dado en tu celular" };
    case "moviendo":
      if (e.pregunta === "desvio") return { titulo: `${yo} llegó a un desvío`, sub: "Elige el camino en su celular" };
      if (e.pregunta === "corona") return { titulo: `¡${yo} pasa por la corona!`, sub: `¿La compra por ${PRECIO_CORONA} monedas?` };
      return { titulo: `${yo} entra a la tienda`, sub: `Dado doble ${PRECIOS["dado-doble"]} · Intercambio ${PRECIOS.intercambio} · Comodín ALV ${PRECIOS.comodin}` };
    case "casilla":
      if (e.tipo === "social") return { titulo: `Carta social para ${yo}`, sub: e.consentimiento === "pendiente" ? `Esperando el «Sí, va» de ${nombre(e.receptor)}` : "Si la cumple, gana 5 monedas" };
      if (e.tipo === "duelo") return e.rival ? { titulo: `${yo} contra ${nombre(e.rival)}`, sub: "Toquen en cuanto salga ¡YA!" } : { titulo: "¡Duelo!", sub: `${yo} elige rival` };
      return { titulo: `Le toca a ${yo}`, sub: "" };
    case "minijuego":
      if (e.mini === "partida") return { titulo: "¡A jugar!", sub: "" };
      return e.mini === "reloj" ? { titulo: "¡Para el reloj!", sub: "Detén el cronómetro lo más cerca de 5 segundos" } : { titulo: "¡Minijuego!", sub: nombreMini(e.mini) };
    default: return { titulo: "¡Se acabó!", sub: "" };
  }
}

/** Lo último que pasó (evento o duelo), para un aviso que dura unos segundos. */
export function textoAviso(a: NonNullable<EstadoTablero["aviso"]>, nombre: Nombre): { titulo: string; sub: string } {
  if (a.tipo === "evento") {
    const ev = EVENTOS.find(x => x.id === a.id);
    return { titulo: ev?.titulo ?? "Evento", sub: ev?.texto ?? "" };
  }
  return a.gana ? { titulo: `¡${nombre(a.gana)} gana el duelo!`, sub: `${nombre(a.quien)} contra ${nombre(a.contra)}` } : { titulo: "Duelo empatado", sub: "Nadie pierde monedas" };
}

/**
 * Pasos de la caminata que la escena aún no anima. `visto` es lo ya mandado (de qué tirada y cuántos pasos); con otra
 * tirada se empieza de cero. `mover.n` sube con cada envío (la escena anima cada `n` una sola vez).
 */
export function tramoNuevo(visto: { tirada: number; pasos: number; envios: number } | null, camino: EstadoTablero["camino"]) {
  const envios = visto?.envios ?? 0;
  if (!camino) return { mover: null, visto };
  const ya = visto && visto.tirada === camino.n ? visto.pasos : 0;
  if (camino.casillas.length <= ya) return { mover: null, visto: { tirada: camino.n, pasos: ya, envios } };
  return { mover: { id: camino.jugador, camino: camino.casillas.slice(ya), n: envios + 1 }, visto: { tirada: camino.n, pasos: camino.casillas.length, envios: envios + 1 } };
}

/** Lo que manda el celular en el duelo: 0 si tocó antes del «¡YA!»; si tocó tardísimo, el tope (el motor rechaza más y el duelo se trababa). */
export const msDuelo = (ya: boolean, transcurrido: number) => (ya ? Math.min(LENTO_MS, Math.round(transcurrido)) : 0);
/** Lo mismo para «Para el reloj»: detenerlo muy tarde cuenta como el tope, nunca se rechaza. */
export const msReloj = (transcurrido: number) => Math.min(RELOJ_MAX_MS, Math.round(transcurrido));

/** Clave del celular: cambia al cambiar de etapa, turno, ronda o pausa (así se sueltan los botones que esperaban). */
export const claveCelular = (t: EstadoTablero, pausada: boolean) => JSON.stringify(t.etapa) + t.turno + t.ronda + (pausada ? "p" : "");

/** Clave del botón del duelo: sin los tiempos, para que el toque del rival no me reinicie el «¡YA!». */
export function claveReaccion(t: EstadoTablero): string {
  const e = t.etapa;
  return `${t.ronda}:${t.turno}:${e.e === "casilla" ? e.rival ?? "" : ""}:${t.camino?.n ?? 0}`;
}

/** A quién espera la partida ahora (para «Sacar de la partida»); null si no espera a nadie en particular. */
export function esperadoTablero(t: EstadoTablero): string | null {
  const e = t.etapa;
  if (e.e === "minijuego" && e.mini === "reloj") return t.orden.find(x => !t.jugadores[x]?.fuera && !(e.tiempos && x in e.tiempos)) ?? null;
  if (e.e === "minijuego" || e.e === "final") return null;
  const j = enTurno(t);
  if (e.e === "casilla" && e.consentimiento === "pendiente" && e.receptor) return e.receptor;
  if (e.e === "casilla" && e.tipo === "duelo" && e.rival) return [j, e.rival].find(x => e.tiempos?.[x] === undefined) ?? null;
  return j;
}

/**
 * Con un juego en curso dentro del tablero, lo que se dibuja y se contesta es la vista de ese juego (las mismas pantallas de
 * siempre); los relojes, la pausa y quién lleva la partida son los de fuera.
 */
export function vistaDeJuego(v: Publico): Publico {
  if (!v.anidada) return v;
  const { reloj, espera, turnoReloj, version, control, pausada, xpReto } = v;
  return { ...v.anidada, reloj, espera, ...(turnoReloj ? { turnoReloj } : {}), version, control, pausada, xpReto } as Publico;
}

/** Lugares puestos a mano: el orden en que el anfitrión toca a cada quien. */
export const podioManual = (orden: string[]) => orden.map((jugador, i) => ({ jugador, lugar: i + 1 }));
