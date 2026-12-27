// Los cuatro botones del control en los minijuegos. Imagen y color salen de src/app/estiloBotones.ts (Xbox o PlayStation).
import { caraBoton, conBotones } from "/src/app/estiloBotones.ts";
/** a abajo, b derecha, x izquierda, y arriba, como los manda el control; el valor es su lugar en el mando. */
const LUGAR = { a: "x", b: "o", x: "c", y: "t" };
export const botonSimbolo = b => ({ nombre: caraBoton(LUGAR[b]).dicho, imagen: `var(--btn-${LUGAR[b]}-img)` });
/** El botón chico, por su lugar (x o c t), junto a un texto. */
export const fichaBoton = k => `<svg viewBox="0 0 24 24" aria-hidden="true" style="background:var(--btn-${k}-img) center/contain no-repeat"></svg>`;
export { conBotones };
/** Los cuatro botones en cruz, como en el control. */
export const cruzDeBotones = () => ["y", "x", "b", "a"].map(b => `<button type="button" data-b="${b}" class="bx bx-${b}" aria-label="${botonSimbolo(b).nombre}"></button>`).join("");
