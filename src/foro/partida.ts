// Qué pared de piezas lleva cada partida (estilo aprobado, 23 dic 2026). Es chico y no trae dibujos: esos van en
// dibujosPartida.ts, que solo se baja con el foro 3D.
import { JUEGOS_NAVIDAD } from "../content/configurar";
import type { Publico } from "../juegos/general/texto";

export type SeccionPartida = "duelo" | "pregunta" | "fiesta" | "accion" | "nave" | "noche" | "dia" | "navidad" | "agua" | "fuego" | "bosque" | "podio";
export const SECCIONES_PARTIDA: readonly SeccionPartida[] = ["duelo", "pregunta", "fiesta", "accion", "nave", "noche", "dia", "navidad", "agua", "fuego", "bosque", "podio"];

const DE_LUGAR: Record<string, SeccionPartida> = { alverca: "agua", fogata: "fuego", parque: "bosque" };
const DE_MOTOR: Record<string, SeccionPartida> = {
  votacion: "duelo", "turnos-cartas": "duelo", pareja: "duelo", trivia: "pregunta", verdadera: "pregunta", jeopardy: "navidad", regalos: "navidad",
  confesion: "fiesta", senalar: "fiesta", mejor: "fiesta", dados: "fiesta", botella: "fiesta", ruleta: "fiesta", fisico: "accion", conteo: "accion", competencia: "accion", "rol-secreto": "nave", tablero: "noche",
};

/** La pared de esta partida: los juegos con su propio mundo llevan el suyo; los demás, el lugar elegido o la de su mecánica. */
export function foroDePartida(v: { juegoId: string; motor: string; escenario?: Publico["escenario"]; aldeanos?: Publico["aldeanos"] }): SeccionPartida {
  if (v.juegoId === "copas") return "podio";
  if (JUEGOS_NAVIDAD.includes(v.juegoId)) return "navidad";
  if (v.motor === "aldeanos") return v.aldeanos && ["discusion", "votar", "disparo"].includes(v.aldeanos.etapa) ? "dia" : "noche";
  const suya = DE_MOTOR[v.motor] ?? "fiesta";
  if (suya === "nave" || suya === "navidad" || v.motor === "tablero") return suya;
  return (v.escenario && DE_LUGAR[v.escenario]) || suya;
}
