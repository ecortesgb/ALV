// Rivales controlados por el juego (Elías, 24 dic 2026: «debería poder haber juegos individuales que no dependan de otros
// para poder jugar solo y seguir sumando»). Aquí solo se decide cuándo y qué aprieta cada rival; las reglas son las mismas
// de todos y la TV lo juzga igual que a una persona. Lógica pura, con el azar por fuera para poder probarla.
import { PERSONAJES_OCULTOS } from "../cabezas";
import { CONFIG_PLATAFORMA, type ConfigPlataforma } from "./plataforma";
import { casillaEn, centroCasilla, type PartidaPiso } from "./piso";
import type { NivelRival } from "../../content/rivales";
import type { Cuerpo, EstadoCuarto, Mando } from "./cuarto";

export * from "../../content/rivales";
/** ALVacío en solitario: la plataforma se encoge antes, para no esperar mucho si te tiran primero. */
export const SOLO_VACIO: Partial<ConfigPlataforma> = { encogeDesde: 10, encogeHasta: 34, radioMin: 2, pausaMs: Math.min(3000, CONFIG_PLATAFORMA.pausaMs) };

interface Medidas {
  /** Esquiva la bala: error del salto en la ronda 1 y cuánto crece por ronda (ms). */ salto: number; saltoRonda: number;
  /** ¡Desenfunda!: reacción y su variación (ms); probabilidad de caer en un amago. */ disparo: number; disparoVar: number; amago: number;
  /** Martillazo: error al presionar (ms). */ martillo: number;
  /** Paracaídas: con cuánto de sobra abre y su variación (ms); abajo de 0 se estrella. */ abre: number; abreVar: number;
  /** Alto total: arrancar en verde, soltar en rojo y probabilidad de distraerse. */ verde: number; rojo: number; rojoVar: number; distrae: number;
  /** ALVacío: cada cuánto decide (ms), qué tan lejos de la orilla se queda y probabilidad de golpear cuando puede. */ piensa: number; orilla: number; pega: number;
  /** Piso falso: cuánto tarda en reconocer el color y su variación (ms); probabilidad de confundirse de losa. */ ve: number; veVar: number; confunde: number;
}
const MEDIDAS: Record<NivelRival, Medidas> = {
  facil: { salto: 165, saltoRonda: 14, disparo: 520, disparoVar: 105, amago: 0.14, martillo: 190, abre: 950, abreVar: 480, verde: 520, rojo: 285, rojoVar: 55, distrae: 0.1, piensa: 380, orilla: 0.55, pega: 0.45, ve: 1550, veVar: 480, confunde: 0.24 },
  normal: { salto: 118, saltoRonda: 9, disparo: 410, disparoVar: 75, amago: 0.08, martillo: 115, abre: 620, abreVar: 320, verde: 400, rojo: 245, rojoVar: 40, distrae: 0.05, piensa: 240, orilla: 0.8, pega: 0.7, ve: 1000, veVar: 280, confunde: 0.12 },
  dificil: { salto: 85, saltoRonda: 4, disparo: 320, disparoVar: 48, amago: 0.035, martillo: 60, abre: 390, abreVar: 200, verde: 300, rojo: 210, rojoVar: 30, distrae: 0.015, piensa: 150, orilla: 1, pega: 0.92, ve: 620, veVar: 150, confunde: 0.05 },
};

export interface Rival {
  nivel: NivelRival;
  /** Qué tan bueno es dentro de su nivel: 0.85 (mejor) a 1.2 (peor). */
  mano: number;
  /** Qué tan atrevido: 0 espera y se cuida, 1 se avienta. */
  arrojo: number;
  /** ALVacío: a quién persigue y hasta cuándo. */
  meta: string | null; metaHasta: number;
  /** Piso falso: qué va a hacer en esta ronda (a qué losa corre y desde cuándo). */
  losa: { ronda: number; desde: number; va: number; corrige: number } | null;
}
export function crearRival(nivel: NivelRival, azar: () => number = Math.random): Rival {
  return { nivel, mano: 0.85 + azar() * 0.35, arrojo: azar(), meta: null, metaHasta: 0, losa: null };
}
/** `cuantos` personajes distintos al azar, sin el del jugador ni los retirados. */
export function elegirRivales(lista: readonly string[], mio: string | null, cuantos: number, azar: () => number = Math.random): string[] {
  const quedan = [...new Set(lista)].filter(x => x !== mio && !PERSONAJES_OCULTOS.has(x)), r: string[] = [];
  while (r.length < cuantos && quedan.length) r.push(quedan.splice(Math.floor(azar() * quedan.length), 1)[0]!);
  return r;
}

