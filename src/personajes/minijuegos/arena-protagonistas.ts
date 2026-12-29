// Protagonistas de la Arena (piloto, 29 dic 2026): cinco personajes con rasgo, poder, definitiva y punto débil propios. Van detrás de
// `?protagonistas=1`; sin eso nadie es protagonista y la Arena queda igual. Solo datos: las reglas están en arena.ts, el poder es una
// clase de arena-poderes.ts, la definitiva una forma de arena-formas.ts, y lo que se ve en tools/personajes/minijuegos/arena-protagonistas.js.
import type { Clase } from "./arena-poderes";
import type { Forma } from "./arena-formas";

export type Prota = "arana" | "strange" | "flash" | "joker" | "garras";
export interface DatosProta { clase: Clase; poder: string; forma: Forma; color: string; /** Con cuánta vida empieza y hasta dónde se cura. */ vida: number; rasgo: string; debil: string }
export const PROTA: Readonly<Record<Prota, DatosProta>> = {
  arana: { clase: "pegajosa", poder: "Telaraña al piso", forma: "redada", color: "#e8edf5", vida: 85, rasgo: "Te avisa si te apuntan por la espalda", debil: "Poca vida" },
  strange: { clase: "portal", poder: "Portales", forma: "abismo", color: "#ff9a2e", vida: 100, rasgo: "Caes flotando", debil: "Recarga lenta" },
  flash: { clase: "regreso", poder: "Regreso en el tiempo", forma: "lento", color: "#ffd21f", vida: 70, rasgo: "Entre más corres, más rápido vas", debil: "Muy poca vida" },
  joker: { clase: "caja", poder: "Caja sorpresa", forma: "gas", color: "#7be04a", vida: 100, rasgo: "Recargas en cuanto alguien cae en tu trampa", debil: "Débil de frente" },
  garras: { clase: "zarpazo", poder: "Salto con garras", forma: "inmortal", color: "#ffc52e", vida: 100, rasgo: "Te curas si pasas un rato sin daño", debil: "No pega de lejos" },
};
const DE: Readonly<Record<string, Prota>> = { "spider-man": "arana", "doctor-strange-pelicula": "strange", flash: "flash", joker: "joker", wolverine: "garras" };
export const protaDe = (id: string): Prota | null => (Object.hasOwn(DE, id) ? DE[id]! : null);

/** Flash: segundos corriendo para llegar al tope, cuánto más rápido va ahí, y a dónde regresa. */
export const RACHA = { sube: 4, baja: 0.5, tope: 0.8 } as const, REGRESO_MS = 3000;
/** Qué tan lento corre el tiempo para quien queda dentro de la burbuja de Flash. */
export const CAMARA_LENTA = 0.35;
/** Joker: cuántas cajas puede tener puestas, a qué distancia se activan, segundos que tarda en reventar ya activada, hasta dónde pega y cuánto dura puesta. */
export const CAJA = { tope: 3, cerca: 1.9, mecha: 0.5, radio: 4.2, dano: 55, dura: 90, frente: 1.2 } as const;
/** Spider-Man: la bola de telaraña viaja, así que se puede esquivar. */
export const TELA = { vel: 34, dura: 1.1, pega: 2, dano: 10 } as const;
/** Desde dónde le avisa: distancia y qué tan cerca de él pasa la mira. */
export const SENTIDO = { alcance: 60, margen: 1.6 } as const;
/** Strange: segundos abiertos, a qué distancia se cruzan, espera para volver a cruzar y qué tan rápido cae flotando. */
export const PORTAL = { dura: 14, cerca: 1.15, espera: 1.2, cae: 3.2 } as const;
/** Al que se le abre el piso: a cuántos, hasta dónde, desde qué alto cae y cuánto le duele. */
export const CAIDA = { cuantos: 3, alcance: 32, alto: 20, dano: 40 } as const;
/** Wolverine: segundos sin daño para empezar a curarse y vida por segundo; y su salto. */
export const SANA = { espera: 5, porSeg: 5 } as const, ZARPA = { dura: 0.75, vel: 18, sube: 7.5, alcance: 2.5, dano: 35 } as const;
/** Sus garras son su única arma. */
export const GARRAS = { dano: 21, cadaMs: 480, alcance: 3.6, vel: 1.08 } as const;

/** Definitivas que se marcan en el piso antes de pegar: radio, segundos de aviso y lo que les hace. */
export type TipoArea = "redada" | "abismo" | "lento" | "gas";
export const AREA: Readonly<Record<TipoArea, { r: number; aviso: number; efecto: number }>> = {
  redada: { r: 10, aviso: 0.9, efecto: 3 },
  abismo: { r: 2.4, aviso: 1.1, efecto: 0 },
  lento: { r: 17, aviso: 0.8, efecto: 6 },
  gas: { r: 8, aviso: 1.1, efecto: 3 },
};
