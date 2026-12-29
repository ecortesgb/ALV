// Cuarto de Físico (prototipo, zona aparte): los personajes caminan, corren, saltan, golpean, reciben golpe y caen.
// Lógica pura que corre en la TV; los celulares mandan el mando (palanca y botones). La escena 3D solo lee `anim`.
// Unidades de la escena de ALV (una minifigura mide ~2.7). Sin DOM ni 3D: lo prueba minijuegos.test.ts.

export type Anim = "reposo" | "caminar" | "correr" | "saltar" | "caer" | "aterrizar" | "golpe" | "patada" | "herido" | "ko" | "festejo" | "poder" | "poder2" | "saludo" | "derrota" | "especial" | "volar" | "mov" | "agarrar" | "agarrado" | "cubre";
/** Qué hace el poder de cada quien cuando se pelea (Elías, 24 dic): rayo a distancia, supersalto, onda alrededor o supervelocidad. */
export type Rasgo = "rayo" | "jala" | "hielo" | "salto" | "onda" | "trueno" | "portal" | "grito" | FormaPoder;
/** Poderes que lo cambian un rato (Elías, 27 dic 2026: Ant-Man grande o pequeño, Ghost Rider en llamas, Taz girando). Ventaja
 *  pequeña: `vel` cuánto corre, `radio` su cuerpo, `pega` y `recibe` los empujones, `topa` lo que empuja a quien toca. */
export type FormaPoder = "velocidad" | "chico" | "gigante" | "llamas" | "giro";
export const FORMA: Readonly<Record<FormaPoder, { ms: number; vel: number; radio: number; pega: number; recibe: number; topa: number }>> = {
  velocidad: { ms: 2400, vel: 1.7, radio: 1, pega: 1, recibe: 1, topa: 0.8 },
  chico: { ms: 3500, vel: 1.35, radio: 0.55, pega: 1, recibe: 1.1, topa: 0 },
  gigante: { ms: 4500, vel: 0.85, radio: 1.4, pega: 1.2, recibe: 0.65, topa: 0 },
  llamas: { ms: 3500, vel: 1.1, radio: 1, pega: 1, recibe: 1, topa: 0.5 },
  giro: { ms: 2400, vel: 1.5, radio: 1, pega: 1, recibe: 0.8, topa: 0.8 },
};
const esForma = (r: Rasgo): r is FormaPoder => Object.hasOwn(FORMA, r);
/** La forma que trae puesta ahora, o null. */
export const formaDe = (e: EstadoCuarto, c: Cuerpo): FormaPoder | null => (c.velozHasta > e.t ? c.forma : null);
/** Rayos (Elías, 26 dic): mientras sale, mueve a quien apunte (unidades por segundo; negativo lo acerca) y lo frena. */
const HAZ: Partial<Record<Rasgo, { vel: number; freno: number; frenoMs: number }>> = {
  rayo: { vel: 2.4, freno: 0.4, frenoMs: 100 }, jala: { vel: -2.4, freno: 0.4, frenoMs: 100 }, hielo: { vel: 1, freno: 0.3, frenoMs: 1500 },
};
const HAZ_MS = 1050, HAZ_DESDE_MS = 250, HAZ_GIRO = 2.2, HAZ_LARGO = 9;
/** Cubrirse con R1 (Elías, 26 dic): de frente y a los lados solo lo recorren un poco; por la espalda pega igual y el agarre lo
 *  rompe. A cambio camina despacio y no ataca. Sin cubrirse, en las peleas el golpe empuja un poco más que antes. */
const CUBRE = { empuje: 0.28, haz: 0.25, vel: 0.35, abre: 1.9 }, DESCUBIERTO = 1.15;
/** Portal de Strange: cuánto tarda en salir del otro lado y hasta dónde busca rival. */
const PORTAL = { ms: 420, busca: 9 };
/** Hasta dónde se puede fijar a un rival con L1. */
const FIJA_LARGO = 14;
/** Cuánto tarda en cargar otro poder, sobre `recargaMs`: el rayo mueve más y desde lejos, así que espera más. */
const RECARGA: Partial<Record<Rasgo, number>> = { rayo: 1.4, jala: 1.4, hielo: 1.4 };
/** Cómo salta y esquiva (rasgos.ts). Aquí cuentan «vuelo» (cae planeando si nadie lo golpeó) y «silla» (además no camina de
 *  lado: gira, avanza o va en reversa, y en vez de saltar flota). */
export type Estilo = "salto" | "atras" | "vuelo" | "pirueta" | "silla";
const PLANEA: Partial<Record<Estilo, number>> = { vuelo: 3, silla: 2 };
const SILLA = { vel: 0.85, giro: 3.6, salto: 0.8 };
/** Gestos de la rueda del mando (Elías, 27 nov): Saludar, Ganar (festejo), Especial y Perder. */
export type GestoCuarto = "saludo" | "festejo" | "derrota" | "especial";
const GESTO_MS: Record<GestoCuarto, number> = { saludo: 2000, festejo: 2300, derrota: 2300, especial: 2000 };
export type Forma = "caja" | "plataforma";

export interface ConfigCuarto {
  forma: Forma; ancho: number; fondo: number; radio: number;
  caminar: number; correr: number; umbralCorrer: number; giro: number;
  salto: number; gravedad: number;
  /** Arriba y al bajar pesa menos (fracción de la gravedad) y no pasa de cierta velocidad: cae suave (Elías, 24 dic). */
  flota: number; caidaMax: number;
  /** Cuántos saltos seguidos sin tocar piso. */
  saltos: number;
  /** Un botón apretado un poco antes de poder se guarda y sale en cuanto se puede; y se puede saltar justo después de la orilla. */
  guardaMs: number; orillaMs: number;
  radioCuerpo: number;
  golpeMs: number; impactoMs: number; alcance: number; cono: number;
  patadaMs: number; patadaImpactoMs: number; patadaAlcance: number; patadaEmpuje: number; patadaDescansoMs: number;
  heridoMs: number; empuje: number; golpesKo: number; ventanaKoMs: number; koMs: number;
  aterrizarMs: number; reaparecerMs: number;
  /** Vuelo (Iron Man, Thor...): altura al despegar, cuánto sube o baja cada toque, techo y velocidad en el aire. */
  vueloAlto: number; vueloPaso: number; vueloTecho: number; vueloVel: number;
  /** ALVacío: el que cae ya no reaparece (sigue cayendo) y nadie vuela. */
  reaparecer: boolean; sinVuelo: boolean;
  /** Piso falso: dónde hay piso ahora mismo (en lugar del círculo de `radio`; solo en «plataforma»). */
  hayPiso?: (x: number, z: number) => boolean;
  /** Estación de tren: de `borde` hacia el fondo el piso está más abajo (`hondo`). Ahí se cae de pie, y se sale saltando. */
  foso?: { borde: number; hondo: number };
  /** Paredes: nadie pasa de aquí. */
  muros?: { x: number; atras: number; frente: number };
  /** Los gestos se cortan al moverse o al hacer otra cosa. */
  agil: boolean;
  /** Agarrar y arrastrar: cuánto dura, cuántos toques se necesitan para zafarse y qué tan rápido camina quien carga. */
  agarre: boolean; agarreMs: number; tironesZafa: number; cargaVel: number;
  /** Los poderes empujan (si no, son solo la animación). Con tiempo de recarga. */
  combate: boolean; recargaMs: number;
  /** Viento de este momento (rascacielos, avión): mueve a todos, en unidades por segundo. */
  viento: { x: number; z: number };
  /** Piso mojado o con nieve: 0 agarra como siempre; más, tarda más en arrancar y en frenar (segundos). */
  resbala: number;
  /** Ring: media cancha de cuerdas (rebotan a quien llega caminando; un golpe fuerte o un salto las pasa). null: no hay. */
  cuerdas: number | null;
  /** ¿Son del mismo equipo? No se pegan ni se agarran. */
  amigos?: (a: string, b: string) => boolean;
  /** Sin mando nuevo en este tiempo, la palanca vuelve al centro (celular suspendido o sin red; Codex O5). */
  caducaMandoMs: number;
}

