// Dibujos de la pared del foro (estilo aprobado por Elías, 23 dic 2026): un mosaico de piezas que se voltean y arman
// otra escena en cada sección. Aquí solo hay cuentas (color, cuánto sale la pieza y si trae poste); el 3D va en motor.ts.

export type SeccionForo = "jugar" | "personaje" | "tienda" | "coleccion" | "ranking" | "logros";
/** Las del menú con pared propia: las pestañas y la configuración. */
export type SeccionMenu = SeccionForo | "ajustes";
export const SECCIONES_FORO: readonly SeccionForo[] = ["jugar", "personaje", "tienda", "coleccion", "ranking", "logros"];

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

/** Engrane de piezas: 1 adentro, 2 en la orilla, 0 fuera. */
export function engrane(dx: number, dy: number, r: number, dientes: number, giro: number): 0 | 1 | 2 {
  const d = Math.hypot(dx, dy), fuera = Math.cos((Math.atan2(dy, dx) + giro) * dientes) > 0 ? r * 1.22 : r;
  return d > fuera || d < r * .34 ? 0 : d > r * .84 ? 2 : 1;
}

export const DIBUJO: Record<SeccionMenu, (x: number, y: number, t: number) => Pieza> = {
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
  // Un álbum: hileras de cartas azules y amarillas que se voltean una por una.
  coleccion(x, y, t) {
    const c = Math.floor((x + 3) / 7), f = Math.floor((y + 1) / 9), i = (x + 3) % 7, j = (y + 1) % 9;
    if (i > 5 || j > 7) return [mezclar(K.marino, K.negro, .45), 0, false];
    const de = Math.floor(t * .28 + azar(c, f) * 6), cara = azar(c + de * 3, f + 11) > .5, orilla = i === 0 || i === 5 || j === 0 || j === 7;
    if (orilla) return [cara ? K.amar : K.oro, .42, false];
    return [Math.abs(i - 2.5) + Math.abs(j - 3.5) < 2.2 ? (cara ? K.azul : K.amar) : cara ? K.dura : K.azul, .26, false];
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
  // Engranes que giran uno contra otro.
  ajustes(x, y, t) {
    const g = [engrane(x - 14, y - 12, 8.6, 9, t * .22), engrane(x - 32.2, y - 17.5, 6.6, 7, -t * .283 + .3), engrane(x - 47, y - 9.5, 7.8, 8, t * .24)];
    const i = g.findIndex(Boolean);
    if (i < 0) return [mezclar(K.marino, K.negro, .35 + .3 * azar(x, y)), .03 * Math.sin(t * .8 + x * .4), azar(x, y) > .94];
    return [mezclar([K.cian, K.amar, K.coral][i]!, K.negro, g[i] === 2 ? 0 : .3), g[i] === 2 ? .46 : .3, g[i] === 2];
  },
};

/** Los dos colores del piso de cada sección. */
export const PISO: Record<SeccionMenu, readonly [Tono, Tono]> = {
  jugar: [K.noche, K.viole], personaje: [K.negro, K.azul], tienda: [K.viole, K.rosa], coleccion: [K.negro, K.azul], ranking: [K.marino, K.azul], logros: [K.negro, K.turq], ajustes: [K.negro, K.marino],
};
/** Contraluces de cada sección (izquierda y derecha). */
export const LUZ: Record<SeccionMenu, readonly [string, string]> = {
  jugar: ["#ff3f8e", "#ffb23e"], personaje: ["#2aa8ff", "#ffffff"], tienda: ["#ff3f8e", "#ffcf12"], coleccion: ["#2aa8ff", "#ffcf12"], ranking: ["#2aa8ff", "#12e8c8"], logros: ["#ffcf12", "#12e8c8"], ajustes: ["#2aa8ff", "#ffb23e"],
};
