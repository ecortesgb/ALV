// Las salas de la galería de logros: qué cuadros cuelgan en cada una y en qué orden. Puro: no toca pantalla ni red (salas.test.ts).
import { JUEGOS } from "../../content/catalogo";
import { ORDEN_RAREZA, type Rareza } from "../../content/logros";
import { MINIJUEGOS } from "../../content/party";
import type { FilaLogro, Objetivo } from "../../servicios/logros";

export type Pieza =
  | { tipo: "logro"; id: string; l: FilaLogro }
  | { tipo: "hueco"; id: string; /** Lugar de tu obra, 1 a 3. */ n: number }
  | { tipo: "titulo"; id: string; l: FilaLogro | null }
  | { tipo: "objetivo"; id: string; o: Objetivo }
  | { tipo: "insignia"; id: string; rareza: Rareza; hay: number; de: number };
export type TipoSala = "obra" | "siguiente" | "logros" | "juego" | "ocultos" | "recompensas";
export interface SalaLogros { id: string; tipo: TipoSala; nombre: string; piezas: Pieza[]; /** «5 de 8». */ cuenta: string; hay: number; de: number; /** Completa: sala maestra. */ maestra: boolean }

export const RAREZAS: Rareza[] = ["comun", "rara", "epica", "legendaria"];
/** Cuántos logros a medio camino se asoman en «Lo siguiente». */
const CERCA = 4;

/** Ganados primero (los más recientes antes); luego los que van más avanzados. */
export const ordenar = (ls: readonly FilaLogro[]) => [...ls].sort((a, b) => (b.ganado ? 1 : 0) - (a.ganado ? 1 : 0) || (b.ganado ?? "").localeCompare(a.ganado ?? "")
  || b.va / b.meta - a.va / a.meta || ORDEN_RAREZA[a.rareza] - ORDEN_RAREZA[b.rareza] || a.orden - b.orden);
export const nombreJuego = (j: string) => JUEGOS.find(x => x.id === j)?.nombre ?? MINIJUEGOS.find(x => x.idBase === j)?.nombre ?? j;
export const parte = (va: number, meta: number) => (meta > 0 ? Math.min(1, Math.max(0, va / meta)) : 0);

/** Primero lo que ya se cobra, luego lo de hoy y lo de la semana; lo cobrado al final. */
const turno = (o: Objetivo) => (o.reclamado ? 3 : o.va >= o.meta ? 0 : o.periodo === "dia" ? 1 : 2);

