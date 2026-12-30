import { DUENOS_SABLE } from "./arena-sable";
// Armas de héroe de la Arena (28 dic 2026): salen en una caja especial por fase de la zona, se gastan y se le caen a quien la trae
// cuando lo desarman. Solo datos; las reglas están en arena.ts y lo que se ve en tools/personajes/minijuegos/arena-heroe.js.
export type HeroeId = "martillo" | "hacha" | "broquel" | "telarana" | "repulsor" | "sable";
export interface DatosHeroe {
  color: string; que: string; /** Lanzamientos, rayos o daño que aguanta. */ usos: number;
  /** Quien la trae desde que empieza y nunca la rompe. */ dueno: readonly string[];
  dano: number; alcance: number; /** Metros por segundo al ir y volver. */ vuela: number;
}
export const HEROE: Readonly<Record<HeroeId, DatosHeroe>> = {
  martillo: { color: "#8fd0ff", que: "Golpea de cerca. Apuntando se lanza y regresa", usos: 40, dueno: ["thor", "thor-minifig"], dano: 45, alcance: 32, vuela: 42 },
  hacha: { color: "#6fb4ff", que: "Rayo al piso donde apuntas, tras un segundo quieto", usos: 40, dueno: ["thor", "thor-minifig"], dano: 60, alcance: 45, vuela: 0 },
  broquel: { color: "#ff5a5a", que: "Apuntando frena todo de frente. Al dispararlo rebota en dos rivales", usos: 100, dueno: ["capitan-america"], dano: 25, alcance: 28, vuela: 36 },
  telarana: { color: "#f2f6ff", que: "Deja pegado al que le des. Mientras la traigas, te columpias", usos: 40, dueno: [], dano: 15, alcance: 30, vuela: 0 },
  repulsor: { color: "#ffd166", que: "Un rayo al instante hasta donde apuntas", usos: 40, dueno: [], dano: 30, alcance: 40, vuela: 0 },
  sable: { color: "#9fd0ff", que: "Tres cortes. Apuntando devuelve disparos; apunta y dispara para lanzarlo", usos: 100, dueno: DUENOS_SABLE, dano: 30, alcance: 18, vuela: 34 },
};
/** Golpe de cerca del Mjolnir; radio y segundos de preparación del rayo; a cuántos les da el escudo y hasta dónde rebota. */
export const MAZAZO = { dano: 35, alcance: 3.4 }, TRUENA = { radio: 4, prepara: 1 }, REBOTE = { cuantos: 2, alcance: 12 };
export const esHeroe = (a: string): a is HeroeId => Object.hasOwn(HEROE, a);
export const usosDe = (a: HeroeId) => HEROE[a].usos;
/** Segundos pegado por la telaraña. */
export const PEGA_TELA = 1.2;
