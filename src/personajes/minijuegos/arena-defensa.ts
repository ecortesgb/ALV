// Defensa: todos en un equipo contra un Centinela gigante. Reglas puras, como las de arena.ts.
// El gigante no es un Jugador: vive en `e.amenazas`, igual que los autos en `e.autos`.
import { aventar, herir, RADIO, rayoCuerpo, rayoMapa, type Arena, type Jugador, type V3 } from "./arena";
import { calles, danaAutos, nodoCerca, ruta } from "./arena-autos";
import { FURIA } from "./arena-formas";
import { golpeaObjetos } from "./arena-rompe";

export const ESTADOS = ["llega", "anda", "pisa", "apunta", "ojos", "rodillas", "levanta", "muerto"] as const;
export type Estado = (typeof ESTADOS)[number];
/** Medidas y tiempos del Centinela. Tiempos en segundos; `baja` es lo que desciende hincado. */
export const GIGANTE_C = {
  alto: 16, cadera: 7, cuello: 13, pierna: 1.3, torso: 2.6, cabeza: 1.4, lado: 1.9, baja: 5, hinca: 0.6,
  /** Aparece a los `llega` s de empezar, para que alcancen a armarse. */ llega: 20, entra: 2,
  vel: 4.2, gira: 1.1, para: 13, zancada: 1.1,
  vida: 3600, crece: 0.79, pie: 0.09, blindaje: 0.3, nucleo: 3, caido: 10, sube: 1.5,
  pisa: { aviso: 1.1, radio: 9, dano: 45, avienta: 11 },
  ojos: { aviso: 1.3, /** Deja de seguirlo un momento antes de disparar: ahí se esquiva. */ fija: 0.45, dura: 2.2, cadaMs: 200, dano: 11, radio: 1.8, sigue: 5, alcance: 75 },
  onda: { radio: 12, dano: 25, avienta: 14 },
  /** Segundos entre ataques: con toda la vida y a punto de caer. */ espera: [3.6, 1.7],
} as const;
const G = GIGANTE_C;
/** 0 y 1: piernas; 2: cuerpo; 3: núcleo del pecho (solo hincado); 4: cabeza. */
export type Parte = 0 | 1 | 2 | 3 | 4;
export interface Amenaza extends V3 {
  id: number; yaw: number; vida: number; vidaMax: number; pies: [number, number]; pieMax: number; estado: Estado; desde: number; hasta: number;
  /** 0 de pie, 1 hincado. */ k: number; /** Dónde cae el pisotón o a dónde apunta la mirada. */ mira: V3; /** A quién sigue. */ meta: string | null;
  /** Nodo de la calle al que camina y el que dejó atrás. */ va: number; antes: number; piensa: number; ataca: number; paso: number; lado: 0 | 1; tic: number;
  /** Lo que le ha hecho cada quien; `odio` se va olvidando y decide a quién sigue. */ dano: Record<string, number>; odio: Record<string, number>; /** Golpes de este paso, juntos para avisar una vez. */ golpes: { j: string; p: Parte; n: number }[];
}
/** `dano`: a la parte `p`; `cae`: se hincó; `onda`: al levantarse. */
export type SucesoAmenaza = { k: "amenaza"; h: "dano" | "llega" | "paso" | "pisa" | "apunta" | "ojos" | "cae" | "onda" | "muere"; j: string; id: number; p?: Parte; n?: number; a?: [number, number, number]; q?: string[] };

export const esDefensa = (e: Pick<Arena, "reglas">) => e.reglas.modo === "defensa";
const r2 = (v: number) => Math.round(v * 100) / 100, p3 = (p: V3): [number, number, number] => [r2(p.x), r2(p.y), r2(p.z)];
const vuelta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const avisa = (e: Arena, a: Amenaza, h: SucesoAmenaza["h"], mas: Partial<SucesoAmenaza> = {}) => e.eventos.push({ k: "amenaza", h, j: "", id: a.id, ...mas });
/** Un punto de su cuerpo: a la derecha, hacia arriba y al frente. */
const enEl = (a: Amenaza, der: number, y: number, fr: number): V3 => ({ x: a.x - Math.cos(a.yaw) * der + Math.sin(a.yaw) * fr, y: a.y + y, z: a.z + Math.sin(a.yaw) * der + Math.cos(a.yaw) * fr });
export const nucleoDe = (a: Amenaza) => enEl(a, 0, G.cadera - G.baja * a.k + 3.4, 2.1);
export const ojosAmenaza = (a: Amenaza) => enEl(a, 0, G.cuello + 1.8 - G.baja * a.k, 1.3);
const abierto = (a: Amenaza) => a.estado === "rodillas" && a.k > 0.5;
const enPie = (a: Amenaza) => a.estado !== "muerto" && a.estado !== "llega";

