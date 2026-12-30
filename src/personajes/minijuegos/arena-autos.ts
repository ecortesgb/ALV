// Autos de la Arena: manejo, subir, bajar, robar, daño, explosión, tránsito y lo que hace el CPU. Reglas puras.
import { aventar, herir, RADIO, suelo, type Arena, type Cuerpo, type Entrada, type Jugador, type V3 } from "./arena";
import { cajasEn, CAJAS, MAPA, MEDIO, romper, type Caja } from "./arena-mapa";
import { CAMINOS } from "./arena-mapa-valle";
import { golpeaObjetos } from "./arena-rompe";

/** `tope` y `acel` en m/s; `tapa`: hasta dónde es carrocería (lo de arriba deja ver y pegar a quien va). */
export const AUTOS = [
  { id: "auto", largo: 4.6, ancho: 2.4, tapa: 1.35, lugares: 4, tope: 19, acel: 11, vida: 220 },
  { id: "camioneta", largo: 5.2, ancho: 2.5, tapa: 1.55, lugares: 4, tope: 17, acel: 10, vida: 300 },
  { id: "camion", largo: 6.6, ancho: 2.7, tapa: 2, lugares: 2, tope: 14, acel: 7.5, vida: 420 },
] as const;
/** Dónde van los pies de cada lugar (x: + es la izquierda; z: + es el frente). El 0 maneja. */
export const ASIENTOS: readonly (readonly (readonly [number, number, number])[])[] = [
  [[0.48, 0.25, 0], [-0.48, 0.25, 0], [0.48, 0.25, -1.05], [-0.48, 0.25, -1.05]],
  [[0.5, 0.45, 0.55], [-0.5, 0.45, 0.55], [0.5, 0.45, -0.6], [-0.5, 0.45, -0.6]],
  [[0.55, 0.9, 1.9], [-0.55, 0.9, 1.9]],
];
export const AUTO = { alcance: 1.7, robaHasta: 6, asalta: 2, chocaDesde: 6, aviso: 3000, radio: 7, explota: 70, adentro: 85, atropella: 3, civil: 5.5, estaciones: 5 } as const;

export interface Auto extends V3 {
  id: number; tipo: number; color: number; yaw: number; vx: number; vz: number; vy: number; giro: number; vida: number;
  /** Quién va en cada lugar (id de jugador). */ lugares: (string | null)[];
  /** Lo maneja un transeúnte, que va del nodo `de` al nodo `a`. */ civil: boolean; de: number; a: number;
  /** Hora en que explota (0: no arde). */ arde: number; /** Estación (0: apagada) y desde cuándo suena. */ estacion: number; desde: number;
  /** Quién le pegó al último: suya es la explosión. */ autor: string | null; golpes: Record<string, number>; parado: number; chocaHasta: number;
}
export type SucesoAuto = { k: "auto"; h: "sube" | "baja" | "roba" | "choque" | "arde" | "explota"; j: string; a: [number, number, number]; n?: number };

export const nuevoAuto = (id: number, tipo: number, color: number, x: number, z: number, yaw: number, y = 0): Auto => ({ id, tipo, color, x, y, z, yaw, vx: 0, vz: 0, vy: 0, giro: 0, vida: AUTOS[tipo]!.vida, lugares: Array(AUTOS[tipo]!.lugares).fill(null), civil: false, de: 0, a: 0, arde: 0, estacion: 0, desde: 0, autor: null, golpes: {}, parado: 0, chocaHasta: 0 });
export const velAuto = (a: Auto) => a.vx * Math.sin(a.yaw) + a.vz * Math.cos(a.yaw);
/** Un punto del auto (x a la izquierda, z al frente) puesto en el mundo. */
export const enAuto = (a: Pick<Auto, "x" | "y" | "z" | "yaw">, x: number, y: number, z: number): V3 => ({ x: a.x + Math.cos(a.yaw) * x + Math.sin(a.yaw) * z, y: a.y + y, z: a.z - Math.sin(a.yaw) * x + Math.cos(a.yaw) * z });
/** Lo mismo al revés: dónde queda un punto del mundo visto desde el auto. */
const desdeAuto = (a: Auto, x: number, z: number): [number, number] => { const dx = x - a.x, dz = z - a.z; return [Math.cos(a.yaw) * dx - Math.sin(a.yaw) * dz, Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz]; };
const redondo = (v: number) => Math.round(v * 100) / 100;
const punto = (p: V3): [number, number, number] => [redondo(p.x), redondo(p.y), redondo(p.z)];
const vuelta = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const limita = (v: number, t = 1) => Math.max(-t, Math.min(t, v));

