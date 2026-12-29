// Movimientos que comparten todos los de un mismo estilo de pelea (src/personajes/estilos.ts). Solo datos.
// El golpe sale con el botón de disparar cuando el arma no puede (vacía o recargando) y hay un rival a su alcance: el control no cambia.
import type { EstiloPelea } from "../estilos";

export interface GolpeEstilo { nombre: string; dano: number; alcance: number; cadaMs: number; /** Qué tan lejos y qué tan alto lo manda. */ empuja: number; sube: number; /** Solo al más cercano. */ uno?: boolean; /** Segundos que lo deja aturdido o en cámara lenta. */ mareo?: number; lento?: number; /** Quien pega salta hacia allá (o hacia atrás, si es negativo). */ avanza?: number; /** Pega a todo su alrededor, no solo al frente. */ alrededor?: boolean }
export interface CaidaEstilo { dano: number; radio: number; empuja: number; sube: number; lento?: number }
export const GOLPE: Readonly<Record<EstiloPelea, GolpeEstilo>> = {
  titan: { nombre: "Derechazo", dano: 18, alcance: 3.2, cadaMs: 1000, empuja: 14, sube: 5 },
  coloso: { nombre: "Azote", dano: 15, alcance: 3.8, cadaMs: 1200, empuja: 5, sube: 7, alrededor: true },
  mente: { nombre: "Empujón mental", dano: 9, alcance: 8, cadaMs: 1300, empuja: 13, sube: 5 },
  aracnido: { nombre: "Tirón de telaraña", dano: 9, alcance: 10, cadaMs: 1300, empuja: -9, sube: 4, uno: true }, // negativo: lo jala
  arcano: { nombre: "Hechizo", dano: 10, alcance: 7, cadaMs: 1500, empuja: 5, sube: 5, uno: true, lento: 1 },
  velocista: { nombre: "Ráfaga", dano: 9, alcance: 3, cadaMs: 450, empuja: 1.5, sube: 1 },
  descarga: { nombre: "Estallido", dano: 12, alcance: 4.5, cadaMs: 1300, empuja: 9, sube: 4, alrededor: true },
  fiera: { nombre: "Zarpazo", dano: 16, alcance: 5, cadaMs: 850, empuja: 2, sube: 2, avanza: 9 },
  arsenal: { nombre: "A quemarropa", dano: 14, alcance: 3.5, cadaMs: 1100, empuja: 7, sube: 3, avanza: -9 },
  tactico: { nombre: "Gancho", dano: 13, alcance: 3, cadaMs: 1300, empuja: 3, sube: 5, uno: true, mareo: 0.6 },
  caos: { nombre: "Sorpresa", dano: 0, alcance: 3.6, cadaMs: 1200, empuja: 0, sube: 0 }, // lo que hace sale de SORPRESAS
  cambia: { nombre: "Puño gigante", dano: 13, alcance: 6, cadaMs: 1400, empuja: 10, sube: 4 },
};
export const CAIDA_ESTILO: Readonly<Record<EstiloPelea, CaidaEstilo>> = {
  titan: { dano: 12, radio: 4.5, empuja: 8, sube: 5 },
  coloso: { dano: 15, radio: 5.5, empuja: 6, sube: 7 },
  mente: { dano: 0, radio: 6, empuja: 10, sube: 4 },
  aracnido: { dano: 10, radio: 3.5, empuja: 6, sube: 4 },
  arcano: { dano: 0, radio: 5, empuja: 4, sube: 3, lento: 0.8 },
  velocista: { dano: 6, radio: 4, empuja: 6, sube: 2 },
  descarga: { dano: 11, radio: 5, empuja: 6, sube: 4 },
  fiera: { dano: 14, radio: 3, empuja: 2, sube: 2 },
  arsenal: { dano: 8, radio: 4, empuja: 7, sube: 4 },
  tactico: { dano: 8, radio: 3.5, empuja: 5, sube: 3 },
  caos: { dano: 8, radio: 4.5, empuja: 3, sube: 9 },
  cambia: { dano: 10, radio: 4.5, empuja: 7, sube: 5 },
};
/** Caos, al azar: el mazo manda lejos, el resorte hacia arriba y la broma aturde. El suceso lleva cuál salió. */
export const SORPRESAS = [{ dano: 20, empuja: 13, sube: 5 }, { dano: 12, empuja: 2, sube: 13 }, { dano: 6, empuja: 3, sube: 3, mareo: 1 }] as const;
/** Desde qué velocidad de caída cuenta (15 son unos 4.5 metros: brincar no alcanza) y cada cuánto puede repetirse. */
export const CAE_DESDE = 15, CAE_CADA_MS = 3000;