/** Sus cilindros, de abajo hacia arriba. */
function cuerpo(a: Amenaza): { p: Parte; c: V3; r: number; alto: number }[] {
  const b = G.baja * a.k, cad = G.cadera - b;
  return [{ p: 0, c: enEl(a, -G.lado, 0, 0), r: G.pierna, alto: cad }, { p: 1, c: enEl(a, G.lado, 0, 0), r: G.pierna, alto: cad }, { p: 2, c: enEl(a, 0, cad, 0), r: G.torso, alto: G.cuello - G.cadera }, { p: 4, c: enEl(a, 0, G.cuello - b, 0), r: G.cabeza, alto: G.alto - G.cuello }];
}
const NUCLEO_R = 1.5;
function rayoEsfera(o: V3, d: V3, c: V3, r: number): number {
  const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, b = x * d.x + y * d.y + z * d.z, k = b * b - (x * x + y * y + z * z - r * r);
  return k < 0 || -b + Math.sqrt(k) < 0 ? Infinity : Math.max(0, -b - Math.sqrt(k));
}
/** Qué parte toca un rayo y a qué distancia (Infinity si no lo toca). */
export function rayoAmenaza(o: V3, d: V3, a: Amenaza): { t: number; p: Parte } {
  let t = Infinity, p: Parte = 2; if (!enPie(a)) return { t, p };
  for (const s of cuerpo(a)) { const k = rayoCuerpo(o, d, { ...s.c, alto: s.alto, talla: s.r / RADIO }); if (k < t) { t = k; p = s.p; } }
  if (abierto(a)) { const k = rayoEsfera(o, d, nucleoDe(a), NUCLEO_R); if (k < t + 0.6) { t = Math.min(k, t); p = 3; } }
  return { t, p };
}
/** La parte más cercana a un punto, a cuántos metros y dónde. El núcleo abierto gana si alcanza. */
function cercaDe(a: Amenaza, o: V3, r: number): { p: Parte; l: number; a: V3 } | null {
  if (!enPie(a)) return null; let m: { p: Parte; l: number; a: V3 } | null = null;
  const prueba = (p: Parte, l: number, en: V3) => { if (l <= r && (!m || l < m.l)) m = { p, l, a: en }; };
  if (abierto(a)) { const n = nucleoDe(a); prueba(3, Math.max(0, Math.hypot(n.x - o.x, n.y - o.y, n.z - o.z) - NUCLEO_R), n); if (m) return m; }
  for (const s of cuerpo(a)) { const x = o.x - s.c.x, z = o.z - s.c.z, h = Math.hypot(x, z), y = Math.max(s.c.y, Math.min(s.c.y + s.alto, o.y)), f = Math.min(1, s.r / Math.max(0.01, h)); prueba(s.p, Math.hypot(Math.max(0, h - s.r), o.y - y), { x: s.c.x + x * f, y, z: s.c.z + z * f }); }
  return m;
}
const despejado = (a: V3, b: V3) => { const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); return l < 0.5 || rayoMapa(a, { x: (b.x - a.x) / l, y: (b.y - a.y) / l, z: (b.z - a.z) / l }, l) >= l - 0.3; };

