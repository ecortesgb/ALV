// Qué hace cada figura de la TV de Físico según los puntos que da el administrador (pura, sin pantalla).
import type { Momento } from "../../app/figura3d";
import type { Publico } from "../general/texto";
import { selFisico } from "./herramientas";

export type MomentoFisico = { id: string; cual: Momento; n: number };

/**
 * En la ronda reacciona solo quien recibió los últimos puntos; al revelar, todos los que ganaron o perdieron puntos.
 * `n` cambia con cada entrega para que la misma reacción se repita aunque el signo sea igual.
 */
export function momentosFisico(v: Publico): MomentoFisico[] {
  if (v.fase === "revelada") {
    const deltas = ((v.revelado ?? {}) as { deltas?: Record<string, number> }).deltas ?? {};
    return Object.entries(deltas).filter(([, d]) => d !== 0)
      .map(([id, d]) => ({ id, cual: d > 0 ? "victoria" : "derrota", n: v.ronda * 1000 + 999 }));
  }
  const u = selFisico(v).ultimo;
  if (!u || u.delta === 0) return [];
  return [{ id: u.jugador, cual: u.delta > 0 ? "victoria" : "derrota", n: v.ronda * 1000 + u.n }];
}
