// Rivales controlados por el juego (Elías, 24 dic 2026: «debería poder haber juegos individuales que no dependan de otros
// para poder jugar solo y seguir sumando»). Aquí solo se decide cuándo y qué aprieta cada rival; las reglas son las mismas
// de todos y la TV lo juzga igual que a una persona. Lógica pura, con el azar por fuera para poder probarla.
import { CONFIG_PLATAFORMA, type ConfigPlataforma } from "./plataforma";
import type { NivelRival } from "../../content/rivales";
import type { Cuerpo, EstadoCuarto, Mando } from "./cuarto";

export * from "../../content/rivales";
/** ALVacío en solitario: la plataforma se encoge antes, para no esperar mucho si te tiran primero. */
export const SOLO_VACIO: Partial<ConfigPlataforma> = { encogeDesde: 10, encogeHasta: 34, radioMin: 2, pausaMs: Math.min(3000, CONFIG_PLATAFORMA.pausaMs) };

interface Medidas {
  /** Esquiva la bala: error del salto en la ronda 1 y cuánto crece por ronda (ms). */ salto: number; saltoRonda: number;
  /** ¡Desenfunda!: reacción y su variación (ms); probabilidad de caer en un amago. */ disparo: number; disparoVar: number; amago: number;
  /** Martillazo: error al golpear (ms). */ martillo: number;
  /** Paracaídas: con cuánto de sobra abre y su variación (ms); abajo de 0 se estrella. */ abre: number; abreVar: number;
  /** Alto total: arrancar en verde, soltar en rojo y probabilidad de distraerse. */ verde: number; rojo: number; rojoVar: number; distrae: number;
  /** ALVacío: cada cuánto decide (ms), qué tan lejos de la orilla se queda y probabilidad de golpear cuando puede. */ piensa: number; orilla: number; pega: number;
}
const MEDIDAS: Record<NivelRival, Medidas> = {
  facil: { salto: 165, saltoRonda: 14, disparo: 520, disparoVar: 105, amago: 0.14, martillo: 190, abre: 950, abreVar: 480, verde: 520, rojo: 285, rojoVar: 55, distrae: 0.1, piensa: 380, orilla: 0.55, pega: 0.45 },
  normal: { salto: 118, saltoRonda: 9, disparo: 410, disparoVar: 75, amago: 0.08, martillo: 115, abre: 620, abreVar: 320, verde: 400, rojo: 245, rojoVar: 40, distrae: 0.05, piensa: 240, orilla: 0.8, pega: 0.7 },
  dificil: { salto: 85, saltoRonda: 4, disparo: 320, disparoVar: 48, amago: 0.035, martillo: 60, abre: 390, abreVar: 200, verde: 300, rojo: 210, rojoVar: 30, distrae: 0.015, piensa: 150, orilla: 1, pega: 0.92 },
};