/** Le pega en una parte. Las piernas lo tumban; hincado, el pecho es donde más le duele. */
export function danaAmenaza(e: Arena, a: Amenaza, p: Parte, n: number, de: string) {
  if (!enPie(a) || e.fase !== "juego" || !(n > 0)) return;
  const caido = a.estado === "rodillas", real = Math.min(a.vida, n * (caido ? (p === 3 ? G.nucleo : 1) : G.blindaje)), j = e.jugadores.find(o => o.id === de);
  a.vida -= real; a.dano[de] = (a.dano[de] ?? 0) + real; a.odio[de] = (a.odio[de] ?? 0) + n;
  if (j?.forma && j.puesta <= 0) j.furia = Math.min(1, j.furia + n * FURIA.hace);
  const g = a.golpes.find(g => g.j === de && g.p === p); if (g) g.n += caido ? real : n; else a.golpes.push({ j: de, p, n: caido ? real : n });
  if (a.vida <= 0) { avisaGolpes(e, a); if (j) j.bajas++; Object.assign(a, { vida: 0, estado: "muerto", desde: e.t, hasta: Infinity }); avisa(e, a, "muere", { j: de, a: p3(a) }); return; }
  if (p > 1 || caido || a.estado === "levanta") return;
  if ((a.pies[p as 0 | 1] -= n) > 0) return;
  a.pies[p as 0 | 1] = 0; Object.assign(a, { estado: "rodillas", desde: e.t, hasta: e.t + G.caido * 1000 }); avisa(e, a, "cae", { j: de, p, a: p3(a) });
}
function avisaGolpes(e: Arena, a: Amenaza) { for (const g of a.golpes) avisa(e, a, "dano", { j: g.j, p: g.p, n: Math.round(g.n) }); a.golpes = []; }
/** Una explosión o un área: le pega en la parte que tenga más cerca. */
export function danaAmenazas(e: Arena, o: V3, r: number, n: number, de: string) { for (const a of e.amenazas) { const c = cercaDe(a, o, r); if (c && despejado(o, c.a)) danaAmenaza(e, a, c.p, n * (1 - 0.5 * c.l / r), de); } }
/** Lo que alcanza con las manos (o un cono) hacia donde ve. `frente`: coseno del ángulo; -1, todo alrededor. */
export function alcanzaAmenaza(e: Arena, j: V3 & { alto: number; e: { yaw: number } }, alcance: number, frente = 0.45): { a: Amenaza; p: Parte } | null {
  const o = { x: j.x, y: j.y + j.alto * 0.6, z: j.z };
  for (const a of e.amenazas) { const c = cercaDe(a, o, alcance); if (!c) continue; const x = c.a.x - j.x, z = c.a.z - j.z, l = Math.hypot(x, z); if ((l < 1 || (x * Math.sin(j.e.yaw) + z * Math.cos(j.e.yaw)) / l >= frente) && despejado(o, c.a)) return { a, p: a.estado === "rodillas" && alcance < 8 ? 3 : c.p }; }
  return null;
}
/** Golpe cuerpo a cuerpo o poder en cono. Devuelve si le dio. */
export function pegaAmenaza(e: Arena, j: Jugador, alcance: number, n: number, frente = 0.45): boolean { const c = alcanzaAmenaza(e, j, alcance, frente); if (c) danaAmenaza(e, c.a, c.p, n, j.id); return !!c; }

