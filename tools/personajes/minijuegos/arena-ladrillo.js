// Medida común de las piezas de la Arena: todo lo que se construya (árboles, autos, armas, cofres, gente) sale de aquí para que encaje.
// Una minifigura mide 40 mm y en la Arena 2.7 (`ALTO` en arena.ts). Medidas reales: paso 8, ladrillo 9.6, placa 3.2, botón 4.8 × 1.7 mm.
const T = window.THREE;
export const MM = 2.7 / 40, PASO = 8 * MM, LADRILLO = 9.6 * MM, PLACA = 3.2 * MM, BOTON = { r: 2.4 * MM, h: 1.7 * MM };
/** Plástico de pieza: brillo parejo, sin metal. Usar con color por vértice o con `color`. */
export const PLASTICO = { roughness: 0.28, metalness: 0, envMapIntensity: 0.9 };
/** Botón parado en y = 0, sin logotipo (el repo es público). `lados`: 8 de lejos o en celular, 16 de cerca. */
export const boton = (lados = 12) => new T.CylinderGeometry(BOTON.r, BOTON.r, BOTON.h, lados).translate(0, BOTON.h / 2, 0);
