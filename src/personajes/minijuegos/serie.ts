/** Datos de una serie al mejor de N victorias; el estado es JSON/sessionStorage compatible. */
export interface JugadorSerie { id: string; nombre: string; ganadas: number }
export interface Serie { meta: number; jugadores: JugadorSerie[]; finalizada: boolean; ganadores: string[] }
export interface PasoSerie { estado: Serie; decision: "continuar" | "finalizar" | "ya-finalizada"; ganadores: string[] }

const metaValida = (n: unknown): n is number => Number.isInteger(n) && typeof n === "number" && n >= 1 && n <= 99;
const idValido = (id: unknown): id is string => typeof id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(id);
const nombreValido = (nombre: unknown): nombre is string => typeof nombre === "string" && nombre.trim().length > 0 && nombre.trim().length <= 40;

/** `gana=2` significa que se necesitan dos victorias (al mejor de tres). */
export function metaDeParametro(valor: string | null): number | null {
  if (valor === null || !/^\d+$/.test(valor)) return null;
  const n = Number(valor);
  return metaValida(n) ? n : null;
}

export function crearSerie(meta: number, participantes: ReadonlyArray<{ id: string; nombre: string }>): Serie | null {
  if (!metaValida(meta) || participantes.length < 2 || participantes.length > 14) return null;
  const ids = new Set<string>();
  const jugadores: JugadorSerie[] = [];
  for (const p of participantes) {
    const nombre = p.nombre.trim();
    if (!idValido(p.id) || !nombreValido(nombre) || ids.has(p.id)) return null;
    ids.add(p.id);
    jugadores.push({ id: p.id, nombre, ganadas: 0 });
  }
  return { meta, jugadores, finalizada: false, ganadores: [] };
}

/**
 * Registra IDs ganadores de una partida. Un empate suma una victoria a cada empatado;
 * quienes se desconectaron o no están en la serie se ignoran. Sin ganador, continúa.
 * Cuando se alcanza la meta, congela el resultado para que solo se anuncie una vez.
 */
export function registrarResultado(serie: Serie, idsGanadores: readonly string[]): PasoSerie {
  if (serie.finalizada) return { estado: serie, decision: "ya-finalizada", ganadores: serie.ganadores };
  const ganan = new Set(idsGanadores.filter(id => serie.jugadores.some(j => j.id === id)));
  if (ganan.size === 0) return { estado: serie, decision: "continuar", ganadores: [] };
  const jugadores = serie.jugadores.map(j => ganan.has(j.id) ? { ...j, ganadas: j.ganadas + 1 } : { ...j });
  const ganadores = jugadores.filter(j => j.ganadas >= serie.meta).map(j => j.id);
  const estado: Serie = { ...serie, jugadores, finalizada: ganadores.length > 0, ganadores };
  return { estado, decision: estado.finalizada ? "finalizar" : "continuar", ganadores };
}

export function textoMarcador(serie: Serie): string {
  return serie.jugadores.map(j => `${j.nombre} ${j.ganadas}`).join(" · ");
}

export function serializarSerie(serie: Serie): string { return JSON.stringify(serie); }

/** Lee solo estados que cumplen el contrato; los datos corruptos o viejos se descartan. */
export function leerSerie(valor: string | null): Serie | null {
  try {
    if (valor === null) return null;
    const d: unknown = JSON.parse(valor);
    if (!d || typeof d !== "object") return null;
    const x = d as Partial<Serie>;
    if (!metaValida(x.meta) || !Array.isArray(x.jugadores) || x.jugadores.length < 2 || x.jugadores.length > 14 ||
      typeof x.finalizada !== "boolean" || !Array.isArray(x.ganadores)) return null;
    const ids = new Set<string>();
    const jugadores: JugadorSerie[] = [];
    for (const item of x.jugadores) {
      if (!item || typeof item !== "object") return null;
      const j = item as JugadorSerie;
      if (!idValido(j.id) || !nombreValido(j.nombre) || !Number.isInteger(j.ganadas) || j.ganadas < 0 || ids.has(j.id)) return null;
      ids.add(j.id);
      jugadores.push({ id: j.id, nombre: j.nombre.trim(), ganadas: j.ganadas });
    }
    if (x.ganadores.some(id => !idValido(id) || !ids.has(id)) || new Set(x.ganadores).size !== x.ganadores.length ||
      (x.finalizada !== (x.ganadores.length > 0)) || (x.finalizada && x.ganadores.some(id => jugadores.find(j => j.id === id)!.ganadas < x.meta!))) return null;
    return { meta: x.meta, jugadores, finalizada: x.finalizada, ganadores: [...x.ganadores] };
  } catch { return null; }
}
