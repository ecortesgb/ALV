// Encuadres de la pared del menú: una sola pared para todo el menú y la cámara viaja entre secciones (tanda 4, 23 dic 2026).
import type { Ruta } from "../app/rutas";
import type { SeccionForo, SeccionMenu } from "./dibujos";

/** inicio: la figura al centro sobre su columna · perfil: la figura a un lado · vitrina: un sobre de la tienda en la columna · taller: la figura que se está armando · elegir: la del selector rápido (en celular, más arriba: abajo van las fotos) · seccion: solo la pared, sin columna ·
 *  asoma-…: el menú con una sección asomada, cada una desde su ángulo · entra: el acercamiento al entrar a ella. */
export type VistaAsomada = `asoma-${Exclude<SeccionForo, "jugar">}`;
export type VistaForo = VistaAsomada | "entra" | "inicio" | "seccion" | "perfil" | "vitrina" | "taller" | "elegir";
/** `sube`, `mira`: altura de la cámara y a dónde ve. `lejos`: por cuánto se aleja. `x`, `y`: corrimiento (parte de la
 *  ventana). `columna`: 1 completa, 0 hundida en el piso. `lado`: la cámara se corre a la derecha
 *  (o a la izquierda, negativo) sin dejar de ver a la figura. */
export interface Encuadre { sube: number; mira: number; lejos: number; x: number; y: number; columna: number; lado?: number }

export const ENCUADRE: Record<VistaForo, { ancho: Encuadre; alto: Encuadre }> = {
  inicio: { ancho: { sube: 0, mira: 3.05, lejos: 1, x: -.1, y: -.02, columna: 1 }, alto: { sube: 0, mira: 3.05, lejos: 1, x: 0, y: .15, columna: 1 } },
  seccion: { ancho: { sube: .9, mira: 4.1, lejos: .95, x: 0, y: 0, columna: 0 }, alto: { sube: .9, mira: 5, lejos: .95, x: 0, y: 0, columna: 0 } },
  perfil: { ancho: { sube: 0, mira: 3.05, lejos: .86, x: .26, y: .09, columna: 1 }, alto: { sube: 0, mira: 3.05, lejos: 1.22, x: 0, y: .27, columna: 1 } },
  elegir: { ancho: { sube: 0, mira: 3.05, lejos: .86, x: .26, y: .06, columna: 1 }, alto: { sube: 0, mira: 3.05, lejos: 1.04, x: 0, y: .335, columna: 1 } },
  taller: { ancho: { sube: 0, mira: 3.05, lejos: .9, x: .132, y: .06, columna: 1 }, alto: { sube: 0, mira: 3.05, lejos: 1.3, x: 0, y: .315, columna: 1 } },
  vitrina: { ancho: { sube: 0, mira: 3.05, lejos: .86, x: .22, y: .08, columna: 1 }, alto: { sube: 0, mira: 3.05, lejos: 1.2, x: 0, y: .19, columna: 1 } },
  // De cerca y un poco desde abajo: la figura es la noticia.
  "asoma-personaje": { ancho: { sube: -.3, mira: 2.75, lejos: .76, x: -.13, y: -.02, columna: 1, lado: -1.8 }, alto: { sube: -.3, mira: 2.95, lejos: .86, x: 0, y: .15, columna: 1, lado: -.6 } },
  // Desde el pasillo derecho, como quien llega al mostrador.
  "asoma-tienda": { ancho: { sube: .3, mira: 3.35, lejos: .96, x: -.15, y: -.02, columna: 1, lado: 2.6 }, alto: { sube: .3, mira: 3.2, lejos: 1.14, x: 0, y: .118, columna: 1, lado: .8 } },
  // Desde arriba a la izquierda, como quien mira la mesa de cartas.
  "asoma-coleccion": { ancho: { sube: 2, mira: 3.2, lejos: 1.02, x: -.11, y: -.02, columna: 1, lado: -3.6 }, alto: { sube: 1.8, mira: 3.1, lejos: 1.04, x: 0, y: .15, columna: 1, lado: -1.8 } },
  // Desde el piso: el podio se ve alto.
  "asoma-ranking": { ancho: { sube: -1.3, mira: 3.6, lejos: .92, x: -.13, y: -.04, columna: 1, lado: 1.3 }, alto: { sube: -1.2, mira: 3.4, lejos: .96, x: 0, y: .15, columna: 1, lado: .7 } },
  // De lejos: cabe la galería entera.
  "asoma-logros": { ancho: { sube: .9, mira: 3.7, lejos: 1.16, x: -.1, y: -.03, columna: 1, lado: -2 }, alto: { sube: .8, mira: 3.3, lejos: 1.14, x: 0, y: .15, columna: 1, lado: -1 } },
  entra: { ancho: { sube: .2, mira: 3.6, lejos: .56, x: 0, y: 0, columna: 1 }, alto: { sube: .2, mira: 3.4, lejos: .6, x: 0, y: .05, columna: 1 } },
};

