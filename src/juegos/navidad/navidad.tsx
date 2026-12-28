// Navidad en familia: a qué pantalla va cada juego. Lo lleva el anfitrión (`controlar` solo llega a su celular).
import type { MiVista } from "../general/celular";
import type { Publico } from "../general/texto";
import type { Miembro } from "../../servicios/enlace";
import { CelularJeopardy, TvJeopardy } from "./jeopardy";
import { CelularRegalos, TvRegalos } from "./regalos";

/** Manda un control del anfitrión (fila `control` con `que: "navidad-…"`). */
export type Controlar = (que: string, datos?: Record<string, unknown>) => void;

export function TvNavidad({ v, miembros }: { v: Publico; miembros: Miembro[] }) {
  return v.navidad?.juego === "regalos" ? <TvRegalos v={v} miembros={miembros} /> : <TvJeopardy v={v} miembros={miembros} />;
}

export function CelularNavidad({ v, mi, miembros, controlar, mandar, escenario }: { v: Publico; mi: MiVista; miembros: Miembro[]; controlar?: Controlar; /** Lo que contesta el jugador de este celular. */ mandar?: (valor: Record<string, unknown>) => void; escenario?: boolean }) {
  return v.navidad?.juego === "regalos" ? <CelularRegalos tele={mi.tele} v={v} miembros={miembros} controlar={controlar} escenario={escenario} /> : <CelularJeopardy v={v} mi={mi} miembros={miembros} controlar={controlar} mandar={mandar} escenario={escenario} />;
}
