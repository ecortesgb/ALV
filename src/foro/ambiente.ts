// El lugar, la hora y el clima que se ven detrás de una partida (Elías, 26 dic 2026): los mismos para todos los juegos y
// solo de adorno. Al azar en cada partida, o fijos desde Herramientas (L1). Se guarda en el aparato que hace de pantalla.
import { useSyncExternalStore } from "react";
import { AMBIENTES_PARTY, CLIMAS_PARTY, type IdAmbiente, type IdClima } from "../content/party";
import type { SeccionPartida } from "./partida";

/** `techo`: bajo techo no llueve ni cambia la hora. `agua`: al expulsado se lo lleva el mar. */
export const LUGARES: { id: string; nombre: string; techo?: true; agua?: true }[] = [
  { id: "azotea", nombre: "Azotea" }, { id: "barco", nombre: "Barco", agua: true }, { id: "alberca", nombre: "Alberca", agua: true },
  { id: "campamento", nombre: "Campamento" }, { id: "feria", nombre: "Feria" },
  { id: "ring", nombre: "Ring", techo: true }, { id: "teatro", nombre: "Teatro", techo: true }, { id: "concurso", nombre: "Concurso", techo: true }, { id: "cabana", nombre: "Cabaña", techo: true },
];
export type Que = "lugar" | "hora" | "clima" | "camara";
export const OPCIONES: Record<Que, { id: string; nombre: string }[]> = {
  lugar: [{ id: "azar", nombre: "Al azar" }, ...LUGARES], hora: AMBIENTES_PARTY, clima: CLIMAS_PARTY.filter(x => x.id !== "seco"),
  camara: [{ id: "auto", nombre: "Cambia sola" }, { id: "frente", nombre: "De frente" }, { id: "izquierda", nombre: "Izquierda" }, { id: "derecha", nombre: "Derecha" }, { id: "alta", nombre: "Alta" }],
};
type Elegido = Record<Que, string>;
const CLAVE = "alv-ambiente", AZAR: Elegido = { lugar: "azar", hora: "azar", clima: "azar", camara: "auto" };

/** Lo guardado viene del aparato: lo que no se conozca vuelve a como viene de fábrica. */
export function leer(texto: string | null): Elegido {
  let x: Record<string, unknown> = {};
  try { x = (JSON.parse(texto ?? "{}") ?? {}) as Record<string, unknown>; } catch { /* dañado: al azar */ }
  return Object.fromEntries((Object.keys(AZAR) as Que[]).map(q => [q, OPCIONES[q].some(o => o.id === x[q]) ? x[q] : AZAR[q]])) as Elegido;
}
let suerte = 0, elegido = AZAR;
try { elegido = leer(localStorage.getItem(CLAVE)); } catch { /* sin almacenamiento */ }
const oyentes = new Set<() => void>();
let foto = { elegido, suerte };
const avisar = () => { foto = { elegido, suerte }; oyentes.forEach(f => f()); };

export const ambiente = {
  /** Lo que va al azar sale del id de la partida: cambia con cada una y sigue igual si la pantalla se recarga. */
  partida(id: string) { const n = [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7) % 1e6; if (n !== suerte) { suerte = n; avisar(); } },
  /** Pasa a la opción de al lado. */
  mover(q: Que, d: number) {
    const l = OPCIONES[q]; elegido = { ...elegido, [q]: l[(l.findIndex(o => o.id === elegido[q]) + d + l.length) % l.length]!.id };
    try { localStorage.setItem(CLAVE, JSON.stringify(elegido)); } catch { /* vale por esta vez */ }
    avisar();
  },
};
export const useElegido = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => foto, () => foto);

const CON_MUNDO: SeccionPartida[] = ["noche", "dia", "navidad", "podio"], DEL_CONFIGURADOR: Partial<Record<SeccionPartida, string>> = { agua: "alberca", bosque: "campamento" };
/** Qué se ve con lo elegido y la suerte de esta partida. `null` en los juegos con su propio mundo; El impostor sale en la
 * nave una de cada dos veces. El lugar que se pidió en el configurador se respeta. */
export function resolver(e: Elegido, n: number, seccion: SeccionPartida | null): { lugar: string; hora?: IdAmbiente; clima?: IdClima } | null {
  if (!seccion || CON_MUNDO.includes(seccion) || (seccion === "nave" && e.lugar === "azar" && n % 2 === 0)) return null;
  const de = (q: Que, k: number) => { const l = OPCIONES[q].filter(o => o.id !== "azar"); return e[q] !== "azar" ? e[q] : l[(n >> k) % l.length]!.id; };
  const lugar = (e.lugar === "azar" && DEL_CONFIGURADOR[seccion]) || de("lugar", 1);
  return LUGARES.find(l => l.id === lugar)!.techo ? { lugar } : { lugar, hora: de("hora", 5) as IdAmbiente, clima: de("clima", 9) as IdClima };
}
/** El escenario 3D que rodea a los personajes (tools/minifig/escenario.js). `vez`: cada que cambia, la cámara se ve desde otro lado. */
export interface Lugar3D { lugar: string; hora?: string; clima?: string; camara: string; vez: number }
/** El de esta partida. Los juegos con su propio mundo dicen cuál en `propio`. */
export function lugar3D(e: Elegido, n: number, seccion: SeccionPartida, vez: number, propio?: { lugar: string; hora?: string }): Lugar3D {
  // Con mundo propio, la hora y el clima salen igual que en los demás, como si fuera al aire libre.
  const amb = propio ? { ...resolver({ ...e, lugar: "azotea" }, n, "fiesta")!, ...propio } : resolver(e, n, seccion) ?? { lugar: seccion === "nave" ? "nave" : seccion === "navidad" ? "cabana" : "azotea" };
  return { ...amb, camara: e.camara, vez };
}
const ancho = typeof matchMedia === "function" ? matchMedia("(min-width: 900px)") : null, oirAncho = (g: () => void) => { ancho?.addEventListener("change", g); return () => ancho?.removeEventListener("change", g); };
/** Solo en pantallas grandes: en el celular siguen la foto y la escena ligera, para no gastar pila. */
export function useLugar3D(seccion: SeccionPartida, vez: number, propio?: { lugar: string; hora?: string }): Lugar3D | null {
  const f = useElegido(), grande = useSyncExternalStore(oirAncho, () => !!ancho?.matches, () => false);
  return grande ? lugar3D(f.elegido, f.suerte, seccion, vez, propio) : null;
}
/** De qué lugar se viste Don ALVur: el que se ve en la partida, o el mundo propio del juego. */
export function trajeDon(e: Elegido, n: number, seccion: SeccionPartida, motor: string): string {
  if (motor === "aldeanos") return "aldea"; if (motor === "tablero") return "ciudad";
  return resolver(e, n, seccion)?.lugar ?? (seccion === "nave" ? "nave" : seccion === "navidad" ? "cabana" : "");
}
export const useTrajeDon = (seccion: SeccionPartida, motor: string) => { const f = useElegido(); return trajeDon(f.elegido, f.suerte, seccion, motor); };
export const useAmbiente = (seccion: SeccionPartida | null) => { const f = useElegido(); return resolver(f.elegido, f.suerte, seccion); };