/** El gigante entra por la orilla más lejana a donde cae la gente. */
export function crearAmenazas(e: Arena) {
  if (!esDefensa(e)) return; const c = calles(); if (!c.n.length) return;
  const orden = c.n.map((p, i) => [Math.max(Math.abs(p[0]), Math.abs(p[1])) + e.azar() * 20, i] as const).sort((x, y) => y[0] - x[0]), i = orden[0]![1], [x, z] = c.n[i]!;
  const largo = { corta: 0.7, normal: 1, larga: 1.4 }[e.reglas.duracion], vida = Math.round(G.vida * largo * e.jugadores.length ** G.crece), pie = Math.round(vida * G.pie);
  const v = c.vecinos[i]![0] ?? i;
  e.amenazas.push({ id: 1, x, y: 0, z, yaw: Math.atan2(c.n[v]![0] - x, c.n[v]![1] - z) || 0, vida, vidaMax: vida, pies: [pie, pie], pieMax: pie, estado: "llega", desde: 0, hasta: 0, k: 0, mira: { x, y: 0, z }, meta: null, va: i, antes: i, piensa: 0, ataca: 0, paso: 0, lado: 0, tic: 0, dano: {}, odio: {}, golpes: [] });
}
const sirve = (j: Jugador) => j.vivo && !j.cae && !j.noq && !(j.activo > 0 && j.clase === "invisible") && !j.oculto;
const pecho = (j: Jugador): V3 => ({ x: j.x, y: j.y + j.alto * 0.55, z: j.z });
/** A quien más lo lastima, si lo tiene a la mano; a quien tiene encima, antes. */
function escoge(e: Arena, a: Amenaza) {
  const l = e.jugadores.filter(sirve).map(j => ({ j, v: Math.hypot(j.x - a.x, j.z - a.z) - Math.min(40, (a.odio[j.id] ?? 0) * 0.12) - (j.id === a.meta ? 6 : 0) - (despejado(ojosAmenaza(a), pecho(j)) ? 15 : 0) })).sort((x, y) => x.v - y.v);
  a.meta = l[0]?.j.id ?? null; for (const k in a.odio) a.odio[k]! *= 0.8;
}
/** Golpe en círculo contra el piso: se salva quien esté en el aire. */
function azota(e: Arena, a: Amenaza, o: V3, d: { radio: number; dano: number; avienta: number }, h: "pisa" | "onda") {
  const q: string[] = []; golpeaObjetos(e, o.x, o.y + 1, o.z, d.radio, 400); danaAutos(e, o, d.radio, 220, null);
  for (const j of e.jugadores) {
    const x = j.x - o.x, z = j.z - o.z, l = Math.hypot(x, z), m = Math.max(0.5, l); if (!j.vivo || j.cae || (!j.piso && !j.auto) || l > d.radio || Math.abs(j.y - o.y) > 2.5) continue;
    q.push(j.id); const f = 1 - 0.5 * l / d.radio; aventar(e, j, x / m * d.avienta, 8, z / m * d.avienta); if (!j.noq) herir(e, j, d.dano * f, null);
  }
  avisa(e, a, h, { a: p3(o), q });
}
function pasoAmenaza(e: Arena, a: Amenaza, dt: number) {
  const pasa = (estado: Estado, seg: number) => Object.assign(a, { estado, desde: e.t, hasta: e.t + seg * 1000 });
  const ira = 1 - a.vida / a.vidaMax, descansa = () => { a.ataca = e.t + (G.espera[0] + (G.espera[1] - G.espera[0]) * ira) * (1 + 0.6 / e.jugadores.length) * 1000; }; // entre menos sean, más respiro
  a.k = Math.max(0, Math.min(1, a.k + (a.estado === "rodillas" ? dt : -dt) / G.hinca)); avisaGolpes(e, a);
  if (a.estado === "muerto") return;
  if (a.estado === "llega") { if (a.hasta || e.t - e.desde < G.llega * 1000) { if (!a.hasta || e.t < a.hasta) return; pasa("anda", 0); a.ataca = e.t + 1500; return; } a.hasta = e.t + G.entra * 1000; a.desde = e.t; avisa(e, a, "llega", { a: p3(a) }); return; }
  if (a.estado === "rodillas") { if (e.t >= a.hasta) { pasa("levanta", G.sube); a.mira = { x: a.x, y: a.y, z: a.z }; } return; }
  if (a.estado === "levanta") { if (e.t < a.hasta) return; a.pies = [a.pieMax, a.pieMax]; azota(e, a, a, G.onda, "onda"); pasa("anda", 0); descansa(); return; }
  if (a.estado === "pisa") { if (e.t < a.hasta) return; azota(e, a, a.mira, G.pisa, "pisa"); pasa("anda", 0); descansa(); return; }
  if (e.t >= a.piensa) { a.piensa = e.t + 1000; escoge(e, a); }
  const j = e.jugadores.find(o => o.id === a.meta && sirve(o)), ojos = ojosAmenaza(a), ve = !!j && despejado(ojos, pecho(j)), dx = j ? j.x - a.x : 0, dz = j ? j.z - a.z : 0, lejos = j ? Math.hypot(dx, dz) : Infinity;
  const gira = (yaw: number) => { const d = vuelta(a.yaw, yaw); a.yaw += Math.max(-G.gira * dt, Math.min(G.gira * dt, d)); return Math.abs(d); };
  if (a.estado === "apunta") {
    if (!j) { pasa("anda", 0); return; } gira(Math.atan2(dx, dz)); if (a.hasta - e.t > G.ojos.fija * 1000) a.mira = { x: j.x, y: j.y, z: j.z };
    if (e.t >= a.hasta) { pasa("ojos", G.ojos.dura); a.tic = e.t; avisa(e, a, "ojos", { a: p3(a.mira) }); } return;
  }
  if (a.estado === "ojos") {
    if (j) { gira(Math.atan2(dx, dz)); const x = j.x - a.mira.x, y = j.y - a.mira.y, z = j.z - a.mira.z, l = Math.hypot(x, y, z), k = Math.min(1, G.ojos.sigue * dt / Math.max(0.01, l)); a.mira = { x: a.mira.x + x * k, y: a.mira.y + y * k, z: a.mira.z + z * k }; }
    if (e.t >= a.tic) { a.tic = e.t + G.ojos.cadaMs; const p = finMirada(a); golpeaObjetos(e, p.x, p.y + 0.5, p.z, G.ojos.radio, 120); for (const o of e.jugadores) if (o.vivo && !o.cae && !o.noq) { const y = Math.max(o.y, Math.min(o.y + o.alto, p.y)); if (Math.hypot(o.x - p.x, y - p.y, o.z - p.z) < G.ojos.radio) herir(e, o, G.ojos.dano, null, false, false, "fuego"); } }
    if (e.t >= a.hasta) { pasa("anda", 0); descansa(); } return;
  }
  // De pie: pisa a quien tenga encima; si no, mira de lejos.
  if (e.t >= a.ataca) {
    const encima = e.jugadores.filter(o => sirve(o) && o.y < a.y + 3 && Math.hypot(o.x - a.x, o.z - a.z) < G.pisa.radio).sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0];
    if (encima) { const x = encima.x - a.x, z = encima.z - a.z, l = Math.max(0.01, Math.hypot(x, z)), f = Math.min(3, l); a.mira = { x: a.x + x / l * f, y: a.y, z: a.z + z / l * f }; a.lado = x * -Math.cos(a.yaw) + z * Math.sin(a.yaw) > 0 ? 1 : 0; pasa("pisa", G.pisa.aviso); return; }
    if (j && ve && lejos < G.ojos.alcance && Math.abs(vuelta(a.yaw, Math.atan2(dx, dz))) < 0.9) { pasa("apunta", G.ojos.aviso); a.mira = { x: j.x, y: j.y, z: j.z }; avisa(e, a, "apunta", { j: j.id }); return; }
  }
  if (!j) return;
  if (ve && lejos < G.para) { gira(Math.atan2(dx, dz)); return; }
  // Camina de nodo en nodo por las calles; si el camino es de regreso, da la vuelta ahí mismo.
  const c = calles(), fin = nodoCerca(c, j.x, j.z), [nx, nz] = c.n[a.va]!, falta = Math.hypot(nx - a.x, nz - a.z), sigue = ruta(c, a.va, fin);
  if (falta < 0.6) { if (sigue[1] === undefined) { gira(Math.atan2(dx, dz)); return; } a.antes = a.va; a.va = sigue[1]; return; }
  if (sigue[1] === a.antes) { [a.va, a.antes] = [a.antes, a.va]; return; }
  const yaw = Math.atan2(nx - a.x, nz - a.z); if (gira(ve && lejos < 40 ? a.yaw + Math.max(-0.5, Math.min(0.5, vuelta(a.yaw, yaw))) : yaw) > 0.5 || Math.abs(vuelta(a.yaw, yaw)) > 0.6) return;
  const l = Math.min(falta, G.vel * (1 + 0.35 * ira) * dt); a.x += (nx - a.x) / falta * l; a.z += (nz - a.z) / falta * l;
  if ((a.paso += l / G.vel) >= G.zancada) { a.paso = 0; a.lado = a.lado ? 0 : 1; const p = enEl(a, a.lado ? G.lado : -G.lado, 0, 1); golpeaObjetos(e, p.x, p.y + 1, p.z, 3, 400); danaAutos(e, p, 3, 400, null); avisa(e, a, "paso", { a: p3(p) }); }
}
/** Dónde termina la mirada: en el piso o en la pared que la tape. */
export function finMirada(a: Amenaza): V3 { const o = ojosAmenaza(a), x = a.mira.x - o.x, y = a.mira.y + 0.3 - o.y, z = a.mira.z - o.z, l = Math.max(0.1, Math.hypot(x, y, z)), t = Math.min(l, rayoMapa(o, { x: x / l, y: y / l, z: z / l }, l)); return { x: o.x + x / l * t, y: o.y + y / l * t, z: o.z + z / l * t }; }
export function pasoAmenazas(e: Arena, dt: number) {
  for (const a of e.amenazas) pasoAmenaza(e, a, dt);
  const gana = e.amenazas.length > 0 && e.amenazas.every(a => a.estado === "muerto"), queda = e.jugadores.find(j => j.vivo && !j.noq);
  if (!gana && queda) return;
  e.fase = "fin"; e.desde = e.t; e.ganador = gana ? (queda ?? e.jugadores.find(j => j.vivo) ?? e.jugadores[0])!.id : null;
  for (const j of e.jugadores) { j.lugar = gana ? 1 : 2; if (gana && j.vivo) { j.noq = false; j.ayuda = null; } }
}

