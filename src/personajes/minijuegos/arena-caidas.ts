// Cómo baja de la nave y cómo vuela cada personaje en la Arena (28 dic 2026). Solo datos; las reglas están en arena.ts
// y lo que se ve en tools/personajes/minijuegos/arena-caidas.js.
export type Bajada = "paracaidas" | "red" | "capa" | "rayos" | "vuelo" | "escudo" | "directo";
export interface DatosBajada { nombre: string; /** Lo más rápido que cae. */ cae: number; /** A qué altura frena solo (0: nunca). */ abre: number; /** Ya frenado: cuánto baja y cuánto avanza por segundo. */ baja: number; lado: number; /** Al llegar al piso avienta a quien esté cerca, sin quitarle vida: nadie ataca al caer. */ golpe?: { radio: number; frena: number } }
export const BAJADA: Readonly<Record<Bajada, DatosBajada>> = {
  paracaidas: { nombre: "Paracaídas", cae: 27, abre: 20, baja: 5.5, lado: 9 },
  red: { nombre: "Paracaídas de telaraña", cae: 28, abre: 16, baja: 5.5, lado: 11 },
  capa: { nombre: "Planea con la capa", cae: 26, abre: 36, baja: 7.5, lado: 15 },
  rayos: { nombre: "Frena con los rayos", cae: 34, abre: 13, baja: 6, lado: 6, golpe: { radio: 3, frena: 0 } },
  vuelo: { nombre: "Baja volando", cae: 32, abre: 9, baja: 5, lado: 18 },
  escudo: { nombre: "Cae sobre el escudo", cae: 36, abre: 0, baja: 0, lado: 0, golpe: { radio: 4.5, frena: 0.5 } },
  directo: { nombre: "Cae directo", cae: 44, abre: 0, baja: 0, lado: 0, golpe: { radio: 7, frena: 0.9 } },
};
export type ModoVuelo = "propulsores" | "fuego" | "martillo" | "alas" | "mochila" | "flota" | "poder";
export interface DatosVuelo { nombre: string; /** Segundos que dura el tanque lleno y los que tarda en llenarse en el piso. */ seg: number; recarga: number; vel: number; /** Qué tan rápido cambia de rumbo. */ agil: number }
export const VUELO: Readonly<Record<ModoVuelo, DatosVuelo>> = {
  propulsores: { nombre: "Propulsores", seg: 90, recarga: 60, vel: 12, agil: 4 },
  fuego: { nombre: "En llamas", seg: 90, recarga: 60, vel: 16, agil: 4.5 },
  martillo: { nombre: "Martillo", seg: 60, recarga: 45, vel: 15, agil: 2 },
  alas: { nombre: "Alas", seg: 120, recarga: 60, vel: 11, agil: 2.6 },
  mochila: { nombre: "Mochila cohete", seg: 60, recarga: 45, vel: 10, agil: 4 },
  flota: { nombre: "Flota", seg: 120, recarga: 60, vel: 7.5, agil: 3 },
  poder: { nombre: "Vuelo", seg: 90, recarga: 60, vel: 12.5, agil: 3.5 },
};
/** Lo más alto que se puede volar. */
export const TECHO_VUELO = 70;

interface Ficha { id: string; efectos?: readonly { tipo?: string }[] }
/** Cómo vuela un personaje, según los poderes de su ficha; nulo si no vuela. */
export function vueloDe(id: string, lista: readonly Ficha[] | undefined): ModoVuelo | null {
  const p = lista?.find(x => (x.id === "volar" || x.id === "levitar") && x.efectos?.some(e => e.tipo === "volar")); if (!p) return null;
  if (/^antorcha/.test(id)) return "fuego"; if (/^thor/.test(id)) return "martillo"; if (/^(falcon|arcangel|buitre|piolin)/.test(id)) return "alas"; if (/^(mandaloriano|jango|star-lord)/.test(id)) return "mochila";
  return /^(iron-|war-machine|rescue|baymax|centinela|hulkbuster)/.test(id) ? "propulsores" : p.id === "levitar" ? "flota" : "poder";
}
export function bajadaDe(id: string, vuela: boolean, grande = false): Bajada {
  if (vuela) return "vuelo"; if (/^ciclope/.test(id)) return "rayos"; if (/^capitan-america/.test(id)) return "escudo";
  if (/^(bat(man|girl)|robin|moon-knight|darth-vader)/.test(id)) return "capa"; if (/^(spider|superior-spider|miles|peter-parker|venom$|carnage)/.test(id)) return "red";
  return grande || /^(hulk|she-hulk|la-mole|abominacion|juggernaut|rino|coloso|thanos)/.test(id) ? "directo" : "paracaidas";
}