/** Tres círculos a lo largo: así gira sin meterse en las esquinas. */
const circulos = (a: Auto) => { const t = AUTOS[a.tipo]!, r = t.ancho / 2, l = t.largo / 2 - r; return { r, l: [l, 0, -l] }; };
const estorba = (b: Caja, y: number) => b.y + b.h > y + 0.7 && b.y < y + 2;

/** Mueve el auto un paso. `gas` y `volante` de -1 a 1 (volante + a la derecha). Regresa la velocidad del golpe contra algo (0 si no pegó). */
export function manejar(a: Auto, gas: number, volante: number, freno: boolean, dt: number): number {
  const t = AUTOS[a.tipo]!, s = Math.sin(a.yaw), k = Math.cos(a.yaw);
  let v = a.vx * s + a.vz * k, lado = a.vx * -k + a.vz * s; // derecha: (-cos, sin)
  const contra = gas * v < -0.5;
  v += gas * (contra ? 26 : gas < 0 ? t.acel * 0.7 : t.acel) * dt;
  v -= v * (gas ? 0.35 : 1.1) * dt; if (freno) v -= Math.sign(v) * Math.min(Math.abs(v), 9 * dt);
  if (a.arde) v -= v * 0.8 * dt;
  v = Math.max(-7, Math.min(t.tope, v));
  lado *= Math.exp(-(freno ? 1.4 : 9) * dt); // el freno de mano quita agarre: derrapa
  a.giro += (limita(volante) - a.giro) * Math.min(1, dt * 9);
  a.yaw -= a.giro * limita(v / 6) * (freno ? 2.6 : 2) * (1 - 0.35 * Math.min(1, Math.abs(v) / t.tope)) * dt;
  const s1 = Math.sin(a.yaw), k1 = Math.cos(a.yaw);
  a.vx = s1 * v - k1 * lado; a.vz = k1 * v + s1 * lado;
  a.x += a.vx * dt; a.z += a.vz * dt;
  const golpe = chocaMapa(a);
  const piso = suelo(a.x, a.z, a.y);
  if (piso >= a.y - 0.6) { a.y = piso; a.vy = 0; } else { a.vy -= 25 * dt; a.y = Math.max(piso, a.y + a.vy * dt); }
  return golpe;
}
/** Saca el auto de las cajas. Pegar de punta lo voltea un poco: así resbala en vez de quedarse atorado. */
export function chocaMapa(a: Auto): number {
  const { r, l } = circulos(a), M = MEDIO - r; let golpe = 0;
  for (const z of l) {
    const c = enAuto(a, 0, 0, z); let x = c.x, w = c.z;
    for (const b of cajasEn(c.x, c.z)) {
      if (!estorba(b, a.y)) continue;
      const mw = b.w / 2, md = b.d / 2, dx = x - b.x, dz = w - b.z;
      if (Math.abs(dx) >= mw + r || Math.abs(dz) >= md + r) continue;
      if (Math.abs(dx) < mw && Math.abs(dz) < md) { if (mw - Math.abs(dx) < md - Math.abs(dz)) x = b.x + Math.sign(dx || 1) * (mw + r); else w = b.z + Math.sign(dz || 1) * (md + r); continue; }
      const px = limita(dx, mw), pz = limita(dz, md), d = Math.hypot(dx - px, dz - pz);
      if (d < r && d > 0) { x = b.x + px + ((dx - px) / d) * r; w = b.z + pz + ((dz - pz) / d) * r; }
    }
    x = limita(x, M); w = limita(w, M);
    const ex = x - c.x, ez = w - c.z, e = Math.hypot(ex, ez);
    if (e < 1e-6) continue;
    a.x += ex; a.z += ez;
    if (z) a.yaw += limita((ex * Math.cos(a.yaw) - ez * Math.sin(a.yaw)) / z, 0.05);
    const vn = (a.vx * ex + a.vz * ez) / e;
    if (vn < 0) { golpe = Math.max(golpe, -vn); a.vx -= (ex / e) * vn * 1.15; a.vz -= (ez / e) * vn * 1.15; }
  }
  return golpe;
}

