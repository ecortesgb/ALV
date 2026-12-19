// ALV Tablero (Elías, 18 dic 2026): el mapa de la ciudad de la Azotea vista desde arriba. Un circuito de 24 casillas por
// las calles, con 2 desvíos: la rama corta tiene más rojas y la larga más tiendas. `pos` va en metros del plano (x, z) y la
// usa la escena 3D (modo «ciudad»). Puro: sin pantallas.

export type TipoCasilla = "azul" | "roja" | "social" | "duelo" | "evento" | "tienda" | "desvio";
export interface Casilla { id: number; tipo: TipoCasilla; siguiente: number[]; pos: [number, number] }

export const CASILLA_SALIDA = 0;

// Circuito principal (0–23) sobre un rectángulo de 20 × 12 m, en sentido de las manecillas visto desde arriba.
const PRINCIPAL: TipoCasilla[] = [
  "azul", "azul", "social", "evento", "azul", "desvio", // 0–5 (5: desvío A)
  "roja", "roja", "azul", // 6–8: rama corta A
  "tienda", "azul", "duelo", "social", "roja", "azul", "desvio", // 9–15 (15: desvío B)
  "roja", "duelo", // 16–17: rama corta B
  "evento", "azul", "social", "roja", "azul", "tienda", // 18–23
];
// Ramas largas, por fuera del rectángulo.
const LARGA_A: TipoCasilla[] = ["tienda", "azul", "social", "azul", "evento"]; // 24–28, de 5 a 9
const LARGA_B: TipoCasilla[] = ["azul", "tienda", "social", "azul"]; // 29–32, de 15 a 18

const ANCHO = 20, ALTO = 12, PERIMETRO = 2 * (ANCHO + ALTO);
/** Punto del perímetro a `s` metros de la esquina de abajo a la izquierda, y su normal hacia afuera. */
function enPerimetro(s: number): { p: [number, number]; n: [number, number] } {
  const x0 = -ANCHO / 2, z0 = ALTO / 2;
  s = ((s % PERIMETRO) + PERIMETRO) % PERIMETRO;
  if (s < ANCHO) return { p: [x0 + s, z0], n: [0, 1] };
  s -= ANCHO;
  if (s < ALTO) return { p: [ANCHO / 2, z0 - s], n: [1, 0] };
  s -= ALTO;
  if (s < ANCHO) return { p: [ANCHO / 2 - s, -z0], n: [0, -1] };
  s -= ANCHO;
  return { p: [x0, -z0 + s], n: [-1, 0] };
}
const PASO = PERIMETRO / PRINCIPAL.length;
const posPrincipal = (i: number) => enPerimetro(i * PASO);

/** Una rama larga de `desde` a `hasta` por fuera: los puntos entre ambos, empujados 3.2 m hacia afuera. */
function ramaLarga(desde: number, hasta: number, n: number): [number, number][] {
  return Array.from({ length: n }, (_, k) => {
    const s = (desde + ((hasta - desde) * (k + 1)) / (n + 1)) * PASO;
    const { p, n: nor } = enPerimetro(s);
    return [p[0] + nor[0] * 3.2, p[1] + nor[1] * 3.2] as [number, number];
  });
}

function armar(): Casilla[] {
  const mapa: Casilla[] = PRINCIPAL.map((tipo, i) => ({ id: i, tipo, siguiente: [(i + 1) % PRINCIPAL.length], pos: posPrincipal(i).p }));
  const posA = ramaLarga(5, 9, LARGA_A.length), posB = ramaLarga(15, 18, LARGA_B.length);
  LARGA_A.forEach((tipo, k) => mapa.push({ id: 24 + k, tipo, siguiente: [k === LARGA_A.length - 1 ? 9 : 25 + k], pos: posA[k]! }));
  LARGA_B.forEach((tipo, k) => mapa.push({ id: 29 + k, tipo, siguiente: [k === LARGA_B.length - 1 ? 18 : 30 + k], pos: posB[k]! }));
  mapa[5]!.siguiente = [6, 24];
  mapa[15]!.siguiente = [16, 29];
  return mapa;
}

export const MAPA_CIUDAD: Casilla[] = armar();

/** Un paso desde `desde`. En un desvío hace falta elegir la salida (0 o 1); sin elección devuelve "elige". */
export function paso(mapa: Casilla[], desde: number, eleccion?: 0 | 1): number | "elige" {
  const c = mapa.find(x => x.id === desde);
  if (!c) throw new Error(`casilla ${desde} no existe`);
  if (c.siguiente.length > 1) return eleccion === undefined ? "elige" : c.siguiente[eleccion] ?? c.siguiente[0]!;
  return c.siguiente[0]!;
}

/** Dónde puede aparecer el puesto de corona: ni en casillas ocupadas, ni en desvíos, ni en la salida. */
export function casillasPosiblesCorona(mapa: Casilla[], ocupadas: number[]): number[] {
  return mapa.filter(c => c.tipo !== "desvio" && c.id !== CASILLA_SALIDA && !ocupadas.includes(c.id)).map(c => c.id);
}
