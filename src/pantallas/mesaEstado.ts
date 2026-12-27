// Estado de cada jugador en la ronda de la mesa, sacado solo de la vista pública: lo usan las caras de la mesa
// (celular y TV) y la fila de personajes 3D de la TV (Personajes vivos, 22 dic 2026).
import { crearAzar } from "../engine/azar";
import type { OficioDon } from "../app/figura3d";
import type { SeleccionVR } from "../engine/partida";
import type { Publico } from "../juegos/general/texto";

export type EstadoFicha = "festeja" | "lamenta" | "turno" | "listo" | "pensando" | "fuera" | "";
export type Reacciones = Record<string, { tipo: "festeja" | "lamenta"; delta: number }>;

/** Puntos y quiénes debían contestar al empezar cada ronda (clave: jugadores, juego y ronda). */
const ANTES = new Map<string, { puntos: Record<string, number>; esperados: string[] }>();

/** Quiénes tienen el turno ahora (verdad o reto: quien pregunta y quien responde; turnos: el del turno). */
export function turnoDe(v: Publico): string[] {
  if (v.fase !== "contestando") return [];
  if (v.verdadReto) return [v.verdadReto.responde, v.verdadReto.pregunta];
  return v.turnoDe ? [v.turnoDe] : [];
}

/** Reacciones al revelar: puntos de cuando empezó la ronda contra los de después. Se guardan fuera de los componentes
 *  (por partida y ronda) para que sobrevivan si la mesa se vuelve a montar (en Local, al pasar el teléfono). */
export function reaccionesRonda(v: Publico): Reacciones {
  const ids = v.jugadores.map(j => j.id);
  const clave = `${ids.join(",")}|${v.juegoId}|${v.ronda}`;
  if (v.fase === "contestando") {
    const a = ANTES.get(clave);
    if (!a) { ANTES.set(clave, { puntos: { ...v.puntos }, esperados: [...v.esperados] }); if (ANTES.size > 40) ANTES.delete(ANTES.keys().next().value!); }
    else for (const e of v.esperados) if (!a.esperados.includes(e)) a.esperados.push(e);
  }
  const a = v.fase === "revelada" ? ANTES.get(clave) : undefined;
  const reac: Reacciones = {};
  if (a) for (const id of ids) {
    const delta = (v.puntos[id] ?? 0) - (a.puntos[id] ?? 0);
    if (delta > 0) reac[id] = { tipo: "festeja", delta };
    // Se lamenta quien podía sumar y no sumó (en Verdad o reto, solo quien respondió: quien pregunta no juega puntos).
    else if (v.verdadReto ? id === v.verdadReto.responde : a.esperados.includes(id)) reac[id] = { tipo: "lamenta", delta };
  }
  return reac;
}

/** Estado de un jugador: fuera > reacción > turno > ya contestó > pensando. */
export function estadoDe(v: Publico, id: string, reac: Reacciones): EstadoFicha {
  const r = reac[id];
  return (v.impostor?.eliminados ?? []).includes(id) ? "fuera"
    : r ? r.tipo
    : turnoDe(v).includes(id) ? "turno"
    : v.fase === "contestando" && v.contestaron.includes(id) ? "listo"
    : v.fase === "contestando" && v.esperados.length > 1 && v.esperados.includes(id) ? "pensando" : "";
}

/** Lo que ve la cámara de la TV: todos sentados, la herramienta girando, los elegidos de cerca o ellos junto a la pregunta. */
export type PasoRonda = "todos" | "gira" | "foco" | "pregunta";
export interface Turno { herramienta: string; a: string; de?: string; tiro?: Pick<SeleccionVR, "dados" | "cartas"> }
export const GIRA_MS = 4300, FOCO_MS = 2200;