/** Campana de media 0 y desviación 1, sin extremos absurdos. */
function campana(azar: () => number): number {
  const v = Math.sqrt(-2 * Math.log(1 - azar() * 0.999999)) * Math.cos(2 * Math.PI * azar());
  return Math.max(-3, Math.min(3, v));
}

/** Esquiva la bala: cuánto se adelanta o se atrasa del salto perfecto (ms). */
export function errorSalto(r: Rival, ronda: number, azar: () => number = Math.random): number {
  const m = MEDIDAS[r.nivel];
  return campana(azar) * (m.salto + m.saltoRonda * (ronda - 1)) * r.mano;
}
/** ¡Desenfunda!: ms desde el ¡YA! hasta que empieza a apuntar. */
export function reaccionDisparo(r: Rival, azar: () => number = Math.random): number {
  const m = MEDIDAS[r.nivel];
  return Math.max(180, m.disparo * r.mano + campana(azar) * m.disparoVar);
}
/** ¡Desenfunda!: ms desde el ¡YA! hasta que dispara: apunta al primer cruce que alcanza a ver y le falla según su nivel. */
export function tiroRival(r: Rival, cruces: readonly number[], azar: () => number = Math.random): number {
  const listo = reaccionDisparo(r, azar), va = cruces.find(c => c >= listo) ?? cruces.at(-1) ?? listo;
  return Math.max(180, va + campana(azar) * MEDIDAS[r.nivel].disparoVar * 1.25 * r.mano);
}
/** ¡Desenfunda!: ¿dispara con este amago? Los atrevidos caen más. */
export const muerdeAmago = (r: Rival, azar: () => number = Math.random): boolean => azar() < MEDIDAS[r.nivel].amago * (0.6 + 0.8 * r.arrojo);

/** Martillazo: qué hace con un botón. null = no toca; si no, ms antes o después de su momento y si le atina al botón. */
export function respuestaMartillo(r: Rival, trampa: boolean, azar: () => number = Math.random): { error: number; bien: boolean } | null {
  const m = MEDIDAS[r.nivel], seEquivoca = azar() < m.confunde * 0.6 * r.mano;
  if (trampa) return seEquivoca ? { error: campana(azar) * 60, bien: true } : null;
  if (azar() < m.confunde * 0.25) return null; // se le fue
  return { error: 20 + campana(azar) * m.martillo * r.mano, bien: !seEquivoca };
}
/** Paracaídas: con cuántos ms de sobra abre (negativo: ya no alcanza y se estrella). */
export function margenParacaidas(r: Rival, azar: () => number = Math.random): number {
  const m = MEDIDAS[r.nivel];
  return m.abre * r.mano * (1.15 - 0.3 * r.arrojo) + campana(azar) * m.abreVar;
}
/** Alto total: ms que tarda en correr (verde) o en soltar (rojo). A veces se distrae y lo atrapan. */
export function reaccionLuz(r: Rival, color: "verde" | "rojo", azar: () => number = Math.random): number {
  const m = MEDIDAS[r.nivel];
  if (color === "verde") return Math.max(200, m.verde * r.mano + campana(azar) * m.verde * 0.18);
  if (azar() < m.distrae) return 430 + azar() * 150;
  return Math.max(150, m.rojo + campana(azar) * m.rojoVar);
}
/** Centinelas: en verde nadie corre sin parar; corre un rato, se asoma y sigue. Los arrojados aguantan más. */
export const ratoCorriendo = (r: Rival, azar: () => number = Math.random): number => 700 + r.arrojo * 700 + azar() * 1100;
export const ratoAsomado = (r: Rival, azar: () => number = Math.random): number => MEDIDAS[r.nivel].verde * (0.9 + azar()) * r.mano;

