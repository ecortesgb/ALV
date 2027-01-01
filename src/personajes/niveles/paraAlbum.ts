// Lo que el álbum toma prestado del selector por niveles: el elevador de fondos y los lugares, colores y logos de cada
// saga. Solo reexporta: aquí no se cambia nada del selector. Es punto de entrada permitido en separacion.test.ts.
export { Elevador, fondoDe } from "./elevador";
export { urlArte } from "./plantillas";
/** El reverso de la carta: mismos datos, íconos y colores que en el selector (Elías, 31 dic 2026: «reutiliza ese mismo»). */
export { categoria, COLOR as COLOR_EDICION, DE_HABILIDAD, IDEA, LAPIZ, tipoDe } from "./plantillas";
export { fichaDe, logoDe, logoDebut } from "./selectorEstado";
export { colorSaga, LUGAR_S, logoSaga, logoSub, portadaSaga as lugarDeSaga } from "./selectorEstado";
export { COLOR2_SAGA, SUBSAGAS } from "../subsagas";
/** La escena 3D de una figura: la mesa la pone junto a su carta. */
export { Visor } from "./visor";
