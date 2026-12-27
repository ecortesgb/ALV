// Un control de Xbox en los minijuegos hace lo mismo que el mando del celular, con los cambios de cada quien
// (Configuración → Mando). Los nombres de la izquierda son los de tools/personajes/minijuegos/mandos-locales.js.
import type { BotonFisico, Reparto } from "../../app/mandoAjustes";

const LUGAR: Record<string, BotonFisico> = { a: "x", b: "o", x: "c", y: "t", lb: "l1", rb: "r1", sel: "sel", start: "start" };
const HACE: Record<string, string> = { saltar: "a", golpe: "b", patada: "x", poder: "y", fijar: "lb", cubrir: "rb", movs: "sel", pausa: "start" };
const FLECHA: Record<string, string> = { arriba: "arr", abajo: "aba", izq: "izq", der: "der" };

/** Qué botón del juego es. En Digno (`fijos`) los cuatro de colores son siempre los suyos: la pantalla los pide por su dibujo. */
export function enElJuego(b: string, juego: Reparto, fijos = false): string {
  const lugar = LUGAR[b]; if (!lugar || fijos && "abxy".includes(b)) return b;
  return HACE[juego[lugar]] ?? b;
}
/** Qué función de menú trae ese botón; las flechas, hacia dónde. */
export const delMenu = (b: string, menus: Reparto): string | null => FLECHA[b] ?? (LUGAR[b] ? menus[LUGAR[b]!] : null);
