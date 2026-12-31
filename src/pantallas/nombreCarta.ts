// El nombre se mide antes de pintarlo, así nunca se sale de su placa ni se encima con el nivel (maqueta cartas-alv, 31 dic 2026).
/** Ancho de cada letra de Russo One (1 = tamaño de letra). */
const ANCHO: Readonly<Record<string, number>> = { A: .71, B: .71, C: .62, D: .72, E: .64, F: .62, G: .7, H: .73, I: .42, J: .46, K: .68, L: .61, M: .9, N: .73, Ñ: .73, O: .73, P: .71, Q: .73, R: .72, S: .67, T: .62, U: .75,
  V: .71, W: .98, X: .66, Y: .67, Z: .61, Á: .71, É: .64, Í: .42, Ó: .73, Ú: .75, Ü: .75, 0: .67, 1: .41, 2: .59, 3: .61, 4: .65, 5: .6, 6: .63, 7: .56, 8: .67, 9: .63, " ": .3, "-": .47, ".": .24, "'": .21 };
export const mide = (s: string): number => [...s.toUpperCase()].reduce((a, l) => a + (ANCHO[l] ?? .7), 0);

export interface NombreMedido { lineas: string[]; /** Tamaño de letra, en % del ancho de la carta. */ letra: number }
/** Una línea si cabe a buen tamaño; si no, dos parejas. `ancho`: lo libre; `max` y `min`: tamaños de una línea; `max2`: el de dos. Todo en % del ancho de la carta. */
export function acomodaNombre(nombre: string, ancho: number, max: number, min: number, max2: number): NombreMedido {
  const una = Math.min(max, ancho / mide(nombre)), p = nombre.split(" ");
  if (una >= min || p.length < 2) return { lineas: [nombre], letra: una };
  let mejor: { lineas: string[]; a: number } | undefined;
  for (let i = 1; i < p.length; i++) {
    const lineas = [p.slice(0, i).join(" "), p.slice(i).join(" ")], a = Math.max(...lineas.map(mide));
    if (!mejor || a < mejor.a) mejor = { lineas, a };
  }
  return { lineas: mejor!.lineas, letra: Math.min(max2, ancho / mejor!.a) };
}
