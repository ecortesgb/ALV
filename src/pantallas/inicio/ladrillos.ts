// El letrero ALV de la pantalla de carga, armado con ladrillos que caen (Elías, 24 dic 2026). Aquí solo van las cuentas:
// qué ladrillos son, de qué forma y cuándo cae cada uno. Lo pinta letrero.ts.
// Las diagonales de la A y la V son ladrillos cortados en rampa: así el letrero queda liso y no en escalones.

/** Medidas en tacos (ancho) y filas (alto). Un ladrillo de verdad es 1.2 veces más alto que ancho su taco. */
export const COLUMNAS = 32, FILAS = 10, ALTO_FILA = 1.2;
/** Un ladrillo: orillas izquierda y derecha, arriba (`a`) y abajo (`b`). Iguales si es recto. */
export interface Ladrillo { y: number; ia: number; ib: number; da: number; db: number; /** Tono, de 0 a 1. */ tono: number; /** Segundo en que empieza a caer. */ cae: number }
/** Lo que tarda en caer cada ladrillo y el letrero completo (segundos). */
export const CAIDA = 0.36, ARMADO = 1.6;

type Tramo = [ia: number, ib: number, da: number, db: number];
const ANCHO = 13, PUNTA = 4.5, PASO = PUNTA / FILAS, TRAZO = 3.3;
/** Tramos de una fila de la A (y de la V, que es la A de cabeza y sin travesaño). `y` crece hacia abajo. */
function filaA(y: number, travesano: boolean): Tramo[] {
  const i = (k: number) => PUNTA - PASO * k, d = (k: number) => ANCHO - PUNTA + PASO * k, a = y, b = y + 1;
  const hueco = d(a) - i(a) > TRAZO * 2 + 0.3;
  if (!hueco || (travesano && (y === 6 || y === 7))) return [[i(a), i(b), d(a), d(b)]];
  return [[i(a), i(b), i(a) + TRAZO, i(b) + TRAZO], [d(a) - TRAZO, d(b) - TRAZO, d(a), d(b)]];
}
const mover = (t: Tramo[], x: number): Tramo[] => t.map(p => p.map(n => n + x) as Tramo);
const voltear = (t: Tramo[]): Tramo[] => t.map(([ia, ib, da, db]) => [ib, ia, db, da]);
function filaDe(y: number): Tramo[] {
  const L: Tramo = y >= FILAS - 3 ? [14, 14, 21.6, 21.6] : [14, 14, 14 + TRAZO + 0.2, 14 + TRAZO + 0.2];
  return [...filaA(y, true), L, ...mover(voltear(filaA(FILAS - 1 - y, false)), 19)];
}

/** Ladrillos de abajo hacia arriba, como se arma de verdad; las juntas no se repiten de una fila a la siguiente. */
export function ladrillos(): Ladrillo[] {
  const fuera: Omit<Ladrillo, "cae">[] = [];
  for (let y = FILAS - 1; y >= 0; y--) {
    for (const [ia, ib, da, db] of filaDe(y)) {
      const izq = Math.max(ia, ib), der = Math.min(da, db), cortes: number[] = [];
      // Juntas cada 3 tacos, corridas uno y medio en las filas nones; nunca dejan un pedacito.
      for (let x = Math.ceil(izq) + (y % 2 ? 1.5 : 3) - 1; x < der - 0.9; x += 3) if (x > izq + 0.9) cortes.push(x);
      const orillas = [[ia, ib], ...cortes.map(c => [c, c]), [da, db]] as [number, number][];
      for (let k = 0; k < orillas.length - 1; k++) {
        const [a, b] = orillas[k]!, [c, d] = orillas[k + 1]!;
        fuera.push({ y, ia: a, ib: b, da: c, db: d, tono: y / (FILAS - 1) + (((k * 7 + y * 3) % 5) - 2) * 0.05 });
      }
    }
  }
  return fuera.map((l, i) => ({ ...l, cae: (i / Math.max(1, fuera.length - 1)) * (ARMADO - CAIDA) }));
}

/** Centros de los tacos que lleva encima un ladrillo (caben enteros en su orilla de arriba). */
export function tacos(l: Pick<Ladrillo, "ia" | "da">): number[] {
  const n = Math.max(1, Math.floor(l.da - l.ia + 0.15)), sobra = l.da - l.ia - n;
  return Array.from({ length: n }, (_, i) => l.ia + sobra / 2 + i + 0.5);
}

/** Qué tan abajo va un ladrillo (0 arriba, 1 en su lugar), con un rebote corto al encajar. */
export function caida(t: number, cae: number): number {
  const k = Math.max(0, Math.min(1, (t - cae) / CAIDA));
  return k < 0.8 ? (k / 0.8) ** 2 : 1 - Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.018;
}

export interface Pasos { sesion: boolean; letras: boolean; personajes: boolean; escena: boolean }
/** Avance real de la carga (0 a 1): cada parte suma cuando de verdad terminó. */
export const avance = (p: Pasos): number => 0.1 + (p.sesion ? 0.3 : 0) + (p.letras ? 0.1 : 0) + (p.personajes ? 0.2 : 0) + (p.escena ? 0.3 : 0);