/** A quién le toca en la ronda, quién le pregunta y qué lo eligió. null: juegan todos. */
export function enTurno(v: Publico): Turno | null {
  const s = v.seleccion as (Partial<SeleccionVR> & { pregunta?: string }) | undefined;
  if (v.verdadReto) return { herramienta: s?.herramienta ?? "orden", a: v.verdadReto.responde, de: v.verdadReto.pregunta, tiro: { dados: s?.dados, cartas: s?.cartas } };
  if (!v.turnoDe) return null;
  if (v.sorteo) return { herramienta: v.sorteo.herramienta, a: v.turnoDe, tiro: { dados: v.sorteo.dados, cartas: v.sorteo.cartas } };
  if (v.motor === "botella" || v.motor === "ruleta") return { herramienta: "ruleta", a: v.turnoDe, de: s?.pregunta };
  return { herramienta: "orden", a: v.turnoDe };
}

export interface MomentoMesa { id: string; cual: "saludar" | "victoria" | "derrota"; n: number }

/** Gestos de la fila 3D: saluda al contestar y festeja o se lamenta al revelar. El número sale de la ronda, así que la
 *  misma vista da siempre lo mismo (al recargar la TV no se repiten como nuevos). */
export function momentosMesa(v: Publico, reac: Reacciones): MomentoMesa[] {
  if (v.fase === "contestando") return v.contestaron.map((id, i) => ({ id, cual: "saludar" as const, n: v.ronda * 1000 + i }));
  if (v.fase !== "revelada") return [];
  return Object.entries(reac).map(([id, r]) => ({ id, cual: r.tipo === "festeja" ? "victoria" as const : "derrota" as const, n: v.ronda * 1000 + 999 }));
}

/** Orden de la fila de la TV: los de cada grupo juntos (grupos por id, como en la mesa) con el rango de sus columnas. */
export function ordenFila(v: Publico): { ids: string[]; grupos: { titulo: string; puntos: number; desde: number; hasta: number }[] } {
  if (!v.grupos?.length) return { ids: v.jugadores.map(j => j.id), grupos: [] };
  const ids: string[] = [];
  const grupos = [...v.grupos].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })).map(g => {
    const desde = ids.length;
    ids.push(...g.jugadores);
    return { titulo: g.nombre, puntos: g.puntos, desde, hasta: ids.length - 1 };
  });
  return { ids, grupos };
}

/** En qué anda Don ALVur: sirve copas en los de confesiones y tragos, conduce los de preguntas y en lo demás pone la música. */
export function oficioDon(v: Pick<Publico, "juegoId" | "motor">): OficioDon {
  if (["verdad-reto", "yo-nunca", "mas-probable", "que-prefieres", "ruleta", "dados-hot"].includes(v.juegoId)) return "mesero";
  return v.motor === "trivia" || ["conoces", "verdadera", "mejor-respuesta", "para-el-reloj", "termina-frase"].includes(v.juegoId) ? "conductor" : "dj";
}
export const ID_DON = "don-alvur";
/** Don ALVur ya está dentro de la escena: DonEnVivo le pasa sus gestos y no dibuja otro. */
let enEscenaDon = { esta: false, gesto: null as { cual: "saludar" | "victoria"; n: number } | null }; const oyenDon = new Set<() => void>();
export const donMesa = { leer: () => enEscenaDon, poner: (d: Partial<typeof enEscenaDon>) => { enEscenaDon = { ...enEscenaDon, ...d }; oyenDon.forEach(f => f()); }, oir: (f: () => void) => { oyenDon.add(f); return () => { oyenDon.delete(f); }; } };

/** Cambiar de asientos en la pantalla (L1). 0: el orden de siempre. Solo es visual. */
let vuelta = 0; const oyen = new Set<() => void>();
export const asientos = { leer: () => vuelta, mover: () => { vuelta++; oyen.forEach(f => f()); }, oir: (f: () => void) => { oyen.add(f); return () => { oyen.delete(f); }; } };
/** Revuelve a la gente según la vuelta: la misma vuelta da siempre el mismo orden. */
export function revolver(ids: string[], n: number): string[] {
  if (!n) return ids;
  return crearAzar(n * 7919).mezclar([...ids]);
}

/** Cuánto encoger lo del centro de la TV para que quepa sobre la fila (1 = tal cual). Nunca baja de `minimo`. */
export function escalaAjuste(disponible: number, natural: number, minimo = 0.6): number {
  if (!(disponible > 0) || !(natural > 0) || natural <= disponible) return 1;
  return Math.max(minimo, disponible / natural);
}
