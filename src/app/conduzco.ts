// «Yo solo conduzco» (Elías, 26 dic 2026): el anfitrión sale de la lista de jugadores y se queda con el control. Se recuerda por
// juego en su aparato: puede conducir Jeopardy y jugar Trivia. Los minijuegos con mando y el tablero no lo usan.
import { JUEGOS } from "../content/catalogo";

const CLAVE = "alv-conduzco", SIN = new Set(["tablero", "copas"]);
export function leerConduzco(texto: string | null): string[] {
  try { const l: unknown = JSON.parse(texto ?? "[]"); return Array.isArray(l) ? l.filter((x): x is string => typeof x === "string" && x.length <= 40).slice(0, 100) : []; } catch { return []; }
}
export const conduzcoGuardado = () => { try { return leerConduzco(localStorage.getItem(CLAVE)); } catch { return []; } };
export const guardarConduzco = (l: string[]) => { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch { /* sin almacenamiento */ } };

/** Juegos donde quien solo conduce no hace nada con sus propios botones (votar, confesar, contestar): ve qué pasa y a quién se espera. */
const SOLO_MIRA = new Set(["senalar", "votacion", "confesion", "trivia", "verdadera", "mejor", "rol-secreto", "aldeanos"]);
export const soloMira = (motor: string) => SOLO_MIRA.has(motor);

type Gente = { id: string; bot?: boolean };
/** ¿El juego se puede jugar sin el anfitrión? Hace falta la gente mínima y al menos otra persona real. */
export function puedeConducir(miembros: Gente[], yo: string, juego: string): boolean {
  const j = JUEGOS.find(x => x.id === juego), otros = miembros.filter(m => m.id !== yo);
  return !!j && !SIN.has(j.motor ?? "") && !SIN.has(juego) && otros.length < miembros.length && otros.length >= Math.max(2, j.minJugadores) && otros.some(m => !m.bot);
}
/** Quiénes juegan: todos, o todos menos el anfitrión si en este juego solo conduce. */
export const quienesJuegan = <T extends Gente>(miembros: T[], yo: string, juego: string, lista: string[]): T[] =>
  lista.includes(juego) && puedeConducir(miembros, yo, juego) ? miembros.filter(m => m.id !== yo) : miembros;