/** ¿A qué distancia del auto está el punto? (0 si está encima de su huella). */
export function lejosDeAuto(a: Auto, x: number, z: number): number { const t = AUTOS[a.tipo]!, [lx, lz] = desdeAuto(a, x, z); return Math.hypot(Math.max(0, Math.abs(lx) - t.ancho / 2), Math.max(0, Math.abs(lz) - t.largo / 2)); }
/** Quien va a pie no atraviesa los autos. Lo corren las reglas y la pantalla de cada quien. */
export function chocaAutos(c: Cuerpo, autos: readonly Auto[]) {
  if (c.auto || c.cae) return;
  for (const a of autos) {
    const t = AUTOS[a.tipo]!; if (c.y > a.y + t.tapa - 0.35 || c.y + c.alto < a.y + 0.3) continue;
    const [lx, lz] = desdeAuto(a, c.x, c.z), mw = t.ancho / 2 + RADIO * 0.8, md = t.largo / 2 + RADIO * 0.8;
    if (Math.abs(lx) >= mw || Math.abs(lz) >= md) continue;
    const porLado = mw - Math.abs(lx) < md - Math.abs(lz), p = enAuto(a, porLado ? Math.sign(lx || 1) * mw : lx, 0, porLado ? lz : Math.sign(lz || 1) * md);
    c.x = p.x; c.z = p.z;
  }
}
/** Distancia a la que un rayo toca la carrocería (o `max`). */
export function rayoAuto(o: V3, d: V3, a: Auto, max: number): number {
  const t = AUTOS[a.tipo]!, [ox, oz] = desdeAuto(a, o.x, o.z), dx = Math.cos(a.yaw) * d.x - Math.sin(a.yaw) * d.z, dz = Math.sin(a.yaw) * d.x + Math.cos(a.yaw) * d.z;
  let t0 = 0, t1 = max;
  for (const [p, v, lo, hi] of [[ox, dx, -t.ancho / 2, t.ancho / 2], [o.y, d.y, a.y + 0.3, a.y + t.tapa], [oz, dz, -t.largo / 2, t.largo / 2]] as const) {
    if (Math.abs(v) < 1e-9) { if (p < lo || p > hi) return max; continue; }
    const u = (lo - p) / v, w = (hi - p) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); if (t0 > t1) return max;
  }
  return t0;
}

// ---------- Subir y bajar ----------
const autoDe = (e: Arena, j: Pick<Cuerpo, "auto">) => e.autos.find(a => a.id === j.auto);
/** El auto que se puede usar desde ahí: el más cercano, sin contar el que arde. */
export function autoCerca<A extends Auto>(autos: readonly A[], p: V3): A | undefined {
  let m: A | undefined, cual: number = AUTO.alcance;
  for (const a of autos) { if (a.arde || Math.abs(a.y - p.y) > 1.6) continue; const d = lejosDeAuto(a, p.x, p.z); if (d < cual) { cual = d; m = a; } }
  return m;
}
function sienta(j: Jugador, a: Auto, lugar: number) {
  a.lugares[lugar] = j.id;
  Object.assign(j, { auto: a.id, asiento: lugar, trepa: null, escala: -1, cubre: null, gancho: null, cuelga: null, vuela: false, doble: false, rueda: 0, esquiva: 0, vy: 0, curaHasta: 0, ayuda: null });
  Object.assign(j, enAuto(a, ...ASIENTOS[a.tipo]![lugar]!));
}
const suceso = (e: Arena, h: SucesoAuto["h"], j: string, p: V3, n?: number) => e.eventos.push({ k: "auto", h, j, a: punto(p), ...(n !== undefined && { n }) });
const cabeAfuera = (x: number, y: number, z: number) => !cajasEn(x, z).some(b => b.y < y + 2 && b.y + b.h > y + 0.6 && Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4);
/** Lo deja junto a su puerta (o del otro lado, o atrás). Saltar en marcha duele. */
export function bajar(e: Arena, j: Jugador) {
  const a = autoDe(e, j); if (!a) { j.auto = 0; return; }
  const t = AUTOS[a.tipo]!, lado = a.lugares.indexOf(j.id) % 2 ? -1 : 1, z = ASIENTOS[a.tipo]![Math.max(0, a.lugares.indexOf(j.id))]![2];
  const sitios: [number, number][] = [[lado * (t.ancho / 2 + 0.8), z], [-lado * (t.ancho / 2 + 0.8), z], [0, -t.largo / 2 - 0.9], [0, t.largo / 2 + 0.9]];
  const p = sitios.map(([x, w]) => enAuto(a, x, 0, w)).find(p => cabeAfuera(p.x, a.y, p.z)) ?? enAuto(a, 0, t.tapa + 0.2, 0);
  a.lugares = a.lugares.map(id => (id === j.id ? null : id));
  const v = Math.abs(velAuto(a));
  Object.assign(j, { auto: 0, asiento: 0, x: p.x, z: p.z, y: Math.max(p.y, suelo(p.x, p.z, p.y)), vx: a.vx * 0.5, vz: a.vz * 0.5, piso: false, vy: 0 });
  suceso(e, "baja", j.id, p);
  if (v > 9 && j.vivo) { aventar(e, j, a.vx * 0.6, 5, a.vz * 0.6, 0.5); herir(e, j, (v - 9) * 2, null, false, true); }
}
/** Intenta subirse. A un rival solo se le quita si el auto casi no avanza; a un transeúnte, si va despacio. */
export function subir(e: Arena, j: Jugador): boolean {
  if (j.puesta > 0 || j.noq || j.cae) return false;
  const a = autoCerca(e.autos, j); if (!a) return false;
  const v = Math.abs(velAuto(a)), rivales = a.lugares.map(id => e.jugadores.find(o => o.id === id)).filter((o): o is Jugador => !!o && o.equipo !== j.equipo);
  if (rivales.length) {
    if (v > AUTO.asalta) return false;
    for (const o of rivales) bajar(e, o);
    suceso(e, "roba", j.id, a);
  } else if (a.civil) {
    if (v > AUTO.robaHasta) return false;
    a.civil = false; suceso(e, "roba", j.id, enAuto(a, AUTOS[a.tipo]!.ancho / 2 + 0.6, 0, 0));
    a.vx *= 0.3; a.vz *= 0.3;
  }
  const lugar = a.lugares.indexOf(null); if (lugar < 0) return false;
  if (!a.estacion) { a.estacion = 1 + ((a.id * 3) % AUTO.estaciones); a.desde = e.t; }
  sienta(j, a, lugar); suceso(e, "sube", j.id, a);
  return true;
}
export function cambiaEstacion(e: Arena, j: Jugador) { const a = autoDe(e, j); if (a) { a.estacion = (a.estacion + 1) % (AUTO.estaciones + 1); a.desde = e.t; } }
/** Lo que no puede hacer quien va en un auto: el que maneja no dispara; los demás solo con su disparo de siempre. */
export function entradaEnAuto(j: Jugador, n: Entrada, p: Entrada): Entrada {
  const maneja = j.asiento === 0;
  return { ...n, salta: p.salta, poder: p.poder, rueda: p.rueda, cubre: p.cubre, arma: p.arma, ...(maneja && { tira: false, tiros: p.tiros, mira: false, recarga: p.recarga }) };
}