export function armarSalas(todos: readonly FilaLogro[], objetivos: readonly Objetivo[] | null): SalaLogros[] {
  const visibles = todos.filter(l => !l.oculto || l.ganado), ganados = visibles.filter(l => l.ganado), destacados = ganados.filter(l => l.destacado).slice(0, 3);
  const cuadro = (l: FilaLogro): Pieza => ({ tipo: "logro", id: l.clave, l });
  const sala = (id: string, tipo: TipoSala, nombre: string, ls: readonly FilaLogro[]): SalaLogros[] => {
    const hay = ls.filter(l => l.ganado).length;
    return ls.length ? [{ id, tipo, nombre, piezas: ordenar(ls).map(cuadro), cuenta: `${hay} de ${ls.length}`, hay, de: ls.length, maestra: hay === ls.length }] : [];
  };
  const de = (c: FilaLogro["categoria"]) => visibles.filter(l => l.categoria === c), deJuego = de("minijuego");
  const objs = [...(objetivos ?? [])].sort((a, b) => turno(a) - turno(b) || a.orden - b.orden), listos = objs.filter(o => turno(o) === 0).length, cobrados = objs.filter(o => o.reclamado).length;
  const cerca = visibles.filter(l => !l.ganado && l.va > 0).sort((a, b) => parte(b.va, b.meta) - parte(a.va, a.meta) || a.orden - b.orden).slice(0, CERCA);
  // Sin nada empezado, los primeros del catálogo: la sala nunca está vacía mientras quede algo por ganar.
  const proximos = cerca.length ? cerca : visibles.filter(l => !l.ganado).sort((a, b) => ORDEN_RAREZA[a.rareza] - ORDEN_RAREZA[b.rareza] || a.orden - b.orden).slice(0, CERCA);
  const siguiente: Pieza[] = [...objs.filter(o => !o.reclamado).map((o): Pieza => ({ tipo: "objetivo", id: o.clave, o })), ...proximos.map(cuadro), ...objs.filter(o => o.reclamado).map((o): Pieza => ({ tipo: "objetivo", id: o.clave, o }))];
  const cofre = RAREZAS.map(r => ({ tipo: "insignia" as const, id: `insignia-${r}`, rareza: r, hay: ganados.filter(l => l.rareza === r).length, de: todos.filter(l => l.rareza === r).length }));
  return [
    { id: "obra", tipo: "obra", nombre: "Tu obra", cuenta: `${destacados.length} de 3`, hay: destacados.length, de: 3, maestra: false,
      piezas: [...[0, 1, 2].map((i): Pieza => destacados[i] ? cuadro(destacados[i]!) : { tipo: "hueco", id: `hueco-${i + 1}`, n: i + 1 }), { tipo: "titulo", id: "titulo", l: ganados.find(l => l.en_uso) ?? null }] },
    ...(siguiente.length ? [{ id: "siguiente", tipo: "siguiente" as const, nombre: "Lo siguiente", piezas: siguiente, cuenta: listos ? `${listos} por cobrar` : objs.length ? `${cobrados} de ${objs.length}` : `${proximos.length} cerca`, hay: cobrados, de: objs.length, maestra: false }] : []),
    ...sala("coleccion", "logros", "Todos tus logros", de("coleccion")),
    ...sala("camino", "logros", "Tu camino", de("progresion")),
    ...sala("amigos", "logros", "Con tus amigos", de("colectivo")),
    ...[...new Set(deJuego.map(l => l.juego ?? ""))].flatMap(j => sala(`juego-${j}`, "juego", nombreJuego(j), deJuego.filter(l => (l.juego ?? "") === j))),
    ...sala("ocultos", "ocultos", "Ocultos", todos.filter(l => l.categoria === "oculto")),
    { id: "recompensas", tipo: "recompensas", nombre: "Recompensas", piezas: cofre, cuenta: `${ganados.length} ${ganados.length === 1 ? "insignia" : "insignias"}`, hay: ganados.length, de: todos.length, maestra: false },
  ];
}

/** La sala donde cuelga un logro (no «Tu obra» ni «Lo siguiente», que solo lo repiten). */
export const salaDe = (salas: readonly SalaLogros[], clave: string) => salas.findIndex(s => (s.tipo === "logros" || s.tipo === "juego" || s.tipo === "ocultos") && s.piezas.some(p => p.id === clave));

/** Un paso a la izquierda o a la derecha. Al final de una sala sigue la de al lado; en las puntas de la galería, se queda. */
export function caminar(salas: readonly SalaLogros[], sala: number, pieza: number, d: 1 | -1): { sala: number; pieza: number } {
  const n = salas[sala]?.piezas.length ?? 0, j = pieza + d;
  if (j >= 0 && j < n) return { sala, pieza: j };
  const otra = salas[sala + d];
  return otra ? { sala: sala + d, pieza: d > 0 ? 0 : otra.piezas.length - 1 } : { sala, pieza };
}

// ---- Lo que ya viste descubierto: un logro nuevo espera bajo su manta hasta que llegas a él. ----
const llave = (uid: string) => `alv-logros-vistos:${uid || "local"}`;
/** Los ganados que aún no descubres. La primera visita no tapa nada: empieza la cuenta. */
export function porDescubrir(uid: string, ls: readonly FilaLogro[]): string[] {
  const ganados = ls.filter(l => l.ganado).map(l => l.clave);
  try {
    const v = localStorage.getItem(llave(uid));
    if (v === null) { localStorage.setItem(llave(uid), JSON.stringify(ganados)); return []; }
    const vistos = new Set(JSON.parse(v) as string[]); return ganados.filter(c => !vistos.has(c));
  } catch { return []; }
}
export function descubierto(uid: string, clave: string) {
  try { const v = new Set(JSON.parse(localStorage.getItem(llave(uid)) ?? "[]") as string[]); v.add(clave); localStorage.setItem(llave(uid), JSON.stringify([...v])); } catch { /* sin almacenamiento: no se recuerda */ }
}
