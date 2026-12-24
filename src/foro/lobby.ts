// Pared del lobby (estilo aprobado, 23 dic 2026): una columna de piezas por lugar, del color de cada jugador. El que ya dio
// «¡Listo!» se enciende con flechas que suben; el que falta queda a media luz y el lugar libre trae una cruz.
// Solo cuentas, sin 3D: lo dibuja motor.ts.
import { ALTO, ANCHO, K, azar, mezclar, type Pieza, type Tono } from "./dibujos";

export type EstadoLugar = "listo" | "espera" | "libre";
export interface LugarForo { /** Quién está (vacío = libre). */ id: string; color: string; estado: EstadoLugar }
export interface ForoLobby { lugares: readonly LugarForo[];
  /** A qué altura de la pantalla van los pies de las figuras (0 arriba, 1 abajo). */ pie: number;
  /** Celular: la pared es de un solo jugador y la figura va más grande. */ solo?: boolean }

/** Lado de una pieza de la pared, en unidades del foro. */
export const LADO = .5;

/** A qué columna cae algo que está en `f` (-1 orilla izquierda de la pantalla, 1 orilla derecha) y en qué parte (0 a 1). */
export function columnaEn(f: number, n: number): { i: number; u: number } {
  const p = (f + 1) / 2 * n, i = Math.max(0, Math.min(n - 1, Math.floor(p)));
  return { i, u: Math.max(0, Math.min(1, p - i)) };
}

/** Tamaño de cada figura (1 = la del inicio) según lo ancha que sea su columna, en unidades del foro. */
export const escalaFigura = (ancho: number, n: number, solo = false) => Math.min(solo ? 1.3 : 1.12, ancho * (n > 4 ? .47 : .34));

/** Qué columnas cambiaron: solo esas se voltean. Si cambia el número de lugares, todas. */
export const queCambio = (antes: ForoLobby, hoy: ForoLobby): boolean[] =>
  hoy.lugares.map((l, i) => { const a = antes.lugares[i]; return antes.lugares.length !== hoy.lugares.length || !a || a.color !== l.color || a.estado !== l.estado; });

/** Dibujo de la pared. `mitad` = media pantalla medida sobre la pared, en unidades del foro. */
export function paredLobby(tonos: readonly Tono[], estados: readonly EstadoLugar[], mitad: number) {
  const n = tonos.length, celdas = mitad * 2 / n / LADO, brazo = Math.max(1, Math.min(3, Math.floor(celdas / 2 - 1.3))), grueso = brazo >= 3 ? 1 : 0;
  return (x: number, y: number, t: number): Pieza => {
    const wx = (x - ANCHO / 2 + .5) * LADO, { i, u } = columnaEn(wx / mitad, n), tono = tonos[i]!, que = estados[i]!;
    const dx = (u - .5) * celdas, orilla = Math.min(u, 1 - u) * celdas;
    if (n > 1 && orilla < .55) return [K.negro, .34, false];
    if (que === "libre") {
      const ax = Math.abs(Math.round(dx)), ay = Math.abs(y - 8);
      if ((ax <= grueso && ay <= brazo) || (ay <= grueso && ax <= brazo)) return [mezclar(tono, K.blanco, .35), .3, true];
      return [mezclar(tono, K.negro, .74 + azar(x, y) * .1), azar(y, x) * .06, false];
    }
    const luz = 1 - y / ALTO;
    if (que === "listo") {
      const k = ((y - Math.abs(dx) * .9 - t * 4.2) % 9 + 9) % 9;
      if (k < 2) return [mezclar(tono, K.blanco, .34), .34, true];
      return [mezclar(tono, K.negro, .1 + luz * .16 + azar(x, y) * .1), azar(x, y) > .86 ? .12 : 0, azar(x, y) > .86];
    }
    const sube = Math.sin(t * .8 + y * .5 + i * 1.7) * .5 + .5;
    return [mezclar(tono, K.negro, .44 + luz * .12 + azar(x, y) * .12), azar(x, y) > .8 ? .05 + sube * .12 : 0, azar(y, x) > .93];
  };
}