export const CONFIG_CUARTO: ConfigCuarto = {
  forma: "caja", ancho: 18, fondo: 11, radio: 7.5,
  caminar: 2.6, correr: 6.2, umbralCorrer: 0.8, giro: 12,
  salto: 8.4, gravedad: 23, flota: 0.6, caidaMax: 9.5, saltos: 1, guardaMs: 170, orillaMs: 110, radioCuerpo: 0.55,
  golpeMs: 430, impactoMs: 110, alcance: 1.55, cono: Math.PI / 3,
  patadaMs: 650, patadaImpactoMs: 390, patadaAlcance: 2.35, patadaEmpuje: 1.55, patadaDescansoMs: 900,
  heridoMs: 620, empuje: 3.2, golpesKo: 3, ventanaKoMs: 6000, koMs: 4300,
  aterrizarMs: 220, reaparecerMs: 1400, caducaMandoMs: 500,
  vueloAlto: 3, vueloPaso: 1.6, vueloTecho: 7, vueloVel: 7.5,
  reaparecer: true, sinVuelo: false,
  agil: false, agarre: false, agarreMs: 2600, tironesZafa: 5, cargaVel: 0.5, combate: false, recargaMs: 5000,
  viento: { x: 0, z: 0 }, resbala: 0, cuerdas: null,
};

export interface Mando { x: number; z: number; saltar?: boolean; golpe?: boolean; patada?: boolean; festejo?: boolean; agarrar?: boolean; agarrarX?: number; agarrarZ?: number; poder?: boolean; poder2?: boolean; gesto?: GestoCuarto;
  /** R1 sostenido: se cubre. */
  cubre?: boolean;
  /** Despega o aterriza (lo manda la TV cuando el botón es el poder de volar del personaje). En el aire A sube y B baja. */
  volar?: boolean;
  /** Un movimiento de sus sets (baile, burla, combo...): la TV sabe cuál y alarga al largo del clip. */
  mov?: boolean }

export interface Cuerpo {
  id: string; x: number; z: number; y: number; vy: number; rot: number;
  anim: Anim; hasta: number; golpeo: boolean; recibidos: number[]; empujeX: number; empujeZ: number;
  radio: number; enPiso: boolean; cayendo: boolean;
  /** Velocidad que trae al caminar sobre piso resbaloso. */
  patina?: { x: number; z: number };
  mando: Mando; animDesde: number; mandoT: number;
  /** En vuelo: sin gravedad, va hacia la altura metaY. */
  vuela: boolean; metaY: number;
  /** Saltos que lleva sin tocar piso, última vez que lo tocó y botones guardados (hasta cuándo valen). */
  saltosHechos: number; pisoT: number; saltaHasta: number; golpeHasta: number; patadaHasta: number; patadaLista: number;
  /** Patadas recibidas en la ventana de K.O.; dos cuentan como un golpe. */
  patadasRecibidas: number[];
  /** A quién trae agarrado y quién lo trae; hasta cuándo; tirones para zafarse; desde cuándo puede agarrar o ser agarrado otra vez. */
  agarra: string | null; de: string | null; agarreHasta: number; tirones: number; agarraDesde: number; libreDesde: number;
  /** Rasgo de su primer y segundo poder, cuándo recarga, poder que está por pegar, supervelocidad y supersalto en curso. */
  rasgos: Rasgo[]; estilo: Estilo; poderListo: number;
  /** Lo que tarda en cargar el poder que usó (para la barra). */
  recarga: number;
  /** Rayo saliendo: hasta cuándo y a quién ya le dio. Y hasta cuándo va frenado por el rayo de otro. */
  haz: { rasgo: Rasgo; desde: number; hasta: number; dio: string[]; llega: number } | null; frenadoHasta: number; freno: number;
  /** Rival fijado con L1: hacia él van los golpes, el rayo y el escudo. */
  fija: string | null;
  pega: { t: number; suave?: boolean; cono?: boolean } | null;
  /** Portal abierto: cuándo sale del otro lado. */ cruza: number;
  /** Hulk: cada golpe que recibe agranda su siguiente aplauso (hasta 4). */ furioso: boolean; furia: number; /** Forma puesta y hasta cuándo; `radio0` es su cuerpo sin forma. */ forma: FormaPoder; velozHasta: number; radio0: number; cae: boolean; topado: Record<string, number>;
}
/** Segundos que dura un salto en el aire (para el largo de la animación). */
export function duraSalto(c: Pick<ConfigCuarto, "salto" | "gravedad" | "flota" | "caidaMax">): number {
  let y = 0, vy = c.salto, t = 0; const s = 1 / 120;
  do { vy = caer(c, vy, s); y += vy * s; t += s; } while (y > 0 && t < 5);
  return t;
}
const caer = (c: Pick<ConfigCuarto, "gravedad" | "flota" | "caidaMax">, vy: number, s: number) =>
  Math.max(-c.caidaMax, vy - c.gravedad * (vy < 2.4 ? c.flota : 1) * s);

export interface EstadoCuarto { cfg: ConfigCuarto; cuerpos: Map<string, Cuerpo>; t: number }

export type EventoCuarto =
  | { tipo: "golpe"; de: string; a: string }
  | { tipo: "ko"; id: string }
  | { tipo: "cae"; id: string }
  | { tipo: "foso"; id: string }
  | { tipo: "salto"; id: string; n?: number }
  | { tipo: "agarra"; de: string; a: string }
  | { tipo: "suelta"; de: string; a: string; modo: "lanza" | "zafa" | "tiempo" | "golpe" }
  | { tipo: "cuerda"; id: string }
  | { tipo: "poder"; id: string; n?: 2; rasgo?: Rasgo }
  | { tipo: "onda"; id: string; r: number }
  | { tipo: "rayado"; de: string; a: string; cubierto?: true }
  | { tipo: "bloquea"; de: string; a: string }
  | { tipo: "despega"; id: string }
  | { tipo: "aterriza"; id: string };

/** Medio ancho con el que choca una figura: una minifigura 0.6, un gigante casi todo lo que mide. */
export const radioDeAncho = (ancho: number) => 0.6 + Math.max(0, Math.min(2.4, ancho - 1.9)) * 0.6;
/** Lo que un cuerpo ancho estira de más el brazo: sin esto, un gigante no alcanzaría a quien tiene pegado. */
const brazo = (c: Cuerpo) => Math.max(0, c.radio - 0.7);