// ---------- CPU ----------
export const esAmenaza = (id: string | null | undefined): boolean => !!id?.startsWith("amenaza-");
/** El gigante visto por la CPU como un rival chico puesto en la parte que le conviene; null si no lo alcanza a ver. */
export function comoBlanco(a: Amenaza, j: Jugador, ojos: V3): Jugador | null {
  if (!enPie(a) || Math.hypot(a.x - j.x, a.z - j.z) > 110) return null;
  const c = cuerpo(a), pierna = (i: 0 | 1) => ({ ...c[i]!.c, y: c[i]!.c.y + c[i]!.alto * 0.45 }), torso = { ...c[2]!.c, y: c[2]!.c.y + 3 }, floja = a.pies[0] <= a.pies[1] ? 0 : 1;
  const de = (p: V3) => { const x = ojos.x - p.x, z = ojos.z - p.z, l = Math.max(0.01, Math.hypot(x, z)); return { x: p.x + x / l * 2.8, y: p.y, z: p.z + z / l * 2.8 }; };
  const p = (a.estado === "rodillas" ? [nucleoDe(a), torso] : [pierna(floja), pierna(floja ? 0 : 1), torso]).find(p => despejado(ojos, de(p))); if (!p) return null;
  return { ...j, id: "amenaza-" + a.id, x: p.x, y: p.y - 1.1, z: p.z, vx: 0, vy: 0, vz: 0, alto: 2, talla: 1, noq: false, vivo: true, cae: 0, activo: 0, oculto: 0, prota: null, forma: null, puesta: 0, vida: 100, escudo: 0, equipo: -1 };
}
/** De qué punto conviene alejarse ahora: el pisotón, la onda al levantarse o la mirada. */
export function peligroAmenaza(e: Arena, j: V3): V3 | null {
  for (const a of e.amenazas) {
    const d = Math.hypot(a.mira.x - j.x, a.mira.z - j.z), r = a.estado === "pisa" ? G.pisa.radio : a.estado === "levanta" ? G.onda.radio : 0;
    if (r && d < r + 1) return a.mira;
    // La mirada se esquiva de lado: el punto persigue más lento de lo que se corre.
    if ((a.estado === "ojos" || (a.estado === "apunta" && a.hasta - e.t < G.ojos.fija * 1000 + 250)) && d < 6) { const x = j.x - a.x, z = j.z - a.z, l = Math.max(0.1, Math.hypot(x, z)), s = (j.x - a.mira.x) * z - (j.z - a.mira.z) * x < 0 ? -1 : 1; return { x: j.x - z / l * s, y: j.y, z: j.z + x / l * s }; }
  }
  return null;
}

