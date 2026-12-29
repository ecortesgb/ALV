// Tamaño de cada personaje frente a una minifigura normal (Elías, 26 dic 2026): los que en su serie son chiquitos y aquí
// salían del tamaño de todos. Es solo cómo se ven; en Esquiva la bala el cuerpo que cuenta sigue siendo igual para todos.
import type { Id } from "./tipos";

const TALLA: Readonly<Record<Id, number>> = {
  jake: 0.8, bombon: 0.68, burbuja: 0.68, bellota: 0.68, yoda: 0.7, rocket: 0.82,
  gizmo: 0.62, et: 0.8, piolin: 0.62, "speedy-gonzalez": 0.68, "marvin-marciano": 0.8, "bart-simpson": 0.85,
  baymax: 1.2,
  // Gigantes (Elías, 28 dic 2026): el Centinela mide como figura grande y media cabeza más; el Hulkbuster le gana a Hulk.
  centinela: 2.2, hulkbuster: 1.2, bestia: 0.94,
};
export const tallaDe = (id: Id): number => (Object.hasOwn(TALLA, id) ? TALLA[id]! : 1);