export function crearCuarto(cfg: Partial<ConfigCuarto> = {}): EstadoCuarto {
  return { cfg: { ...CONFIG_CUARTO, ...cfg }, cuerpos: new Map(), t: 0 };
}

/** Entra un personaje (o vuelve a entrar). `escala` = qué tan grande es respecto a una minifigura (Hulk ~1.5); con `ancho`
 *  (el de su figura) el cuerpo que choca mide lo que se ve. */
export function entrar(e: EstadoCuarto, id: string, escala = 1, ancho?: number): Cuerpo {
  const n = e.cuerpos.size, ang = n * 2.399; // ángulo áureo: no caen encimados
  const r = Math.min(3, 1 + n * 0.6);
  const c: Cuerpo = {
    id, x: Math.cos(ang) * r, z: Math.sin(ang) * r * 0.6, y: 0, vy: 0, rot: 0,
    anim: "reposo", hasta: 0, golpeo: false, recibidos: [], empujeX: 0, empujeZ: 0,
    radio: ancho ? radioDeAncho(ancho) : e.cfg.radioCuerpo * Math.max(1, escala * 0.8), enPiso: true, cayendo: false, mando: { x: 0, z: 0 }, animDesde: e.t, mandoT: e.t, vuela: false, metaY: 0,
    saltosHechos: 0, pisoT: e.t, saltaHasta: 0, golpeHasta: 0, patadaHasta: 0, patadaLista: 0, patadasRecibidas: [], agarra: null, de: null, agarreHasta: 0, tirones: 0, agarraDesde: 0, libreDesde: 0,
    rasgos: ["onda"], estilo: "salto", poderListo: 0, recarga: e.cfg.recargaMs, haz: null, frenadoHasta: 0, freno: 1, fija: null, pega: null, cruza: 0, furioso: false, furia: 0, forma: "velocidad", velozHasta: 0, radio0: 0, cae: false, topado: {},
  };
  c.radio0 = c.radio;
  e.cuerpos.set(id, c);
  return c;
}

export function salir(e: EstadoCuarto, id: string) { const c = e.cuerpos.get(id); if (c) soltar(e, c); e.cuerpos.delete(id); }

const fijable = (e: EstadoCuarto, c: Cuerpo, o: Cuerpo | undefined): o is Cuerpo => !!o && o !== c && !o.cayendo && !amigos(e, c, o) && Math.hypot(o.x - c.x, o.z - c.z) < FIJA_LARGO;
/** L1: fija al rival que tiene más enfrente; otra vez, pasa al que sigue alrededor. Con `x, z` (palanca derecha), al que esté
 *  hacia ese lado. Devuelve a quién apunta. */
export function fijar(e: EstadoCuarto, id: string, x?: number, z?: number): string | null {
  const c = e.cuerpos.get(id); if (!c) return null;
  const lista = [...e.cuerpos.values()].filter(o => fijable(e, c, o)).map(o => ({ o, d: Math.hypot(o.x - c.x, o.z - c.z), a: Math.atan2(o.x - c.x, o.z - c.z) }));
  const cerca = (rumbo: number) => [...lista].sort((p, q) => (Math.abs(angulo(p.a - rumbo)) + p.d * 0.06) - (Math.abs(angulo(q.a - rumbo)) + q.d * 0.06))[0];
  const ya = lista.find(k => k.o.id === c.fija), vuelta = (a: number) => (a % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  const k = x !== undefined && z !== undefined && Math.hypot(x, z) > 0.3 ? cerca(Math.atan2(x, z))
    : ya ? [...lista].filter(p => p !== ya).sort((p, q) => vuelta(p.a - ya.a) - vuelta(q.a - ya.a))[0] ?? ya : cerca(c.rot);
  return c.fija = k?.o.id ?? null;
}
/** L1 sostenido: ya no apunta a nadie. */
export function dejarDeFijar(e: EstadoCuarto, id: string) { const c = e.cuerpos.get(id); if (c) c.fija = null; }
/** Su rival fijado, si todavía se puede; si cayó o se alejó, lo suelta. */
function fijado(e: EstadoCuarto, c: Cuerpo): Cuerpo | null {
  const o = c.fija ? e.cuerpos.get(c.fija) : undefined;
  if (fijable(e, c, o)) return o;
  c.fija = null; return null;
}
const mirarA = (c: Cuerpo, o: Cuerpo | null) => { if (o) c.rot = Math.atan2(o.x - c.x, o.z - c.z); };
/** ¿Está cubierto de lo que viene de ese lado? (ux, uz): hacia dónde lo empujaría. */
const cubierto = (c: Cuerpo, ux: number, uz: number) => c.anim === "cubre" && Math.abs(angulo(Math.atan2(-ux, -uz) - c.rot)) < CUBRE.abre;

/** Se acaba el agarre en el que esté (cargando o cargado), sin empujar a nadie. */
function soltar(e: EstadoCuarto, c: Cuerpo) {
  const o = e.cuerpos.get(c.agarra ?? c.de ?? "");
  for (const x of [c, o]) if (x) {
    if (x.de) { x.libreDesde = e.t + 1300; if (x.anim === "agarrado") poner(e, x, "reposo"); }
    if (x.agarra) x.agarraDesde = e.t + 900;
    x.agarra = x.de = null; x.tirones = 0;
  }
}

/** Pone a cada quien de pie en un círculo de radio r (inicio de ronda de ALVacío), mirando al centro. */
export function colocar(e: EstadoCuarto, ids: readonly string[], r: number) {
  ids.forEach((id, i) => {
    const c = e.cuerpos.get(id);
    if (!c) return;
    const a = (i / ids.length) * Math.PI * 2;
    Object.assign(c, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 0, vy: 0, rot: a + Math.PI, enPiso: true, cayendo: false, vuela: false,
      metaY: 0, empujeX: 0, empujeZ: 0, recibidos: [], golpeo: false, mando: { x: 0, z: 0 },
      saltosHechos: 0, saltaHasta: 0, golpeHasta: 0, patadaHasta: 0, patadaLista: 0, patadasRecibidas: [], agarra: null, de: null, tirones: 0, agarraDesde: 0, libreDesde: 0, fija: null, pega: null, cruza: 0, furia: 0, haz: null, frenadoHasta: 0, poderListo: e.t + 4000, velozHasta: 0, cae: false, topado: {} });
    poner(e, c, "reposo");
  });
}

/** Alarga (o acorta) el poder que está haciendo al largo de su clip: la TV lo sabe hasta que baja el GLB de poderes.
 *  Entre 0.4 y 6 s desde que empezó. Si ya no está en un poder, no hace nada. */
export function alargar(e: EstadoCuarto, id: string, ms: number) {
  const c = e.cuerpos.get(id);
  if (!c || (c.anim !== "poder" && c.anim !== "poder2" && c.anim !== "mov") || !Number.isFinite(ms)) return;
  c.hasta = c.animDesde + Math.min(6000, Math.max(400, ms));
}

