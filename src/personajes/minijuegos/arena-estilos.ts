// Movimientos que comparten todos los de un mismo estilo de pelea (src/personajes/estilos.ts). Solo datos.
// El golpe sale con el botón de disparar cuando el arma no puede (vacía o recargando) y hay un rival a su alcance: el control no cambia.
import type { EstiloPelea } from "../estilos";

export interface GolpeEstilo { nombre: string; dano: number; alcance: number; cadaMs: number; /** Qué tan lejos y qué tan alto lo manda. */ empuja: number; sube: number; /** Pega a todo su alrededor, no solo al frente. */ alrededor?: boolean }
export interface CaidaEstilo { dano: number; radio: number; empuja: number; sube: number }
export const GOLPE: Partial<Record<EstiloPelea, GolpeEstilo>> = {
  titan: { nombre: "Derechazo", dano: 18, alcance: 3.2, cadaMs: 1000, empuja: 14, sube: 5 },
  coloso: { nombre: "Azote", dano: 15, alcance: 3.8, cadaMs: 1200, empuja: 5, sube: 7, alrededor: true },
  mente: { nombre: "Empujón mental", dano: 9, alcance: 8, cadaMs: 1300, empuja: 13, sube: 5 },
};
export const CAIDA_ESTILO: Partial<Record<EstiloPelea, CaidaEstilo>> = {
  titan: { dano: 12, radio: 4.5, empuja: 8, sube: 5 },
  coloso: { dano: 15, radio: 5.5, empuja: 6, sube: 7 },
  mente: { dano: 0, radio: 6, empuja: 10, sube: 4 },
};
/** Desde qué velocidad de caída cuenta (15 son unos 4.5 metros: brincar no alcanza) y cada cuánto puede repetirse. */
export const CAE_DESDE = 15, CAE_CADA_MS = 3000;
