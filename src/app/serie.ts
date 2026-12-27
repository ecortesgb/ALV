// Formato de la partida (Elías, 25 dic 2026): normal, al mejor de 3 o torneo de varios juegos. Lo lleva el aparato del
// anfitrión, por sala; cada partida sigue siendo una partida completa y aquí solo se cuenta cómo van.
import { useSyncExternalStore } from "react";
import { JUEGOS_TORNEO, leerItem } from "./pedidoJuego";
export { JUEGOS_TORNEO };

export type Formato = "normal" | "mejor3" | "torneo" | "handicap";
export interface LineaSerie { id: string; nombre: string; puntos: number }
export interface Serie { sala: string; formato: Exclude<Formato, "normal">; /** «juego:id», «mini:id» o «reto:id»; en torneo, en orden. */ juegos: string[]; /** Ids de las partidas ya contadas. */ hechas: string[]; marcador: LineaSerie[]; /** Hándicap: con cuántas ganadas empezó cada quien, para la revancha. */ inicio?: LineaSerie[];
  /** Cuántas de las hechas ya vio el anfitrión en el marcador (minijuegos y retos, que no traen podio propio). */ visto?: number }
/** Puntos del torneo por lugar; del cuarto en adelante, 1. */
const POR_LUGAR = [5, 3, 2];
/** Cuántas hay que ganar. Hándicap: a 3, y quien trae ventaja empieza con 1 o 2. */
export const metaSerie = (f: Serie["formato"]) => (f === "handicap" ? 3 : 2);

/** Lo guardado antes venía sin prefijo: eran juegos de partida. */
const conTipo = (j: string) => (j.includes(":") ? j : `juego:${j}`);
export const nuevaSerie = (sala: string, formato: Serie["formato"], juegos: string[], marcador: LineaSerie[] = []): Serie => ({ sala, formato, juegos: juegos.slice(0, JUEGOS_TORNEO.max).map(conTipo), hechas: [], marcador: [...marcador].sort((a, b) => b.puntos - a.puntos), ...(marcador.length ? { inicio: marcador } : {}) });
/** La misma serie desde cero, con las mismas ventajas. */
export const otraSerie = (s: Serie): Serie => nuevaSerie(s.sala, s.formato, s.juegos, s.inicio);

/** Suma una partida terminada. `lugares`: quién quedó en qué lugar (los empatados comparten lugar). */
export function sumar(s: Serie, partida: string, lugares: { id: string; nombre: string; lugar: number }[]): Serie {
  if (s.hechas.includes(partida) || acabo(s) || !lugares.length) return s;
  const doble = s.formato === "torneo" && s.hechas.length === s.juegos.length - 1 ? 2 : 1; // el último del torneo, como en la Copa
  const da = (l: number) => (s.formato !== "torneo" ? (l === 1 ? 1 : 0) : (POR_LUGAR[l - 1] ?? 1) * doble);
  const m = new Map(s.marcador.map(x => [x.id, x]));
  for (const x of lugares) m.set(x.id, { id: x.id, nombre: x.nombre, puntos: (m.get(x.id)?.puntos ?? 0) + da(x.lugar) });
  return { ...s, hechas: [...s.hechas, partida], marcador: [...m.values()].sort((a, b) => b.puntos - a.puntos) };
}
/** Al mejor de 3 se acaba cuando alguien solo llega a 2 (con empates puede alargarse); el torneo, al jugar toda la lista. */
export const acabo = (s: Serie) => (s.formato === "torneo" ? s.hechas.length >= s.juegos.length
  : (s.marcador[0]?.puntos ?? 0) >= metaSerie(s.formato) && s.marcador[0]!.puntos > (s.marcador[1]?.puntos ?? 0));
export const siguienteJuego = (s: Serie) => (acabo(s) ? null : s.formato === "torneo" ? s.juegos[s.hechas.length] ?? null : s.juegos[0] ?? null);
export const campeones = (s: Serie) => (acabo(s) ? s.marcador.filter(x => x.puntos === s.marcador[0]?.puntos) : []);
export const tituloSerie = (s: Serie) => (s.formato === "torneo" ? `Torneo · juego ${Math.min(s.hechas.length + (acabo(s) ? 0 : 1), s.juegos.length)} de ${s.juegos.length}` : `${s.formato === "handicap" ? "Hándicap" : "Al mejor de 3"} · partida ${s.hechas.length + (acabo(s) ? 0 : 1)}`);

const CLAVE = "alv-serie";
export function limpiarSerie(x: unknown): Serie | null {
  const s = x as Partial<Serie> | null;
  const textos = (l: unknown, max: number) => Array.isArray(l) && l.length <= max && l.every(t => typeof t === "string" && t.length <= 60);
  if (!s || typeof s !== "object" || typeof s.sala !== "string" || !["mejor3", "torneo", "handicap"].includes(s.formato as string) || !textos(s.juegos, JUEGOS_TORNEO.max) || !s.juegos!.length || !textos(s.hechas, 20)) return null;
  const lineas = (l: unknown) => Array.isArray(l) && l.length <= 20 && l.every(m => m && typeof m.id === "string" && typeof m.nombre === "string" && Number.isFinite(m.puntos));
  if (!lineas(s.marcador) || (s.inicio !== undefined && !lineas(s.inicio))) return null;
  const juegos = (s.juegos as string[]).map(conTipo);
  if (!juegos.every(j => !!leerItem(j)) || (s.visto !== undefined && !Number.isInteger(s.visto))) return null;
  return { ...(s as Serie), juegos };
}
let serie = (() => { try { return limpiarSerie(JSON.parse(sessionStorage.getItem(CLAVE) ?? "null")); } catch { return null; } })();
const oyentes = new Set<() => void>();
export function ponerSerie(s: Serie | null) {
  if (s === serie) return;
  serie = s; try { if (s) sessionStorage.setItem(CLAVE, JSON.stringify(s)); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  oyentes.forEach(f => f());
}
export const serieDe = (sala: string) => (serie?.sala === sala ? serie : null);
export const useSerie = (sala: string) => { const s = useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => serie, () => null); return s?.sala === sala ? s : null; };
