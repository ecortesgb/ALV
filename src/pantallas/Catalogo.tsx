// Catálogo por intención (Maestro §21.3): filas por lo que se antoja, y candado con su razón. Lo usan el configurador y las
// vitrinas; la pantalla suelta «Catálogo» y la ficha de juego se quitaron (Elías, 21 dic): esas direcciones van al lobby.
import type { DefinicionJuego } from "../engine/types";
import { CATEGORIAS, categoriaDe } from "../content/categorias";

/** Los temas con juegos de partida (los minijuegos y los retos se abren desde el catálogo completo). */
export const FILAS: { id: string; nombre: string; color: string; juegos: string[] }[] = CATEGORIAS.filter(c => c.juegos.length);
export const NIVELES = ["", "Tranquilo", "Picante", "Sin filtro", "Salvaje"] as const;
export const colorDe = (id: string) => categoriaDe(id)?.color ?? "var(--fila-empezar)";
export const gente = (j: DefinicionJuego) => `${j.minJugadores} a ${j.maxJugadores}`;
export const duracion = (j: DefinicionJuego) => (j.segundos ? "10 min" : j.motor === "rol-secreto" ? "15 min" : "8 min");

/** Por qué no se puede jugar ahora, o null si sí. */
export function candado(j: DefinicionJuego, jugadores: number, nivel: number): string | null {
  if (!j.motor) return "Pronto";
  if (jugadores < j.minJugadores) return j.minJugadores - jugadores === 1 ? "Falta 1" : `Faltan ${j.minJugadores - jugadores}`;
  if (jugadores > j.maxJugadores) return `Máximo ${j.maxJugadores}`;
  if (j.soloParejas && jugadores % 2 !== 0) return "Número par";
  if (nivel < j.intensidadMin) return `Nivel ${NIVELES[j.intensidadMin]}`;
  return null;
}
