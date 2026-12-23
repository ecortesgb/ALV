// Dibujos de la pared del foro (estilo aprobado por Elías, 23 dic 2026): un mosaico de piezas que se voltean y arman
// otra escena en cada sección. Aquí solo hay cuentas (color, cuánto sale la pieza y si trae poste); el 3D va en motor.ts.

export type SeccionForo = "jugar" | "personaje" | "tienda" | "ranking" | "logros";
export const SECCIONES_FORO: readonly SeccionForo[] = ["jugar", "personaje", "tienda", "ranking", "logros"];

/** Piezas a lo ancho y a lo alto de la pared. */
export const ANCHO = 62, ALTO = 27;
/** Color lineal (0 a 1). */
export type Tono = readonly [number, number, number];
/** Color, cuánto sale del muro (unidades del foro) y si lleva poste. */
export type Pieza = readonly [Tono, number, boolean];

const canal = (v: number) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
export function lineal(hex: string): Tono {
  const n = parseInt(hex.slice(1), 16);
  return [canal((n >> 16 & 255) / 255), canal((n >> 8 & 255) / 255), canal((n & 255) / 255)];
}
export const mezclar = (a: Tono, b: Tono, t: number): Tono => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Azar fijo por casilla: la misma pieza sale siempre igual. */
export const azar = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

export const K = {
  amar: lineal("#ffcf12"), oro: lineal("#ff9d00"), azul: lineal("#1c4fe0"), marino: lineal("#141a52"), noche: lineal("#1d1650"), viole: lineal("#5a28c8"),
  rosa: lineal("#ff3f7f"), coral: lineal("#ff6a3d"), dura: lineal("#ffb23e"), cian: lineal("#12b8e8"), turq: lineal("#0fb9a6"), verde: lineal("#1fae4a"),
  blanco: lineal("#dfe2ee"), negro: lineal("#14151f"), gris: lineal("#3a3d52"),
};

const LETRAS: Record<"A" | "L" | "V", string[]> = {
  A: ["...####..", "..#####..", "..######.", ".###.###.", ".###.###.", ".########", "#########", "###...###", "###...###"],
  L: ["###....", "###....", "###....", "###....", "###....", "###....", "###....", "#######", "#######"],
  V: ["###...###", "###...###", "###...###", ".###.###.", ".###.###.", ".#######.", "..#####..", "..#####..", "...###..."],
};
const rotulo = new Set<number>();
{
  let x = ANCHO / 2 - 13;
  for (const l of ["A", "L", "V"] as const) {
    LETRAS[l].forEach((fila, j) => [...fila].forEach((c, i) => { if (c === "#") rotulo.add((x + i) * 100 + (16 - j)); }));
    x += LETRAS[l][0]!.length + 1;
  }
}
/** ¿Esa casilla es parte del letrero ALV? */
export const esLetra = (x: number, y: number) => rotulo.has(x * 100 + y);

const CX = ANCHO / 2 - .5, CY = 9;
const torre = (x: number) => 3 + Math.floor(azar(Math.floor(x / 4), 3) * 6) + (x % 4 === 1 && azar(x, 9) > .6 ? 1 : 0);
/** Estrella de cinco puntas: distancia al borde en ese ángulo (0 = punta de arriba). */
export function bordeEstrella(ang: number, fuera: number, dentro: number): number {
  const paso = Math.PI / 5, a = ((ang % (2 * paso)) + 2 * paso) % (2 * paso), t = a > paso ? 2 * paso - a : a;
  return fuera * dentro * Math.sin(paso) / (fuera * Math.sin(t) + dentro * Math.sin(paso - t));
}

