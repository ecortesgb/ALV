// Digno, antes Martillazo (Elías, 24 dic 2026): solo el digno levanta el martillo. Sale un botón y un aro se cierra; hay que presionar
// ESE botón cuando el aro llega. Todos ven el mismo y juegan a la vez. Cada acierto levanta el martillo; equivocarse no.
// Reglas puras: la TV decide los botones y juzga las horas ya traducidas a su reloj.
import { azarCon, CONFIG_BALA } from "./bala";

/** Botones del control: a = ✕, b = ○, x = □, y = △. */
export const BOTONES_MARTILLO = ["a", "b", "x", "y"] as const;
export type BotonMartillo = (typeof BOTONES_MARTILLO)[number];
export interface RondaMartillazo {
  nombre: string;
  /** Pasos, ms entre uno y otro, cuántos botones distintos salen y cuántos pasos son trampa (no se tocan). */
  pasos: number; cadaMs: number; botones: 2 | 4; trampas: number;
}
export interface ConfigMartillazo {
  rondas: readonly RondaMartillazo[];
  /** Ms antes del primer paso de cada ronda. */ entradaMs: number;
  pausaMs: number; esperaJuicioMs: number;
  /** Fracción de `cadaMs` que el botón se ve antes de su momento, y la que se acepta después. */ antes: number; despues: number;
  /** Tocar tan pronto tras aparecer es un toque atrasado del paso anterior: no cuenta. */ sordoMs: number;
  /** Hasta aquí es perfecto (10 puntos); desde aquí baja hasta 2 en `limiteMs`. */ perfectoMs: number; limiteMs: number;
  /** De 0 a 100, desde qué altura sale de la piedra. */ digno: number;
  /** Con menos que esto ni quien gana lo levanta (dejar pasar las trampas sin tocar nada ya suma algo). */ minimo: number;
}
export const CONFIG_MARTILLAZO: ConfigMartillazo = {
  rondas: [
    { nombre: "Agárralo", pasos: 5, cadaMs: 1700, botones: 2, trampas: 0 },
    { nombre: "Levántalo", pasos: 6, cadaMs: 1350, botones: 4, trampas: 0 },
    { nombre: "Tormenta", pasos: 8, cadaMs: 1100, botones: 4, trampas: 2 },
  ],
  entradaMs: 2000, pausaMs: 2200, esperaJuicioMs: CONFIG_BALA.esperaJuicioMs,
  antes: 0.7, despues: 0.3, sordoMs: 130, perfectoMs: 80, limiteMs: 320, digno: 60, minimo: 25,
};
export interface PasoMartillazo { boton: BotonMartillo; trampa: boolean; hora: number }
export interface Lugar { id: string; lugar: number; puntos: number }
export type Calidad = "perfecto" | "bien" | "justo" | "aguanta" | "mal" | "pronto" | "nada" | "trampa";
export const ACIERTO: ReadonlySet<Calidad> = new Set(["perfecto", "bien", "justo", "aguanta"]);
export type Evento =
  | { tipo: "ronda"; ronda: number }
  | { tipo: "juicio"; ronda: number; paso: number; id: string; calidad: Calidad; gana: number; puntos: number }
  | { tipo: "finRonda"; ronda: number }
  | { tipo: "fin"; ranking: Lugar[]; dignos: string[] };
