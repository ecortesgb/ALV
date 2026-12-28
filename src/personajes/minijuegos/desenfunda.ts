// «¡Desenfunda!»: esperar el ¡YA! sin caer en los amagos y luego disparar cuando la mira pase por el blanco: cuenta la
// puntería y, entre los que atinan, la rapidez (Elías, 27 dic 2026: era pura suerte y agilidad). Reglas puras, con la TV como autoridad y horas en su reloj.
// El plan de amagos y la hora del YA son privados: nunca forman parte de «ronda».
import { azarCon, CONFIG_BALA } from "./bala";

export interface ConfigDesenfunda {
  rondasMax: number; pausaMs: number; yaMinMs: number; yaMaxMs: number;
  amagoMinMs: number; amagoMaxMs: number; margenMs: number;
  esperaJuicioMs: number; sinToqueMs: number;
}
export const CONFIG_DESENFUNDA: ConfigDesenfunda = {
  rondasMax: 7, pausaMs: 2600, yaMinMs: 1500, yaMaxMs: 4000,
  amagoMinMs: 700, amagoMaxMs: 1400, margenMs: CONFIG_BALA.margenMs,
  esperaJuicioMs: CONFIG_BALA.esperaJuicioMs, sinToqueMs: 4500,
};
/** Medio ancho de centro, cerca y orilla, en la escala de la mira (de −1 a 1). */
export const ZONAS = [0.13, 0.32, 0.55] as const;
export interface Lugar { id: string; lugar: number; puntos: number }
export interface Tiro { id: string; zona: 0 | 1 | 2 | 3; ms: number; puntos: number }
export type Evento =
  | { tipo: "ronda"; ronda: number }
  | { tipo: "amago"; ronda: number; texto: string }
  | { tipo: "ya"; ronda: number; t: number }
  | { tipo: "adelantado"; ronda: number; id: string }
  | { tipo: "gana"; ronda: number; ids: string[]; tiros: Tiro[] }
  | { tipo: "sinGanador"; ronda: number; tiros: Tiro[] }
  | { tipo: "fin"; ranking: Lugar[] };