// ---------- Daño ----------
export function danaAuto(e: Arena, a: Auto, n: number, de: string | null) {
  if (a.vida <= 0) return;
  a.vida -= n; if (de) a.autor = de;
  if (a.vida <= 0) { a.vida = 0; a.arde = e.t + AUTO.aviso; suceso(e, "arde", de ?? "", a); }
}
/** Una explosión cercana también lastima los autos. */
export function danaAutos(e: Arena, p: V3, r: number, n: number, de: string | null) { for (const a of e.autos) { const d = lejosDeAuto(a, p.x, p.z); if (d < r && Math.abs(a.y - p.y) < r) danaAuto(e, a, n * (1 - 0.5 * d / r), de); } }
function explotaAuto(e: Arena, a: Auto) {
  const autor = e.jugadores.find(o => o.id === a.autor) ?? null, dentro = e.jugadores.filter(o => o.auto === a.id);
  e.autos = e.autos.filter(x => x !== a);
  suceso(e, "explota", autor?.id ?? dentro[0]?.id ?? "", a, a.id);
  for (const o of dentro) { Object.assign(o, { auto: 0, asiento: 0, piso: false }); aventar(e, o, Math.sin(o.x * 7) * 7, 11, Math.cos(o.z * 7) * 7, 0.8); herir(e, o, AUTO.adentro, autor === o ? null : autor, false, true); }
  for (const o of e.jugadores) {
    const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz);
    if (dentro.includes(o) || !o.vivo || o.cae || o.auto || d > AUTO.radio || Math.abs(o.y - a.y) > 4) continue;
    aventar(e, o, (dx / (d || 1)) * 9, 8, (dz / (d || 1)) * 9, 0.6); herir(e, o, AUTO.explota * (1 - 0.5 * d / AUTO.radio), autor === o ? null : autor, false, false, "fuego");
  }
  danaAutos(e, a, AUTO.radio, 140, a.autor);
  golpeaObjetos(e, a.x, a.y + 1, a.z, AUTO.radio, 120, autor?.id);
}