export interface EstadoMartillazo {
  cfg: ConfigMartillazo; jugadores: { id: string }[]; azar: () => number;
  fase: "espera" | "ronda" | "pausa" | "fin"; ronda: number; finFase: number;
  pasos: PasoMartillazo[]; cerrados: number; suma: Map<string, number>;
  /** Quién ya respondió cada paso de esta ronda. */ respondio: Set<string>[];
}
export function crearPartida(jugadores: { id: string }[], cfg: Partial<ConfigMartillazo> = {},
  semilla: number | (() => number) = Date.now()): EstadoMartillazo {
  return {
    cfg: { ...CONFIG_MARTILLAZO, ...cfg }, jugadores: jugadores.map(j => ({ id: j.id })),
    azar: typeof semilla === "function" ? semilla : azarCon(semilla),
    fase: "espera", ronda: 0, finFase: 0, pasos: [], cerrados: 0, respondio: [], suma: new Map(jugadores.map(j => [j.id, 0])),
  };
}
const uno = (azar: () => number, n: number) => Math.min(n - 1, Math.floor(azar() * n));
/** Botones de una ronda: nunca el mismo tres veces seguidas; las trampas no abren la ronda ni van juntas. */
export function sortearPasos(r: RondaMartillazo, azar: () => number): Omit<PasoMartillazo, "hora">[] {
  const quedan = [...BOTONES_MARTILLO], usa: BotonMartillo[] = [];
  while (usa.length < r.botones) usa.push(quedan.splice(uno(azar, quedan.length), 1)[0]!);
  const pasos: Omit<PasoMartillazo, "hora">[] = [];
  for (let i = 0; i < r.pasos; i++) {
    const a = pasos[i - 1]?.boton, repetido = a !== undefined && a === pasos[i - 2]?.boton;
    const puede = repetido ? usa.filter(b => b !== a) : usa;
    pasos.push({ boton: puede[uno(azar, puede.length)]!, trampa: false });
  }
  for (let k = 0; k < r.trampas; k++) {
    const libres = pasos.map((_, i) => i).filter(i => i > 0 && !pasos[i]!.trampa && !pasos[i - 1]!.trampa && !pasos[i + 1]?.trampa);
    if (libres.length) pasos[libres[uno(azar, libres.length)]!]!.trampa = true;
  }
  return pasos;
}
const datos = (e: EstadoMartillazo) => e.cfg.rondas[e.ronda - 1]!;
function abrirRonda(e: EstadoMartillazo, ahora: number): Evento {
  e.ronda++; e.fase = "ronda"; e.cerrados = 0;
  const r = datos(e);
  e.pasos = sortearPasos(r, e.azar).map((p, i) => ({ ...p, hora: ahora + e.cfg.entradaMs + i * r.cadaMs }));
  e.respondio = e.pasos.map(() => new Set<string>());
  return { tipo: "ronda", ronda: e.ronda };
}
export function empezar(e: EstadoMartillazo, ahora: number): Evento[] {
  return e.fase === "espera" ? [abrirRonda(e, ahora)] : [];
}
const aparece = (e: EstadoMartillazo, p: PasoMartillazo) => p.hora - datos(e).cadaMs * e.cfg.antes;
const cierra = (e: EstadoMartillazo, p: PasoMartillazo) => p.hora + datos(e).cadaMs * e.cfg.despues;
/** El paso que toca a esa hora. k: 0 al aparecer, 1 en su momento. null = no hay ninguno. */
export function pasoEn(e: EstadoMartillazo, t: number): (PasoMartillazo & { i: number; k: number }) | null {
  if (e.fase !== "ronda") return null;
  const i = e.pasos.findIndex(p => t >= aparece(e, p) && t < cierra(e, p));
  if (i < 0) return null;
  const p = e.pasos[i]!;
  return { ...p, i, k: (t - aparece(e, p)) / (datos(e).cadaMs * e.cfg.antes) };
}
/** Altura del martillo de cada quien, de 0 a 100: lo que lleva de todo lo que se puede ganar en la partida. */
export function altura(e: EstadoMartillazo, id: string): number {
  const total = e.cfg.rondas.reduce((s, r) => s + r.pasos * 10, 0);
  return Math.round(((e.suma.get(id) ?? 0) / total) * 100);
}
export function ranking(e: EstadoMartillazo): Lugar[] {
  const filas = e.jugadores.map(j => ({ id: j.id, puntos: altura(e, j.id) })).sort((a, b) => b.puntos - a.puntos);
  return filas.map(f => ({ ...f, lugar: 1 + filas.filter(o => o.puntos > f.puntos).length }));
}
function juzgar(e: EstadoMartillazo, i: number, id: string, calidad: Calidad, gana: number): Evento {
  e.respondio[i]!.add(id); e.suma.set(id, e.suma.get(id)! + gana);
  return { tipo: "juicio", ronda: e.ronda, paso: i, id, calidad, gana, puntos: altura(e, id) };
}
export function avanzar(e: EstadoMartillazo, ahora: number): Evento[] {
  if (e.fase === "pausa" && ahora >= e.finFase) return [abrirRonda(e, ahora)];
  if (e.fase !== "ronda") return [];
  const ev: Evento[] = [];
  // Un paso se cierra un poco después: un toque hecho a tiempo puede venir en camino desde el celular.
  while (e.cerrados < e.pasos.length && ahora >= cierra(e, e.pasos[e.cerrados]!) + e.cfg.esperaJuicioMs) {
    const i = e.cerrados++, p = e.pasos[i]!;
    for (const j of e.jugadores) if (!e.respondio[i]!.has(j.id)) ev.push(juzgar(e, i, j.id, p.trampa ? "aguanta" : "nada", p.trampa ? 10 : 0));
  }
  if (e.cerrados < e.pasos.length) return ev;
  ev.push({ tipo: "finRonda", ronda: e.ronda });
  if (e.ronda < e.cfg.rondas.length) { e.fase = "pausa"; e.finFase = ahora + e.cfg.pausaMs; return ev; }
  e.fase = "fin";
  const lista = ranking(e);
  ev.push({ tipo: "fin", ranking: lista, dignos: lista.filter(l => l.lugar === 1 && l.puntos >= e.cfg.minimo).map(l => l.id) });
  return ev;
}
/** Un botón apretado. Vale el primero de cada paso; decide su hora, no cuándo llegó el mensaje. */
export function tocar(e: EstadoMartillazo, id: string, boton: string, horaTv: number, llegada = horaTv): Evento[] {
  if (!Number.isFinite(horaTv) || !Number.isFinite(llegada)) return [];
  const ev = avanzar(e, llegada), p = pasoEn(e, horaTv);
  if (!p || !e.suma.has(id) || p.i < e.cerrados || e.respondio[p.i]!.has(id) || !(BOTONES_MARTILLO as readonly string[]).includes(boton)) return ev;
  if (horaTv < aparece(e, p) + e.cfg.sordoMs) return ev;
  if (p.trampa) return [...ev, juzgar(e, p.i, id, "trampa", 0)];
  if (boton !== p.boton) return [...ev, juzgar(e, p.i, id, "mal", 0)];
  const d = Math.abs(horaTv - p.hora), { perfectoMs: pe, limiteMs: li } = e.cfg;
  if (d > li) return [...ev, juzgar(e, p.i, id, "pronto", 0)];
  const gana = d <= pe ? 10 : Math.round(9 - (7 * (d - pe)) / (li - pe));
  return [...ev, juzgar(e, p.i, id, d <= pe ? "perfecto" : gana >= 6 ? "bien" : "justo", gana)];
}
