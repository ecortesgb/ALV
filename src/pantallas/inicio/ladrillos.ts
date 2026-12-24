// El letrero ALV de la pantalla de carga, armado con ladrillos que caen (Elías, 24 dic 2026). Aquí solo van las cuentas:
// qué ladrillos son, de qué color y cuándo cae cada uno. Lo pinta PantallaCarga.tsx.
const LETRAS = [
  "..####....##......##..##",
  ".######...##......##..##",
  ".##..##...##......##..##",
  ".##..##...##......##..##",
  ".######...##......##..##",
  ".######...##......##..##",
  ".##..##...##.......####.",
  ".##..##...######...####.",
  ".##..##...######....##..",
];
export const COLUMNAS = LETRAS[0]!.length, FILAS = LETRAS.length;
export interface Ladrillo { /** Tacos desde la izquierda y filas desde arriba. */ x: number; y: number; ancho: number; color: string; /** Segundo en que empieza a caer. */ cae: number }
/** Lo que tarda en caer cada ladrillo y el letrero completo (segundos). */
export const CAIDA = 0.34, ARMADO = 1.5;
const COLORES = ["#ffe24a", "#ffd21a", "#ffc21a", "#ffb000"];

/** Ladrillos de 1 a 4 tacos, de abajo hacia arriba como se arma de verdad; las juntas no se repiten de una fila a otra. */
export function ladrillos(): Ladrillo[] {
  const fuera: Omit<Ladrillo, "cae">[] = [];
  for (let y = FILAS - 1; y >= 0; y--) {
    const fila = LETRAS[y]!;
    for (let x = 0; x < COLUMNAS;) {
      if (fila[x] !== "#") { x++; continue; }
      let fin = x; while (fila[fin] === "#") fin++;
      let primero = true;
      while (x < fin) {
        const ancho = Math.min(primero && y % 2 && fin - x > 2 ? 1 : fin - x === 3 ? 2 : 4, fin - x, y % 3 === 0 ? 2 : 4);
        fuera.push({ x, y, ancho, color: COLORES[Math.min(COLORES.length - 1, Math.floor((y / FILAS) * COLORES.length))]! });
        x += ancho; primero = false;
      }
    }
  }
  return fuera.map((l, i) => ({ ...l, cae: (i / Math.max(1, fuera.length - 1)) * (ARMADO - CAIDA) }));
}

/** Qué tan abajo va un ladrillo (0 arriba, 1 en su lugar), con un rebote corto al encajar. */
export function caida(t: number, cae: number): number {
  const k = Math.max(0, Math.min(1, (t - cae) / CAIDA));
  return k < 0.8 ? (k / 0.8) ** 2 : 1 - Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.018;
}

export interface Pasos { sesion: boolean; letras: boolean; personajes: boolean; escena: boolean }
/** Avance real de la carga (0 a 1): cada parte suma cuando de verdad terminó. */
export const avance = (p: Pasos): number => 0.1 + (p.sesion ? 0.3 : 0) + (p.letras ? 0.1 : 0) + (p.personajes ? 0.2 : 0) + (p.escena ? 0.3 : 0);