// ---------- Calles ----------
export interface Calles { n: [number, number][]; vecinos: number[][] }
/** De dónde salen las calles. Al juntar con los mapas nuevos, esta es la única función que cambia (usar CALLES). */
export function lineasDeCalle(): readonly (readonly (readonly [number, number])[])[] {
  if (MAPA === "valle") return CAMINOS;
  const l = [-98, -50, 50, 98];
  return [l.map(x => [x, 50] as const), l.map(x => [x, -50] as const), l.map(z => [50, z] as const), l.map(z => [-50, z] as const)];
}
let hechas: { de: string; c: Calles } | null = null;
/** ¿Cabe un auto ahí mirando así? */
const cabeAuto = (x: number, z: number, yaw: number) => { const a = nuevoAuto(0, 0, 0, x, z, yaw, suelo(x, z, 0)); chocaMapa(a); return Math.hypot(a.x - x, a.z - z) < 0.3; };
const transitable = (p: readonly [number, number], q: readonly [number, number]) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), yaw = Math.atan2(q[0] - p[0], q[1] - p[1]); for (let s = 0; s <= d; s += 1.5) if (!cabeAuto(p[0] + ((q[0] - p[0]) * s) / d, p[1] + ((q[1] - p[1]) * s) / d, yaw)) return false; return true; };
/** El grafo por donde se maneja: las líneas partidas en tramos cortos; lo que está tapado se rodea por un lado o se corta, y queda la red más grande. */
export function calles(): Calles {
  if (hechas?.de === MAPA + MEDIO) return hechas.c;
  const n: [number, number][] = [], v: number[][] = [];
  const nodo = (x: number, z: number) => { let i = n.findIndex(p => Math.hypot(p[0] - x, p[1] - z) < 4); if (i < 0) { i = n.push([x, z]) - 1; v.push([]); } return i; };
  for (const linea of lineasDeCalle()) for (let s = 0; s + 1 < linea.length; s++) {
    const [x0, z0] = linea[s]!, [x1, z1] = linea[s + 1]!, d = Math.hypot(x1 - x0, z1 - z0), pasos = Math.max(1, Math.round(d / 8)), nx = -(z1 - z0) / d, nz = (x1 - x0) / d, yaw = Math.atan2(x1 - x0, z1 - z0);
    let antes = -1;
    for (let k = 0; k <= pasos; k++) {
      const x = x0 + ((x1 - x0) * k) / pasos, z = z0 + ((z1 - z0) * k) / pasos;
      const caben = [0, 3, -3, 6, -6, 9, -9, 12, -12].map(l => [x + nx * l, z + nz * l] as const).filter(([a, b]) => cabeAuto(a, b, yaw));
      const sigue = antes < 0 ? undefined : caben.find(p => transitable(n[antes]!, p)), p = sigue ?? caben[0];
      if (!p) continue; // tapado: se brinca y se une con el que sigue si hay paso
      const i = nodo(p[0], p[1]);
      if (antes >= 0 && antes !== i && !v[antes]!.includes(i) && transitable(n[antes]!, n[i]!)) { v[antes]!.push(i); v[i]!.push(antes); }
      antes = i;
    }
  }
  // Solo la red más grande: nadie sale a una calle sin salida a ningún lado.
  const visto = new Set<number>(); let mayor: number[] = [];
  n.forEach((_, i) => { if (visto.has(i)) return; const l = [i]; visto.add(i); for (let k = 0; k < l.length; k++) for (const x of v[l[k]!]!) if (!visto.has(x)) { visto.add(x); l.push(x); } if (l.length > mayor.length) mayor = l; });
  const nuevo = new Map(mayor.map((i, k) => [i, k]));
  hechas = { de: MAPA + MEDIO, c: { n: mayor.map(i => n[i]!), vecinos: mayor.map(i => v[i]!.map(x => nuevo.get(x)!)) } };
  return hechas.c;
}
const nodoCerca = (c: Calles, x: number, z: number) => c.n.reduce((m, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(c.n[m]![0] - x, c.n[m]![1] - z) ? i : m), 0);
/** Camino más corto por las calles, en nodos. */
export function ruta(c: Calles, desde: number, hasta: number): number[] {
  const de = new Map<number, number>([[hasta, hasta]]), cola = [hasta];
  while (cola.length && !de.has(desde)) { const x = cola.shift()!; for (const v of c.vecinos[x]!) if (!de.has(v)) { de.set(v, x); cola.push(v); } }
  if (!de.has(desde)) return [desde];
  const l = [desde]; while (l[l.length - 1] !== hasta) l.push(de.get(l[l.length - 1]!)!);
  return l;
}
/** Volante y acelerador para ir a un punto a `vel` m/s. */
export function hacia(a: Auto, x: number, z: number, vel: number): { gas: number; volante: number } {
  const d = vuelta(a.yaw, Math.atan2(x - a.x, z - a.z)), v = velAuto(a), quiere = vel * (1 - 0.65 * Math.min(1, Math.abs(d) / 1.2));
  return { volante: limita(-d * 2.2), gas: v < quiere - 0.3 ? 1 : v > quiere + 2 ? -1 : 0 };
}
/** El punto del carril derecho al que se apunta, yendo del nodo `de` al `a`. */
function carril(c: Calles, de: number, a: number): [number, number] {
  const p = c.n[de]!, q = c.n[a]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [q[0] - ((q[1] - p[1]) / l) * 1.6, q[1] + ((q[0] - p[0]) / l) * 1.6];
}

