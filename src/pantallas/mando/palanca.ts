// El joystick del mando: de dónde está el dedo a una de las cuatro direcciones.
import type { BotonMando } from "../../app/mando";
/** Una pulsación discreta no se duplica por otro dedo o por un rebote inmediato. */
export const puedePulsar = (dedo: number | null, ahora: number, ultima: number) => dedo === null && ahora - ultima >= 150;
/** El primer aviso al reconectar también puede llegar con la partida ya comenzada. */
export const debeVolverAlMando = (fuera: boolean, ve: string | undefined, antes: string | undefined, voluntario = false) => fuera && ve === "tv" && antes !== "tv" && (!voluntario || antes === "menu");
/** `dx`, `dy`: del centro al dedo en la ventana. `girado`: el mando está dibujado acostado sobre un celular parado. */
export function leerPalanca(dx: number, dy: number, radio: number, girado: boolean): { x: number; y: number; hacia: BotonMando | null } {
  const [a, b] = girado ? [dy, -dx] : [dx, dy], largo = Math.hypot(a, b), k = largo > radio ? radio / largo : 1;
  const hacia = largo < radio * .38 ? null : Math.abs(a) > Math.abs(b) ? (a > 0 ? "der" : "izq") : b > 0 ? "aba" : "arr";
  return { x: a * k, y: b * k, hacia };
}