/** Pared y encuadre de cada pantalla del menú; las que no están aquí traen su propio fondo y la pared se duerme. */
const DE_RUTA: Partial<Record<Ruta, { seccion: SeccionMenu; vista: VistaForo }>> = {
  inicio: { seccion: "jugar", vista: "inicio" }, perfil: { seccion: "personaje", vista: "perfil" }, tienda: { seccion: "tienda", vista: "vitrina" },
  coleccion: { seccion: "coleccion", vista: "seccion" }, ranking: { seccion: "ranking", vista: "seccion" }, logros: { seccion: "logros", vista: "seccion" },
  personalizar: { seccion: "personaje", vista: "seccion" }, elegir: { seccion: "personaje", vista: "elegir" }, editor: { seccion: "personaje", vista: "seccion" },
  ajustes: { seccion: "ajustes", vista: "seccion" }, admin: { seccion: "ajustes", vista: "seccion" },
};
/** El inicio con cada sección asomada: su pared y su ángulo. Siempre el mismo objeto, para no repetir el viaje. */
const DE_ASOMADA: Record<SeccionForo, { seccion: SeccionMenu; vista: VistaForo }> = {
  jugar: DE_RUTA.inicio!, personaje: { seccion: "personaje", vista: "asoma-personaje" }, tienda: { seccion: "tienda", vista: "asoma-tienda" },
  coleccion: { seccion: "coleccion", vista: "asoma-coleccion" }, ranking: { seccion: "ranking", vista: "asoma-ranking" }, logros: { seccion: "logros", vista: "asoma-logros" },
};
export const foroDeAsomada = (s: SeccionForo) => DE_ASOMADA[s];
/** ¿Es el menú con la figura al centro? (el inicio, asomado a cualquier sección, o entrando a ella) */
export const esInicio = (v: VistaForo) => v === "inicio" || v === "entra" || v.startsWith("asoma-");
export const foroDeRuta = (r: Ruta) => DE_RUTA[r] ?? null;

// ---------- El escenario largo (1 ene 2027) ----------
// Las secciones van en fila, en el orden de las pestañas, y la cámara camina de una a otra. Por ahora tienen lugar propio
// Jugar, Personaje y Tienda; Colección, Ranking y Logros comparten el cuarto, donde la pared se voltea como antes.
/** Separación entre dos lugares (par de piezas de pared y entera en piezas de piso, para que las cuadrículas casen). */
export const PASO_LUGAR = 22;
export const CASA: readonly SeccionMenu[] = ["jugar", "personaje", "tienda", "coleccion"];
export const lugarX = (l: number) => l * PASO_LUGAR;
/** En qué lugar se ve una sección. El perfil, el selector y la configuración se abren donde ya estabas: no son un lugar. */
export function lugarDe(sec: string, vista: VistaForo, actual: number): number {
  if (vista === "perfil" || vista === "elegir" || sec === "ajustes") return actual;
  const l = CASA.indexOf(sec as SeccionMenu); return l >= 0 ? l : sec === "ranking" || sec === "logros" ? 3 : actual;
}
/** El lugar al que pertenece una columna de la pared o del piso, contada desde el centro del primero. */
export const lugarEn = (x: number) => Math.max(0, Math.min(CASA.length - 1, Math.round(x / PASO_LUGAR)));
