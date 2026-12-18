// Un solo teléfono en los juegos de risa (Elías, 17 dic): a quién se le pasa antes de que vuelva al anfitrión.
// Antes se quedaba siempre con el anfitrión: quien tenía la carta tapada no la veía y «Para el reloj» solo lo jugaba él.
import { RISA } from "../../content/risa";
import type { Publico } from "../general/texto";

/** ¿El turno de esta ronda lleva una carta que solo ve quien lo tiene? */
export const conCartaTapada = (v: Pick<Publico, "juegoId">) => RISA[v.juegoId]?.muestra === "tapada";

/** A quién le toca el teléfono, o undefined si es del anfitrión. `turnoListo`: quien tenía el turno ya lo regresó. */
export function manoRisa(v: Pick<Publico, "juegoId" | "fase" | "turnoDe" | "jugadores" | "seleccion">, o: { enAparato: (id: string) => boolean; anfitrion: string; turnoListo: boolean }): string | undefined {
  // Un castigo de contacto espera el permiso de quien lo recibe: el teléfono es suyo antes que cualquier turno.
  const c = (v.seleccion as { castigo?: { jugador: string; estado: string } } | undefined)?.castigo;
  if (c && c.estado === "pregunta" && o.enAparato(c.jugador)) return c.jugador;
  if (v.fase !== "contestando") return undefined;
  if (RISA[v.juegoId]?.muestra === "reloj") {
    const reloj = (v.seleccion as { reloj?: Record<string, number> } | undefined)?.reloj ?? {};
    return v.jugadores.map(j => j.id).find(id => o.enAparato(id) && reloj[id] === undefined);
  }
  const t = v.turnoDe;
  return conCartaTapada(v) && t && t !== o.anfitrion && !o.turnoListo && o.enAparato(t) ? t : undefined;
}
