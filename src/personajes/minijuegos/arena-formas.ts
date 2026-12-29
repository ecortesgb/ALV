// Transformaciones de la Arena (28 dic 2026): duran un par de minutos, se ganan jugando y siempre cuestan algo. Solo datos; las reglas están
// en arena.ts y lo que se ve en tools/personajes/minijuegos/arena-formas.js.
import type { Clase } from "./arena-poderes";
export type Forma = "hulk" | "odin" | "fuego";
export interface DatosForma {
  nombre: string; color: string; que: string; /** Segundos que dura. */ dura: number; talla: number;
  /** Lo que hace su poder mientras dura (nulo: ninguno) y cada cuánto. */ clase: Clase | null; poder: string; recarga: number;
  /** Con qué pelea en vez de las armas (nulo: las conserva). */ ataque: { dano: number; cadaMs: number; alcance: number } | null;
}
export const FORMA: Readonly<Record<Forma, DatosForma>> = {
  hulk: { nombre: "Hulk", color: "#5fd13a", que: "Golpea, salta muy alto y las balas le hacen la mitad. Sin armas", dura: 120, talla: 1.2, clase: "fuerza", poder: "Aplauso", recarga: 4, ataque: { dano: 22, cadaMs: 700, alcance: 3.8 } },
  odin: { nombre: "Poder de Odín", color: "#8fd0ff", que: "Vuela sin gastar tanque y su rayo salta a otros dos. No se cubre ni se cura", dura: 120, talla: 1, clase: "rayo", poder: "Rayo de Odín", recarga: 3, ataque: null },
  fuego: { nombre: "En llamas", color: "#ff7a1a", que: "Vuela, lanza fuego y quema de cerca. Sin armas; el hielo lo apaga", dura: 120, talla: 1, clase: null, poder: "", recarga: 1, ataque: { dano: 18, cadaMs: 330, alcance: 45 } },
};
/** El medidor (0 a 1): cuánto sube por segundo, por punto de daño que hace y por punto que recibe. */
export const FURIA = { seg: 1 / 150, hace: 1 / 140, recibe: 1 / 220 };
/** Cada punto de daño le quita este tiempo; al acabarse, segundos cansado (camina, sin saltar ni rodar). */
export const POR_DANO = 0.35, CANSADO = 2;
/** El rayo de Odín salta a otros dos rivales; las bolas de fuego y las llamas le cuestan más daño recibido. */
export const CADENA = { cuantos: 2, dano: 24, alcance: 12 }, FUEGO_RECIBE = 1.15, HULK_BALAS = 0.5, HULK_SALTO = 17;

const DE: Readonly<Record<string, Forma>> = { hulk: "hulk", "bruce-banner": "hulk", thor: "odin", "thor-minifig": "odin", "antorcha-humana": "fuego" };
/** En qué se transforma un personaje; nulo si no se transforma. */
export const formaDe = (id: string): Forma | null => (Object.hasOwn(DE, id) ? DE[id]! : null);