export interface Rival {
  nivel: NivelRival;
  /** Qué tan bueno es dentro de su nivel: 0.85 (mejor) a 1.2 (peor). */
  mano: number;
  /** Qué tan atrevido: 0 espera y se cuida, 1 se avienta. */
  arrojo: number;
  /** ALVacío: a quién persigue y hasta cuándo. */
  meta: string | null; metaHasta: number;
}
export function crearRival(nivel: NivelRival, azar: () => number = Math.random): Rival {
  return { nivel, mano: 0.85 + azar() * 0.35, arrojo: azar(), meta: null, metaHasta: 0 };
}
/** `cuantos` personajes distintos al azar, sin el del jugador. */
export function elegirRivales(lista: readonly string[], mio: string | null, cuantos: number, azar: () => number = Math.random): string[] {
  const quedan = [...new Set(lista)].filter(x => x !== mio), r: string[] = [];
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
/** ¡Desenfunda!: ms desde el ¡YA! hasta que dispara. */
export function reaccionDisparo(r: Rival, azar: () => number = Math.random): number {
  const m = MEDIDAS[r.nivel];
  return Math.max(180, m.disparo * r.mano + campana(azar) * m.disparoVar);
}
/** ¡Desenfunda!: ¿dispara con este amago? Los atrevidos caen más. */
export const muerdeAmago = (r: Rival, azar: () => number = Math.random): boolean => azar() < MEDIDAS[r.nivel].amago * (0.6 + 0.8 * r.arrojo);

/** Martillazo: hora a la que golpea. Deja pasar 0 a 3 cruces por el centro (los atrevidos, menos) y se equivoca un poco. */
export function golpeMartillo(r: Rival, pos: (t: number) => number, desde: number, azar: () => number = Math.random): number {
  let deja = Math.floor(azar() * (4 - 2 * r.arrojo)), t = desde + 450, antes = pos(t) - 50;
  for (; t < desde + 5000; t += 4) {
    const d = pos(t + 4) - 50;
    if ((antes < 0) !== (d < 0) && deja-- <= 0) break;
    antes = d;
  }
  return Math.max(desde + 200, Math.min(desde + 5700, t + campana(azar) * MEDIDAS[r.nivel].martillo * r.mano));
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
  const mio = Math.hypot(yo.x, yo.z), libre = R - mio;
  // Que no lo agarre el cambio de decisión camino a la orilla: revisa dónde quedaría.
  const seguro = (x: number, z: number, golpe = false): Mando => {
    const l = Math.hypot(x, z);
    if (l < 1e-3) return { x: 0, z: 0, golpe };
    const s = (esperaMs + 90) / 1000;
    for (const [fuerza, v] of [[1, e.cfg.correr], [0.55, e.cfg.caminar]] as const) {
      if (Math.hypot(yo.x + (x / l) * v * s, yo.z + (z / l) * v * s) < R - m.orilla * 0.6) return { ...hacia(x, z, fuerza), golpe };
    }
    return { ...(libre < m.orilla ? hacia(-yo.x, -yo.z, 1) : { x: 0, z: 0 }), golpe };
  };
  // 1) Le van a pegar: se quita hacia adentro (el fácil casi nunca lo ve venir).
  const agresor = otros.find(o => o.anim === "golpe" && !o.golpeo && lejos(o) < 2.6 && Math.abs(angulo(Math.atan2(yo.x - o.x, yo.z - o.z) - o.rot)) < e.cfg.cono);
  if (agresor && azar() < m.pega * 0.6) return { mando: seguro(yo.x - agresor.x - yo.x * 0.5, yo.z - agresor.z - yo.z * 0.5), esperaMs };
  // 2) A quién: el más cercano, con ventaja para quien esté junto a la orilla. Lo sigue un rato antes de cambiar.
  let meta = otros.find(o => o.id === r.meta);
  if (!meta || e.t >= r.metaHasta) {
    const vale = (o: Cuerpo) => lejos(o) - Math.hypot(o.x, o.z) / R * (r.nivel === "facil" ? 0.5 : 2.5) + azar() * 1.5;
    meta = otros.map(o => [vale(o), o] as const).sort((a, b) => a[0] - b[0])[0]?.[1];
    r.meta = meta?.id ?? null; r.metaHasta = e.t + 1200 + azar() * 1800;
  }
  if (!meta) return { mando: seguro(-yo.x, -yo.z), esperaMs };
  const dx = meta.x - yo.x, dz = meta.z - yo.z, d = Math.hypot(dx, dz);
  const alcanza = d < (e.cfg.alcance + meta.radio) * 0.92 && Math.abs(angulo(Math.atan2(dx, dz) - yo.rot)) < e.cfg.cono * 0.85;
  if (alcanza && azar() < m.pega) return { mando: { x: 0, z: 0, golpe: true }, esperaMs };
  // 3) Demasiado cerca de la orilla: primero se mete.
  if (libre < m.orilla) return { mando: hacia(-yo.x, -yo.z, 1), esperaMs };
  // 4) Se acerca por dentro (entre el centro y su rival) para que el golpe lo mande hacia afuera. El fácil va derecho.
  const suya = Math.hypot(meta.x, meta.z) || 1, dentro = r.nivel === "facil" ? 0 : r.nivel === "normal" ? 0.7 : 1.2;
  if (d > 1.9 && dentro) return { mando: seguro(meta.x - (meta.x / suya) * dentro - yo.x, meta.z - (meta.z / suya) * dentro - yo.z), esperaMs };
  // Los que se cuidan esperan a que se acerquen.
  if (d > 3.2 && r.arrojo < 0.3 && azar() < 0.35) return { mando: seguro(-yo.x * 0.6 + dz * 0.4, -yo.z * 0.6 - dx * 0.4), esperaMs };
  return { mando: seguro(dx, dz), esperaMs };
}
