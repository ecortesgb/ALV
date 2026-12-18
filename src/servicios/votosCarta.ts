// Calificar cartas desde cada celular (migración 069). Un voto por cuenta y carta: 1 = 👍, -1 = 👎, 0 = quitar.
// Sin nube o sin sesión no hace nada (queda solo la marca de este aparato, `app/cartasCalificadas.ts`).
import { cliente, hayNube } from "./cliente";
import { sesionAhora } from "../app/sesion";

export type MiVoto = -1 | 0 | 1;
export interface TotalCarta { mas: number; menos: number; mio: MiVoto }
export interface FilaVotos { carta: string; mas: number; menos: number; mio: number }

const hayCuenta = () => hayNube && !!cliente && sesionAhora().fase === "dentro" && !!sesionAhora().uid;

const aMiVoto = (n: number): MiVoto => (n > 0 ? 1 : n < 0 ? -1 : 0);

/** Convierte las filas del servidor en un mapa por carta (puro, con prueba). */
export function totalesDeFilas(filas: readonly FilaVotos[] | null | undefined): Map<string, TotalCarta> {
  const m = new Map<string, TotalCarta>();
  for (const f of filas ?? []) {
    if (!f || typeof f.carta !== "string") continue;
    m.set(f.carta, { mas: Math.max(0, Number(f.mas) || 0), menos: Math.max(0, Number(f.menos) || 0), mio: aMiVoto(Number(f.mio) || 0) });
  }
  return m;
}

/** Guarda mi voto en la nube. false si no hay nube o sesión, o si falla (el detalle va a la consola). */
export async function votarCarta(carta: string, voto: MiVoto): Promise<boolean> {
  if (!hayCuenta()) return false;
  try {
    const { error } = await cliente!.rpc("votar_carta", { p_carta: carta, p_voto: voto });
    if (error) { console.error("votarCarta", error.message); return false; }
    return true;
  } catch (e) { console.error("votarCarta", e); return false; }
}

/** Totales de todas las cuentas y mi voto. null si no hay nube o sesión, o si falla. */
export async function leerVotosCartas(): Promise<Map<string, TotalCarta> | null> {
  if (!hayCuenta()) return null;
  try {
    const { data, error } = await cliente!.rpc("votos_cartas");
    if (error) { console.error("leerVotosCartas", error.message); return null; }
    return totalesDeFilas((data ?? []) as FilaVotos[]);
  } catch (e) { console.error("leerVotosCartas", e); return null; }
}
