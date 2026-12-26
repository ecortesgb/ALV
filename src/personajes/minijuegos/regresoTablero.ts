// ALV Tablero (Elías, 18 dic 2026): el minijuego de Party que cierra cada ronda corre en otra página (tools/personajes/
// minijuegos). Al terminar, el celular del anfitrión guarda el podio en el almacenamiento del navegador y vuelve a la sala
// de ALV; ahí lo lee y lo manda al motor como una acción suya. Aquí solo va lo puro: guardar, leer y emparejar.
// Nada de lo leído decide sin pasar por el motor (que vuelve a revisar ronda, jugadores y lugares).

export interface EntradaPodio { id: string; lugar: number }
export interface MandoPodio { id: string; cuenta?: string; nombre?: string }
export interface RegresoTablero { partida: string; ronda: number; ranking: EntradaPodio[]; jugadores: MandoPodio[] }

export const claveRegreso = (partida: string) => `alv-tablero-podio-${partida}`;

const texto = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max;
const entero = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

function limpiar(d: unknown): RegresoTablero | null {
  if (!d || typeof d !== "object") return null;
  const x = d as Record<string, unknown>;
  if (!texto(x.partida, 80) || !entero(x.ronda) || x.ronda < 1 || !Array.isArray(x.ranking) || !Array.isArray(x.jugadores)) return null;
  const ranking: EntradaPodio[] = [];
  for (const r of x.ranking.slice(0, 14)) {
    const e = r as Record<string, unknown>;
    if (e && texto(e.id, 60) && entero(e.lugar)) ranking.push({ id: e.id, lugar: e.lugar });
  }
  const jugadores: MandoPodio[] = [];
  for (const j of x.jugadores.slice(0, 14)) {
    const e = j as Record<string, unknown>;
    if (!e || !texto(e.id, 60)) continue;
    jugadores.push({ id: e.id, ...(texto(e.cuenta, 60) ? { cuenta: e.cuenta } : {}), ...(texto(e.nombre, 40) ? { nombre: e.nombre } : {}) });
  }
  return { partida: x.partida, ronda: x.ronda, ranking, jugadores };
}

export function guardarRegreso(almacen: Storage, d: RegresoTablero): void {
  const limpio = limpiar(d);
  if (!limpio) return;
  try { almacen.setItem(claveRegreso(limpio.partida), JSON.stringify(limpio)); } catch { /* sin almacenamiento: el anfitrión pone los lugares a mano */ }
}

export function leerRegreso(almacen: Storage, partida: string): RegresoTablero | null {
  let crudo: string | null = null;
  try { crudo = almacen.getItem(claveRegreso(partida)); } catch { return null; }
  if (!crudo) return null;
  try {
    const r = limpiar(JSON.parse(crudo));
    return r && r.partida === partida ? r : null;
  } catch { return null; }
}

export function borrarRegreso(almacen: Storage, partida: string): void {
  try { almacen.removeItem(claveRegreso(partida)); } catch { /* nada */ }
}

const norm = (s: string) => s.trim().toLocaleLowerCase("es");

/** Del podio del minijuego a los jugadores de la partida: por cuenta y, si no, por nombre. Lo ajeno, repetido o fuera de rango no cuenta. */
export function podioAJugadores(r: RegresoTablero, jugadoresPartida: { id: string; cuenta?: string; nombre: string }[], tope = jugadoresPartida.length): { jugador: string; lugar: number }[] {
  const n = tope;
  const mando = new Map(r.jugadores.map(j => [j.id, j]));
  const usados = new Set<string>(), salida: { jugador: string; lugar: number }[] = [];
  for (const e of [...r.ranking].sort((a, b) => a.lugar - b.lugar)) {
    if (e.lugar < 1 || e.lugar > n) continue;
    const m = mando.get(e.id);
    if (!m) continue;
    const cuenta = m.cuenta?.toLowerCase();
    const p = (cuenta && jugadoresPartida.find(j => j.cuenta?.toLowerCase() === cuenta))
      || (m.nombre ? jugadoresPartida.find(j => norm(j.nombre) === norm(m.nombre!)) : undefined);
    if (!p || usados.has(p.id)) continue;
    usados.add(p.id);
    salida.push({ jugador: p.id, lugar: e.lugar });
  }
  return salida;
}

/**
 * Del podio del minijuego al marcador de un torneo. Los rivales del CPU («bot1», «bot2»…) son siempre los mismos jugadores
 * CPU de la sala, en su orden; «pc-tactil» es quien juega solo en este celular. Los demás, por cuenta o por nombre.
 */
export function lugaresDeSerie(r: RegresoTablero, miembros: { id: string; nombre: string; bot?: boolean }[], yo: string): { id: string; nombre: string; lugar: number }[] {
  const bots = miembros.filter(m => m.bot), dueno = miembros.find(m => m.id === yo), fijo = new Map<string, (typeof miembros)[number]>();
  bots.forEach((m, i) => fijo.set(`bot${i + 1}`, m));
  if (dueno) fijo.set("pc-tactil", dueno);
  const directos = r.ranking.flatMap(e => { const m = fijo.get(e.id); return m && e.lugar >= 1 && e.lugar <= 14 ? [{ id: m.id, nombre: m.nombre, lugar: e.lugar }] : []; });
  const ya = new Set(directos.map(x => x.id)), resto = miembros.filter(m => !m.bot && !ya.has(m.id));
  const otros = podioAJugadores({ ...r, ranking: r.ranking.filter(e => !/^bot\d+$/.test(e.id) && !fijo.has(e.id)) }, resto.map(m => ({ id: m.id, cuenta: m.id, nombre: m.nombre })), 14);
  return [...directos, ...otros.map(x => ({ id: x.jugador, nombre: resto.find(m => m.id === x.jugador)!.nombre, lugar: x.lugar }))];
}