// ---------- Partida ----------
const COLORES = 7;
/** Pone `n` autos: los estacionados del mapa (que dejan de ser cajas) y los demás circulando. */
export function crearAutos(e: Arena, n: number) {
  if (n <= 0) return;
  const fijas = CAJAS.flatMap((b, i) => (b.tipo === "auto" ? [i] : []));
  e.rotas = [...e.rotas, ...fijas]; romper(e.rotas);
  const c = calles(), de = e.azar, mapa: [number, number, number][] = [];
  for (const b of CAJAS) if (b.tipo === "auto" && b.color !== 7) mapa.push([b.x, b.z, b.w > b.d ? Math.PI / 2 : 0]);
  const rodando = Math.ceil(n * 0.6), tipo = () => (k => (k < 0.55 ? 0 : k < 0.82 ? 1 : 2))(de());
  const libre = (x: number, z: number) => !e.autos.some(o => Math.hypot(o.x - x, o.z - z) < 14);
  for (let k = 0; k < 200 && e.autos.length < rodando; k++) {
    const a = Math.floor(de() * c.n.length), b = c.vecinos[a]![Math.floor(de() * c.vecinos[a]!.length)]!, f = 0.2 + de() * 0.6, [x, z] = carril(c, a, b), p = c.n[a]!, q = c.n[b]!;
    const px = x - (q[0] - p[0]) * (1 - f), pz = z - (q[1] - p[1]) * (1 - f); if (!libre(px, pz)) continue;
    const v = nuevoAuto(++e.cuenta, tipo(), Math.floor(de() * COLORES), px, pz, Math.atan2(q[0] - p[0], q[1] - p[1])); if (chocaPie(v)) continue;
    Object.assign(v, { civil: true, de: a, a: b, y: suelo(px, pz, 0) }); e.autos.push(v);
  }
  for (const [x, z, yaw] of [...mapa].sort(() => de() - 0.5)) { if (e.autos.length >= n) break; e.autos.push(nuevoAuto(++e.cuenta, tipo() === 2 ? 1 : 0, Math.floor(de() * COLORES), x, z, yaw)); }
  // Si el mapa no trae suficientes, estacionados a la orilla de la calle.
  for (let k = 0; k < 300 && e.autos.length < n; k++) {
    const a = Math.floor(de() * c.n.length), b = c.vecinos[a]![Math.floor(de() * c.vecinos[a]!.length)]!, p = c.n[a]!, q = c.n[b]!, f = 0.15 + de() * 0.7, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const x = p[0] + (q[0] - p[0]) * f - ((q[1] - p[1]) / l) * 4.2, z = p[1] + (q[1] - p[1]) * f + ((q[0] - p[0]) / l) * 4.2; if (!libre(x, z)) continue;
    const v = nuevoAuto(++e.cuenta, tipo(), Math.floor(de() * COLORES), x, z, Math.atan2(q[0] - p[0], q[1] - p[1]), suelo(x, z, 0)); if (chocaPie(v)) continue; e.autos.push(v);
  }
}
/** ¿Ese lugar ya está ocupado por algo del mapa? */
function chocaPie(a: Auto) { const c = { ...a }; chocaMapa(c); return Math.hypot(c.x - a.x, c.z - a.z) > 0.05; }

