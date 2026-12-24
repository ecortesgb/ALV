// Cámara de los minijuegos (Elías, 24 dic 2026): entrada al empezar, acercamiento a quien cae o gana y sacudida en los
// golpes. Cada juego sigue poniendo su encuadre; esto lo mueve encima, solo al dibujar. Nada de aquí toca las reglas ni
// los tiempos con que la TV juzga. Matemática pura: quien tiene la cámara de verdad es tv-comun.js.
export type V3 = readonly [number, number, number];
export interface Pose { pos: V3; mira: V3 }
/** giro: ladeo en radianes. k: cuánto manda el acercamiento (0 a 1), para esconder las placas de los demás. */
export interface PoseFinal extends Pose { giro: number; k: number }
export interface OpcionesToma {
  /** Fracción de la distancia normal a la que se queda (0.4 = más cerca). */
  cerca?: number;
  /** Segundos que tarda en llegar, que se queda (Infinity = hasta soltar) y que tarda en volver. */
  entra?: number; dura?: number; sale?: number;
  /** Cuánto rodea al jugador (radianes). */
  rodeo?: number;
}
interface Toma { foco: V3; foco0: V3; k0: number; cerca0: number; cerca: number; rodeo: number; t0: number; entra: number; hasta: number; sale: number }
export interface Director { quieto: boolean; t: number; trauma: number; entrada: { t0: number; dura: number } | null; toma: Toma | null }

const frena = (x: number) => 1 - (1 - x) ** 3;
const suave = (x: number) => x * x * (3 - 2 * x);
const tope = (x: number) => Math.max(0, Math.min(1, x));
const mezcla = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** quieto: la persona pidió menos movimiento en su aparato. */
export const crearDirector = (quieto = false): Director => ({ quieto, t: 0, trauma: 0, entrada: null, toma: null });
/** Barrido de presentación, durante la cuenta 3-2-1. */
export function entrar(d: Director, dura = 2.6) { if (!d.quieto) { d.entrada = { t0: d.t, dura }; d.toma = null; } }
/** Sacudida: 0.2 un tropiezo, 0.6 un golpe fuerte. Varias seguidas se suman con tope. */
export function golpear(d: Director, fuerza: number) { if (!d.quieto) d.trauma = Math.min(0.85, d.trauma + fuerza); }

function pesoToma(t: number, x: Toma): number {
  if (t < x.hasta) return x.k0 + (1 - x.k0) * frena(tope((t - x.t0) / x.entra));
  const alSoltar = x.k0 + (1 - x.k0) * frena(tope((x.hasta - x.t0) / x.entra));
  return alSoltar * (1 - suave(tope((t - x.hasta) / x.sale)));
}
/** Cuánto lleva del cambio de un jugador a otro (arranca despacio: si no, da un brinco). */
const avance = (t: number, x: Toma) => suave(tope((t - x.t0) / x.entra));

export function acercar(d: Director, foco: V3, op: OpcionesToma = {}) {
  if (d.quieto) return;
  const { cerca = 0.45, entra = 0.35, dura = 0.8, sale = 0.45, rodeo = 0 } = op;
  const x = d.toma, u = x ? avance(d.t, x) : 1;
  d.toma = {
    foco, cerca, rodeo, entra, sale, t0: d.t, hasta: d.t + entra + dura,
    foco0: x ? mezcla(x.foco0, x.foco, u) : foco, k0: x ? pesoToma(d.t, x) : 0, cerca0: x ? x.cerca0 + (x.cerca - x.cerca0) * u : cerca,
  };
}
export function soltar(d: Director) { if (d.toma && d.toma.hasta > d.t) d.toma.hasta = d.t; }

/** Dónde va la cámara en este cuadro, a partir del encuadre del juego. dt en segundos (0 en pausa). */
export function pose(d: Director, base: Pose, dt: number): PoseFinal {
  if (d.quieto) return { ...base, giro: 0, k: 0 };
  d.t += dt;
  d.trauma = Math.max(0, d.trauma - dt * 1.3);
  let mira = base.mira, k = 0, escala = 1;
  // Un vaivén apenas visible: la escena respira aunque nadie se mueva.
  let rodeo = Math.sin(d.t * 0.45) * 0.014;
  if (d.toma) {
    const x = d.toma; k = pesoToma(d.t, x);
    if (d.t >= x.hasta && k <= 0) d.toma = null;
    else {
      const u = avance(d.t, x);
      mira = mezcla(base.mira, mezcla(x.foco0, x.foco, u), k);
      escala = 1 - (1 - (x.cerca0 + (x.cerca - x.cerca0) * u)) * k;
      rodeo += x.rodeo * k;
    }
  }
  let sube = 0;
  if (d.entrada) {
    const falta = 1 - suave(tope((d.t - d.entrada.t0) / d.entrada.dura));
    if (falta <= 0) d.entrada = null;
    escala *= 1 + 0.35 * falta; rodeo -= 0.6 * falta; sube = 0.16 * falta;
  }
  const o: V3 = [base.pos[0] - base.mira[0], base.pos[1] - base.mira[1], base.pos[2] - base.mira[2]];
  const lejos = Math.hypot(...o), c = Math.cos(rodeo), s = Math.sin(rodeo);
  let pos: V3 = [mira[0] + (o[0] * c + o[2] * s) * escala, mira[1] + o[1] * escala + sube * lejos, mira[2] + (o[2] * c - o[0] * s) * escala];
  let giro = 0;
  if (d.trauma > 0) {
    const f = d.trauma * d.trauma, a = lejos * escala * 0.035 * f, n = (v: number, fase: number) => (Math.sin(d.t * v + fase) + Math.sin(d.t * v * 1.7 + fase * 2)) / 2;
    const dx = a * n(47, 1), dy = a * n(53, 4);
    pos = [pos[0] + dx, pos[1] + dy, pos[2]]; mira = [mira[0] + dx * 0.6, mira[1] + dy * 0.6, mira[2]];
    giro = 0.05 * f * n(41, 2);
  }
  return { pos, mira, giro, k };
}

/** Qué tan cerca ponerse para que un personaje de esa talla llene media pantalla. Nunca aleja. */
export function cercaPara(alto: number, fov: number, aspecto: number, distancia: number): number {
  const d = (alto * 2.1) / (2 * Math.tan((fov * Math.PI) / 360) * Math.min(1, aspecto * 1.25));
  return Math.max(0.2, Math.min(1, d / Math.max(0.1, distancia)));
}

/** Se acerca a la meta sin brincos, igual a 30 que a 60 cuadros por segundo. */
export const seguir = (a: number, meta: number, dt: number, rapidez: number) => meta + (a - meta) * Math.exp(-rapidez * dt);

export interface Caja { x: number; y: number; w: number; h: number }
/** Placas con nombre encimadas: la de más abajo se queda y las demás suben. x centro, y borde de abajo. → y nuevas. */
export function separarPlacas(cajas: readonly Caja[], aire = 3): number[] {
  const y = cajas.map(c => c.y), puestas: number[] = [];
  cajas.map((_, i) => i).sort((a, b) => cajas[b]!.y - cajas[a]!.y || a - b).forEach(i => {
    const c = cajas[i]!;
    for (let vuelta = 0; vuelta < cajas.length; vuelta++) {
      const choca = puestas.find(p => { const o = cajas[p]!; return Math.abs(o.x - c.x) < (o.w + c.w) / 2 && y[i]! > y[p]! - o.h - aire && y[i]! - c.h < y[p]! + aire; });
      if (choca === undefined) break;
      y[i] = y[choca]! - cajas[choca]!.h - aire;
    }
    puestas.push(i);
  });
  return y;
}
