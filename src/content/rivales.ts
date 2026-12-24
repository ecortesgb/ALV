// Jugar solo: niveles de los rivales y cuántos son (solo datos; cómo juegan está en src/personajes/minijuegos/rivales.ts).
export type NivelRival = "facil" | "normal" | "dificil";
export const NIVELES_RIVAL: { id: NivelRival; nombre: string; texto: string; color: string }[] = [
  { id: "facil", nombre: "Fácil", texto: "Se tardan y se equivocan seguido.", color: "#3cb043" },
  { id: "normal", nombre: "Normal", texto: "Juegan parejo contigo.", color: "#f2a900" },
  { id: "dificil", nombre: "Difícil", texto: "Rápidos y casi no fallan.", color: "#e8412c" },
];
export const nivelValido = (x: unknown): x is NivelRival => NIVELES_RIVAL.some(n => n.id === x);
/** Rivales de una partida en solitario (con el jugador, 4). */
export const RIVALES_SOLO = 3;
