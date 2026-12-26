// Lo que lleva una partida por rondas, para retomarla si la pantalla se recarga a la mitad (Elías, 26 dic 2026).
// Se guarda al empezar cada ronda con los puntos de ese momento: al volver, esa ronda se juega completa otra vez.
export const VIGENCIA_AVANCE_MS = 10 * 60_000;
export interface Avance {
  t: number; ronda: number; puntos: Record<string, number>;
  /** Personajes de los rivales del CPU, en orden (bot1, bot2…): vuelven los mismos. */ rivales: string[];
  /** Solo ALVacío. */ modalidad?: "solos" | "equipos" | "parejas"; equipo?: Record<string, number>; empieza?: number;
}
const numeros = (x: unknown): Record<string, number> | null => {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const pares = Object.entries(x as Record<string, unknown>);
  return pares.length <= 14 && pares.every(([id, n]) => id.length <= 40 && typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 10_000) ? Object.fromEntries(pares) as Record<string, number> : null;
};
/** null si no hay, es viejo o viene roto. La primera ronda no se retoma: es empezar de nuevo. */
export function leerAvance(texto: string | null, ya: number): Avance | null {
  try {
    const x = JSON.parse(texto ?? "null") as Record<string, unknown> | null, puntos = numeros(x?.puntos);
    if (!x || !puntos || typeof x.t !== "number" || ya - x.t > VIGENCIA_AVANCE_MS || x.t > ya + 60_000) return null;
    if (!Number.isInteger(x.ronda) || (x.ronda as number) < 2 || (x.ronda as number) > 30) return null;
    const rivales = Array.isArray(x.rivales) ? x.rivales.filter((p): p is string => typeof p === "string" && /^[a-z0-9-]{1,40}$/.test(p)).slice(0, 13) : [];
    const equipo = numeros(x.equipo), modalidad = x.modalidad;
    return { t: x.t, ronda: x.ronda as number, puntos, rivales,
      ...(modalidad === "solos" || modalidad === "equipos" || modalidad === "parejas" ? { modalidad } : {}),
      ...(equipo && Object.values(equipo).every(b => Number.isInteger(b) && b >= 0 && b <= 6) ? { equipo } : {}),
      ...(Number.isInteger(x.empieza) && (x.empieza as number) >= 0 && (x.empieza as number) < 20 ? { empieza: x.empieza as number } : {}) };
  } catch { return null; }
}
/** Los puntos de quienes van a jugar. null si ninguna persona de las que iban volvió: es otra partida. */
export function puntosAlVolver(a: Avance, ids: readonly string[]): Record<string, number> | null {
  if (!ids.some(id => !/^bot\d+$/.test(id) && id in a.puntos)) return null;
  return Object.fromEntries(ids.map(id => [id, a.puntos[id] ?? 0]));
}
