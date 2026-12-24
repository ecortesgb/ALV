// Encuadres de la pared del menú: una sola pared para todo el menú y la cámara viaja entre secciones (tanda 4, 23 dic 2026).
import type { Ruta } from "../app/rutas";
import type { SeccionMenu } from "./dibujos";

/** inicio: la figura al centro sobre su columna · perfil: la figura a un lado · vitrina: un sobre de la tienda en la columna · seccion: solo la pared, sin columna. */
export type VistaForo = "inicio" | "seccion" | "perfil" | "vitrina";
/** `sube`, `mira`: altura de la cámara y a dónde ve. `lejos`: por cuánto se aleja. `x`, `y`: corrimiento (parte de la
 *  ventana). `columna`: 1 completa, 0 hundida en el piso. */
export interface Encuadre { sube: number; mira: number; lejos: number; x: number; y: number; columna: number }

export const ENCUADRE: Record<VistaForo, { ancho: Encuadre; alto: Encuadre }> = {
  inicio: { ancho: { sube: 0, mira: 3.05, lejos: 1, x: -.1, y: -.02, columna: 1 }, alto: { sube: 0, mira: 3.05, lejos: 1, x: 0, y: .15, columna: 1 } },
  seccion: { ancho: { sube: .9, mira: 4.1, lejos: .95, x: 0, y: 0, columna: 0 }, alto: { sube: .9, mira: 5, lejos: .95, x: 0, y: 0, columna: 0 } },
  perfil: { ancho: { sube: 0, mira: 3.05, lejos: .86, x: .26, y: .09, columna: 1 }, alto: { sube: 0, mira: 3.05, lejos: 1.22, x: 0, y: .27, columna: 1 } },
  vitrina: { ancho: { sube: 0, mira: 3.05, lejos: .86, x: .22, y: .08, columna: 1 }, alto: { sube: 0, mira: 3.05, lejos: 1.2, x: 0, y: .19, columna: 1 } },
};

/** Pared y encuadre de cada pantalla del menú; las que no están aquí traen su propio fondo y la pared se duerme. */
const DE_RUTA: Partial<Record<Ruta, { seccion: SeccionMenu; vista: VistaForo }>> = {
  inicio: { seccion: "jugar", vista: "inicio" }, perfil: { seccion: "personaje", vista: "perfil" }, tienda: { seccion: "tienda", vista: "vitrina" },
  ranking: { seccion: "ranking", vista: "seccion" }, logros: { seccion: "logros", vista: "seccion" },
  ajustes: { seccion: "ajustes", vista: "seccion" }, admin: { seccion: "ajustes", vista: "seccion" },
};
export const foroDeRuta = (r: Ruta) => DE_RUTA[r] ?? null;