// ---------- ALVacío ----------
const angulo = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const hacia = (x: number, z: number, fuerza: number): Mando => { const l = Math.hypot(x, z) || 1; return { x: (x / l) * fuerza, z: (z / l) * fuerza }; };

/**
 * Qué hace este rival ahora y en cuántos ms vuelve a decidir (siempre menos de los 500 en que caduca la palanca).
 * Se cuida de la orilla, persigue a quien tenga más cerca o peor parado, se mete por dentro para empujarlo hacia afuera
 * y, si le van a pegar, se quita. `amigo` dice quién es de su equipo.
 */
export function pensarVacio(r: Rival, id: string, e: EstadoCuarto, vivos: ReadonlySet<string>, amigo: (otro: string) => boolean = () => false,
  azar: () => number = Math.random): { mando: Mando; esperaMs: number } {
  const m = MEDIDAS[r.nivel], yo = e.cuerpos.get(id), esperaMs = m.piensa * (0.8 + azar() * 0.4);
  if (!yo || yo.cayendo) return { mando: { x: 0, z: 0 }, esperaMs };
  const R = e.cfg.radio, otros = [...e.cuerpos.values()].filter(c => c.id !== id && vivos.has(c.id) && !c.cayendo && !amigo(c.id));
  const lejos = (c: Cuerpo) => Math.hypot(c.x - yo.x, c.z - yo.z);
  const mio = Math.hypot(yo.x, yo.z), hay = e.cfg.hayPiso, foso = e.cfg.foso;
  // Cayó a las vías: a subir, saltando hacia el andén.
  if (foso && yo.z < foso.borde && yo.y < -0.25) return { mando: { x: 0, z: 1, saltar: yo.enPiso && azar() < 0.35 + m.pega * 0.5 }, esperaMs: 180 };
  // En los escenarios de losas la orilla no es un círculo: se tantea alrededor.
  const firme = (x: number, z: number, margen: number) => (hay ? hay(x, z) && [0, 1, 2, 3].every(i => hay(x + Math.cos(i * 1.5708) * margen, z + Math.sin(i * 1.5708) * margen)) : Math.hypot(x, z) < R - margen);
  const libre = hay ? (firme(yo.x, yo.z, m.orilla) ? m.orilla + 1 : 0) : R - mio;
  // Que no lo agarre el cambio de decisión camino a la orilla: revisa dónde quedaría.
  const seguro = (x: number, z: number, golpe = false): Mando => {
    const l = Math.hypot(x, z);
    if (l < 1e-3) return { x: 0, z: 0, golpe };
    const s = (esperaMs + 90) / 1000;
    for (const [fuerza, v] of [[1, e.cfg.correr], [0.55, e.cfg.caminar]] as const) {
      if (firme(yo.x + (x / l) * v * s, yo.z + (z / l) * v * s, m.orilla * 0.6)) return { ...hacia(x, z, fuerza), golpe };
    }
    return { ...(libre < m.orilla ? hacia(-yo.x, -yo.z, 1) : { x: 0, z: 0 }), golpe };
  };
  // Lo traen agarrado: aprieta para zafarse, más rápido entre mejor es.
  if (yo.de) return { mando: { x: 0, z: 0, golpe: azar() < 0.45 + m.pega * 0.55 }, esperaMs: 170 };
  // Trae a alguien: lo arrastra hacia afuera y lo lanza cuando ya no hay más piso.
  if (yo.agarra) {
    const l = mio || 1, ox = foso ? 0 : mio < 0.4 ? Math.sin(yo.rot) : yo.x / l, oz = foso ? -1 : mio < 0.4 ? Math.cos(yo.rot) : yo.z / l;
    return firme(yo.x + ox * 0.9, yo.z + oz * 0.9, 0.3) ? { mando: hacia(ox, oz, 1), esperaMs: 100 } : { mando: { x: ox, z: oz, golpe: true }, esperaMs };
  }
  // 1) Le van a pegar: se quita hacia adentro (el fácil casi nunca lo ve venir).
  const agresor = otros.find(o => o.anim === "golpe" && !o.golpeo && lejos(o) < 2.6 && Math.abs(angulo(Math.atan2(yo.x - o.x, yo.z - o.z) - o.rot)) < e.cfg.cono);
  if (agresor && azar() < m.pega * 0.6) if (azar() < 0.4 && yo.enPiso) return { mando: { x: 0, z: 0, cubre: true }, esperaMs: 380 }; else return { mando: seguro(yo.x - agresor.x - yo.x * 0.5, yo.z - agresor.z - yo.z * 0.5), esperaMs };
  // 2) A quién: el más cercano, con ventaja para quien esté junto a la orilla. Lo sigue un rato antes de cambiar.
  let meta = otros.find(o => o.id === r.meta);
  if (!meta || e.t >= r.metaHasta) {
    const vale = (o: Cuerpo) => lejos(o) - (foso ? -o.z * 2 : Math.hypot(o.x, o.z)) / R * (r.nivel === "facil" ? 0.5 : 2.5) + azar() * 1.5;
    meta = otros.map(o => [vale(o), o] as const).sort((a, b) => a[0] - b[0])[0]?.[1];
    r.meta = meta?.id ?? null; r.metaHasta = e.t + 1200 + azar() * 1800;
  }
  if (!meta) return { mando: seguro(-yo.x, -yo.z), esperaMs };
  const dx = meta.x - yo.x, dz = meta.z - yo.z, d = Math.hypot(dx, dz);
  const alcanza = d < (e.cfg.alcance + meta.radio) * 0.92 && Math.abs(angulo(Math.atan2(dx, dz) - yo.rot)) < e.cfg.cono * 0.85;
  // Un amigo en apuros o un poder listo: también los usa, pero no a cada rato.
  if (alcanza && e.cfg.agarre && !meta.de && e.t >= yo.agarraDesde && e.t >= meta.libreDesde && azar() < m.pega * (meta.anim === "cubre" ? 0.6 : 0.03 + 0.08 * r.arrojo)) return { mando: { x: 0, z: 0, agarrar: true }, esperaMs: 90 };
  if (e.cfg.combate && e.t >= yo.poderListo && azar() < m.pega * 0.22) {
    const de = yo.rasgos[0], mira = Math.abs(angulo(Math.atan2(dx, dz) - yo.rot));
    if (de === "rayo" || de === "jala" || de === "hielo" ? d < 7 && d > 1.8 && mira < 0.18 : de === "onda" || de === "trueno" ? d < 2.8 : de === "grito" ? d < 4 && mira < 0.4 : de === "portal" ? d > 2.5 && d < 8 : de === "salto" ? d < 2.4 && firme(yo.x, yo.z, 1.6) : d < 4 && firme(meta.x, meta.z, 0.8)) return { mando: { x: 0, z: 0, poder: true }, esperaMs };
  }
  if (alcanza && azar() < m.pega) return { mando: { x: 0, z: 0, golpe: true }, esperaMs };
  // 3) Demasiado cerca de la orilla: primero se mete.
  if (libre < m.orilla) return { mando: hacia(-yo.x, -yo.z, 1), esperaMs };
  // 4) Se acerca por dentro (entre el centro y su rival) para que el golpe lo mande hacia afuera. El fácil va derecho.
  const suya = Math.hypot(meta.x, meta.z) || 1, dentro = r.nivel === "facil" ? 0 : r.nivel === "normal" ? 0.7 : 1.2;
  // En la estación se pone del lado del frente: así el golpe lo manda a las vías.
  if (foso && dentro && d > 1.2 && dz > -0.6) return { mando: seguro(dx, dz + dentro + 0.6), esperaMs };
  if (d > 1.9 && dentro) return { mando: seguro(meta.x - (meta.x / suya) * dentro - yo.x, meta.z - (meta.z / suya) * dentro - yo.z), esperaMs };
  // Los que se cuidan esperan a que se acerquen.
  if (d > 3.2 && r.arrojo < 0.3 && azar() < 0.35) return { mando: seguro(-yo.x * 0.6 + dz * 0.4, -yo.z * 0.6 - dx * 0.4), esperaMs };
  return { mando: seguro(dx, dz), esperaMs };
}