export interface EstadoDesenfunda {
  cfg: ConfigDesenfunda; jugadores: { id: string }[]; azar: () => number;
  fase: "espera" | "ronda" | "pausa" | "fin"; ronda: number;
  inicioRonda: number; ya: number; dioYa: boolean; finFase: number;
  amagos: { t: number; texto: string }[];
  toques: Map<string, number>; adelantados: Set<string>; puntos: Map<string, number>;
  juicio: number | null;
  /** La mira de esta ronda: cuánto tarda en ir y volver, dónde está el blanco, cuánto se mueve y su tamaño. */
  tiro: { lado: 1 | -1; periodo: number; centro: number; vaiven: number; tam: number };
}
export function crearPartida(jugadores: { id: string }[], cfg: Partial<ConfigDesenfunda> = {},
  semilla: number | (() => number) = Date.now()): EstadoDesenfunda {
  return {
    cfg: { ...CONFIG_DESENFUNDA, ...cfg }, jugadores: jugadores.map(j => ({ id: j.id })),
    azar: typeof semilla === "function" ? semilla : azarCon(semilla),
    fase: "espera", ronda: 0, inicioRonda: 0, ya: 0, dioYa: false, finFase: 0,
    amagos: [], toques: new Map(), adelantados: new Set(),
    puntos: new Map(jugadores.map(j => [j.id, 0])), juicio: null, tiro: { lado: 1, periodo: 2700, centro: 0, vaiven: 0, tam: 1 },
  };
}
const textos = ["¡Ya…!", "¡Yaaa…ck!", "¡Ya… casi!"];
function abrirRonda(e: EstadoDesenfunda, ahora: number): Evento {
  const c = e.cfg;
  e.ronda++; e.fase = "ronda"; e.inicioRonda = ahora;
  e.ya = ahora + c.yaMinMs + e.azar() * (c.yaMaxMs - c.yaMinMs);
  e.dioYa = false; e.juicio = null; e.toques.clear(); e.adelantados.clear();
  // Las dos primeras son tranquilas; desde la 3 el blanco no está al centro y desde la 5 se mueve.
  const n = e.ronda, u = c.rondasMax > 1 ? (n - 1) / (c.rondasMax - 1) : 0;
  e.tiro = { lado: e.azar() < 0.5 ? 1 : -1, periodo: 2700 - 1100 * u, centro: n < 3 ? 0 : (e.azar() * 2 - 1) * 0.42, vaiven: n < 5 ? 0 : 0.28, tam: 1 - 0.25 * u };
  e.amagos = [];
  // Solo caben los amagos que respetan el intervalo mínimo antes del YA.
  const max = Math.min(3, Math.max(1, Math.floor((e.ya - ahora - 1) / c.amagoMinMs)));
  const cuantos = 1 + Math.floor(e.azar() * max);
  let t = ahora;
  for (let i = 0; i < cuantos; i++) {
    const tope = Math.min(c.amagoMaxMs, e.ya - t - 1 - (cuantos - i - 1) * c.amagoMinMs);
    t += c.amagoMinMs + e.azar() * (tope - c.amagoMinMs);
    e.amagos.push({ t, texto: textos[i]! });
  }
  return { tipo: "ronda", ronda: e.ronda };
}
export function empezar(e: EstadoDesenfunda, ahora: number): Evento[] {
  return e.fase === "espera" ? [abrirRonda(e, ahora)] : [];
}
export function ranking(e: EstadoDesenfunda): Lugar[] {
  const filas = e.jugadores.map(j => ({ id: j.id, puntos: e.puntos.get(j.id) ?? 0 }));
  filas.sort((a, b) => b.puntos - a.puntos);
  return filas.map(f => ({ ...f, lugar: 1 + filas.filter(o => o.puntos > f.puntos).length }));
}
/** Dónde va la mira en la hora t: de −1 a 1, sale de una orilla con el ¡YA!. La TV la dibuja y juzga con la misma cuenta. */
export function mira(e: EstadoDesenfunda, t: number): number {
  return -e.tiro.lado * Math.cos((2 * Math.PI * Math.max(0, t - e.ya)) / e.tiro.periodo);
}
export function blanco(e: EstadoDesenfunda, t: number): number {
  return e.tiro.centro + e.tiro.vaiven * Math.sin((2 * Math.PI * Math.max(0, t - e.ya)) / (e.tiro.periodo * 1.7));
}
/** 3 en el centro, 2 cerca, 1 en la orilla, 0 fuera. */
export function zona(e: EstadoDesenfunda, t: number): 0 | 1 | 2 | 3 {
  const error = Math.abs(mira(e, t) - blanco(e, t)), k = ZONAS.findIndex(z => error <= z * e.tiro.tam);
  return k < 0 ? 0 : (3 - k) as 1 | 2 | 3;
}
/** Los momentos (ms desde el ¡YA!) en que la mira pasa por el centro del blanco. */
export function cruces(e: EstadoDesenfunda): number[] {
  const r: number[] = [], d = (ms: number) => mira(e, e.ya + ms) - blanco(e, e.ya + ms);
  for (let ms = 10; ms <= e.cfg.sinToqueMs; ms += 10) if (d(ms - 10) * d(ms) <= 0) r.push(ms - 5);
  return r;
}
function cerrarRonda(e: EstadoDesenfunda, ahora: number): Evento[] {
  const doble = e.ronda >= e.cfg.rondasMax ? 2 : 1;
  const tiros: Tiro[] = [...e.toques].filter(([id]) => !e.adelantados.has(id))
    .map(([id, s]) => ({ id, zona: zona(e, s), ms: Math.max(0, s - e.ya), puntos: 0 }));
  const aciertos = tiros.filter(t => t.zona), rapido = Math.min(...aciertos.map(t => t.ms));
  // El punto de rapidez solo cuenta contra alguien: con un solo acierto no hay a quién ganarle.
  tiros.forEach(t => { t.puntos = t.zona ? (t.zona + (aciertos.length > 1 && t.ms === rapido ? 1 : 0)) * doble : 0; });
  tiros.forEach(t => e.puntos.set(t.id, (e.puntos.get(t.id) ?? 0) + t.puntos));
  const mejor = Math.max(0, ...tiros.map(t => t.puntos)), ids = mejor ? tiros.filter(t => t.puntos === mejor).map(t => t.id) : [];
  const ev: Evento[] = [ids.length ? { tipo: "gana", ronda: e.ronda, ids, tiros } : { tipo: "sinGanador", ronda: e.ronda, tiros }];
  if (e.ronda >= e.cfg.rondasMax) {
    e.fase = "fin"; ev.push({ tipo: "fin", ranking: ranking(e) });
  } else { e.fase = "pausa"; e.finFase = ahora + e.cfg.pausaMs; }
  return ev;
}
/** Ya dispararon todos los que podían: se cierra sin esperar el límite, con un respiro para lo que venga en la red. */
function siTodos(e: EstadoDesenfunda, ahora: number) {
  if (e.dioYa && e.juicio === null && e.jugadores.every(j => e.toques.has(j.id))) e.juicio = ahora + e.cfg.esperaJuicioMs;
}
/** Avanza con el reloj de la TV. El YA se fecha cuando la TV lo emite, incluso si se atrasó su temporizador. */
export function avanzar(e: EstadoDesenfunda, ahora: number): Evento[] {
  if (e.fase === "pausa" && ahora >= e.finFase) return [abrirRonda(e, ahora)];
  if (e.fase !== "ronda") return [];
  const ev: Evento[] = [];
  while (e.amagos.length && e.amagos[0]!.t <= ahora && ahora < e.ya) {
    ev.push({ tipo: "amago", ronda: e.ronda, texto: e.amagos.shift()!.texto });
  }
  if (!e.dioYa && ahora >= e.ya) {
    e.ya = ahora; e.dioYa = true; e.amagos = [];
    // Un toque en el margen anterior al YA solo compite cuando se mostró el letrero.
    for (const [id, s] of e.toques) if (!e.adelantados.has(id) && s < e.ya - e.cfg.margenMs) {
      e.adelantados.add(id); ev.push({ tipo: "adelantado", ronda: e.ronda, id });
    }
    siTodos(e, ahora);
    ev.push({ tipo: "ya", ronda: e.ronda, t: ahora });
  }
  // El toque del último instante alcanza a llegar por la red: el límite también lleva su espera.
  if (e.dioYa && ahora >= (e.juicio ?? e.ya + e.cfg.sinToqueMs + e.cfg.esperaJuicioMs)) ev.push(...cerrarRonda(e, ahora));
  return ev;
}
/** Un solo toque por ronda; s decide dónde estaba la mira (no cuándo llegó por la red). */
export function tocar(e: EstadoDesenfunda, id: string, s: number, llegada = s): Evento[] {
  if (!Number.isFinite(s) || !Number.isFinite(llegada)) return [];
  const ev = avanzar(e, llegada);
  if (e.fase !== "ronda" || !e.puntos.has(id) || e.toques.has(id) || s < e.inicioRonda ||
    (e.dioYa && s > e.ya + e.cfg.sinToqueMs)) return ev;
  e.toques.set(id, s);
  if (s < e.ya - e.cfg.margenMs) {
    e.adelantados.add(id); ev.push({ tipo: "adelantado", ronda: e.ronda, id });
  }
  siTodos(e, llegada);
  return ev;
}