/** Lo que manda el celular. La palanca se acota a un círculo de radio 1; los botones son «se tocó» (se gastan). */
export function mandar(e: EstadoCuarto, id: string, m: Mando) {
  const c = e.cuerpos.get(id);
  if (!c) return;
  let x = Number.isFinite(m.x) ? m.x : 0, z = Number.isFinite(m.z) ? m.z : 0;
  const l = Math.hypot(x, z);
  if (l > 1) { x /= l; z /= l; }
  const gx = Number.isFinite(m.agarrarX) ? m.agarrarX! : 0, gz = Number.isFinite(m.agarrarZ) ? m.agarrarZ! : 0;
  const gl = Math.hypot(gx, gz);
  const agarrarX = gl > 0.05 ? gx / gl : undefined, agarrarZ = gl > 0.05 ? gz / gl : undefined;
  c.mando = { x, z, cubre: !!m.cubre, saltar: c.mando.saltar || !!m.saltar, golpe: c.mando.golpe || !!m.golpe, patada: c.mando.patada || !!m.patada, festejo: c.mando.festejo || !!m.festejo, agarrar: c.mando.agarrar || !!m.agarrar,
    ...(agarrarX === undefined ? {} : { agarrarX, agarrarZ }), poder: c.mando.poder || !!m.poder, poder2: c.mando.poder2 || !!m.poder2, volar: c.mando.volar || !!m.volar, mov: c.mando.mov || !!m.mov,
    gesto: m.gesto && Object.hasOwn(GESTO_MS, m.gesto) ? m.gesto : c.mando.gesto };
  c.mandoT = e.t;
}

/** Deja de volar: cae con gravedad y aterriza como de un salto. */
function aterrizarVuelo(e: EstadoCuarto, c: Cuerpo, ev: EventoCuarto[]) {
  c.vuela = false; c.metaY = 0; c.vy = 0; poner(e, c, "caer"); ev.push({ tipo: "aterriza", id: c.id });
}

const ocupado = (c: Cuerpo) => c.anim === "golpe" || c.anim === "patada" || c.anim === "herido" || c.anim === "ko" || c.anim === "festejo" || c.anim === "poder" || c.anim === "poder2" || c.anim === "agarrar" || c.anim === "agarrado"
  || c.anim === "saludo" || c.anim === "derrota" || c.anim === "especial" || c.anim === "mov";
/** Animaciones que se cortan solas si la persona hace otra cosa. */
const gesto = (c: Cuerpo) => c.anim === "festejo" || c.anim === "saludo" || c.anim === "derrota" || c.anim === "especial" || c.anim === "mov";
const amigos = (e: EstadoCuarto, a: Cuerpo, b: Cuerpo) => !!e.cfg.amigos?.(a.id, b.id);
/** Un empujón: suelta agarres, lo baja del vuelo, lo deja herido y cuenta para el K.O. */
function empujar(e: EstadoCuarto, de: Cuerpo, o: Cuerpo, ux: number, uz: number, fuerza: number, ev: EventoCuarto[], patada = false) {
  const cfg = e.cfg, suya = formaDe(e, de), mia = formaDe(e, o);
  fuerza *= (suya ? FORMA[suya].pega : 1) * (mia ? FORMA[mia].recibe : 1);
  if (cubierto(o, ux, uz)) { // lo recorre un poco y ya: ni herido ni cuenta para el K.O.
    o.empujeX = ux * cfg.empuje * fuerza * CUBRE.empuje; o.empujeZ = uz * cfg.empuje * fuerza * CUBRE.empuje;
    ev.push({ tipo: "bloquea", de: de.id, a: o.id }); return;
  }
  if (cfg.agil) fuerza *= DESCUBIERTO;
  if (o.agarra) { ev.push({ tipo: "suelta", de: o.id, a: o.agarra, modo: "golpe" }); soltar(e, o); }
  if (o.de) { ev.push({ tipo: "suelta", de: o.de, a: o.id, modo: "golpe" }); soltar(e, o); }
  o.recibidos = o.recibidos.filter(t => e.t - t < cfg.ventanaKoMs);
  o.patadasRecibidas = o.patadasRecibidas.filter(t => e.t - t < cfg.ventanaKoMs);
  if (patada) o.patadasRecibidas.push(e.t); else o.recibidos.push(e.t);
  o.empujeX = ux * cfg.empuje * fuerza; o.empujeZ = uz * cfg.empuje * fuerza;
  o.rot = Math.atan2(-ux, -uz); // voltea hacia quien le pegó
  o.pega = null; o.cruza = 0; o.haz = null; if (o.furioso) o.furia = Math.min(4, o.furia + 1); if (mia !== "chico" && mia !== "gigante") o.velozHasta = 0; // el tamaño no se pierde de un golpe
  ev.push({ tipo: "golpe", de: de.id, a: o.id });
  if (o.vuela) { o.vuela = false; o.metaY = 0; o.vy = 0; } // lo bajan de un golpe
  if (o.recibidos.length + Math.floor(o.patadasRecibidas.length / 2) >= cfg.golpesKo) { poner(e, o, "ko", cfg.koMs); ev.push({ tipo: "ko", id: o.id }); }
  else poner(e, o, "herido", cfg.heridoMs);
}
/** A quién le puede dar un rayo: el primero dentro de `abre` radianes de hacia donde mira (más lo que mide su cuerpo). */
function enLaMira(e: EstadoCuarto, c: Cuerpo, abre: number) {
  return [...e.cuerpos.values()].filter(o => o !== c && !o.cayendo && o.anim !== "ko" && !amigos(e, c, o) && Math.abs(o.y - c.y) < 1.7)
    .map(o => { const d = Math.hypot(o.x - c.x, o.z - c.z); return { o, d, g: Math.abs(angulo(Math.atan2(o.x - c.x, o.z - c.z) - c.rot)) - Math.atan2(o.radio, d) }; })
    .filter(k => k.d < HAZ_LARGO && k.d > 1e-3 && k.g < abre).sort((a, b) => a.d - b.d)[0];
}
/** Un paso del rayo: mueve poco a poco a quien tenga enfrente. No lo tira ni cuenta para el K.O.; puede salirse de lado. */
function pasoHaz(e: EstadoCuarto, c: Cuerpo, s: number, ev: EventoCuarto[]) {
  const h = c.haz!, q = HAZ[h.rasgo]!;
  if ((c.anim !== "poder" && c.anim !== "poder2") || e.t >= h.hasta) { c.haz = null; return; }
  const fuerza = Math.hypot(c.mando.x, c.mando.z), meta = fijado(e, c); // con rival fijado lo sigue solo
  if (meta || fuerza > 0.25) { const d = angulo((meta ? Math.atan2(meta.x - c.x, meta.z - c.z) : Math.atan2(c.mando.x, c.mando.z)) - c.rot); c.rot = angulo(c.rot + Math.sign(d) * Math.min(Math.abs(d), HAZ_GIRO * s)); }
  const k = e.t >= h.desde ? enLaMira(e, c, 0.12) : undefined;
  h.llega = k?.d ?? HAZ_LARGO; // para que el rayo se dibuje hasta ahí
  if (!k) return;
  const { o, d } = k;
  const tapa = cubierto(o, (o.x - c.x) / d, (o.z - c.z) / d), v = q.vel * (tapa ? CUBRE.haz : 1) * (formaDe(e, o) === "gigante" ? FORMA.gigante.recibe : 1);
  if (q.vel > 0 || d > c.radio + o.radio + 0.4) { o.x += (o.x - c.x) / d * v * s; o.z += (o.z - c.z) / d * v * s; }
  if (!tapa) { o.frenadoHasta = e.t + q.frenoMs; o.freno = q.freno; }
  if (h.dio.includes(o.id)) return;
  h.dio.push(o.id); ev.push({ tipo: "rayado", de: c.id, a: o.id, ...(tapa ? { cubierto: true as const } : {}) });
  if (o.agarra || o.de) { ev.push({ tipo: "suelta", de: o.de ?? o.id, a: o.de ? o.id : o.agarra!, modo: "golpe" }); soltar(e, o); }
}
/** Sale del portal: detrás de su rival (o adonde mira) y siempre donde haya piso; si no hay lugar, se queda. */
function cruzar(e: EstadoCuarto, c: Cuerpo, meta: Cuerpo | null) {
  const o = meta ?? [...e.cuerpos.values()].filter(k => fijable(e, c, k) && k.anim !== "ko" && Math.hypot(k.x - c.x, k.z - c.z) < PORTAL.busca)
    .sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0] ?? null;
  const d = o ? c.radio + o.radio + 0.45 : 0;
  const lugares = [...(o ? [Math.PI, 2.2, -2.2, Math.PI / 2, -Math.PI / 2].map(a => ({ x: o.x + Math.sin(o.rot + a) * d, z: o.z + Math.cos(o.rot + a) * d })) : []),
    ...[4.5, 3, 1.5].map(l => ({ x: c.x + Math.sin(c.rot) * l, z: c.z + Math.cos(c.rot) * l }))];
  // Con piso también alrededor: que no salga parado en la orilla.
  const cabe = (p: { x: number; z: number }) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([x, z]) => suelo(e.cfg, p.x + x!, p.z + z!) === 0);
  const p = lugares.find(cabe); if (!p) return;
  c.x = p.x; c.z = p.z; c.y = 0; c.vy = 0; c.enPiso = true; if (o) mirarA(c, o);
}
/** La onda pega a todos los de alrededor (con `cono`, solo a los de enfrente). */
function pegarOnda(e: EstadoCuarto, c: Cuerpo, ev: EventoCuarto[], r = 3.6, fuerza = 1, cono = Math.PI) {
  const cerca = [...e.cuerpos.values()].filter(o => o !== c && !o.cayendo && o.anim !== "ko" && !amigos(e, c, o) && Math.abs(o.y - c.y) < 1.7)
    .map(o => ({ o, dx: o.x - c.x, dz: o.z - c.z, d: Math.hypot(o.x - c.x, o.z - c.z) })).sort((a, b) => a.d - b.d);
  if (cono === Math.PI) ev.push({ tipo: "onda", id: c.id, r });
  cerca.filter(k => k.d < r + k.o.radio && (cono === Math.PI || Math.abs(angulo(Math.atan2(k.dx, k.dz) - c.rot)) < cono)).forEach(({ o, dx, dz, d }) => empujar(e, c, o, d > 1e-3 ? dx / d : Math.sin(c.rot), d > 1e-3 ? dz / d : Math.cos(c.rot), fuerza, ev));
}
const angulo = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function poner(e: EstadoCuarto, c: Cuerpo, a: Anim, ms = 0) {
  if (c.anim !== a) c.animDesde = e.t;
  c.anim = a; c.hasta = ms ? e.t + ms : 0;
}