function transito(e: Arena, a: Auto, dt: number): { gas: number; volante: number; freno: boolean } {
  const c = calles(); let [x, z] = carril(c, a.de, a.a);
  if (Math.hypot(x - a.x, z - a.z) < 4) { const l = c.vecinos[a.a]!.filter(v => v !== a.de); const sig = l.length ? l[Math.floor(e.azar() * l.length)]! : a.de; a.de = a.a; a.a = sig; [x, z] = carril(c, a.de, a.a); }
  const delante = (p: V3, r: number) => { const [lx, lz] = desdeAuto(a, p.x, p.z), largo = AUTOS[a.tipo]!.largo / 2; return lz > 0 && lz < largo + r && Math.abs(lx) < 1.8 && Math.abs(p.y - a.y) < 2; };
  const frena = e.jugadores.some(j => j.vivo && !j.cae && !j.auto && delante(j, 6)) || e.autos.some(o => o !== a && delante(o, 6) && Math.cos(o.yaw - a.yaw) > -0.5);
  const va = hacia(a, x, z, AUTO.civil);
  // Atorado y sin nadie viendo: regresa a su calle.
  a.parado = !frena && Math.abs(velAuto(a)) < 0.6 ? a.parado + dt : 0;
  if (a.parado > 4 && !e.jugadores.some(j => j.vivo && Math.hypot(j.x - a.x, j.z - a.z) < 30)) { const p = c.n[a.de]!, q = c.n[a.a]!; Object.assign(a, { x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, yaw: Math.atan2(q[0] - p[0], q[1] - p[1]), y: 0, vx: 0, vz: 0, parado: 0 }); }
  return { ...va, freno: frena };
}
/** Dos autos no se enciman; el golpe se reparte. */
function entreAutos(a: Auto, b: Auto): number {
  const x = circulos(a), y = circulos(b); let golpe = 0;
  for (const i of x.l) for (const k of y.l) {
    const p = enAuto(a, 0, 0, i), q = enAuto(b, 0, 0, k), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), falta = x.r + y.r - d;
    if (falta <= 0 || d < 1e-4 || Math.abs(a.y - b.y) > 2) continue;
    const nx = dx / d, nz = dz / d; a.x += nx * falta / 2; a.z += nz * falta / 2; b.x -= nx * falta / 2; b.z -= nz * falta / 2;
    const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn >= 0) continue;
    golpe = Math.max(golpe, -vn); a.vx -= nx * vn * 0.6; a.vz -= nz * vn * 0.6; b.vx += nx * vn * 0.6; b.vz += nz * vn * 0.6;
  }
  return golpe;
}
function choco(e: Arena, a: Auto, v: number) {
  if (v < AUTO.chocaDesde || e.t < a.chocaHasta) return;
  a.chocaHasta = e.t + 400;
  const conduce = a.lugares[0] ?? null;
  danaAuto(e, a, (v - AUTO.chocaDesde) * 5, null);
  suceso(e, "choque", conduce ?? "", a, redondo(v));
  if (v > 13) for (const j of e.jugadores) if (j.auto === a.id) herir(e, j, (v - 13) * 1.5, null, false, true);
  const frente = enAuto(a, 0, 1, Math.sign(velAuto(a) || 1) * AUTOS[a.tipo]!.largo / 2);
  golpeaObjetos(e, frente.x, frente.y, frente.z, 2.5, v * 6, conduce ?? undefined);
}
function atropella(e: Arena, a: Auto) {
  const v = Math.hypot(a.vx, a.vz); if (v < 4) return;
  const conduce = e.jugadores.find(o => o.id === a.lugares[0]) ?? null;
  for (const j of e.jugadores) {
    if (!j.vivo || j.cae || j.auto || e.t < (a.golpes[j.id] ?? 0) || Math.abs(j.y - a.y) > 1.8 || lejosDeAuto(a, j.x, j.z) > RADIO) continue;
    if ((j.x - a.x) * a.vx + (j.z - a.z) * a.vz <= 0) continue; // ya pasó
    if (conduce && j.equipo === conduce.equipo) continue;
    a.golpes[j.id] = e.t + 1000;
    aventar(e, j, a.vx * 0.7, 7, a.vz * 0.7, 0.5); if (conduce) herir(e, j, v * AUTO.atropella, conduce, false, false, "cerca");
  }
}
export function pasoAutos(e: Arena, dt: number) {
  if (!e.autos.length) return;
  for (const a of e.autos) {
    a.lugares = a.lugares.map(id => { const j = id && e.jugadores.find(o => o.id === id); return j && j.auto === a.id && j.vivo && !j.noq ? id : null; });
    const conduce = e.jugadores.find(o => o.id === a.lugares[0]);
    const m = conduce ? { gas: conduce.e.mz, volante: conduce.e.mx, freno: conduce.e.freno } : a.civil ? transito(e, a, dt) : { gas: 0, volante: 0, freno: true };
    // Estacionado y quieto: no hay nada que mover.
    if (conduce || a.civil || Math.hypot(a.vx, a.vz) > 0.05 || a.vy) choco(e, a, manejar(a, a.arde ? 0 : m.gas, m.volante, m.freno, dt));
    atropella(e, a);
  }
  for (let i = 0; i < e.autos.length; i++) for (let k = i + 1; k < e.autos.length; k++) { const a = e.autos[i]!, b = e.autos[k]!; if (Math.hypot(a.x - b.x, a.z - b.z) > 7) continue; const v = entreAutos(a, b); if (v) { chocaMapa(a); chocaMapa(b); choco(e, a, v); choco(e, b, v); } }
  for (const a of [...e.autos]) if (a.arde && e.t >= a.arde) explotaAuto(e, a);
  // Quienes quedaron fuera o noqueados se bajan; los demás van donde va su lugar.
  for (const j of e.jugadores) {
    if (!j.auto) continue;
    const a = autoDe(e, j), i = a ? a.lugares.indexOf(j.id) : -1;
    if (!a || i < 0) { if (a) bajarCaido(j, a); else j.auto = 0; continue; }
    Object.assign(j, enAuto(a, ...ASIENTOS[a.tipo]![i]!), { vx: a.vx, vz: a.vz, vy: 0, piso: true, asiento: i });
  }
}
function bajarCaido(j: Jugador, a: Auto) { const p = enAuto(a, AUTOS[a.tipo]!.ancho / 2 + 0.8, 0, 0); Object.assign(j, { auto: 0, asiento: 0, x: p.x, z: p.z, y: a.y, piso: false }); }