export const DIBUJO: Record<SeccionForo, (x: number, y: number, t: number) => Pieza> = {
  // Letrero ALV de piezas sobre un atardecer y la ciudad con ventanas que prenden y apagan.
  jugar(x, y, t) {
    if (esLetra(x, y)) return [mezclar(K.oro, K.amar, Math.min(1, (y - 7) / 7)), .62 + .1 * Math.sin(t * 2 - x * .22), true];
    if (esLetra(x - 1, y + 1) || esLetra(x, y + 1)) return [K.azul, .34, false];
    if (y < torre(x)) {
      const bloque = Math.floor(x / 4), ventana = x % 4 !== 0 && y % 2 === 1 && azar(x, y) > .5;
      if (ventana && azar(x + Math.floor(t * .35 + azar(x, y) * 9), y) > .38) return [K.dura, .2, false];
      return [mezclar(K.marino, K.noche, azar(bloque, 5)), .16 + .1 * azar(bloque, 7), false];
    }
    const g = (y + Math.sin(x * .3 + t * .5) * .8) / ALTO;
    const c = g < .34 ? mezclar(K.dura, K.coral, Math.max(0, g) / .34) : g < .62 ? mezclar(K.coral, K.rosa, (g - .34) / .28) : mezclar(K.rosa, K.viole, Math.min(1, (g - .62) / .3));
    return [c, .05 * Math.sin(t * .9 + x * .35 + y * .5), azar(x, y) > .93];
  },
  // Aros que salen de detrás del personaje.
  personaje(x, y, t) {
    const d = Math.hypot(x - CX, (y - CY) * 1.05), o = Math.sin(d * .62 - t * 1.9), claro = !!(Math.floor(d / 3.2 - t * .32) & 1);
    return [mezclar(mezclar(K.cian, K.azul, Math.min(1, Math.max(0, (d - 7) / 13))), K.negro, (claro ? .08 : .5) + Math.min(.3, d / 80)), .16 + .2 * o, claro && azar(x, y) > .8];
  },
  // Rayos de feria que giran.
  tienda(x, y, t) {
    const a = Math.atan2(y - 6, x - CX) + t * .1, raya = !!(Math.floor(a / (Math.PI / 9)) & 1), d = Math.hypot(x - CX, y - 6);
    return [raya ? mezclar(K.oro, K.coral, Math.min(1, d / 26)) : mezclar(K.rosa, K.viole, Math.min(1, d / 26)), raya ? .3 + .06 * Math.sin(d * .5 - t * 3) : .02, raya && azar(x, y) > .85];
  },
  // Barras de marcador que suben y bajan.
  ranking(x, y, t) {
    const c = Math.floor(x / 3), alto = 5 + (.5 + .5 * Math.sin(t * (1.6 + azar(c, 1) * 2.4) + c * 1.7)) * 15;
    if (y >= alto || x % 3 === 2) return [mezclar(K.marino, K.negro, y / ALTO * .7), 0, false];
    const punta = y > alto - 1;
    return [punta ? K.amar : y > 11 ? K.cian : mezclar(K.azul, K.cian, y / 14), punta ? .5 : .22, false];
  },
  // Una estrella dorada enorme con destellos detrás.
  logros(x, y, t) {
    const dx = x - CX, dy = y - 11.5, d = Math.hypot(dx, dy), a = Math.atan2(dx, dy);
    if (d < bordeEstrella(a, 13.5, 6.4)) return [mezclar(K.oro, K.amar, Math.min(1, Math.max(0, .5 + dy / 18))), .55 + .08 * Math.sin(t * 2.2 - d * .5), true];
    if (d < bordeEstrella(a, 16, 8)) return [K.blanco, .28, false];
    const raya = !!(Math.floor((a - t * .12) / (Math.PI / 10)) & 1);
    return [mezclar(raya ? K.turq : K.verde, K.negro, .25 + Math.min(.55, d / 48)), raya ? .16 : .03, raya && azar(x, y) > .9];
  },
};

/** Los dos colores del piso de cada sección. */
export const PISO: Record<SeccionForo, readonly [Tono, Tono]> = {
  jugar: [K.noche, K.viole], personaje: [K.negro, K.azul], tienda: [K.viole, K.rosa], ranking: [K.marino, K.azul], logros: [K.negro, K.turq],
};
/** Contraluces de cada sección (izquierda y derecha). */
export const LUZ: Record<SeccionForo, readonly [string, string]> = {
  jugar: ["#ff3f8e", "#ffb23e"], personaje: ["#2aa8ff", "#ffffff"], tienda: ["#ff3f8e", "#ffcf12"], ranking: ["#2aa8ff", "#12e8c8"], logros: ["#ffcf12", "#12e8c8"],
};
