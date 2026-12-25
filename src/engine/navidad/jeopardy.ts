// Jeopardy navideño (Navidad en familia, 22 dic 2026). Tablero de 5 categorías × 100–500. Lo lleva el anfitrión: toca la
// casilla que pide quien tiene el turno, la familia contesta en voz alta y él marca quién acertó (+valor y elige la
// siguiente), quién falló (los demás pueden robar; si fallan todos, nadie) o «Nadie» (sin puntos; el turno pasa al
// siguiente). Sin puntos negativos: hay niños.
// Puro. El estado es público: las respuestas NO viven aquí (el adaptador las pone donde toca).
import type { Azar } from "../azar";

export const VALORES = [100, 200, 300, 400, 500] as const;
export type ValorJeopardy = (typeof VALORES)[number];

export interface PreguntaJeopardy { id: string; categoria: string; valor: ValorJeopardy; pregunta: string; respuesta: string }
export interface CasillaJ { id: string; categoria: string; valor: ValorJeopardy; pregunta: string; usada: boolean; acerto?: string | null }
export type EtapaJeopardy =
  | { e: "elegir" }
  /** `fallaron`: quienes ya contestaron mal esta pregunta; los demás pueden robar. */
  | { e: "pregunta"; casilla: number; fallaron?: string[] }
  /** Ya se contestó: `respuesta` la pone el adaptador para la TV. */
  | { e: "visto"; casilla: number; acerto: string | null; respuesta?: string }
  | { e: "final" };
export interface EstadoJeopardy {
  juego: "jeopardy";
  categorias: string[];
  casillas: CasillaJ[];
  participantes: { id: string; nombre: string }[];
  puntos: Record<string, number>;
  /** Índice en `participantes` de quien elige. */
  turno: number;
  etapa: EtapaJeopardy;
}
export type ControlJeopardy = "elegir" | "acerto" | "fallo" | "nadie" | "seguir";

/** Las navideñas. El resto son de cultura general, para que niños y adultos tengan de dónde escoger (Elías, 24 dic). */
export const CATEGORIAS_NAVIDAD: readonly string[] = ["Villancicos", "Películas navideñas", "Tradiciones mexicanas", "Comida de Navidad", "Navidad en el mundo"];
/** Dos navideñas y tres generales al azar; si faltan de un lado, se completa con el otro. */
function elegirCategorias(todas: string[], azar: Azar): string[] {
  const nav = azar.mezclar(todas.filter(c => CATEGORIAS_NAVIDAD.includes(c))), gen = azar.mezclar(todas.filter(c => !CATEGORIAS_NAVIDAD.includes(c)));
  const van = [...nav.slice(0, 2), ...gen.slice(0, 3)];
  return azar.mezclar([...van, ...[...nav, ...gen].filter(c => !van.includes(c))].slice(0, 5));
}

/** Arma el tablero: 5 categorías del paquete y, en cada casilla, una de sus preguntas al azar. */
export function crearJeopardy(participantes: { id: string; nombre: string }[], preguntas: PreguntaJeopardy[], azar: Azar): EstadoJeopardy {
  const categorias = elegirCategorias([...new Set(preguntas.map(p => p.categoria))], azar);
  const casillas: CasillaJ[] = [];
  for (const categoria of categorias) for (const valor of VALORES) {
    const opciones = preguntas.filter(p => p.categoria === categoria && p.valor === valor);
    if (!opciones.length) continue;
    const p = azar.elegir(opciones);
    casillas.push({ id: p.id, categoria, valor, pregunta: p.pregunta, usada: false });
  }
  return { juego: "jeopardy", categorias, casillas, participantes, puntos: Object.fromEntries(participantes.map(x => [x.id, 0])), turno: 0, etapa: { e: "elegir" } };
}

export const respuestaDe = (preguntas: PreguntaJeopardy[], casillaId: string) => preguntas.find(p => p.id === casillaId)?.respuesta ?? "";

/** Aplica lo que decidió el anfitrión. Si no vale en este momento, devuelve el mismo objeto. */
export function controlJeopardy(t: EstadoJeopardy, que: ControlJeopardy, datos: Record<string, unknown>): EstadoJeopardy {
  const et = t.etapa;
  if (que === "elegir") {
    const i = datos.casilla;
    if (et.e !== "elegir" || typeof i !== "number" || !Number.isInteger(i) || !t.casillas[i] || t.casillas[i]!.usada) return t;
    return { ...t, etapa: { e: "pregunta", casilla: i } };
  }
  if (que === "fallo") {
    if (et.e !== "pregunta") return t;
    const quien = datos.quien, ya = et.fallaron ?? [];
    if (typeof quien !== "string" || ya.includes(quien) || !t.participantes.some(p => p.id === quien)) return t;
    const fallaron = [...ya, quien];
    return fallaron.length >= t.participantes.length ? controlJeopardy(t, "nadie", {}) : { ...t, etapa: { ...et, fallaron } };
  }
  if (que === "acerto" || que === "nadie") {
    if (et.e !== "pregunta") return t;
    const quien = que === "acerto" && typeof datos.quien === "string" ? datos.quien : null;
    const idx = quien === null ? -1 : t.participantes.findIndex(p => p.id === quien);
    if (que === "acerto" && (idx < 0 || et.fallaron?.includes(quien!))) return t;
    const cas = t.casillas[et.casilla]!;
    const casillas = t.casillas.map((c, i) => (i === et.casilla ? { ...c, usada: true, acerto: quien } : c));
    const puntos = quien ? { ...t.puntos, [quien]: (t.puntos[quien] ?? 0) + cas.valor } : t.puntos;
    const turno = quien ? idx : (t.turno + 1) % t.participantes.length;
    return { ...t, casillas, puntos, turno, etapa: { e: "visto", casilla: et.casilla, acerto: quien } };
  }
  if (que === "seguir") {
    if (et.e !== "visto") return t;
    return { ...t, etapa: t.casillas.every(c => c.usada) ? { e: "final" } : { e: "elegir" } };
  }
  return t;
}

/** Lugares por puntos; los empates comparten lugar. */
export function lugaresJeopardy(t: EstadoJeopardy): { id: string; lugar: number }[] {
  const orden = [...t.participantes].sort((a, b) => (t.puntos[b.id] ?? 0) - (t.puntos[a.id] ?? 0));
  let lugar = 0, previo: number | null = null;
  return orden.map((p, i) => { const v = t.puntos[p.id] ?? 0; if (v !== previo) { lugar = i + 1; previo = v; } return { id: p.id, lugar }; });
}

/** Termina antes: lo que haya. */
export const terminarJeopardy = (t: EstadoJeopardy): EstadoJeopardy => ({ ...t, etapa: { e: "final" } });
