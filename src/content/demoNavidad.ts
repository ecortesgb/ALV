// Cómo se juega, actuado (Elías, 24 dic 2026): los personajes de la partida hacen cada paso del juego navideño.
// Solo datos: quién hace qué (0, 1 y 2, de izquierda a derecha), qué se ve encima y el renglón de abajo.
import type { IcoId } from "../ds/Ico";
export type Gesto3 = "punto" | "victoria" | "derrota" | "espera" | "saludar" | "bailar";
/** `sobre`: ícono encima de una persona (`en`). `efecto`: hielo, tiras de papel, notas, galleta o tablero. */
export interface PasoDemo { hacen: [number, Gesto3][]; pie: string; sobre?: { ico: IcoId; en: number }; efecto?: "hielo" | "momia" | "notas" | "galleta" | "tablero" }
export const DEMO_NAVIDAD: Record<string, PasoDemo[]> = {
  regalos: [
    { hacen: [[0, "victoria"]], pie: "Abre un regalo", sobre: { ico: "regalo", en: 0 } },
    { hacen: [[1, "saludar"], [0, "derrota"]], pie: "O róbale el suyo a alguien", sobre: { ico: "regalo", en: 1 } },
    { hacen: [[2, "victoria"], [1, "derrota"]], pie: "¡Se lo vuelven a robar!", sobre: { ico: "regalo", en: 2 } },
    { hacen: [[2, "bailar"]], pie: "Al tercer robo se congela: ya es suyo", sobre: { ico: "copo", en: 2 } },
  ],
  jeopardy: [
    { hacen: [[0, "saludar"]], pie: "Elige categoría y valor", efecto: "tablero" },
    { hacen: [[1, "punto"], [2, "saludar"]], pie: "Contesten en voz alta", sobre: { ico: "megafono", en: 1 } },
    { hacen: [[1, "victoria"], [0, "derrota"]], pie: "Quien acierta gana los puntos", sobre: { ico: "si", en: 1 } },
  ],
  "mimica-navidad": [
    { hacen: [[0, "saludar"]], pie: "Quien adivina, de espaldas a la pantalla", sobre: { ico: "oculto", en: 0 } },
    { hacen: [[1, "saludar"]], pie: "La palabra sale completa en la pantalla", sobre: { ico: "tv", en: 1 } },
    { hacen: [[1, "bailar"]], pie: "Quien la vio la actúa sin hablar", sobre: { ico: "antifaz", en: 1 } },
    { hacen: [[0, "victoria"], [1, "victoria"]], pie: "¡Adivinada! Punto para el equipo", sobre: { ico: "estrella", en: 0 } },
  ],
  dibujalo: [
    { hacen: [[1, "saludar"]], pie: "Uno ve la palabra en secreto", sobre: { ico: "oculto", en: 1 } },
    { hacen: [[1, "punto"]], pie: "La dibuja, sin letras ni números", sobre: { ico: "brillo", en: 1 } },
    { hacen: [[0, "saludar"], [2, "saludar"]], pie: "Su equipo la grita", sobre: { ico: "megafono", en: 0 } },
    { hacen: [[0, "victoria"], [1, "victoria"], [2, "victoria"]], pie: "¡Adivinado! Punto para el equipo", sobre: { ico: "estrella", en: 1 } },
  ],
  "globos-vasos": [
    { hacen: [[1, "punto"]], pie: "Los personajes enseñan el reto", sobre: { ico: "vaso", en: 1 } },
    { hacen: [[0, "saludar"], [2, "saludar"]], pie: "Pasa uno por equipo a la mesa", sobre: { ico: "mano", en: 0 } },
    { hacen: [[0, "bailar"], [2, "bailar"]], pie: "¡Corre el cronómetro!", sobre: { ico: "crono", en: 1 } },
    { hacen: [[2, "victoria"], [0, "derrota"]], pie: "Punto para quien gane el reto", sobre: { ico: "trofeo", en: 2 } },
  ],
  tararea: [
    { hacen: [[1, "saludar"]], pie: "Uno ve el villancico en secreto", sobre: { ico: "oculto", en: 1 } },
    { hacen: [[1, "bailar"]], pie: "Lo tararea sin decir la letra", efecto: "notas" },
    { hacen: [[2, "punto"]], pie: "¡El primero que lo diga!", sobre: { ico: "megafono", en: 2 } },
    { hacen: [[2, "victoria"], [1, "victoria"]], pie: "Punto para los dos", sobre: { ico: "estrella", en: 2 } },
  ],
  congelados: [
    { hacen: [[0, "bailar"], [1, "bailar"], [2, "bailar"]], pie: "Con música, todos bailan", efecto: "notas" },
    { hacen: [], pie: "Se corta la música: ¡nadie se mueve!", efecto: "hielo" },
    { hacen: [[2, "derrota"]], pie: "Quien se mueve, sale", sobre: { ico: "no", en: 2 } },
    { hacen: [[0, "victoria"]], pie: "Gana el último que quede", sobre: { ico: "trofeo", en: 0 } },
  ],
  "momia-navidena": [
    { hacen: [[0, "saludar"], [2, "saludar"]], pie: "Uno es la momia, los demás envuelven", sobre: { ico: "crono", en: 1 } },
    { hacen: [[0, "punto"], [2, "punto"]], pie: "Papel, papel y más papel", efecto: "momia" },
    { hacen: [[1, "victoria"], [0, "victoria"], [2, "victoria"]], pie: "Gana la momia más cubierta", efecto: "momia" },
  ],
  "galleta-frente": [
    { hacen: [[1, "saludar"]], pie: "La galleta va en la frente", efecto: "galleta" },
    { hacen: [[1, "bailar"]], pie: "Bájala a la boca sin usar las manos", efecto: "galleta" },
    { hacen: [[1, "victoria"], [0, "derrota"]], pie: "Gana el primero que se la coma", sobre: { ico: "trofeo", en: 1 } },
  ],
};
