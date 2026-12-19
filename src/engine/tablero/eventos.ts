// ALV Tablero: eventos de la casilla de suerte. Propios del mundo de ALV (la ciudad de la Azotea), nombres y efectos
// originales. Ninguno deja monedas negativas. Puro: recibe el estado y devuelve otro.

import type { Azar } from "../azar";
import { MAPA_CIUDAD, casillasPosiblesCorona } from "./mapa";
import { MAX_OBJETOS, conJugador, sumar, type EstadoTablero } from "./tablero";

export interface EventoTablero { id: string; titulo: string; texto: string; peso: number; aplicar(t: EstadoTablero, quien: string, azar: Azar): EstadoTablero }

const activos = (t: EstadoTablero) => t.orden.filter(j => !t.jugadores[j]!.fuera);
/** Último lugar: menos coronas y, a igualdad, menos monedas (el primero que encuentre si empatan). */
const ultimo = (t: EstadoTablero) => [...activos(t)].sort((a, b) => t.jugadores[a]!.coronas - t.jugadores[b]!.coronas || t.jugadores[a]!.monedas - t.jugadores[b]!.monedas)[0]!;
const primero = (t: EstadoTablero) => [...activos(t)].sort((a, b) => t.jugadores[b]!.coronas - t.jugadores[a]!.coronas || t.jugadores[b]!.monedas - t.jugadores[a]!.monedas)[0]!;
/** Pasa hasta `n` monedas de `de` a `a` (lo que tenga). */
function pasar(t: EstadoTablero, de: string, a: string, n: number): EstadoTablero {
  if (de === a) return t;
  const m = Math.min(n, t.jugadores[de]!.monedas);
  return sumar(conJugador(t, de, x => ({ monedas: x.monedas - m })), a, m);
}

export const EVENTOS: EventoTablero[] = [
  { id: "lluvia", titulo: "Lluvia de monedas", texto: "Llueven monedas sobre la ciudad: todos ganan 3.", peso: 1,
    aplicar: t => activos(t).reduce((s, j) => sumar(s, j, 3), t) },
  { id: "propina", titulo: "Propina del DJ", texto: "El DJ de la azotea te deja una propina: ganas 6.", peso: 1,
    aplicar: (t, q) => sumar(t, q, 6) },
  { id: "cooperacion", titulo: "Cooperación", texto: "Todos le pasan 2 monedas a quien va en último lugar.", peso: 1,
    aplicar: t => { const u = ultimo(t); return activos(t).reduce((s, j) => pasar(s, j, u, 2), t); } },
  { id: "cobro", titulo: "Cobro de piso", texto: "Le cobras 3 monedas a quien va en primer lugar.", peso: 1,
    aplicar: (t, q) => pasar(t, primero(t), q, 3) },
  { id: "invitas", titulo: "Invitas la ronda", texto: "Te toca invitar: le das 3 monedas a quien va en último lugar.", peso: 1,
    aplicar: (t, q) => pasar(t, q, ultimo(t), 3) },
  { id: "elevador", titulo: "Elevador equivocado", texto: "Cambias de lugar con alguien al azar.", peso: 1,
    aplicar: (t, q, azar) => {
      const otros = activos(t).filter(j => j !== q);
      if (otros.length === 0) return t;
      const o = azar.elegir(otros), mia = t.jugadores[q]!.casilla, suya = t.jugadores[o]!.casilla;
      return conJugador(conJugador(t, o, () => ({ casilla: mia })), q, () => ({ casilla: suya }));
    } },
  { id: "mudanza", titulo: "La corona se muda", texto: "El puesto de la corona se va a otra calle.", peso: 1,
    aplicar: (t, _q, azar) => {
      const libres = casillasPosiblesCorona(MAPA_CIUDAD, [...Object.values(t.jugadores).map(x => x.casilla), t.corona]);
      return libres.length ? { ...t, corona: azar.elegir(libres) } : t;
    } },
  { id: "regalo", titulo: "Regalo sorpresa", texto: "Te encuentras un Comodín ALV (si tienes lugar en la mano).", peso: 1,
    aplicar: (t, q) => (t.jugadores[q]!.objetos.length < MAX_OBJETOS ? conJugador(t, q, x => ({ objetos: [...x.objetos, "comodin"] })) : sumar(t, q, 3)) },
  { id: "bache", titulo: "Bache", texto: "Se te cayeron 4 monedas en un bache.", peso: 1,
    aplicar: (t, q) => sumar(t, q, -4) },
];
