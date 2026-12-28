// Qué escenario lleva cada partida. Casi todas, una foto (FondoPartida.tsx); la nave, la aldea y el tablero siguen con su
// pared de piezas (dibujosPartida.ts, que solo se baja con el foro 3D).
import { JUEGOS_NAVIDAD } from "../content/configurar";
import type { Publico } from "../juegos/general/texto";

export type ParedPartida = "nave" | "noche" | "dia";
export const PAREDES_PARTIDA: readonly ParedPartida[] = ["nave", "noche", "dia"];
/** Las que llevan foto: `public/arte/fondos/<nombre>-1920|1100.webp`. */
export const FOTO_PARTIDA = {
  duelo: "ring", teatro: "teatro", pregunta: "concurso", fiesta: "azotea", accion: "feria", agua: "alberca", bosque: "campamento", navidad: "cabana", podio: "azotea",
} as const;
export type SeccionPartida = ParedPartida | keyof typeof FOTO_PARTIDA;

const DE_LUGAR: Record<string, SeccionPartida> = { alverca: "agua", fogata: "bosque", parque: "accion" };
const DE_MOTOR: Record<string, SeccionPartida> = {
  votacion: "duelo", "turnos-cartas": "pregunta", pareja: "duelo", trivia: "pregunta", verdadera: "pregunta", jeopardy: "pregunta", regalos: "navidad",
  confesion: "fiesta", senalar: "fiesta", mejor: "fiesta", dados: "fiesta", botella: "pregunta", ruleta: "pregunta", fisico: "accion", conteo: "accion", competencia: "accion", "rol-secreto": "nave", tablero: "noche",
};

/** Juegos de actuar, hablar o dibujar delante de todos: van al teatro. */
const DE_TEATRO = ["mimica", "prohibida", "al-contrario", "chisme", "rima-o-paga", "retrato-hablado", "sombras", "palabra-prohibida", "no-te-rias", "sin-decirla", "termina-frase", "ni-si-ni-no"];

/** La pared de esta partida: los juegos con su propio mundo llevan el suyo; los demás, el lugar elegido o la de su mecánica. */
export function foroDePartida(v: { juegoId: string; motor: string; escenario?: Publico["escenario"]; aldeanos?: Publico["aldeanos"] }): SeccionPartida {
  if (v.juegoId === "copas") return "podio";
  if (JUEGOS_NAVIDAD.includes(v.juegoId)) return v.juegoId === "jeopardy" ? "pregunta" : "navidad";
  if (v.motor === "aldeanos") return v.aldeanos && ["discusion", "votar", "disparo"].includes(v.aldeanos.etapa) ? "dia" : "noche";
  const suya = DE_TEATRO.includes(v.juegoId) ? "teatro" : DE_MOTOR[v.motor] ?? "fiesta";
  if (suya === "nave" || suya === "navidad" || v.motor === "tablero") return suya;
  return (v.escenario && DE_LUGAR[v.escenario]) || suya;
}
