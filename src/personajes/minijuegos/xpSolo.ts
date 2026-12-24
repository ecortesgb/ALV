// XP de jugar solo contra rivales del juego (migración 075). El cliente solo dice qué jugó, en qué nivel y en qué lugar
// quedó; cuánto vale y los topes del día los decide el servidor (terminar_solo). Lógica pura; el cliente llega de fuera.
import { nivelValido, type NivelRival } from "./rivales";
import { JUEGO_XP, SIN_XP } from "./xpSala";

export interface PartidaSolo { juegoTv: string; nivel: NivelRival; lugar: number; rivales: number }
export type XpSolo =
  | { tipo: "ganada"; xp: number; monedas: number }
  /** Ya llegó al tope de hoy. */
  | { tipo: "tope" }
  /** Sin sesión de ALV en este aparato. */
  | { tipo: "sinCuenta" }
  /** La base todavía no tiene la función (075 sin aplicar). */
  | { tipo: "inactiva" }
  /** La base no conoce este juego todavía. */
  | { tipo: "sinXp" }
  | { tipo: "error" };

interface Cliente {
  rpc(f: string, a: Record<string, unknown>): PromiseLike<{ data: unknown; error: unknown }>;
  auth: { getSession(): PromiseLike<{ data: { session: unknown } }> };
}
const entero = (v: unknown, tope: number) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= tope ? v : null);

export async function reportarSolo(cli: Cliente | null, p: PartidaSolo): Promise<XpSolo> {
  const juego = Object.hasOwn(JUEGO_XP, p.juegoTv) ? JUEGO_XP[p.juegoTv] : undefined;
  const total = p.rivales + 1;
  if (SIN_XP.has(p.juegoTv)) return { tipo: "sinXp" };
  if (!juego || !nivelValido(p.nivel) || !Number.isInteger(p.lugar) || p.lugar < 1 || p.lugar > total || total < 2 || total > 8) return { tipo: "error" };
  if (!cli) return { tipo: "sinCuenta" };
  try {
    if (!(await cli.auth.getSession()).data.session) return { tipo: "sinCuenta" };
    const { data, error } = await cli.rpc("terminar_solo", { p_juego: juego, p_nivel: p.nivel, p_lugar: p.lugar, p_rivales: p.rivales });
    if (error) {
      if ((error as { code?: unknown }).code === "PGRST202") return { tipo: "inactiva" };
      console.warn("xp solo", error); return { tipo: "error" };
    }
    const d = data as { xp?: unknown; monedas?: unknown } | null, xp = entero(d?.xp, 100), monedas = entero(d?.monedas, 100);
    if (xp === null || monedas === null) return { tipo: "error" };
    return xp || monedas ? { tipo: "ganada", xp, monedas } : { tipo: "tope" };
  } catch (e) { console.warn("xp solo", e); return { tipo: "error" }; }
}
/** Lo que se le dice al jugador en la tarjeta del final. */
export function textoXpSolo(r: XpSolo): string {
  switch (r.tipo) {
    case "ganada": return [r.xp ? `+${r.xp} XP` : "", r.monedas ? `+${r.monedas} monedas` : ""].filter(Boolean).join(" · ");
    case "tope": return "Ya sumaste todo lo de hoy jugando solo. Mañana sigues.";
    case "sinCuenta": return "Entra con tu perfil para sumar XP.";
    case "inactiva": return "Todavía no da XP jugar solo.";
    case "sinXp": return "Este juego todavía no da XP.";
    default: return "No se pudo guardar tu XP.";
  }
}