// ---------- CPU ----------
interface Plan { camino: number[]; hasta: number; x: number; z: number; mide: number }
const planes = new WeakMap<Jugador, Plan>(), voy = new WeakMap<Jugador, number>(), espera = new WeakMap<Jugador, number>();
/** El CPU usa autos para llegar lejos. Regresa verdadero si ya decidió la entrada de este paso. */
export function cpuAuto(e: Arena, j: Jugador, n: Entrada, meta: { x: number; z: number } | null, conRival: number): boolean {
  if (!e.autos.length || j.cae || j.noq) return false;
  const a = autoDe(e, j);
  if (!a) {
    // Va lejos y hay un auto libre a la mano: camina a él (`meta`) y se sube.
    const sirve = (o: Auto) => !o.arde && o.vida > 60 && !o.lugares[0] && Math.abs(velAuto(o)) < 4;
    let o = e.autos.find(o => o.id === voy.get(j) && sirve(o));
    if (conRival < 30 || !j.listo || j.puesta > 0 || e.t < (espera.get(j) ?? 0)) { voy.delete(j); return false; }
    if (!o) {
      if (!meta || Math.hypot(meta.x - j.x, meta.z - j.z) < 45) return false;
      o = e.autos.filter(o => sirve(o) && Math.hypot(o.x - j.x, o.z - j.z) < 22).sort((p, q) => Math.hypot(p.x - j.x, p.z - j.z) - Math.hypot(q.x - j.x, q.z - j.z))[0];
      if (!o) return false;
      voy.set(j, o.id);
    }
    if (lejosDeAuto(o, j.x, j.z) < AUTO.alcance) { n.usa++; voy.delete(j); espera.set(j, e.t + 1500); return true; }
    const giro = Math.atan2(o.x - j.x, o.z - j.z) - n.yaw; n.mz = Math.cos(giro); n.mx = -Math.sin(giro); n.corre = j.aguante > 0.3;
    return true;
  }
  const baja = () => { n.usa++; planes.delete(j); espera.set(j, e.t + 20000); n.mz = n.mx = 0; n.freno = true; return true; };
  if (j.asiento !== 0) return a.lugares[0] ? false : baja();
  const z = e.zona, fin = meta ?? { x: z.x1, z: z.z1 };
  let p = planes.get(j);
  if (!p) { const c = calles(); p = { camino: ruta(c, nodoCerca(c, a.x, a.z), nodoCerca(c, fin.x, fin.z)), hasta: e.t + 30000, x: a.x, z: a.z, mide: e.t + 3000 }; planes.set(j, p); }
  if (e.t >= p.mide) { if (Math.hypot(a.x - p.x, a.z - p.z) < 3) return baja(); p.x = a.x; p.z = a.z; p.mide = e.t + 3000; }
  const c = calles(), q = c.n[p.camino[0]!];
  if (!q || e.t > p.hasta || Math.hypot(fin.x - a.x, fin.z - a.z) < 16 || conRival < 14) { if (Math.abs(velAuto(a)) < 7) return baja(); Object.assign(n, { mx: 0, mz: -1, freno: true }); return true; }
  if (Math.hypot(q[0] - a.x, q[1] - a.z) < 8) p.camino.shift();
  const va = hacia(a, q[0], q[1], 13);
  Object.assign(n, { mx: va.volante, mz: va.gas, freno: false, tira: false, mira: false, yaw: a.yaw, pitch: 0 });
  return true;
}

// ---------- Lo que ve cada pantalla ----------
/** id, tipo, color, x, y, z, rumbo, vx, vz, vida (0 a 1), segundos para explotar, estación, desde, transeúnte, y quién va en cada lugar (su número en la lista; -1 nadie). */
export const vistaAutos = (e: Arena): number[][] => e.autos.map(a => [a.id, a.tipo, a.color, redondo(a.x), redondo(a.y), redondo(a.z), Math.round(a.yaw * 1000) / 1000, redondo(a.vx), redondo(a.vz), redondo(a.vida / AUTOS[a.tipo]!.vida), a.arde ? Math.max(0.01, redondo((a.arde - e.t) / 1000)) : 0, a.estacion, Math.round(a.desde), a.civil ? 1 : 0, ...a.lugares.map(id => e.jugadores.findIndex(j => j.id === id))]);
/** El auto de vuelta a partir de lo que llegó: para predecir el que manejas. */
export function autoDeVista(v: readonly number[]): Auto {
  const [id, tipo, color, x, y, z, yaw, vx, vz, vida, arde, estacion, desde, civil] = v as number[];
  return { ...nuevoAuto(id!, tipo!, color!, x!, z!, yaw!, y!), vx: vx!, vz: vz!, vida: vida! * AUTOS[tipo!]!.vida, arde: arde!, estacion: estacion!, desde: desde!, civil: !!civil };
}
