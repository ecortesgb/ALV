// Contenido cargado: paquete base migrado de la Edición Fin de Semana más los retos nuevos por escenario.
// Atributo `with { type: "json" }`: lo exige Deno (motor en el servidor) y lo aceptan TypeScript, Vite y vitest. El contenido no cambia.
import base from "./packs/base.json" with { type: "json" };
// Juegos de risa de ALV FÍSICO (content/risa.ts): palabras, temas, categorías y frases de cada uno.
import risa from "./packs/risa.json" with { type: "json" };
// Trivia ALV: 30 preguntas por tema (16 dic).
import trivia from "./packs/trivia.json" with { type: "json" };
// La verdadera: 10 datos por tema (16 dic).
import verdadera from "./packs/verdadera.json" with { type: "json" };
// La mejor respuesta: 12 preguntas por tema (16 dic).
import mejor from "./packs/mejor.json" with { type: "json" };
// Jeopardy: 6 temas generales (y 5 de Navidad que ya no salen), 4 preguntas por valor, cada una con tres respuestas falsas para cuando piden opciones (24 dic).
import jeopardy from "./packs/jeopardy.json" with { type: "json" };
import type { PreguntaJeopardy } from "../engine/navidad/jeopardy";
import type { Carta, TemaImpostor } from "../engine/types";
import type { Contenido } from "../engine/partida";

export const CONTENIDO: Contenido = {
  cartas: [...(base.cartas as Carta[]), ...(risa.cartas as Carta[]), ...(trivia.cartas as Carta[]), ...(verdadera.cartas as Carta[]), ...(mejor.cartas as Carta[])],
  temas: base.impostor as TemaImpostor[],
  jeopardy: jeopardy as PreguntaJeopardy[],
};
