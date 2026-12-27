// Capas del brillo por rareza (estilo en pantallas/brillo-rareza.css). Las comparten la app y el mando de los minijuegos.
import type { Rareza } from "../content/rarezas";

const CAPAS: Record<Rareza, readonly string[]> = {
  comun: [], rara: ["todo pasa"], epica: ["centro holo", "orilla holo", "orilla pasa"], legendaria: ["centro rayos", "orilla oro", "orilla vuelta"],
};
export const capasBrillo = (r: Rareza) => CAPAS[r];
/** Dónde salen los destellos, en % de la tarjeta: solo en las orillas, para no caer en la cara. */
export const destellosBrillo = (r: Rareza): readonly (readonly [number, number])[] => (r === "epica" || r === "legendaria" ? [[6, 14], [93, 30], [8, 52], [95, 66], [12, 88], [84, 6]] : []);