// ---------- Piso falso ----------
/** La losa de ese color que más le conviene: cerca y sin mucha gente encima o en camino. */
function mejorLosa(yo: Cuerpo, e: EstadoCuarto, p: PartidaPiso, color: number, azar: () => number): number {
  let mejor = -1, vale = Infinity;
  p.losas.forEach((c, i) => {
    if (c !== color) return;
    const o = centroCasilla(p.cfg, i);
    const gente = [...e.cuerpos.values()].filter(b => b.id !== yo.id && p.vivos.has(b.id) && casillaEn(p.cfg, b.x, b.z) === i).length;
    const v = Math.hypot(o.x - yo.x, o.z - yo.z) + gente * 1.4 + azar() * 1.2;
    if (v < vale) { vale = v; mejor = i; }
  });
  return mejor;
}
/**
 * Piso falso: pasea mientras ve el piso, corre a la losa cuando reconoce el color (a veces se confunde y corrige tarde) y,
 * ya parado en la buena, empuja a quien se le acerque. Contesta igual que `pensarVacio`.
 */
export function pensarPiso(r: Rival, id: string, e: EstadoCuarto, p: PartidaPiso, t: number, azar: () => number = Math.random): { mando: Mando; esperaMs: number } {
  const m = MEDIDAS[r.nivel], yo = e.cuerpos.get(id), quieto: Mando = { x: 0, z: 0 };
  if (!yo || yo.cayendo) return { mando: quieto, esperaMs: 300 };
  if (p.buena === null || (p.fase !== "corre" && p.fase !== "cae")) {
    // Al centro queda más cerca de todo; los atrevidos ni se mueven.
    const lejos = Math.hypot(yo.x, yo.z), esperaMs = 180 + azar() * 200;
    if (lejos > 2.6 && azar() > r.arrojo * 0.6) return { mando: hacia(-yo.x, -yo.z, 0.6), esperaMs };
    const a = azar() * Math.PI * 2;
    return { mando: azar() < 0.35 ? { x: Math.cos(a) * 0.5, z: Math.sin(a) * 0.5 } : quieto, esperaMs };
  }
  if (r.losa?.ronda !== p.ronda) {
    const desde = p.desde + Math.max(220, m.ve * r.mano + campana(azar) * m.veVar), falla = azar() < m.confunde;
    const color = falla ? (p.buena + 1 + Math.floor(azar() * 3)) % 4 : p.buena;
    r.losa = { ronda: p.ronda, desde, va: mejorLosa(yo, e, p, color, azar), corrige: falla ? desde + 700 + azar() * 500 : Infinity };
  }
  const plan = r.losa!;
  if (t < plan.desde) return { mando: quieto, esperaMs: 60 };
  if (t >= plan.corrige) { plan.corrige = Infinity; plan.va = mejorLosa(yo, e, p, p.buena, azar); }
  if (plan.va < 0) return { mando: quieto, esperaMs: 100 };
  const o = centroCasilla(p.cfg, plan.va), dx = o.x - yo.x, dz = o.z - yo.z, d = Math.hypot(dx, dz);
  if (d > 0.45) return { mando: hacia(dx, dz, d > 1 ? 1 : 0.6), esperaMs: 50 };
  // Ya está en su losa: si alguien se le arrima, a veces lo empuja.
  const cerca = [...e.cuerpos.values()].find(b => b.id !== id && p.vivos.has(b.id) && !b.cayendo && Math.hypot(b.x - yo.x, b.z - yo.z) < e.cfg.alcance + b.radio);
  if (cerca && azar() < m.pega * (0.12 + 0.3 * r.arrojo)) {
    const giro = Math.abs(angulo(Math.atan2(cerca.x - yo.x, cerca.z - yo.z) - yo.rot));
    return giro < e.cfg.cono * 0.85 ? { mando: { x: 0, z: 0, golpe: true }, esperaMs: 260 } : { mando: hacia(cerca.x - yo.x, cerca.z - yo.z, 0.3), esperaMs: 90 };
  }
  return { mando: quieto, esperaMs: 160 };
}