/** id, x, y, z, rumbo, vida, vida total, piernas (0 a 1), estado, segundos en él, segundos que le faltan, qué tan hincado, a dónde mira (3), pie que mueve. */
export const vistaAmenazas = (e: Arena): number[][] => e.amenazas.map(a => { const m = a.estado === "ojos" ? finMirada(a) : a.mira; return [a.id, r2(a.x), r2(a.y), r2(a.z), Math.round(a.yaw * 1000) / 1000, Math.ceil(a.vida), a.vidaMax, r2(a.pies[0] / a.pieMax), r2(a.pies[1] / a.pieMax), ESTADOS.indexOf(a.estado), r2((e.t - a.desde) / 1000), a.hasta === Infinity ? 0 : r2(Math.max(0, (a.hasta - e.t) / 1000)), r2(a.k), r2(m.x), r2(m.y), r2(m.z), a.lado]; });
/** Parte del daño que hizo cada jugador, de 0 a 100, en el orden de la lista. */
export const aporte = (e: Arena): number[] => { const t = e.amenazas.reduce((s, a) => s + Object.values(a.dano).reduce((x, y) => x + y, 0), 0) || 1; return e.jugadores.map(j => Math.round(e.amenazas.reduce((s, a) => s + (a.dano[j.id] ?? 0), 0) / t * 100)); };