function dentroDelPiso(cfg: ConfigCuarto, x: number, z: number) {
  if (cfg.forma !== "plataforma") return true;
  return cfg.hayPiso ? cfg.hayPiso(x, z) : Math.hypot(x, z) <= cfg.radio;
}

/** A qué altura está el piso ahí, o null si no hay. */
function suelo(cfg: ConfigCuarto, x: number, z: number): number | null {
  if (dentroDelPiso(cfg, x, z)) return 0;
  return cfg.foso && z < cfg.foso.borde ? -cfg.foso.hondo : null;
}
/** Está abajo, en el foso. */
export const enFoso = (e: EstadoCuarto, c: Cuerpo) => !!e.cfg.foso && !c.cayendo && c.z < e.cfg.foso.borde && c.y < -0.25;
/** Se lo lleva el tren: deja de jugar como quien cayó. */
export function arrollar(e: EstadoCuarto, id: string): EventoCuarto[] {
  const c = e.cuerpos.get(id);
  if (!c || c.cayendo) return [];
  soltar(e, c); c.enPiso = false; c.cayendo = true; c.vy = 0; poner(e, c, "caer");
  return [{ tipo: "cae", id }];
}

/** Avanza dt milisegundos. Devuelve lo que pasó (para sonidos y avisos en la TV). */
export function pasoCuarto(e: EstadoCuarto, dt: number): EventoCuarto[] {
  const cfg = e.cfg, s = dt / 1000, ev: EventoCuarto[] = [];
  e.t += dt;
  for (const c of e.cuerpos.values()) {
    if (e.t - c.mandoT > cfg.caducaMandoMs) { c.mando.x = 0; c.mando.z = 0; c.mando.cubre = false; }
    const m = c.mando;
    c.mando = { x: m.x, z: m.z, cubre: m.cubre }; // los botones se gastan en este paso; el escudo dura mientras lo sostenga
    // Fin de lo que estaba haciendo.
    if (c.hasta && e.t >= c.hasta) {
      if (c.anim === "ko" || c.anim === "herido") {
        c.recibidos = c.anim === "ko" ? [] : c.recibidos;
        if (c.anim === "ko") c.patadasRecibidas = [];
      }
      c.golpeo = false;
      if (c.anim !== "agarrado") poner(e, c, "reposo");
    }
    // Caída por la orilla de la plataforma: cae, y reaparece en el centro.
    if (c.cayendo) {
      c.vy -= cfg.gravedad * s; c.y += c.vy * s;
      if (c.y < -14 && !cfg.reaparecer) { c.y = Math.max(c.y, -60); c.vy = Math.max(c.vy, -40); continue; }
      if (c.y < -14) { c.cayendo = false; c.x = 0; c.z = 0; c.y = 6; c.vy = 0; c.enPiso = false; poner(e, c, "caer"); }
      continue;
    }
    if (c.enPiso) { c.pisoT = e.t; c.saltosHechos = 0; }
    if (m.saltar) c.saltaHasta = e.t + cfg.guardaMs;
    if (m.golpe) c.golpeHasta = e.t + cfg.guardaMs;
    if (m.patada) c.patadaHasta = e.t + cfg.guardaMs;
    // Lo traen agarrado: no se mueve solo; cada botón es un tirón para zafarse. Su lugar lo pone quien lo carga (abajo).
    if (c.de) {
      if (m.saltar || m.golpe || m.patada || m.agarrar || m.poder || m.poder2) c.tirones++;
      c.saltaHasta = c.golpeHasta = c.patadaHasta = 0; c.empujeX = c.empujeZ = 0;
      continue;
    }
    if (cfg.agil && gesto(c) && (Math.hypot(m.x, m.z) > 0.25 || m.saltar || m.golpe || m.agarrar || m.poder || m.poder2 || m.cubre)) poner(e, c, "reposo");
    if (m.cubre && !ocupado(c) && c.enPiso && !c.vuela && !c.agarra) {
      if (c.anim !== "cubre") mirarA(c, fijado(e, c));
      poner(e, c, "cubre"); c.saltaHasta = c.golpeHasta = c.patadaHasta = 0;
      m.golpe = m.patada = m.agarrar = m.poder = m.poder2 = m.saltar = false;
    } else if (c.anim === "cubre") poner(e, c, "reposo");
    const libre = !ocupado(c), meta = c.fija ? fijado(e, c) : null;
    const fuerza = Math.hypot(m.x, m.z);
    // Vuelo: el botón de su poder de volar despega (desde el piso) o aterriza. En el aire: palanca a cualquier lado,
    // A sube y B baja; si baja hasta el piso, aterriza. No golpea ni hace gestos en el aire.
    if (m.volar && c.vuela) aterrizarVuelo(e, c, ev);
    else if (m.volar && libre && c.enPiso && !cfg.sinVuelo) {
      c.vuela = true; c.enPiso = false; c.vy = 0; c.metaY = cfg.vueloAlto; poner(e, c, "volar"); ev.push({ tipo: "despega", id: c.id });
    }
    if (c.vuela) {
      if (m.saltar) c.metaY = Math.min(cfg.vueloTecho, c.metaY + cfg.vueloPaso);
      c.saltaHasta = c.golpeHasta = 0;
      if (m.golpe) { c.metaY -= cfg.vueloPaso; if (c.metaY < 0.5) aterrizarVuelo(e, c, ev); }
    }
    if (c.vuela) {
      c.y += (c.metaY - c.y) * Math.min(1, 4 * s);
      let vx = 0, vz = 0;
      if (fuerza > 0.08) {
        vx = (m.x / fuerza) * cfg.vueloVel * Math.min(1, fuerza); vz = (m.z / fuerza) * cfg.vueloVel * Math.min(1, fuerza);
        const d = angulo(Math.atan2(vx, vz) - c.rot);
        c.rot = angulo(c.rot + d * Math.min(1, cfg.giro * s));
      }
      c.x += vx * s + c.empujeX * s; c.z += vz * s + c.empujeZ * s;
      const freno = Math.exp(-6 * s); c.empujeX *= freno; c.empujeZ *= freno;
      continue;
    }
    // Golpe: arranca el ataque; el impacto se revisa a mitad del clip.
    // También en el aire; con alguien agarrado, lo lanza.
    const carga = c.agarra ? e.cuerpos.get(c.agarra) : undefined;
    const rumboAgarre = Number.isFinite(m.agarrarX) && Number.isFinite(m.agarrarZ) && Math.hypot(m.agarrarX!, m.agarrarZ!) > 0.05
      ? Math.atan2(m.agarrarX!, m.agarrarZ!) : meta && !c.agarra ? Math.atan2(meta.x - c.x, meta.z - c.z) : c.rot;
    if (carga) {
      if ((m.golpe || m.patada || m.agarrar) && (!m.patada || e.t >= c.patadaLista)) {
        const patada = !!m.patada;
        if (m.agarrar) c.rot = rumboAgarre;
        c.golpeHasta = c.patadaHasta = 0; soltar(e, c); ev.push({ tipo: "suelta", de: c.id, a: carga.id, modo: "lanza" });
        poner(e, c, patada ? "patada" : "golpe", patada ? cfg.patadaMs : cfg.golpeMs); c.golpeo = true;
        if (patada) c.patadaLista = e.t + cfg.patadaDescansoMs;
        empujar(e, c, carga, Math.sin(c.rot), Math.cos(c.rot), patada ? cfg.patadaEmpuje : 1.3, ev, patada);
      } else if (e.t >= c.agarreHasta) { soltar(e, c); ev.push({ tipo: "suelta", de: c.id, a: carga.id, modo: "tiempo" }); }
      else if (carga.tirones >= cfg.tironesZafa) {
        soltar(e, c); ev.push({ tipo: "suelta", de: c.id, a: carga.id, modo: "zafa" });
        c.empujeX = -Math.sin(c.rot) * cfg.empuje * 0.45; c.empujeZ = -Math.cos(c.rot) * cfg.empuje * 0.45; poner(e, c, "herido", 420);
      }
    } else if (c.patadaHasta > e.t && !ocupado(c) && e.t >= c.patadaLista) {
      c.patadaHasta = 0; c.patadaLista = e.t + cfg.patadaDescansoMs; poner(e, c, "patada", cfg.patadaMs); c.golpeo = false; mirarA(c, meta);
      if (cfg.agil && fuerza > 0.08 && !meta) { const mira = Math.atan2(m.x, m.z); c.rot = mira; c.empujeX += Math.sin(mira) * 1.1; c.empujeZ += Math.cos(mira) * 1.1; }
    } else if (c.golpeHasta > e.t && !ocupado(c)) {
      c.golpeHasta = 0; poner(e, c, "golpe", cfg.golpeMs); c.golpeo = false; mirarA(c, meta);
      if (cfg.agil && fuerza > 0.08 && !meta) { const mira = Math.atan2(m.x, m.z); c.rot = mira; c.empujeX += Math.sin(mira) * 1.6; c.empujeZ += Math.cos(mira) * 1.6; } // un pasito hacia el golpe
    } else if (m.agarrar && cfg.agarre && libre && e.t >= c.agarraDesde) {
      const o = [...e.cuerpos.values()].filter(k => k !== c && !k.cayendo && k.anim !== "ko" && !k.de && !k.agarra && !k.vuela && e.t >= k.libreDesde && !amigos(e, c, k) && Math.abs(k.y - c.y) < 1.2)
        .map(k => ({ k, d: Math.hypot(k.x - c.x, k.z - c.z) - k.radio - brazo(c), g: Math.abs(angulo(Math.atan2(k.x - c.x, k.z - c.z) - rumboAgarre)) }))
        .filter(k => k.d < cfg.alcance && k.g < 1.25).sort((a, b) => a.d - b.d)[0]?.k;
      if (o) {
        c.rot = Math.atan2(o.x - c.x, o.z - c.z); c.agarra = o.id; c.agarreHasta = e.t + cfg.agarreMs; o.de = c.id; o.tirones = 0; o.pega = null; o.cruza = 0; o.haz = null; o.velozHasta = 0;
        poner(e, o, "agarrado"); ev.push({ tipo: "agarra", de: c.id, a: o.id });
      } else { poner(e, c, "agarrar", 260); c.agarraDesde = e.t + 520; }
    }
    // Gesto de la rueda (o el festejo de antes): se queda quieto mientras lo hace.
    const quiere = m.gesto ?? (m.festejo ? "festejo" : undefined);
    if (quiere && libre && c.enPiso && !c.agarra) poner(e, c, quiere, GESTO_MS[quiere]);
    else if (m.mov && libre && !c.agarra && c.enPiso) poner(e, c, "mov", 2000);
    // Poder (gatillo RT): el movimiento especial del personaje (rayos de Cíclope, pecho de Iron Man...). Solo animación.
    if (cfg.combate) {
      if ((m.poder || m.poder2) && !c.agarra && !ocupado(c) && e.t >= c.poderListo) {
        const n = m.poder ? 0 : 1, rasgo = c.rasgos[n] ?? c.rasgos[0] ?? "onda"; c.recarga = cfg.recargaMs * (RECARGA[rasgo] ?? 1); c.poderListo = e.t + c.recarga;
        ev.push({ tipo: "poder", id: c.id, rasgo, ...(n ? { n: 2 as const } : {}) });
        if (rasgo === "salto") { c.vy = cfg.salto * 1.75; c.enPiso = false; c.cae = true; c.saltosHechos = cfg.saltos; poner(e, c, "saltar"); }
        else if (esForma(rasgo)) { c.forma = rasgo; c.velozHasta = e.t + FORMA[rasgo].ms; c.topado = {}; }
        else if (HAZ[rasgo]) {
          poner(e, c, n ? "poder2" : "poder", HAZ_DESDE_MS + HAZ_MS); c.haz = { rasgo, desde: e.t + HAZ_DESDE_MS, hasta: e.t + HAZ_DESDE_MS + HAZ_MS, dio: [], llega: HAZ_LARGO };
          const k = enLaMira(e, c, 0.6); if (meta) mirarA(c, meta); else if (k) c.rot = Math.atan2(k.o.x - c.x, k.o.z - c.z); // se acomoda hacia quien ya casi apuntaba
        } else if (rasgo === "portal") { poner(e, c, n ? "poder2" : "poder", 760); c.cruza = e.t + PORTAL.ms; }
        else { if (rasgo === "grito") mirarA(c, meta); poner(e, c, n ? "poder2" : "poder", 760); c.pega = { t: e.t + (rasgo === "trueno" ? 450 : 300), suave: rasgo === "trueno", cono: rasgo === "grito" }; }
      }
    } else if (m.poder && libre && c.enPiso) { poner(e, c, "poder", 2000); ev.push({ tipo: "poder", id: c.id }); }
    // Segundo poder (botón X), si el personaje lo trae. La TV alarga los dos al largo real del clip (alargar).
    else if (m.poder2 && libre && c.enPiso) { poner(e, c, "poder2", 2000); ev.push({ tipo: "poder", id: c.id, n: 2 }); }
    if (c.haz) pasoHaz(e, c, s, ev);
    if (c.cruza && e.t >= c.cruza) { c.cruza = 0; if (c.anim === "poder" || c.anim === "poder2") cruzar(e, c, meta); }
    if (c.pega && e.t >= c.pega.t) { // el aplauso de Hulk llega más lejos y empuja menos; enojado, crece
      const { suave: lejos, cono } = c.pega; c.pega = null;
      if (c.anim === "poder" || c.anim === "poder2") { if (cono) pegarOnda(e, c, ev, 5, 0.8, 0.7); else pegarOnda(e, c, ev, lejos ? 4.6 + c.furia * 0.35 : 3.6, lejos ? 0.6 + c.furia * 0.08 : 1); if (lejos) c.furia = 0; } }
    if (c.saltaHasta > e.t && !ocupado(c) && !c.agarra) {
      const primero = c.enPiso || (c.saltosHechos === 0 && c.vy <= 0 && e.t - c.pisoT <= cfg.orillaMs);
      if (primero || c.saltosHechos < cfg.saltos) {
        if (!primero && !c.saltosHechos) c.saltosHechos = 1; // ya venía cayendo: solo le queda el del aire
        if (primero || c.saltosHechos < cfg.saltos) {
          c.saltaHasta = 0; c.saltosHechos++; c.vy = cfg.salto * (primero ? 1 : 0.88) * (c.estilo === "silla" ? SILLA.salto : 1); c.enPiso = false;
          c.animDesde = e.t; poner(e, c, "saltar"); ev.push({ tipo: "salto", id: c.id, ...(primero ? {} : { n: c.saltosHechos }) });
        }
      }
    }
    // Moverse (también en el aire; no mientras está herido o tirado; al golpear, a medias).
    let vx = 0, vz = 0;
    const pegando = cfg.agil && c.anim === "golpe", con = formaDe(e, c), forma = con && FORMA[con];
    c.radio = c.radio0 * (forma?.radio ?? 1);
    if ((!ocupado(c) || pegando) && fuerza > 0.08) {
      const v = (c.anim === "cubre" ? CUBRE.vel : 1) * (c.frenadoHasta > e.t ? c.freno : 1) * (pegando ? 0.45 : c.agarra ? cfg.cargaVel : forma?.vel ?? 1) * (fuerza >= cfg.umbralCorrer ? cfg.correr : cfg.caminar * Math.min(1, fuerza / cfg.umbralCorrer + 0.35));
      const d = angulo(Math.atan2(m.x, m.z) - c.rot);
      if (c.estilo === "silla") { // hacia atrás va en reversa; a los lados primero gira
        const atras = Math.abs(d) > 2.3, falta = atras ? angulo(d + Math.PI) : d;
        c.rot = angulo(c.rot + Math.sign(falta) * Math.min(Math.abs(falta), SILLA.giro * s));
        const va = v * SILLA.vel * Math.max(0, Math.cos(falta)) * (atras ? -1 : 1); vx = Math.sin(c.rot) * va; vz = Math.cos(c.rot) * va;
      } else {
        vx = (m.x / fuerza) * v; vz = (m.z / fuerza) * v;
        if (c.anim !== "cubre" || !meta) c.rot = angulo(c.rot + d * Math.min(1, (c.agarra ? cfg.giro * 0.4 : cfg.giro) * s));
      }
      if (c.enPiso && !pegando && c.anim !== "cubre") poner(e, c, fuerza >= cfg.umbralCorrer && !c.agarra ? "correr" : "caminar");
    } else if (meta && c.enPiso && c.anim === "reposo") c.rot = angulo(c.rot + angulo(Math.atan2(meta.x - c.x, meta.z - c.z) - c.rot) * Math.min(1, cfg.giro * s));
    else if (c.enPiso && (c.anim === "caminar" || c.anim === "correr")) poner(e, c, "reposo");
    // Piso resbaloso: la velocidad no cambia de golpe. En el aire conserva la que traía.
    if (cfg.resbala > 0) {
      const p = (c.patina ??= { x: 0, z: 0 }), k = c.enPiso ? 1 - Math.exp(-s / cfg.resbala) : 1;
      p.x += (vx - p.x) * k; p.z += (vz - p.z) * k; vx = p.x; vz = p.z;
    }
    // Empuje de un golpe recibido (se apaga solo).
    vx += c.empujeX; vz += c.empujeZ;
    const freno = Math.exp(-6 * s); c.empujeX *= freno; c.empujeZ *= freno;
    vx += cfg.viento.x; vz += cfg.viento.z;
    const abajo = enFoso(e, c);
    c.x += vx * s; c.z += vz * s;
    if (abajo && c.y < -0.25) c.z = Math.min(c.z, cfg.foso!.borde - 0.03); // la pared del andén
    // Supervelocidad, giro y llamas: a quien topa, lo empuja (una vez cada medio segundo).
    if (forma?.topa) for (const o of e.cuerpos.values()) {
      if (o === c || o.cayendo || o.anim === "ko" || amigos(e, c, o) || Math.abs(o.y - c.y) > 1.4 || e.t < (c.topado[o.id] ?? 0)) continue;
      const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz);
      if (d < c.radio + o.radio + 0.25 && fuerza > 0.3) { c.topado[o.id] = e.t + 600; empujar(e, c, o, d > 1e-3 ? dx / d : 1, d > 1e-3 ? dz / d : 0, forma.topa, ev); }
    }
    // Cuerdas del ring: rebota quien llega caminando. Un golpe fuerte o un salto las pasa.
    if (cfg.cuerdas !== null && c.y < 0.9) {
      const L = cfg.cuerdas - c.radio * 0.5, golpe = Math.hypot(c.empujeX, c.empujeZ);
      for (const eje of ["x", "z"] as const) if (Math.abs(c[eje]) > L && Math.abs(c[eje]) < L + 0.7 && golpe < cfg.empuje * 0.55) {
        const lado = Math.sign(c[eje]), va = eje === "x" ? vx : vz; c[eje] = lado * L;
        if (va * lado > cfg.caminar * 1.2) { if (eje === "x") c.empujeX = -lado * 5; else c.empujeZ = -lado * 5; ev.push({ tipo: "cuerda", id: c.id }); }
      }
    }
    if (meta && c.anim === "cubre") mirarA(c, meta);
    // Vertical.
    if (!c.enPiso) {
      c.vy = caer(cfg, c.vy, s); if (PLANEA[c.estilo] && !c.cae && !ocupado(c)) c.vy = Math.max(c.vy, -PLANEA[c.estilo]!);
      c.y += c.vy * s;
      if (c.vy < 0 && c.anim === "saltar" && c.y < 1.2) poner(e, c, "caer");
      const piso = suelo(cfg, c.x, c.z);
      if (c.y <= (piso ?? 0)) {
        if (piso !== null) {
          c.y = piso; c.vy = 0; c.enPiso = true;
          if (!ocupado(c)) poner(e, c, "aterrizar", cfg.aterrizarMs);
          if (c.cae) { c.cae = false; pegarOnda(e, c, ev, 2.6, 0.8); } // el supersalto cae con fuerza
        } else { c.cayendo = true; poner(e, c, "caer"); ev.push({ tipo: "cae", id: c.id }); } // saltó hacia fuera (Codex O6)
      }
    }
    // Orilla de la plataforma (las paredes de la caja se resuelven al final, después de separar cuerpos).
    if (cfg.foso && c.enPiso && c.y > -0.01 && suelo(cfg, c.x, c.z) === -cfg.foso.hondo) {
      c.enPiso = false; c.vy = 0; if (c.anim !== "herido") poner(e, c, "caer"); ev.push({ tipo: "foso", id: c.id });
    } else if (cfg.forma === "plataforma" && c.enPiso && suelo(cfg, c.x, c.z) === null) {
      c.enPiso = false; c.cayendo = true; c.vy = 0; poner(e, c, "caer"); ev.push({ tipo: "cae", id: c.id });
    }
  }
  // Agarrados: van enfrente de quien los carga. Si ahí ya no hay piso, se caen.
  for (const c of e.cuerpos.values()) {
    const o = c.agarra ? e.cuerpos.get(c.agarra) : undefined;
    if (!o) continue;
    if (c.cayendo) { soltar(e, c); continue; }
    const d = c.radio + o.radio + 0.12;
    o.x = c.x + Math.sin(c.rot) * d; o.z = c.z + Math.cos(c.rot) * d; o.y = c.y; o.vy = 0; o.rot = angulo(c.rot + Math.PI); o.enPiso = c.enPiso;
    if (cfg.foso && c.y > -0.25 && suelo(cfg, o.x, o.z) === -cfg.foso.hondo) {
      soltar(e, c); o.enPiso = false; poner(e, o, "caer"); ev.push({ tipo: "foso", id: o.id });
    } else if (cfg.forma === "plataforma" && suelo(cfg, o.x, o.z) === null) {
      soltar(e, c); o.enPiso = false; o.cayendo = true; poner(e, o, "caer"); ev.push({ tipo: "cae", id: o.id });
    }
  }
  // Impactos de los golpes (Codex O8): primero se juntan todos desde la misma foto del cuarto y después se aplican
  // juntos; así dos golpes simultáneos pegan los dos, sin importar quién entró primero.
  const impactos: { c: Cuerpo; o: Cuerpo; ux: number; uz: number; patada: boolean }[] = [];
  for (const c of e.cuerpos.values()) {
    const patada = c.anim === "patada";
    if ((c.anim !== "golpe" && !patada) || c.golpeo || e.t - c.animDesde < (patada ? cfg.patadaImpactoMs : cfg.impactoMs)) continue;
    c.golpeo = true;
    for (const o of e.cuerpos.values()) {
      if (o === c || o.anim === "ko" || o.cayendo || amigos(e, c, o)) continue;
      const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz);
      if (d > (patada ? cfg.patadaAlcance : cfg.alcance) + brazo(c) + o.radio || Math.abs(o.y - c.y) > 1.5) continue;
      if (Math.abs(angulo(Math.atan2(dx, dz) - c.rot)) > cfg.cono) continue;
      impactos.push({ c, o, ux: d > 1e-3 ? dx / d : Math.sin(c.rot), uz: d > 1e-3 ? dz / d : Math.cos(c.rot), patada });
    }
  }
  for (const { c, o, ux, uz, patada } of impactos) {
    if (o.anim === "ko") continue; // ya lo tumbó otro golpe de esta misma foto
    empujar(e, c, o, ux, uz, patada ? cfg.patadaEmpuje : 1, ev, patada);
  }
  // Que no se encimen: chocan. El más ancho se mueve menos; dos vueltas, para cuando hay bola.
  const lista = [...e.cuerpos.values()].filter(c => !c.cayendo);
  for (let vuelta = 0; vuelta < 2; vuelta++) for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
    const a = lista[i]!, b = lista[j]!;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = a.radio + b.radio;
    if (d >= min || Math.abs(a.y - b.y) > 1.5 || a.agarra === b.id || b.agarra === a.id) continue;
    const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0, k = min - d, ka = (k * b.radio) / min, kb = (k * a.radio) / min;
    a.x -= ux * ka; a.z -= uz * ka; b.x += ux * kb; b.z += uz * kb;
  }
  if (cfg.muros) for (const c of e.cuerpos.values()) if (!c.cayendo) {
    const m = cfg.muros, lado = m.x - c.radio;
    c.x = Math.max(-lado, Math.min(lado, c.x)); c.z = Math.max(m.atras + c.radio, Math.min(m.frente - c.radio, c.z));
    if (enFoso(e, c)) c.z = Math.min(c.z, cfg.foso!.borde - 0.03);
  }
  // Paredes de la caja al final: separar cuerpos ya no puede sacar a nadie del cuarto (Codex O6).
  if (cfg.forma === "caja") for (const c of e.cuerpos.values()) {
    const ax = cfg.ancho / 2 - c.radio, az = cfg.fondo / 2 - c.radio;
    c.x = Math.max(-ax, Math.min(ax, c.x)); c.z = Math.max(-az, Math.min(az, c.z));
  }
  return ev;
}
