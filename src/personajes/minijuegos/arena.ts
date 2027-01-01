// ALV Arena (prototipo, 27 dic 2026): todos contra todos hasta 14, con armas, cofres y zona que se cierra.
// Reglas puras, sin DOM ni 3D: las corre el aparato que creó la partida; los demás mandan su mando y reciben el estado.
// Unidades de la escena de ALV (una minifigura mide 2.7). Rumbo 0 mira a +z; adelante = (sen, cos), derecha = (-cos, sen).

import { REGLAS, type ReglasArena, ritmo } from "../../content/arenaReglas";
import { APUNTA, GOLPE_QUITA, LASER, PODER, TALLA, type Clase } from "./arena-poderes";
import { CAE_CADA_MS, CAE_DESDE, CAIDA_ESTILO, GOLPE, SORPRESAS } from "./arena-estilos";
import type { EstiloPelea } from "../estilos";
import { CADENA, CANSADO, FORMA, FUEGO_RECIBE, FURIA, HULK_BALAS, HULK_SALTO, POR_DANO, type Forma } from "./arena-formas";
import { SABLE } from "./arena-sable";
import { esHeroe, HEROE, MAZAZO, PEGA_TELA, REBOTE, TRUENA, usosDe, type HeroeId } from "./arena-heroe";
import { balazoObjetos, golpeaObjetos, pelar } from "./arena-rompe";
import { abreCofre, deEntrada, esSuyo, gasta, lugarAbierto, pasoBotin, quedan, RAREZAS, recarga, sueltaCartuchos, tiene, tiposDeCofre, usaMochila, CON_CARTUCHO, type ConCartucho, type Paquete } from "./arena-botin";
import { CUPO } from "./arena-propio";
import { PASADA, CALMA, ESQUIVA, ROMPE, ABANICO, ALZA, AREA, ATURDE, BALACERA, BANNER, BARRE, BOLA, BOTAS, BUSTER, CARGA, CARGADO, CARTA, CORTO, ESCUDO_PASA, GIGANTE, HIERRO, HORMIGA, MURO, PLANEA, RAIZ, RELAMPAGO, SALTA, SIN_VISOR, VISOR, CAIDA, CAJA, CAMARA_LENTA, CANSA_VUELO, CAPA_CUBRE, CAZA_VEL, CHAPARRO, COMBO_VEL, COPIA, DESARMA_MS, DEVORA, EGO, EN_LLAMAS, ERIZO, GARRAS, GIRO, GUARDA_MAX, IRA, KRIPTONITA, LAZO, MAZO, NOCHE_VE, OIDO, PATRONUS, PEGA, PORTAL, PROTA, RACHA, RAYOS_X, RECIBE, REGRESA, REGRESO_MS, REPONE_VUELO, RULETA, SACUDE, SANA, SENTIDO, SIGILO, SIGUE, SILBA, SIN_MUSICA, TELA, TICS, TREPA_VEL, VUELVE, ZARPA, type Prota, type TipoArea } from "./arena-protagonistas";
import { BAJADA, TECHO_VUELO, VUELO, type Bajada, type ModoVuelo } from "./arena-caidas";
import { CAJAS, escondido, romper, seRompe, cajasEn as cajasMapa, ESCALERAS, LUGARES, LUGARES_COFRE, MEDIO, porRayo as porRayoMapa, SALIDAS, type Caja } from "./arena-mapa";
import { bajar, cambiaEstacion, chocaAutos, cpuAuto, crearAutos, danaAuto, danaAutos, entradaEnAuto, pasoAutos, rayoAuto, subir, vistaAutos, type Auto, type SucesoAuto } from "./arena-autos";
import { alcanzaAmenaza, aporte, comoBlanco, crearAmenazas, danaAmenaza, danaAmenazas, esAmenaza, esDefensa, pasoAmenazas, pegaAmenaza, peligroAmenaza, rayoAmenaza, vistaAmenazas, type Amenaza, type Parte, type SucesoAmenaza } from "./arena-defensa";
export { romper, CAJAS, ESCALERAS, LUGARES, lugarDe, MEDIO, SALIDAS, type Caja, type Escalera } from "./arena-mapa";

export const PASO = 1 / 60, MAX_ARENA = 14, ALTO = 2.7, RADIO = 0.6;
const ESCALON = 0.55, GRAVEDAD = 25, SALTO = 10, REBOBINA_MS = 400, CURA_MS = 1800, CUENTA_MS = 3000;
/** Alto del cuerpo de pie, agachado y acostado. De ahí salen los ojos, la cámara y dónde le pegan. shortcut: acostado es un cilindro bajo, no un cuerpo largo; si se siente injusto, hará falta una caja con su rumbo. */
export const ALTURAS = [ALTO, 1.9, 1.05] as const;
export const VEL = { trota: 3.6, corre: 7.4, correLado: 6.6, correAtras: 5.2, camina: 2, mira: 2.7, cura: 2.4, agachado: 2.4, acostado: 1.3, cubierto: 2.6, escalera: 3.4 };
/** Rodar: segundos que dura y lo que gasta de aguante. */
export const RUEDA = { dura: 0.5, gasta: 0.2 };
/** En equipo: segundos que aguanta noqueado la primera, segunda y tercera vez (de ahí en adelante, igual), lo que tarda en levantarlo un compañero, con cuánta vida vuelve, segundos que le quita cada punto de daño y a qué distancia se le levanta. */
export const NOQUEO = { dura: [40, 25, 10], levanta: 5, vida: 30, porDano: 0.4, alcance: 2.6 } as const;
export const duraNoqueo = (veces: number) => NOQUEO.dura[Math.max(0, Math.min(NOQUEO.dura.length, veces) - 1)]!;
/** Hasta dónde alcanza la orilla con las manos: parado, y en el aire sumando lo que saltó. */
const ALCANCE = 2.6;

export type ArmaId = "pistola" | "escopeta" | "fusil" | "precision" | HeroeId | Extra;
/** Accesorios de los cofres: se gastan. El batarang corrige solo hacia el rival y le corta lo que esté haciendo; Pym encoge o, apuntando, agranda a quien lo usa. */
export type Extra = "batarang" | "pym";
export const esExtra = (a: string): a is Extra => a === "batarang" || a === "pym";
export const BATARANG = { trae: 3, tope: 6, corrige: 0.13 } as const, PYM = { trae: 2, tope: 4, dura: 60 } as const;
export interface Arma {
  nombre: string; dano: number; perdigones: number; cadaMs: number; cargador: number; recargaMs: number;
  /** semi: una bala por jalón; auto: mientras se sostiene; cerrojo: una y hay que cargar la siguiente. */ modo: "semi" | "auto" | "cerrojo";
  /** Qué mira trae, cuánto acerca y cuánto tarda en ponerla. */ mira: "hierro" | "anillo" | "punto" | "telescopio"; zoom: number; apuntaMs: number;
  /** Dispersión en radianes: desde la cadera y apuntando. */ abre: number; abreMira: number;
  /** Desde dónde pega menos (la mitad al llegar a `alcance`). */ cae: number; alcance: number;
}
export const ARMAS: Readonly<Record<ArmaId, Arma>> = {
  pistola: { nombre: "Pistola", dano: 22, perdigones: 1, cadaMs: 190, cargador: 12, recargaMs: 1100, modo: "semi", mira: "hierro", zoom: 1.25, apuntaMs: 130, abre: 0.02, abreMira: 0.004, cae: 28, alcance: 70 },
  escopeta: { nombre: "Escopeta", dano: 9, perdigones: 8, cadaMs: 850, cargador: 5, recargaMs: 1900, modo: "semi", mira: "anillo", zoom: 1.12, apuntaMs: 170, abre: 0.075, abreMira: 0.05, cae: 9, alcance: 32 },
  fusil: { nombre: "Fusil", dano: 13, perdigones: 1, cadaMs: 115, cargador: 30, recargaMs: 1700, modo: "auto", mira: "punto", zoom: 1.7, apuntaMs: 200, abre: 0.036, abreMira: 0.008, cae: 34, alcance: 90 },
  precision: { nombre: "Precisión", dano: 70, perdigones: 1, cadaMs: 1300, cargador: 5, recargaMs: 2300, modo: "cerrojo", mira: "telescopio", zoom: 4, apuntaMs: 330, abre: 0.09, abreMira: 0.0008, cae: 90, alcance: 130 },
  // De héroe: el cargador son sus usos y no se recargan (arena-heroe.ts).
  martillo: { nombre: "Mjolnir", dano: 45, perdigones: 0, cadaMs: 650, cargador: HEROE.martillo.usos, recargaMs: 0, modo: "semi", mira: "hierro", zoom: 1.15, apuntaMs: 140, abre: 0.012, abreMira: 0.004, cae: 99, alcance: HEROE.martillo.alcance },
  hacha: { nombre: "Rompetormentas", dano: 60, perdigones: 0, cadaMs: 1100, cargador: HEROE.hacha.usos, recargaMs: 0, modo: "semi", mira: "hierro", zoom: 1.15, apuntaMs: 160, abre: 0.012, abreMira: 0.004, cae: 99, alcance: HEROE.hacha.alcance },
  broquel: { nombre: "Escudo del Cap", dano: 25, perdigones: 0, cadaMs: 700, cargador: HEROE.broquel.usos, recargaMs: 0, modo: "semi", mira: "hierro", zoom: 1, apuntaMs: 150, abre: 0.012, abreMira: 0.004, cae: 99, alcance: HEROE.broquel.alcance },
  batarang: { nombre: "Batarang", dano: 30, perdigones: 1, cadaMs: 650, cargador: BATARANG.tope, recargaMs: 0, modo: "semi", mira: "punto", zoom: 1.25, apuntaMs: 140, abre: 0.012, abreMira: 0.003, cae: 45, alcance: 45 },
  pym: { nombre: "Pym", dano: 0, perdigones: 0, cadaMs: 700, cargador: PYM.tope, recargaMs: 0, modo: "semi", mira: "punto", zoom: 1, apuntaMs: 120, abre: 0.012, abreMira: 0.012, cae: 99, alcance: 99 },
  telarana: { nombre: "Lanzatelarañas", dano: 15, perdigones: 0, cadaMs: 600, cargador: HEROE.telarana.usos, recargaMs: 0, modo: "semi", mira: "punto", zoom: 1.15, apuntaMs: 130, abre: 0.012, abreMira: 0.004, cae: 99, alcance: HEROE.telarana.alcance },
  repulsor: { nombre: "Guante repulsor", dano: 30, perdigones: 0, cadaMs: 700, cargador: HEROE.repulsor.usos, recargaMs: 0, modo: "semi", mira: "punto", zoom: 1.15, apuntaMs: 140, abre: 0.012, abreMira: 0.004, cae: 99, alcance: HEROE.repulsor.alcance },
  sable: { nombre: "Sable de luz", dano: SABLE.dano[0], perdigones: 0, cadaMs: SABLE.cada[0], cargador: HEROE.sable.usos, recargaMs: 0, modo: "semi", mira: "hierro", zoom: 1, apuntaMs: 120, abre: 0.012, abreMira: 0.004, cae: 99, alcance: HEROE.sable.alcance },
};
export const LISTA_ARMAS = Object.keys(ARMAS) as ArmaId[];

export interface V3 { x: number; y: number; z: number }
export interface Cofre { x: number; z: number; y: number; arma: ArmaId; extra: "botiquin" | "escudo" | Extra; abierto: boolean; tipo?: "basico" | "especial" | "suministros" | "boveda"; rareza?: number; /** Todavía no se abre a mano: viene bajando o es la bóveda; a qué hora toca tierra. */ cerrado?: boolean; listo?: number }
/** Caja de héroe cerrada, o el arma que se le cayó a alguien, con lo que le queda. */
export interface Suelta extends V3 { id: number; arma: ArmaId; usos: number; caja: boolean; rareza?: number }

// ---------- Azar con semilla ----------
export function azarDe(semilla: number): () => number {
  let s = (semilla >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}


// ---------- Muros de raíces ----------
/** Los que hay ahora en la partida. Se suman a las cajas del mapa para chocar, tapar tiros y ver.
 *  shortcut: es de todo el módulo y cada paso pone los de su partida; si un día corren dos partidas mezcladas en el mismo aparato, tendrá que viajar con cada una. */
let vivas: readonly Caja[] = [];
const cajasEn = (x: number, z: number): readonly Caja[] => (vivas.length ? [...cajasMapa(x, z), ...vivas] : cajasMapa(x, z));
const porRayo: typeof porRayoMapa = (ox, oz, dx, dz, max, f) => { const t = porRayoMapa(ox, oz, dx, dz, max, f); return vivas.length ? f(vivas, t) : t; };
/** Las columnas de un muro, de lado a lado de quien lo levantó. */
const columnas = (p: V3, yaw: number): Caja[] => Array.from({ length: MURO.columnas }, (_, i) => { const l = (i - (MURO.columnas - 1) / 2) * MURO.separa; return { x: p.x + Math.cos(yaw) * l, y: p.y, z: p.z - Math.sin(yaw) * l, w: MURO.ancho, d: MURO.ancho, h: MURO.alto, tipo: "roca", color: 0 }; });
/** En quien solo recibe el estado: los muros que ve (id, x, y, z, rumbo, segundos). */
export const ponMuros = (l: readonly number[][]) => { if (l.length || vivas.length) vivas = l.flatMap(([, x, y, z, yaw]) => columnas({ x: x!, y: y!, z: z! }, yaw!)); };

// ---------- Rayos ----------
/** Distancia a la que un rayo entra a una caja, o Infinity. */
function rayoCaja(o: V3, d: V3, c: Caja): number {
  let a = 0, b = Infinity;
  for (const [p, v, min, max] of [[o.x, d.x, c.x - c.w / 2, c.x + c.w / 2], [o.y, d.y, c.y, c.y + c.h], [o.z, d.z, c.z - c.d / 2, c.z + c.d / 2]] as const) {
    if (Math.abs(v) < 1e-9) { if (p < min || p > max) return Infinity; continue; }
    const t1 = (min - p) / v, t2 = (max - p) / v;
    a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2));
    if (a > b) return Infinity;
  }
  return a;
}
/** Distancia al primer muro, caja o piso. */
export function rayoMapa(o: V3, d: V3, max: number): number {
  let t = d.y < -1e-9 ? Math.min(max, -o.y / d.y) : max;
  t = porRayo(o.x, o.z, d.x, d.z, t, (l, tope) => { for (const c of l) tope = Math.min(tope, rayoCaja(o, d, c)); return tope; });
  return Math.max(0, t);
}
/** Distancia al cuerpo (cilindro parado en `p`), o Infinity. */
export function rayoCuerpo(o: V3, d: V3, p: V3 & { alto: number; talla?: number }): number {
  const R = RADIO * (p.talla ?? 1);
  const x = o.x - p.x, z = o.z - p.z, a = d.x * d.x + d.z * d.z;
  let e = 0, s = Infinity;
  if (a > 1e-9) {
    const b = x * d.x + z * d.z, disc = b * b - a * (x * x + z * z - R * R);
    if (disc < 0) return Infinity;
    const r = Math.sqrt(disc); e = (-b - r) / a; s = (-b + r) / a;
  } else if (x * x + z * z > R * R) return Infinity;
  if (Math.abs(d.y) > 1e-9) { const t1 = (p.y - o.y) / d.y, t2 = (p.y + p.alto - o.y) / d.y; e = Math.max(e, Math.min(t1, t2)); s = Math.min(s, Math.max(t1, t2)); }
  else if (o.y < p.y || o.y > p.y + p.alto) return Infinity;
  return s < 0 || e > s ? Infinity : Math.max(0, e);
}
const libre = (a: V3, b: V3) => { const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); return l < 0.01 || rayoMapa(a, { x: (b.x - a.x) / l, y: (b.y - a.y) / l, z: (b.z - a.z) / l }, l) >= l - 0.05; };

export const rumbo = (yaw: number, pitch: number): V3 => ({ x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
const mas = (o: V3, d: V3, t: number): V3 => ({ x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t });

/** Dónde quedan los ojos según su alto. */
export const ojosDe = (p: V3 & { alto: number }): V3 => ({ x: p.x, y: p.y + p.alto * 0.72, z: p.z });
/** Cámara al hombro o, con `primera`, desde los ojos. `k`: 0 desde la cadera, 1 con la mira puesta. La usan la pantalla y las reglas: la bala va a donde marca la mira. */
export function camaraDe(p: V3 & { alto: number }, yaw: number, pitch: number, k: number, primera = false): { pos: V3; dir: V3; atras: number } {
  const dir = rumbo(yaw, pitch), der = { x: -Math.cos(yaw), y: 0, z: Math.sin(yaw) };
  if (primera) return { pos: { ...ojosDe(p), y: p.y + p.alto * 0.8 }, dir, atras: 0 };
  const eje = { x: p.x, y: p.y + p.alto * 0.8 + 0.3, z: p.z }, grande = Math.max(0, p.alto - ALTO), /* Hulk y los gigantes tapan más */ lado = 1.15 + 0.3 * k + grande * 0.9, lejos = 5 - 1.7 * k + grande * 2.6;
  const hombro = mas(eje, der, Math.max(0, Math.min(lado, rayoMapa(eje, der, lado + 0.3) - 0.3)));
  const atrasDir = { x: -dir.x, y: -dir.y, z: -dir.z }, atras = Math.max(0.2, Math.min(lejos, rayoMapa(hombro, atrasDir, lejos + 0.3) - 0.3));
  return { pos: mas(hombro, atrasDir, atras), dir, atras };
}
/** El telescopio siempre se ve desde los ojos, aunque se juegue en tercera persona. */
export const enPrimera = (primera: boolean, arma: ArmaId, k: number) => primera || (ARMAS[arma].mira === "telescopio" && k > 0.55);

// ---------- Moverse ----------
export interface Trepa { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; t: number; dura: number }
export interface Cubierta { /** Caja y lado (la normal ve hacia afuera). */ b: number; nx: number; nz: number; /** Segundos empujando para despegarse. */ sale: number }
export interface Cuerpo extends V3 {
  vx: number; vy: number; vz: number; piso: boolean; /** Alto de ahora: cambia poco a poco al agacharse. */ alto: number;
  /** 0 a 1. Correr y saltar lo gastan; en ceros hay que descansar hasta un cuarto. */ aguante: number; descansa: number; cansado: boolean; corriendo: boolean;
  trepa: Trepa | null; escala: number; cubre: Cubierta | null; /** Segundos que sigue asomado después de tirar. */ asoma: number;
  /** Su poder: qué hace, carga (1 = listo), segundos que le quedan puesto y cuántas veces lo ha usado. */ clase: Clase; carga: number; activo: number; usos: number;
  /** Tamaño (1 normal), a dónde lo lleva el gancho, y segundos que sigue lento o aventado por el poder de otro. */ talla: number; gancho: V3 | null; frio: number; aventado: number;
  /** Ya usó el segundo salto en este vuelo; segundos que le quedan rodando y hacia dónde. */ doble: boolean; rueda: number; rumbo: number;
  /** Cómo baja de la nave y en qué va: 0 ya en tierra, 1 en la nave, 2 cayendo, 3 frenando. */ bajada: Bajada; cae: 0 | 1 | 2 | 3;
  /** Noqueado: solo se arrastra. */ noq: boolean;
  /** Cómo vuela (nulo: no vuela), si va volando y lo que le queda de tanque (0 a 1). */ vuelo: ModoVuelo | null; vuela: boolean; gas: number;
  /** En qué se transforma, medidor para hacerlo (0 a 1), segundos que le quedan transformado y segundos de cansancio al terminar. */ forma: Forma | null; furia: number; puesta: number; agota: number;
  /** Segundos que le faltan para soltar el rayo del Rompetormentas: mientras, no se mueve. */ prepara: number;
  /** Segundos que le quedan de partículas Pym: positivos, gigante; negativos, chico. */ pym: number;
  /** Ya encontró una caja o un arma: antes no puede disparar ni usar su poder. */ listo: boolean; /** Segundos para volver a lanzar su poder mientras le dura. */ pausa: number; /** El segundo salto fue con el rayo. */ mega: boolean;
  /** Trae telaraña o cable para columpiarse; de dónde cuelga, con el largo que lleva la cuerda, al que va a quedar y los segundos que lleva. */ cable: boolean; cuelga: Cuelga | null;
  /** Protagonista con reglas propias (nulo: ninguna). Flash, qué tan embalado va (0 a 1); segundos de su salto con garras. */ prota: Prota | null; racha: number; zarpa: number;
  /** Lo que le hizo un protagonista, en segundos: en cámara lenta, pegado al piso y bailando. */ lento: number; pegado: number; baila: number; /** Sostenido en el aire y con los poderes apagados. */ alzado: number; mudo: number; /** Venom trepando: rumbo de la pared. */ pared: number | null;
  /** Sale contra los demás (Sonic hecho bolita, Omni-Man); segundos aturdido; Harley ya dio su voltereta de más. */ bola: boolean; mareo: number; extra: boolean;
  /** Ya pasó la espera: antes no hay poderes ni transformaciones (las armas van con `listo`). */ conPoder: boolean; /** Regla del poder: 0 normal, 1 recarga al triple, 2 sin límite. */ ritmo: 0 | 1 | 2;
  /** Medidor del rayo contra el piso (0 a 1) y si lo está usando para frenar; segundos que le faltan a la recarga del rayo. */ impulso: number; frenando: boolean; recargaRayo: number;
  /** Brinco de lado: segundos que le quedan, con signo (positivo, a la derecha). Volando desde la nave: saltar lo regresa a la caída. */ esquiva: number; planea: boolean;
  /** Auto en el que va (0: a pie) y su lugar (0 maneja). */ auto: number; asiento: number;
}
export interface Cuelga extends V3 { l: number; meta: number; t: number }
export const cuerpoEn = (x: number, z: number, y = 0, clase: Clase = "rapido"): Cuerpo => ({ x, y, z, vx: 0, vy: 0, vz: 0, piso: true, alto: ALTO, aguante: 1, descansa: 0, cansado: false, corriendo: false, trepa: null, escala: -1, cubre: null, asoma: 0, clase, carga: 0.5, activo: 0, usos: 0, talla: 1, gancho: null, frio: 0, aventado: 0, doble: false, rueda: 0, rumbo: 0, bajada: "paracaidas", cae: 0, noq: false, vuelo: null, vuela: false, gas: 1, forma: null, furia: 0, puesta: 0, agota: 0, prepara: 0, pym: 0, listo: true, pausa: 0, mega: false, cable: false, cuelga: null, prota: null, racha: 0, zarpa: 0, lento: 0, pegado: 0, baila: 0, alzado: 0, mudo: 0, pared: null, bola: false, mareo: 0, extra: false, conPoder: true, ritmo: 0, impulso: 1, frenando: false, recargaRayo: 0, esquiva: 0, planea: false, auto: 0, asiento: 0 });
/** Su tamaño de siempre: Yoda es chaparro. */
export const tallaBase = (c: Pick<Cuerpo, "prota">) => (c.prota === "maestro" ? CHAPARRO : 1);
/** La forma que trae puesta ahora. */
export const formaAhora = (c: Pick<Cuerpo, "forma" | "puesta">): Forma | null => (c.puesta > 0 ? c.forma : null);
/** Lo que hace su poder en este momento; nulo si transformado no tiene. */
const claseDe = (c: Cuerpo): Clase | null => { const f = formaAhora(c); return f ? FORMA[f].clase : c.clase; };
/** Ant-Man chiquito (también mientras no cabe para crecer). */
const chiquito = (c: Pick<Cuerpo, "prota" | "talla">) => c.prota === "hormiga" && c.talla < 0.8;
/** Cómo sale contra los demás: hecho bolita, volando o cargando con el escudo. */
const bolaDe = (c: Cuerpo) => (formaAhora(c) === "carga" ? CARGA : BOLA[c.clase]);
/** Con qué pega quien no usa armas: Hulk, en llamas o las garras. */
export const ataqueDe = (c: Pick<Cuerpo, "forma" | "puesta" | "prota">) => { const f = formaAhora(c); return c.prota === "garras" ? GARRAS : f && FORMA[f].ataque; };
export const sinArmas = (c: Pick<Cuerpo, "forma" | "puesta" | "prota">) => !!ataqueDe(c);
/** Lo que manda cada quien. Los botones de un toque son contadores: así no se pierde ni se repite ninguno. */
export interface Entrada {
  mx: number; mz: number; yaw: number; pitch: number; tira: boolean; mira: boolean; corre: boolean; camina: boolean; primera: boolean;
  /** 0 de pie, 1 agachado, 2 acostado. */ postura: number;
  salta: number; recarga: number; usa: number; cura: number; cubre: number; /** Jalones del gatillo. */ tiros: number; arma: number; poder: number; rueda: number; /** Trae a un rival en la mira al alcance del gancho: lo jala en vez de irse él. */ jala: boolean; /** Sostenido al volar: 1 sube, -1 baja. */ sube: number;
  /** Hora de la partida que veía en su pantalla al mandar esto. */ v: number;
  /** Veces que ha usado la mochila y qué pidió la última (arena-botin.ts). */ bolsa: number; obj: number;
  /** En auto: freno de mano (sostenido) y veces que ha cambiado de estación. */ freno: boolean; radio: number;
}
export const QUIETO: Readonly<Entrada> = { mx: 0, mz: 0, yaw: 0, pitch: 0, tira: false, mira: false, corre: false, camina: false, primera: false, postura: 0, salta: 0, recarga: 0, usa: 0, cura: 0, cubre: 0, tiros: 0, arma: 0, poder: 0, rueda: 0, jala: false, sube: 0, v: 0, bolsa: 0, obj: 0, freno: false, radio: 0 };
export const PITCH_MAX = 1.2;
/** Brinco de lado al esquivar: segundos, velocidad, salto y aguante que cuesta. */
export const LADO = { dura: 0.35, vel: 11, alza: 6, gasta: 0.12 };
/** La bajada se abre sola hasta esta altura; antes, se abre y se cierra con saltar. */
export const AUTO_ABRE = 9;

export function leerEntrada(d: Record<string, unknown>): Entrada | null {
  const n = (k: string, max: number) => { const v = d[k]; return typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max ? v : NaN; };
  const cuenta = (k: string) => { const v = n(k, 1e9); return Number.isInteger(v) && v >= 0 ? v : NaN; };
  const e: Entrada = { mx: n("mx", 1.01), mz: n("mz", 1.01), yaw: n("yaw", 1e4), pitch: n("pitch", 1.6), tira: d.tira === 1, mira: d.mira === 1, corre: d.corre === 1, camina: d.camina === 1, primera: d.primera === 1, postura: cuenta("postura"), cubre: cuenta("cubre"), poder: cuenta("poder"), rueda: cuenta("rueda"), jala: d.jala === 1, sube: n("sube", 1), tiros: cuenta("tiros"),
    salta: cuenta("salta"), recarga: cuenta("recarga"), usa: cuenta("usa"), cura: cuenta("cura"), arma: cuenta("arma"), v: n("v", 1e9), bolsa: cuenta("bolsa"), obj: cuenta("obj"), freno: d.freno === 1, radio: cuenta("radio") };
  for (const v of Object.values(e)) if (typeof v === "number" && Number.isNaN(v)) return null;
  if (e.arma >= LISTA_ARMAS.length || e.postura > 2 || e.obj > 299) return null;
  e.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, e.pitch));
  return e;
}
/** Nombre y personaje de quien entra. */
export function leerHola(d: Record<string, unknown>): { nombre: string; personaje: string } | null {
  if (typeof d.nombre !== "string" || typeof d.personaje !== "string" || !/^[a-z0-9-]{1,40}$/.test(d.personaje)) return null;
  return { nombre: d.nombre.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 14) || "Jugador", personaje: d.personaje };
}

export function suelo(x: number, z: number, y: number): number {
  let s = 0; const r = RADIO * 0.7;
  for (const c of cajasEn(x, z)) { const t = c.y + c.h; if (t > s && t <= y + ESCALON && Math.abs(x - c.x) < c.w / 2 + r && Math.abs(z - c.z) < c.d / 2 + r) s = t; }
  return s;
}
const toca = (c: Caja, x: number, z: number, r: number) => Math.abs(x - c.x) < c.w / 2 + r && Math.abs(z - c.z) < c.d / 2 + r;
/** ¿Cabe un cuerpo de ese alto parado ahí? */
const cabe = (x: number, z: number, y: number, alto: number) => !cajasEn(x, z).some(c => c.y < y + alto - 0.02 && c.y + c.h > y + 0.05 && toca(c, x, z, RADIO * 0.7));
/** Hacia dónde empuja la palanca, en el mundo (0 a 1 de largo). */
function empuje(e: Pick<Entrada, "mx" | "mz" | "yaw">): { x: number; z: number; l: number } {
  const n = Math.max(1, Math.hypot(e.mx, e.mz)), s = Math.sin(e.yaw), k = Math.cos(e.yaw), x = (s * e.mz - k * e.mx) / n, z = (k * e.mz + s * e.mx) / n; return { x, z, l: Math.hypot(x, z) };
}
/** La orilla que alcanza enfrente, si arriba hay lugar para él. */
function orilla(c: Cuerpo, dx: number, dz: number, minimo: number): Trepa | null {
  const px = c.x + dx * (RADIO + 0.5), pz = c.z + dz * (RADIO + 0.5); let mejor: Trepa | null = null;
  for (const b of cajasEn(px, pz)) {
    const y1 = b.y + b.h, sube = y1 - c.y; if (sube < minimo || sube > ALCANCE || !toca(b, px, pz, 0) || (mejor && y1 <= mejor.y1)) continue;
    const dentro = (v: number, m: number, w: number) => Math.max(m - w / 2 + 0.05, Math.min(m + w / 2 - 0.05, v)), x1 = dentro(c.x + dx * (RADIO + 0.75), b.x, b.w), z1 = dentro(c.z + dz * (RADIO + 0.75), b.z, b.d);
    if (cabe(x1, z1, y1, ALTURAS[1]) && cabe(c.x, c.z, y1 - 1, 1.5)) mejor = { x0: c.x, y0: c.y, z0: c.z, x1, y1, z1, t: 0, dura: 0.28 + 0.17 * sube };
  }
  return mejor;
}
/** La pared a la que se puede pegar, si la tiene junto. */
export function paredCerca(c: V3): Cubierta | null {
  let m: Cubierta | null = null, cual = 1.5;
  cajasMapa(c.x, c.z).forEach(b => {
    if (b.y > c.y + 0.6 || b.y + b.h < c.y + 1.1) return; const dx = c.x - b.x, dz = c.z - b.z, fx = Math.abs(dx) - b.w / 2, fz = Math.abs(dz) - b.d / 2;
    if (fx > 0 && fz < 0 && b.d > 1.2 && fx < cual) { cual = fx; m = { b: CAJAS.indexOf(b), nx: Math.sign(dx), nz: 0, sale: 0 }; }
    if (fz > 0 && fx < 0 && b.w > 1.2 && fz < cual) { cual = fz; m = { b: CAJAS.indexOf(b), nx: 0, nz: Math.sign(dz), sale: 0 }; }
  });
  return m;
}
/** La cobertura le llega al pecho: agachado lo tapa y apuntando se asoma por arriba. */
export const cubreBajo = (c: Cuerpo) => !!c.cubre && CAJAS[c.cubre.b]!.y + CAJAS[c.cubre.b]!.h < c.y + 2.3;

/** Cubierto no puede tirar hasta que se asoma: si no, le daría a su propia pared. */
function asomado(c: Cuerpo, e: Entrada): boolean {
  if (!c.cubre) return true; if (cubreBajo(c)) return e.postura > 0 || c.alto > 2.65 * c.talla;
  const b = CAJAS[c.cubre.b]!, porX = c.cubre.nz !== 0, medio = (porX ? b.w : b.d) / 2, s = Math.abs(porX ? c.x - b.x : c.z - b.z); return s < medio - 1.25 || s > medio + 0.4;
}
/** Hasta dónde lo llevaría el gancho con esa mira; nulo si no hay de dónde agarrarse. */
export function engancha(c: Cuerpo, e: Pick<Entrada, "yaw" | "pitch" | "mira" | "primera">): V3 | null {
  const k = camaraDe(c, e.yaw, e.pitch, e.mira ? 1 : 0, e.primera), o = mas(k.pos, k.dir, k.atras), A = PODER.gancho.alcance, t = rayoMapa(o, k.dir, A); if (t >= A) return null;
  const q = mas(o, k.dir, Math.max(0, t - 0.8)), y = Math.max(0, q.y - 1); return Math.hypot(q.x - c.x, y - c.y, q.z - c.z) < 3.5 ? null : { ...q, y };
}
/** ¿Puede usar su poder ahora? Lo revisan igual las reglas, la pantalla y la CPU. */
const libreDeManos = (c: Cuerpo, curando: boolean) => !c.cae && !c.noq && !c.cuelga && !c.trepa && c.escala < 0 && !c.gancho && c.rueda <= 0 && c.prepara <= 0 && c.baila <= 0 && c.zarpa <= 0 && c.alzado <= 0 && c.mudo <= 0 && c.mareo <= 0 && !curando;
/** ¿Le queda poder? El rayo continuo prende y apaga cuando sea; los que se lanzan se repiten mientras duran; los demás esperan la carga completa. */
export const quedaPoder = (c: Cuerpo) => { const k = claseDe(c); return !!k && c.conPoder && (k === "laser" ? c.activo > 0 || (!c.recargaRayo && c.carga > LASER.minimo) : c.activo > 0 ? PODER[k].cada > 0 && c.pausa <= 0 : c.carga >= 1); };
export const puedePoder = (c: Cuerpo, e: Entrada, curando: boolean) => { const k = claseDe(c); return !!k && libreDeManos(c, curando) && quedaPoder(c) && (!APUNTA.has(k) || asomado(c, e)) && (k !== "gancho" || e.jala || !!engancha(c, e)); };
/** Segundos que dura transformado. */
export const duraDe = (c: Pick<Cuerpo, "forma" | "prota">) => (c.prota && PROTA[c.prota].dura) || FORMA[c.forma!].dura;
/** Con el medidor lleno, el mismo botón del poder lo transforma. */
export const puedeForma = (c: Cuerpo, curando: boolean) => !!c.forma && c.conPoder && c.furia >= 1 && c.puesta <= 0 && c.agota <= 0 && libreDeManos(c, curando);
/** La parte del poder que mueve o cambia su propio cuerpo; lo que les hace a los demás va en `lanzar`. */
function pasoPoder(c: Cuerpo, e: Entrada, p: Entrada, curando: boolean, dt: number) {
  if (c.frio > 0) c.frio -= dt; if (c.aventado > 0) c.aventado -= dt; if (c.pausa > 0) c.pausa -= dt;
  const veces = c.ritmo === 1 ? 3 : 1, rayo = c.clase === "laser";
  if (c.recargaRayo > 0) { c.recargaRayo = Math.max(0, c.recargaRayo - dt * veces); if (!c.recargaRayo) c.carga = 1; }
  if (c.activo > 0) { if (!(rayo && c.ritmo === 2)) c.activo = Math.max(0, c.activo - dt * (c.prota === "optico" ? VISOR.gasta : 1)); if (rayo) c.carga = c.activo / PODER.laser.dura; if (c.clase === "invisible" && c.listo && (e.tira || e.tiros !== p.tiros)) { c.carga = Math.min(0.9, c.activo / PODER.invisible.dura); c.activo = 0; } }
  else if (c.ritmo === 2) c.carga = rayo || c.pausa <= 0 ? 1 : 0;
  else if (!rayo) c.carga = Math.min(1, c.carga + dt * veces / (c.puesta > 0 ? FORMA[c.forma!].recarga : PODER[c.clase].recarga)); // el rayo no se llena solo: se recarga
  if (c.puesta > 0) { c.puesta = Math.max(0, c.puesta - dt); if (c.puesta <= 0 && !FORMA[c.forma!].corta) { c.agota = CANSADO; c.carga = Math.min(c.carga, 0.5); if (c.vuela) { c.vuela = false; c.doble = true; } } }
  else if (c.forma) c.furia = c.ritmo === 2 && c.conPoder ? 1 : Math.min(1, c.furia + dt * FURIA.seg * veces);
  if (e.poder !== p.poder && puedeForma(c, curando)) {
    Object.assign(c, { puesta: duraDe(c), furia: 0, activo: 0, carga: FORMA[c.forma!].corta ? c.carga : 1, cubre: null, pym: 0 });
    if (c.forma === "fuego") Object.assign(c, { vuelo: "fuego", vuela: true, piso: false, vy: 15 });
    if (c.forma === "meteoro") Object.assign(c, { vuela: false, piso: false, vx: 0, vz: 0, vy: 27 });
    if (c.forma === "carga") Object.assign(c, { bola: true, rueda: CARGA.dura, rumbo: e.yaw });
  } else if (e.poder !== p.poder && puedePoder(c, e, curando)) {
    const clase = claseDe(c)!, d = PODER[clase]; if (clase === "laser") { c.activo = c.activo > 0 ? 0 : c.carga * d.dura; return; } if (c.activo <= 0) { c.carga = 0; if (c.puesta <= 0) c.activo = d.dura; } if (c.puesta <= 0) c.pausa = d.cada; if (c.ritmo === 2) c.pausa = 0.6; c.usos++;
    if (clase === "vuelo") { const m = empuje(e); c.cubre = null; c.piso = false; c.vy = 16; if (m.l > 0.2) { c.vx = m.x * 9; c.vz = m.z * 9; } }
    if (clase === "gancho" && !e.jala) { c.gancho = engancha(c, e); c.cubre = null; c.vuela = false; }
    if (clase === "zarpazo") Object.assign(c, { zarpa: ZARPA.dura, cubre: null, piso: false, vx: Math.sin(e.yaw) * ZARPA.vel, vz: Math.cos(e.yaw) * ZARPA.vel, vy: ZARPA.sube });
    if (clase === "giro") Object.assign(c, { zarpa: GIRO.dura, cubre: null, piso: false, vx: Math.sin(e.yaw) * GIRO.vel, vz: Math.cos(e.yaw) * GIRO.vel, vy: GIRO.sube });
    if (clase === "jet") Object.assign(c, { vuelo: "mochila", vuela: true, gas: 1, cubre: null, piso: false, vy: 13 });
    if (clase === "repulsor") { const f = rumbo(e.yaw, e.pitch); Object.assign(c, { cubre: null, piso: false, aventado: 0.35, vx: -f.x * HIERRO.patea, vz: -f.z * HIERRO.patea, vy: Math.max(4, -f.y * HIERRO.patea) }); if (c.vuela && c.puesta <= 0) c.gas = Math.max(0, c.gas - HIERRO.tiro); }
    if (BOLA[clase]) Object.assign(c, { bola: true, rueda: BOLA[clase]!.dura, rumbo: e.yaw, cubre: null });
  }
  // Tamaño: crece solo si cabe ahí parado.
  if (c.pym) c.pym = Math.sign(c.pym) * Math.max(0, Math.abs(c.pym) - dt);
  const meta = c.puesta > 0 ? FORMA[c.forma!].talla * tallaBase(c) : c.pym ? (c.pym > 0 ? TALLA.gigante! : TALLA.chico!) : c.activo > 0 ? TALLA[c.clase] ?? 1 : tallaBase(c);
  if (meta !== c.talla) { const n = meta > c.talla ? Math.min(meta, c.talla + 2.5 * dt) : Math.max(meta, c.talla - 2.5 * dt), alto = c.alto * n / c.talla; if (n < c.talla || cabe(c.x, c.z, c.y, alto)) { c.talla = n; c.alto = alto; } }
  if (c.gancho) {
    const g = c.gancho, dx = g.x - c.x, dy = g.y - c.y, dz = g.z - c.z, l = Math.hypot(dx, dy, dz), v = 24, k = Math.min(1, v * dt / Math.max(l, 1e-6)), x0 = c.x, y0 = c.y, z0 = c.z;
    c.x += dx * k; c.z += dz * k; c.y += dy * k; if (dy > 0) for (const b of cajasEn(c.x, c.z)) if (b.y >= y0 + c.alto - 0.05 && b.y < c.y + c.alto && toca(b, c.x, c.z, RADIO * 0.7)) c.y = Math.max(y0, b.y - c.alto);
    separa(c); c.y = Math.max(c.y, suelo(c.x, c.z, Math.max(y0, c.y))); c.piso = false; const hizo = Math.hypot(c.x - x0, c.y - y0, c.z - z0);
    if (l < 1 || hizo < v * dt * 0.35 || (e.salta !== p.salta)) { c.gancho = null; c.vx = dx / Math.max(1, l) * 5; c.vz = dz / Math.max(1, l) * 5; c.vy = 7; } else { c.vx = dx / l * v; c.vy = dy / l * v; c.vz = dz / l * v; }
  }
}
/** Cae noqueado: suelta todo lo que estuviera haciendo. */
export function tumbar(c: Cuerpo) { Object.assign(c, { noq: true, prepara: 0, pym: 0, cuelga: null, trepa: null, cubre: null, gancho: null, escala: -1, vuela: false, doble: false, rueda: 0, activo: 0, puesta: 0, agota: 0, frio: 0, aventado: 0, asoma: 0, corriendo: false, alto: c.alto / c.talla * tallaBase(c), talla: tallaBase(c), racha: 0, zarpa: 0, lento: 0, pegado: 0, baila: 0, alzado: 0, mudo: 0, pared: null, bola: false, mareo: 0, extra: false, frenando: false, recargaRayo: 0, esquiva: 0, planea: false }); }
/** Todo lo que hace el cuerpo en un paso. Lo usan las reglas y el aparato de cada quien (para que su personaje responda sin esperar a la red). `p` es lo que mandaba en el paso anterior. */
export function andar(c: Cuerpo, e: Entrada, p: Entrada, curando: boolean, dt: number): void {
  if (c.auto) { c.alto = ALTO * tallaBase(c); c.vy = 0; c.piso = true; c.corriendo = false; c.asoma = 0; return; } // sentado: lo lleva el auto
  if (c.lento > 0) { c.lento -= dt; dt *= CAMARA_LENTA; }
  if (c.mudo > 0) c.mudo = Math.max(0, c.mudo - dt); c.pared = null; c.frenando = false; if (c.piso) { c.planea = false; c.impulso = Math.min(1, c.impulso + dt / LASER.llena); }
  if (formaAhora(c) === "combo") c.pegado = c.baila = c.mareo = c.alzado = 0; // nada interrumpe su combo
  if (c.alzado > 0) { c.alzado = Math.max(0, c.alzado - dt); Object.assign(c, { vx: 0, vz: 0, racha: 0, corriendo: false, vuela: false, cuelga: null, gancho: null, trepa: null, escala: -1, cubre: null, rueda: 0, vy: c.y - suelo(c.x, c.z, c.y) < ALZA.alto ? 4 : 0 }); vertical(c, dt); c.piso = false; return; }
  if (c.pegado > 0 || c.baila > 0 || c.mareo > 0) { c.pegado = Math.max(0, c.pegado - dt); c.baila = Math.max(0, c.baila - dt); c.mareo = Math.max(0, c.mareo - dt); c.bola = false; Object.assign(c, { vx: 0, vz: 0, racha: 0, vuela: false, cuelga: null, gancho: null, trepa: null, escala: -1, cubre: null, rueda: 0 }); e = { ...e, mx: 0, mz: 0, corre: false, salta: p.salta, rueda: p.rueda, cubre: p.cubre }; }
  // Recién destransformado: camina, sin correr, saltar ni rodar.
  if (c.agota > 0) { c.agota = Math.max(0, c.agota - dt); e = { ...e, corre: false, camina: true, salta: p.salta, rueda: p.rueda }; }
  if (c.prepara > 0) { c.prepara = Math.max(0, c.prepara - dt); e = { ...e, mx: 0, mz: 0, corre: false, salta: p.salta, rueda: p.rueda, cubre: p.cubre, poder: p.poder }; }
  if (c.forma === "fuego" && !c.cae) { c.vuelo = c.puesta > 0 ? "fuego" : null; if (!c.vuelo) c.vuela = false; } // solo vuela en llamas
  if (c.clase === "jet" && !c.cae) { // solo vuela mientras le dura; si aterriza antes, se calentó menos
    if (c.activo > 0 && c.piso) { c.carga = 0.8 * c.activo / PODER.jet.dura; c.activo = 0; } c.vuelo = c.activo > 0 ? "mochila" : null; if (!c.vuelo && c.vuela) { c.vuela = false; c.doble = true; }
  }
  const salta = e.salta !== p.salta, m = empuje(e); c.asoma = e.tira || e.tiros !== p.tiros ? 0.5 : Math.max(0, c.asoma - dt); const asoma = e.mira || c.asoma > 0;
  if (c.descansa > 0) c.descansa -= dt; else c.aguante = Math.min(1, c.aguante + dt / 4);
  if (c.cansado && c.aguante >= 0.25) c.cansado = false;
  c.corriendo = false; if (c.cae) { caer(c, e, salta, m, dt); return; }
  if (c.noq) { c.alto = Math.max(ALTURAS[2], c.alto - 6 * dt); mover(c, e, VEL.acostado, false, dt); return; }
  if (c.vuelo && c.piso) c.gas = Math.min(1, c.gas + dt / VUELO[c.vuelo].recarga * (c.prota === "acero" ? REPONE_VUELO : c.prota === "hierro" ? HIERRO.repone : 1));
  pasoPoder(c, e, p, curando, dt); if (c.gancho) return;
  if (c.trepa) {
    const t = c.trepa; t.t += dt; const k = Math.min(1, t.t / t.dura), a = Math.min(1, k / 0.72), sube = a * a * (3 - 2 * a), va = Math.max(0, (k - 0.6) / 0.4);
    c.y = t.y0 + (t.y1 - t.y0) * sube; c.x = t.x0 + (t.x1 - t.x0) * va; c.z = t.z0 + (t.z1 - t.z0) * va; c.vx = c.vy = c.vz = 0; c.piso = false;
    if (k >= 1) { c.trepa = null; c.piso = true; c.doble = false; c.y = t.y1; } return;
  }
  if (c.zarpa > 0) { c.zarpa = Math.max(0, c.zarpa - dt); mover(c, { mx: 0, mz: 0, yaw: e.yaw }, 0, false, dt); if (c.piso) { c.zarpa = 0; c.vx *= 0.3; c.vz *= 0.3; } return; }
  // Rodar o esquivar: hacia donde empuja la palanca; sin empujar, hacia atrás.
  if (e.rueda !== p.rueda && c.rueda <= 0 && c.piso && c.escala < 0 && !curando && !c.cansado && c.aguante >= RUEDA.gasta) { c.rueda = RUEDA.dura; c.rumbo = m.l > 0.2 ? Math.atan2(m.x, m.z) : e.yaw + Math.PI; c.cubre = null; c.aguante -= RUEDA.gasta; c.descansa = 0.7; }
  // Esquivar de lado: apuntando, palanca a un lado y saltar. No pierde el rumbo de la mira.
  if (salta && e.mira && Math.abs(e.mx) > 0.6 && c.piso && !c.esquiva && c.rueda <= 0 && c.escala < 0 && !curando && !c.cansado && c.aguante >= LADO.gasta) { const s = Math.sign(e.mx); Object.assign(c, { esquiva: s * LADO.dura, cubre: null, piso: false, vy: LADO.alza, vx: -Math.cos(e.yaw) * s * LADO.vel, vz: Math.sin(e.yaw) * s * LADO.vel }); c.aguante -= LADO.gasta; c.descansa = 0.7; return; }
  if (c.esquiva) { const s = Math.sign(c.esquiva); c.esquiva = s * Math.max(0, Math.abs(c.esquiva) - dt); mover(c, { mx: s, mz: 0, yaw: e.yaw }, LADO.vel, false, dt); if (!c.esquiva) { c.vx *= 0.3; c.vz *= 0.3; } return; }
  if (c.rueda > 0) {
    const r = c.bola ? bolaDe(c) : undefined, v = (r ? r.vel : 4.5 + 8 * c.rueda / RUEDA.dura) * (c.frio > 0 ? 0.5 : 1); if (r) c.rumbo += Math.max(-r.gira * dt, Math.min(r.gira * dt, cerca(c.rumbo, e.yaw))); c.rueda = Math.max(0, c.rueda - dt); if (c.rueda <= 0) c.bola = false; c.alto = Math.max(1.3 * c.talla, c.alto - 9 * dt);
    c.vx = Math.sin(c.rumbo) * v; c.vz = Math.cos(c.rumbo) * v; mover(c, { mx: 0, mz: 1, yaw: c.rumbo }, v, false, dt); return;
  }
  if (c.planea && salta) { Object.assign(c, { planea: false, vuela: false, cae: 2 }); return; } // bajando de la nave, el mismo botón apaga el vuelo
  if (c.vuela) { volar(c, e, dt); return; }
  if (c.cuelga) { columpiar(c, salta, m, dt); return; }
  // Alto: baja siempre; para subir tiene que haber lugar arriba.
  const quiere = (ALTURAS[Math.max(e.postura, cubreBajo(c) && !asoma ? 1 : 0)] ?? ALTO) * c.talla;
  if (quiere < c.alto) c.alto = Math.max(quiere, c.alto - 6 * dt); else if (quiere > c.alto && cabe(c.x, c.z, c.y, Math.min(quiere, c.alto + 0.12))) c.alto = Math.min(quiere, c.alto + 6 * dt);
  const enPie = c.alto > 2.2 * c.talla;
  // Escalera de mano: se toma al caminar hacia ella; adelante sube y atrás baja.
  if (c.escala < 0 && m.l > 0.4 && !c.cubre) c.escala = ESCALERAS.findIndex(s => { const f = (c.x - s.x) * s.nx + (c.z - s.z) * s.nz, l = Math.abs((c.x - s.x) * s.nz - (c.z - s.z) * s.nx); return f > 0 && f < 1.05 && l < 0.7 && c.y < s.h - 1.2 && m.x * -s.nx + m.z * -s.nz > 0.5; });
  if (c.escala >= 0) {
    const s = ESCALERAS[c.escala]!, sube = Math.abs(e.mz) > 0.15 ? e.mz * VEL.escalera : 0; c.x += (s.x + s.nx * 0.72 - c.x) * Math.min(1, dt * 14); c.z += (s.z + s.nz * 0.72 - c.z) * Math.min(1, dt * 14);
    if (salta) { c.escala = -1; c.piso = false; c.vx = s.nx * 5; c.vz = s.nz * 5; c.vy = 4; return; }
    c.y += sube * dt; c.vx = c.vz = 0; c.vy = sube; c.piso = false; const abajo = suelo(c.x, c.z, c.y);
    if (c.y >= s.h - 1.3) { c.escala = -1; c.trepa = { x0: c.x, y0: c.y, z0: c.z, x1: s.x - s.nx * 0.95, y1: s.h, z1: s.z - s.nz * 0.95, t: 0, dura: 0.5 }; }
    else if (c.y <= abajo) { c.y = abajo; c.vy = 0; if (sube < 0) { c.escala = -1; c.piso = true; } }
    return;
  }
  // Pegarse a una pared.
  if (e.cubre !== p.cubre && formaAhora(c) !== "odin") c.cubre = c.cubre || !c.piso ? null : paredCerca(c);
  if (c.cubre) {
    const q = c.cubre, b = CAJAS[q.b]!, porX = q.nz !== 0, medio = (porX ? b.w : b.d) / 2, centro = porX ? b.x : b.z, afuera = m.x * q.nx + m.z * q.nz; let s = porX ? c.x : c.z;
    q.sale = afuera > 0.6 && !asoma ? q.sale + dt : 0;
    if (salta || e.corre || q.sale > 0.22 || !c.piso) c.cubre = null;
    else {
      const antes = s, borde = medio - 0.35, orillado = Math.abs(s - centro) > borde - 0.9, lado = Math.sign(s - centro) || 1;
      if (asoma && orillado && !cubreBajo(c)) { const meta = centro + lado * (medio + 0.8); s += Math.max(-6 * dt, Math.min(6 * dt, meta - s)); } // se asoma por la esquina
      else if (Math.abs(s - centro) > borde + 0.01) s += Math.max(-6 * dt, Math.min(6 * dt, centro + lado * borde - s));
      else s = Math.max(centro - borde, Math.min(centro + borde, s + (porX ? m.x : m.z) * (e.postura === 2 ? VEL.acostado : VEL.cubierto) * dt));
      const pega = (porX ? b.d : b.w) / 2 + RADIO + 0.02, x = porX ? s : b.x + q.nx * pega, z = porX ? b.z + q.nz * pega : s, k = Math.min(1, dt * 14);
      const nx = porX ? x : c.x + (x - c.x) * k, nz = porX ? c.z + (z - c.z) * k : z, choca = { ...c, x: nx, z: nz }; separa(choca);
      if (Math.hypot(choca.x - nx, choca.z - nz) > 0.3) { c.vx = c.vz = 0; } else { c.x = choca.x; c.z = choca.z; c.vx = porX ? (s - antes) / dt : 0; c.vz = porX ? 0 : (s - antes) / dt; }
      c.y = suelo(c.x, c.z, c.y); c.vy = 0; return;
    }
  }
  // Correr gasta aguante y va hacia cualquier lado.
  c.corriendo = e.corre && c.prota !== "sith" && !c.cansado && enPie && m.l > 0.5 && !asoma && !curando;
  if (c.corriendo && c.prota !== "flash" && !(c.activo > 0 && c.clase === "rapido")) { c.aguante = Math.max(0, c.aguante - dt / 9); c.descansa = 0.7; if (c.aguante === 0) c.cansado = true; }
  const vel = velDe(c, e, curando) * (c.frio > 0 ? 0.45 : 1) * (c.activo <= 0 ? 1 : c.clase === "rapido" ? 1.5 : c.clase === "chico" ? 1.25 : 1) * (c.pym < 0 ? 1.25 : 1) * (1 + RACHA.tope * c.racha) * (c.prota === "garras" ? GARRAS.vel : c.prota === "sith" ? ALZA.vel : formaAhora(c) === "caceria" ? CAZA_VEL : formaAhora(c) === "combo" ? COMBO_VEL : c.prota === "erizo" ? (c.puesta > 0 ? ERIZO.super : ERIZO.vel) : c.prota === "forajido" && c.doble ? BOTAS.vel : c.prota === "antorcha" && c.doble ? PLANEA.vel : c.prota === "arbol" ? RAIZ.vel : chiquito(c) ? HORMIGA.vel : formaAhora(c) === "hulkbuster" ? BUSTER.vel : formaAhora(c) === "gigantesco" ? GIGANTE.vel : c.prota === "coloso" && c.puesta > 0 ? BANNER.vel : 1), x0 = c.x, z0 = c.z;
  const mira = Math.hypot(e.mx, e.mz) > 0.2 ? { x: m.x / m.l, z: m.z / m.l } : { x: Math.sin(e.yaw), z: Math.cos(e.yaw) };
  const t = salta && c.piso ? orilla(c, mira.x, mira.z, 0.9) : !c.piso && e.mz > 0.3 && c.vy < 6 ? orilla(c, mira.x, mira.z, 0.7) : null;
  if (t) { c.trepa = t; return; }
  // Venom sube por cualquier pared mientras empuje hacia ella; arriba, la orilla lo recibe.
  if (c.prota === "simbionte" && !c.piso && !salta && m.l > 0.4 && c.vy < TREPA_VEL + 1 && [0.6, 0.15].some(h => rayoMapa({ x: c.x, y: c.y + c.alto * h, z: c.z }, { x: m.x / m.l, y: 0, z: m.z / m.l }, RADIO + 0.35) < RADIO + 0.3)) { c.pared = Math.atan2(m.x, m.z); c.doble = false; c.vx = m.x * 2; c.vz = m.z * 2; c.vy = TREPA_VEL; c.x += c.vx * dt; c.z += c.vz * dt; separa(c); vertical(c, dt); c.piso = false; return; }
  if (salta && c.piso && enPie) { c.aguante = Math.max(0, c.aguante - 0.1); c.descansa = 0.7; }
  // Quien vuela, en vez del segundo salto, enciende su vuelo.
  if (salta && !c.piso && c.vuelo && c.gas > 0.12 && c.mudo <= 0) { c.vuela = true; c.doble = false; c.cubre = null; c.vy = Math.max(c.vy, 5); return; }
  // Quien trae telaraña o cable se cuelga; si no hay de dónde, le queda el segundo salto.
  if (salta && !c.piso && c.cable && enPie && (c.cuelga = agarre(c, e))) { c.doble = false; c.cubre = null; const k = Math.max(11, Math.hypot(c.vx, c.vz)), d = m.l > 0.2 ? { x: m.x / m.l, z: m.z / m.l } : { x: Math.sin(e.yaw), z: Math.cos(e.yaw) }; c.vx = d.x * k; c.vz = d.z * k; return; }
  // Segundo salto, en el aire: sube otra vez y sale hacia donde empuja la palanca.
  if (salta && !c.piso && (!c.doble || (c.prota === "arlequin" && !c.extra)) && enPie) { c.extra = c.doble; c.doble = true; c.vy = 9.5; c.mega = c.conPoder && c.clase === "laser" && c.impulso >= LASER.salto;
    if (c.mega) { c.vy = LASER.sube; c.impulso -= LASER.salto; } // el rayo contra el piso lo lanza al cielo
    const v = c.cable ? 13 : 9.5; /* sin de dónde colgarse, se jala hacia adelante */ if (m.l > 0.2) { c.vx = m.x / m.l * v; c.vz = m.z / m.l * v; } }
  // Cayendo de cualquier altura, sostener saltar lanza el rayo al piso y frena.
  if (c.clase === "laser" && e.sube > 0 && !c.piso && c.vy < -LASER.baja && c.impulso > 0) { c.vy = -LASER.baja; c.impulso = Math.max(0, c.impulso - LASER.frena * dt); c.frenando = true; }
  mover(c, e, c.doble ? Math.max(vel, 8) : vel, salta && enPie, dt); if (c.piso) c.doble = c.extra = false;
  // Flash agarra velocidad mientras corre sin chocar; al frenar la pierde.
  if (c.prota === "flash") c.racha = c.corriendo && Math.hypot(c.x - x0, c.z - z0) > vel * dt * 0.5 ? Math.min(1, c.racha + dt / RACHA.sube) : Math.max(0, c.racha - dt / RACHA.baja);
}
/** De dónde se cuelga: la orilla más alta que tenga enfrente, sin nada en medio. */
export function agarre(c: Cuerpo, e: Pick<Entrada, "yaw">): Cuelga | null {
  const ox = c.x + Math.sin(e.yaw) * 13, oz = c.z + Math.cos(e.yaw) * 13, mano = { x: c.x, y: c.y + c.alto, z: c.z }; let mejor: Cuelga | null = null, cual = Infinity;
  for (const b of CAJAS) {
    const y = b.y + b.h + 0.15; if (y < c.y + 3.6) continue;
    const x = Math.max(b.x - b.w / 2 + 0.1, Math.min(b.x + b.w / 2 - 0.1, ox)), z = Math.max(b.z - b.d / 2 + 0.1, Math.min(b.z + b.d / 2 - 0.1, oz)), h = Math.hypot(x - c.x, z - c.z); if (h < 4 || h > COLUMPIO.alcance) continue;
    const g = Math.abs(cerca(e.yaw, Math.atan2(x - c.x, z - c.z))), l = Math.hypot(h, y - mano.y), meta = Math.min(l, y - suelo(c.x, c.z, c.y) - c.alto - 0.5); if (g > 1.1 || meta < 1) continue;
    const vale = Math.hypot(x - ox, z - oz) - (y - c.y) * 0.6; if (vale < cual && libre(mano, { x, y, z })) { cual = vale; mejor = { x, y, z, l, meta, t: 0 }; }
  }
  return mejor;
}
export const COLUMPIO = { alcance: 26, dura: 2.6, recoge: 9, tope: 17 };
/** Péndulo: la cuerda lo sostiene de las manos y se recoge un poco. Otro salto, o llegar arriba del otro lado, lo suelta hacia adelante. */
function columpiar(c: Cuerpo, salta: boolean, m: { x: number; z: number }, dt: number) {
  const q = c.cuelga!, x0 = c.x, z0 = c.z; q.t += dt; q.l = Math.max(q.meta, q.l - COLUMPIO.recoge * dt); if (c.alto < ALTO * c.talla) c.alto = Math.min(ALTO * c.talla, c.alto + 6 * dt);
  c.vy -= GRAVEDAD * dt; c.vx += m.x * 9 * dt; c.vz += m.z * 9 * dt;
  const px = c.x + c.vx * dt, py = c.y + c.vy * dt, pz = c.z + c.vz * dt, dx = px - q.x, dy = py + c.alto - q.y, dz = pz - q.z, l = Math.hypot(dx, dy, dz), k = l > q.l ? q.l / l : 1;
  if (k < 1) { const v = (c.vx * dx + c.vy * dy + c.vz * dz) / l; if (v > 0) { const antes = Math.hypot(c.vx, c.vy, c.vz); c.vx -= v * dx / l; c.vy -= v * dy / l; c.vz -= v * dz / l; const s = Math.min(1.12, antes / Math.max(1, Math.hypot(c.vx, c.vy, c.vz))); c.vx *= s; c.vy *= s; c.vz *= s; } }
  const nx = q.x + dx * k, nz = q.z + dz * k; c.x = nx; c.z = nz; c.vy = (q.y + dy * k - c.alto - c.y) / dt; separa(c); const choca = Math.hypot(c.x - nx, c.z - nz) > 0.02, v = Math.max(-26, Math.min(20, c.vy)); c.vy = v;
  if (vertical(c, dt)) { c.cuelga = null; return; } c.piso = false;
  const lejos = (c.x - q.x) * c.vx + (c.z - q.z) * c.vz > 0, h = Math.hypot(c.x - x0, c.z - z0) / dt;
  if (salta || choca || q.t > COLUMPIO.dura || (lejos && Math.hypot(c.x - q.x, c.z - q.z) > (q.y - c.y - c.alto) * 1.1)) {
    c.cuelga = null; c.doble = false; const s = Math.min(COLUMPIO.tope, h * 1.1) / Math.max(1, Math.hypot(c.vx, c.vz)); if (!choca) { c.vx *= s; c.vz *= s; } c.vy = Math.max(choca ? 8 : 6, Math.min(11, c.vy + 4));
  }
}
/** Volar: hacia donde ve la cámara (viendo arriba, sube). Sosteniendo saltar sube, sosteniendo agacharse baja, y corriendo va más rápido. Termina al tocar el piso o sin tanque. */
function volar(c: Cuerpo, e: Entrada, dt: number) {
  const d = VUELO[c.vuelo!], v = rumbo(e.yaw, e.pitch), n = Math.max(1, Math.hypot(e.mx, e.mz)), mx = e.mx / n, mz = e.mz / n, quieto = Math.hypot(mx, mz) < 0.15 && !e.sube;
  if (c.puesta <= 0) c.gas = Math.max(0, c.gas - dt / d.seg * (quieto ? 0.6 : 1) * (c.prota === "acero" ? CANSA_VUELO : c.prota === "hierro" ? HIERRO.gasta : 1)); if (c.alto < ALTO * c.talla) c.alto = Math.min(ALTO * c.talla, c.alto + 6 * dt);
  if (c.gas <= 0) { c.vuela = false; c.doble = true; if (c.prota === "acero") c.agota = CANSADO; if (c.prota === "hierro") c.agota = HIERRO.agota; return; }
  const vel = d.vel * (e.mira ? 0.5 : e.corre ? 1.4 : 1) * (c.frio > 0 ? 0.45 : 1), k = Math.min(1, d.agil * dt), alza = v.y * mz + e.sube * 0.75, sube = c.y > TECHO_VUELO ? Math.min(0, alza) : alza;
  c.vx += ((v.x * mz - Math.cos(e.yaw) * mx) * vel - c.vx) * k; c.vz += ((v.z * mz + Math.sin(e.yaw) * mx) * vel - c.vz) * k; c.vy += (sube * vel - c.vy) * k;
  c.x += c.vx * dt; c.z += c.vz * dt; separa(c); if (vertical(c, dt)) c.vuela = false;
}
/** De la nave al piso. Viendo hacia abajo y empujando al frente se cae más rápido; jalando hacia atrás, más lento. El salto abre y cierra. */
function caer(c: Cuerpo, e: Entrada, salta: boolean, m: { x: number; z: number }, dt: number) {
  if (c.cae === 1) return; const b = BAJADA[c.bajada], alto = c.y - suelo(c.x, c.z, c.y);
  // Quien vuela puede soltarse a volar en cualquier momento; si no toca nada, aterriza solo.
  if (salta && c.vuelo && c.y < NAVE.alto - 3) { c.cae = 0; c.vuela = c.planea = true; c.gas = 1; return; }
  if (b.abre) { if (alto < AUTO_ABRE) c.cae = 3; else if (salta && c.y < NAVE.alto - 6) c.cae = c.cae === 2 ? 3 : 2; }
  const frena = c.cae === 3, lado = frena ? b.lado : c.bajada === "vuelo" ? 22 : 15, baja = frena ? b.baja : b.cae * (e.pitch < -0.45 && e.mz > 0.3 ? 1 : e.mz < -0.3 ? 0.55 : 0.72), k = Math.min(1, dt * (frena ? 4 : 1.8));
  c.vx += (m.x * lado - c.vx) * k; c.vz += (m.z * lado - c.vz) * k; c.vy += (-baja - c.vy) * k; c.x += c.vx * dt; c.z += c.vz * dt; separa(c);
  if (vertical(c, dt)) { c.cae = 0; if (b.golpe) { c.frio = b.golpe.frena; c.vx = c.vz = 0; } }
}
/** Sube o baja: topa con techos y regresa si ya pisó. */
function vertical(c: Cuerpo, dt: number): boolean {
  const y0 = c.y; c.piso = false; c.y += c.vy * dt;
  if (c.vy > 0) for (const b of cajasEn(c.x, c.z)) if (b.y >= y0 + c.alto - 0.05 && b.y < c.y + c.alto && toca(b, c.x, c.z, RADIO * 0.7)) { c.y = Math.max(y0, b.y - c.alto); c.vy = 0; }
  const s = suelo(c.x, c.z, Math.max(c.y, y0)); if (c.vy > 0 || c.y > s) return false;
  c.y = s; c.vy = 0; c.piso = true; c.doble = false; return true;
}
/** De lado se va igual de rápido que de frente; hacia atrás, un poco menos. */
export const velDe = (c: Pick<Cuerpo, "alto" | "corriendo" | "talla">, e: Pick<Entrada, "mx" | "mz" | "mira" | "camina">, curando: boolean) => {
  const v = c.alto < 1.4 * c.talla ? VEL.acostado : c.alto < 2.2 * c.talla ? VEL.agachado : curando ? VEL.cura : e.mira ? VEL.mira : c.corriendo ? VEL.corre : e.camina ? VEL.camina : VEL.trota;
  if (v === VEL.corre) return e.mz > 0.5 ? v : e.mz < -0.4 ? VEL.correAtras : VEL.correLado;
  return e.mz < -0.4 ? v * 0.85 : v;
};
/** Caminar, chocar, saltar y caer. */
export function mover(c: Cuerpo, e: Pick<Entrada, "mx" | "mz" | "yaw">, vel: number, salta: boolean, dt: number): void {
  const m = empuje(e), vuela = c.activo > 0 && c.clase === "vuelo" && !c.piso, a = c.zarpa > 0 ? 0 : Math.min(1, dt * (c.aventado > 0 ? 0.6 : c.piso ? (c.prota === "erizo" && c.rueda <= 0 && m.l * vel < Math.hypot(c.vx, c.vz) ? ERIZO.frena : c.prota === "coloso" && c.puesta > 0 ? BANNER.gira : 13) : 4)); if (vuela) vel = Math.max(vel, 8.5);
  c.vx += (m.x * vel - c.vx) * a; c.vz += (m.z * vel - c.vz) * a; c.x += c.vx * dt; c.z += c.vz * dt; separa(c);
  if (salta && c.piso) { c.vy = formaAhora(c as Cuerpo) === "hulk" ? HULK_SALTO : SALTO; c.piso = false; }
  const s0 = suelo(c.x, c.z, c.y);
  if (c.piso && c.y - s0 <= ESCALON + 0.01) { c.y = s0; c.vy = 0; return; }
  c.vy -= GRAVEDAD * dt; if (vuela) c.vy = Math.max(-2.2, c.vy); if (c.prota === "strange") c.vy = Math.max(-PORTAL.cae, c.vy); if (c.prota === "forajido" && c.doble && !c.noq) c.vy = Math.max(-BOTAS.cae, c.vy); if (c.prota === "antorcha" && c.doble && !c.noq) c.vy = Math.max(-PLANEA.cae, c.vy); const doble = c.doble; if (vertical(c, dt)) c.doble = doble;
}
/** Lo saca de las cajas en las que se haya metido. */
function separa(c: Pick<Cuerpo, "x" | "y" | "z" | "alto"> & Partial<Pick<Cuerpo, "prota" | "talla">>) {
  const R = c.prota === "hormiga" ? RADIO * Math.min(1, Math.max(0.45, c.talla ?? 1)) : RADIO; // chiquito cabe por huecos
  for (let i = 0; i < 2; i++) for (const b of cajasEn(c.x, c.z)) {
    if (b.y + b.h <= c.y + ESCALON || b.y >= c.y + c.alto) continue;
    const mw = b.w / 2, md = b.d / 2, dx = c.x - b.x, dz = c.z - b.z;
    if (Math.abs(dx) >= mw + R || Math.abs(dz) >= md + R) continue;
    if (Math.abs(dx) < mw && Math.abs(dz) < md) { // quedó adentro: sale por el lado más cercano
      if (mw - Math.abs(dx) < md - Math.abs(dz)) c.x = b.x + Math.sign(dx || 1) * (mw + R); else c.z = b.z + Math.sign(dz || 1) * (md + R);
      continue;
    }
    const px = Math.max(-mw, Math.min(mw, dx)), pz = Math.max(-md, Math.min(md, dz)), l = Math.hypot(dx - px, dz - pz);
    if (l < R && l > 0) { c.x = b.x + px + ((dx - px) / l) * R; c.z = b.z + pz + ((dz - pz) / l) * R; }
  }
  const M = MEDIO - RADIO; c.x = Math.max(-M, Math.min(M, c.x)); c.z = Math.max(-M, Math.min(M, c.z));
}

// ---------- Partida ----------
export interface Jugador extends Cuerpo {
  id: string; nombre: string; personaje: string; cpu: boolean; e: Entrada; previa: Entrada | null; /** Su estilo de pelea, y desde cuándo puede repetir su golpe y su caída. */ estilo: EstiloPelea | null; golpeDesde: number; caeDesde: number;
  vida: number; escudo: number; vivo: boolean; armas: ArmaId[]; arma: ArmaId; balas: Record<ArmaId, number>;
  /** Sable: en qué corte del combo va y cuándo lo tiró. */ tajo?: { n: number; t: number };
  recargaHasta: number; tiroDesde: number; /** Hasta cuándo vale el jalón que se dio mientras el arma no estaba lista. */ pide: number; /** 0 a 1: qué tan puesta tiene la mira. */ pone: number; curaHasta: number; botiquines: number; bajas: number; lugar: number;
  /** Los últimos lugares donde estuvo, para pegarle donde el otro lo veía. */ rastro: [number, number, number, number, number][]; /** Cuándo vuelven a quemar sus llamas. */ quema: number;
  /** Arma que pidió y todavía no puede sacar; hasta cuándo su arma de héroe anda en el aire; dónde caerá su rayo. */ quiere: ArmaId | null; fuera: number; marca: V3 | null; /** Cuántas armas carga además de la suya. */ cupo: number; propio: boolean;
  mente: Mente | null;
  /** Cartuchos de reserva; rareza de cada arma; lo que no cabe en los lugares rápidos; si ya usó su impulso en este salto; si trae columpio propio. */ reserva: Record<ConCartucho, number>; rareza: Partial<Record<ArmaId, number>>; guardadas: ArmaId[]; impulsado: boolean; cableSuyo: boolean;
  /** Equipo (sin equipos, cada quien el suyo); veces que lo han noqueado, segundos que aguanta, cuánto llevan levantándolo, quién lo noqueó y a quién levanta él. */ equipo: number; noqueos: number; sangra: number; levanta: number; noqDe: string | null; ayuda: string | null;
  /** Protagonistas: con cuánta vida empieza; hora del último daño; dónde ha estado (Flash); quién le apunta por la espalda y desde qué rumbo (Spider-Man); cuándo puede volver a cruzar un portal; quién lo soltó desde arriba. */ vidaMax: number; dolio: number; pasado: [number, number, number, number][]; aviso: { id: string; r: number } | null; cruzo: number; soltado: string | null;
  /** Hasta cuándo se le nota dónde está, aunque siga escondido. */ delatado?: number; /** Segunda tanda: 1 tapado por humo y 2 Loki quieto; quién lo sostiene y cuándo lo vuelve a lastimar; daño que guarda Pantera; si Deadpool ya se levantó y hasta cuándo no le pegan. */ oculto: 0 | 1 | 2; asido: { id: string; t: number } | null; guarda: number; volvio: boolean; salvo: number;
  /** Tercera tanda: anillos de Sonic; a quiénes ya les pegó en este salto o vuelta; qué equipo los ve tras las paredes (-1: todos) y hasta cuándo. */ anillos: number; tocados: string[]; marcado: { equipo: number; hasta: number } | null;
  /** Cierre: segundos que Groot lleva quieto; en qué carta va Gambito. */ quieto: number; cartas: number;
}
/** Copia de Loki: corre sola y se deshace de un golpe. `n`: cuál de sus figuras usa. */
export interface Copia extends Cuerpo { id: number; de: string; n: number; yaw: number; fin: number }
/** Lo que un protagonista deja en el mapa. `t`: cuándo pega (antes, solo avisa); `fin`: cuándo se quita. */
export interface Area extends V3 { id: number; k: TipoArea; de: string; t: number; fin: number; dados: string[]; /** Hacia dónde camina el ciervo; cuándo vuelve a pegar. */ d?: V3; tic?: number }
export interface CajaFalsa extends V3 { id: number; de: string; fin: number; mecha: number; /** Es un objeto cargado de Gambito. */ o?: boolean }
/** Muro de raíces: sus columnas chocan y tapan como cualquier caja. */
export interface Muro extends V3 { id: number; de: string; yaw: number; fin: number; c: Caja[] }
export interface Tela extends V3 { id: number; de: string; d: V3; fin: number; /** Es un misil: a quién persigue (nulo: a nadie). */ misil?: string | null }
export interface Portal { id: number; de: string; a: V3; b: V3; fin: number }
interface Mente { decide: number; blanco: string | null; desde: number; meta: V3 | null; lado: number; errX: number; errY: number; x: number; z: number; mide: number; atora: number; giro: number; baja: boolean; /** Qué tan lejos iba de donde quiere caer. */ dist: number; /** Con cuánta vida iba: si baja, quizá esquive. */ dolor: number; vida: number; /** La caja por la que va, desde cuándo la tiene al lado y las que ya dejó por imposibles. */ tras?: object; terco?: number; deja?: object[] }
export type Evento =
  | SucesoAuto | SucesoAmenaza
  | { k: "roto"; j: string; arma: ArmaId } | { k: "aviso"; que: "suministros" | "boveda"; j?: string } | { k: "cartuchos"; j: string }
  | { k: "tiro"; j: string; arma: ArmaId; a: number[][] } /** Se rompieron cosas: cajas, adornos sueltos y de dónde vino el golpe. */ | { k: "derriba"; j: string; b: number[]; s: number[]; o: [number, number] } | { k: "dano"; j: string; de: string | null; n: number; cab: boolean; esc: boolean }
  /** Poder: hasta dónde llegó (si apunta) y a quién le dio. */ | { k: "poder"; j: string; c: Clase; /** Transformado al usarlo. */ f: Forma | null; a: [number, number, number] | null; q: string[] } | { k: "avienta"; j: string; v: [number, number, number] }
  /** Se transformó o se le acabó; golpe o bola de fuego de quien está transformado. */ | { k: "forma"; j: string; f: Forma; si: boolean } | { k: "ataque"; j: string; f: Forma; a: [number, number, number] | null; q: string[] }
  | { k: "salto"; j: string } /** Llegó al piso desde la nave. */ | { k: "cayo"; j: string; b: Bajada; q: string[] }
  /** Noqueado por `de`; levantado por `de`. */ | { k: "noquea"; j: string; de: string | null } | { k: "levanta"; j: string; de: string }
  /** Arma de héroe: golpe, lanzamiento (por dónde pasa y segundos en volver), preparación y rayo. Escudo que frena. Recoger una. */
  | { k: "heroe"; j: string; arma: HeroeId; h: "golpe" | "lanza" | "prepara" | "rayo" | "rafaga" | "choca"; a: [number, number, number][]; q: string[]; s: number } | { k: "frena"; j: string; n: number; roto: boolean; /** Quien tiró lo que frenó el sable. */ a?: string } | { k: "toma"; j: string; arma: ArmaId; caja: boolean; /** Se guardó sin cambiar lo que trae en la mano. */ g?: true }
  /** Jaló el gatillo sin balas y la recarga es a mano. */ | { k: "vacia"; j: string }
  | { k: "baja"; j: string; de: string | null } | { k: "cofre"; j: string; i: number; arma: ArmaId; extra: Cofre["extra"]; g?: true } | { k: "cura"; j: string } /** Tomó partículas Pym; `si`: para crecer. */ | { k: "pym"; j: string; si: boolean }
  /** Protagonistas. Cambió de lugar de golpe; una caja falsa se activa o truena; una definitiva pega; la telaraña llega; garras o salto con garras; cayó desde arriba. */
  | { k: "cruza"; j: string; como: "portal" | "regreso" | "piso" | "puf" | "copia" | "cielo"; de: [number, number, number]; a: [number, number, number] } | { k: "caja"; j: string; h: "activa" | "truena"; a: [number, number, number]; q: string[]; o?: true } | { k: "area"; j: string; c: TipoArea; a: [number, number, number]; q: string[] }
  /** Flash esquivó una bala; Hulk rompió esas cajas del mapa. */ | { k: "esquiva"; j: string } | /** Golpe o caída de su estilo. */ { k: "estilo"; j: string; h: "golpe" | "caida"; q: string[]; /** Cuál de las SORPRESAS salió. */ n?: number } | { k: "rompe"; j: string; b: number[] }
  | { k: "tela"; j: string; a: [number, number, number]; q: string | null } | { k: "garra"; j: string; salto: boolean; q: string[] } | { k: "azota"; j: string }
  /** Magneto le regresa la bala a `q`; Pantera suelta lo que guardó; Deadpool se levanta; una ráfaga de su balacera; se deshace una copia. */ | { k: "devuelve"; j: string; q: string[] } | { k: "suelta"; j: string; n: number; q: string[] } | { k: "revive"; j: string } | { k: "bala"; j: string; q: string[] } | { k: "copia"; j: string; a: [number, number, number] }
  /** Mujer Maravilla sacude el piso; kriptonita en la caja; lo que salió en la ruleta (0 truena, 1 suerte, 2 a bailar); alguien hecho bola o girando golpea; truena un misil. */ | { k: "sacude"; j: string; q: string[] } | { k: "kripto"; j: string } | { k: "ruleta"; j: string; n: number } | { k: "choca"; j: string; q: string[] } | { k: "misil"; j: string; a: [number, number, number]; q: string | null }
  /** El tiro de Thor salta de uno a otro; explota la tercera carta; una tanda de la baraja; Cíclope sin visor, hasta dónde llega. */ | { k: "salta"; j: string; de: [number, number, number]; a: [number, number, number] } | { k: "carta"; j: string; a: [number, number, number]; q: string[] } | { k: "baraja"; j: string; yaw: number; q: string[] } | { k: "rayon"; j: string; a: [number, number, number]; q: string[] };
export interface Zona { x: number; z: number; r: number; x0: number; z0: number; r0: number; x1: number; z1: number; r1: number; fase: number; cierra: boolean; hasta: number }
export interface Arena { /** Los gigantes de Defensa. */ amenazas: Amenaza[]; /** Cartuchos tirados, suministros que ya bajaron y avance de la bóveda. */ paquetes: Paquete[]; lanzados: number; boveda: { equipo: number; k: number }; /** Lo que se eligió antes de empezar. */ reglas: ReglasArena; /** Autos y cajas que ya rompieron: su lugar en CAJAS. */ rotas: readonly number[]; /** Cosas rotas que no son cajas (lugar en `sueltos()`) y golpes que lleva cada cosa. */ podadas: readonly number[]; golpes: Record<string, number>; t: number; fase: "cuenta" | "juego" | "fin"; desde: number; jugadores: Jugador[]; cofres: Cofre[]; sueltas: Suelta[]; /** Golpes de armas que todavía van en el aire. */ vuelan: { t: number; de: Jugador; a: Jugador; n: number }[]; /** Qué armas de héroe faltan por salir. */ bolsa: HeroeId[]; cuenta: number; zona: Zona; ganador: string | null; eventos: Evento[]; azar: () => number; dureza: number; /** Por dónde cruza la nave: de (x0, z0) a (x1, z1). */ ruta: Ruta | null; /** Lo que dejaron los protagonistas. */ areas: Area[]; falsas: CajaFalsa[]; telas: Tela[]; portales: Portal[]; copias: Copia[]; muros: Muro[]; autos: Auto[] }
export type Ruta = [number, number, number, number];
export const NAVE = { alto: 130, seg: 14 };
/** Agachado y quieto en un escondite, el CPU no lo ve a más de `ve` metros; al tirar se le nota `delata` ms. */
export const ESCONDIDO = { ve: 8, delata: 2000 };
/** Dónde va la nave a esa hora de la partida. `k`: 0 al abrir la puerta, 1 al terminar. */
export function naveEn(r: Ruta, t: number) { const k = Math.min(1.6, (t - CUENTA_MS) / (NAVE.seg * 1000)); return { x: r[0] + (r[2] - r[0]) * k, y: NAVE.alto, z: r[1] + (r[3] - r[1]) * k, yaw: Math.atan2(r[2] - r[0], r[3] - r[1]), k }; }

/** Zona: segundos de espera, segundos cerrando, radio al terminar y daño por segundo afuera. */
/** El mapa grande abre con un círculo mayor y le da más tiempo a cada fase. */
export const FASES_GRANDE = [{ espera: 180, cierra: 90, r: 135, dano: 1 }, { espera: 100, cierra: 70, r: 72, dano: 2 }, { espera: 80, cierra: 55, r: 36, dano: 4 }, { espera: 60, cierra: 45, r: 16, dano: 6 }, { espera: 40, cierra: 30, r: 6, dano: 9 }, { espera: 20, cierra: 20, r: 0, dano: 14 }] as const;
/** Los radios crecen con el mapa y los tiempos, con la duración elegida. */
export const fasesZona = (reglas: ReglasArena) => { const k = ritmo(reglas), m = MEDIO / 200; return FASES_GRANDE.map(f => ({ espera: f.espera * k, cierra: f.cierra * k, r: f.r * m, dano: f.dano })); };
/** Círculo del que se parte: tapa las esquinas. */
const radioMapa = () => Math.round(MEDIO * 1.43);

export function crearArena(gente: { id: string; nombre: string; personaje: string; cpu: boolean; poder?: { clase: Clase }; bajada?: Bajada; vuelo?: ModoVuelo | null; forma?: Forma | null; equipo?: number; mochila?: boolean; cable?: boolean; /** Trae disparo propio (rayos, telaraña): ya cuenta como arma en la mano. */ propio?: unknown; prota?: Prota | null; estilo?: EstiloPelea | null }[], semilla: number, dureza = 0.4, conNave = true, /** Empiezan ya con arma (pruebas). */ armados = false, reglas: ReglasArena = REGLAS, autos = 0): Arena {
  const azar = azarDe(semilla), revuelto = <T,>(l: readonly T[]) => l.map(v => [azar(), v] as const).sort((a, b) => a[0] - b[0]).map(p => p[1]);
  // La nave cruza todo el mapa por una línea que pasa cerca del centro.
  const a = azar() * Math.PI * 2, lado = (azar() - 0.5) * (MEDIO / 2), L = MEDIO * 0.92, ox = Math.cos(a) * lado, oz = -Math.sin(a) * lado, ruta: Ruta | null = conNave ? [ox - Math.sin(a) * L, oz - Math.cos(a) * L, ox + Math.sin(a) * L, oz + Math.cos(a) * L] : null;
  const salidas = revuelto(SALIDAS), aire = ruta && naveEn(ruta, 0);
  const jugadores = gente.slice(0, MAX_ARENA).map((g, i): Jugador => {
    const [x, z] = aire ? [aire.x, aire.z] : salidas[i % salidas.length]!, pr = g.prota ? PROTA[g.prota] : null, yaw = aire ? aire.yaw : Math.atan2(-x, -z);
    const talla = tallaBase({ prota: g.prota ?? null });
    return { id: g.id, nombre: g.nombre, personaje: g.personaje, cpu: g.cpu, estilo: g.estilo ?? null, golpeDesde: 0, caeDesde: 0, ...cuerpoEn(x, z, aire?.y ?? 0, pr?.clase ?? g.poder?.clase), talla, alto: ALTO * talla, bajada: pr?.baja ?? g.bajada ?? "paracaidas", vuelo: (pr?.vuelo !== undefined ? pr.vuelo : g.vuelo) ?? null, forma: pr?.forma ?? g.forma ?? null, prota: g.prota ?? null, vidaMax: pr?.vida ?? 100, dolio: 0, pasado: [], aviso: null, cruzo: 0, soltado: null, oculto: 0, asido: null, guarda: 0, volvio: false, salvo: 0, anillos: 0, tocados: [], marcado: null, quieto: 0, cartas: 0, cable: !!g.cable, cupo: g.mochila === false ? CUPO.sin : CUPO.mochila, cae: aire ? 1 : 0, piso: !aire, listo: armados, conPoder: armados && reglas.pelea !== "armas", ritmo: reglas.poder === "infinito" ? 2 : reglas.poder === "rapido" ? 1 : 0, propio: !!g.propio, quema: 0, pide: 0, pone: 0, e: { ...QUIETO, yaw }, previa: null, vida: pr?.vida ?? 100, escudo: reglas.pelea === "poderes" ? SOLO_PODERES.escudo : 0, vivo: true, armas: ["pistola"], arma: "pistola",
      balas: { pistola: ARMAS.pistola.cargador, escopeta: 0, fusil: 0, precision: 0, martillo: 0, hacha: 0, broquel: 0, telarana: 0, repulsor: 0, sable: 0, batarang: 0, pym: 0 }, reserva: { pistola: ARMAS.pistola.cargador, escopeta: 0, fusil: 0, precision: 0 }, rareza: {}, guardadas: [], impulsado: false, cableSuyo: !!g.cable, quiere: null, fuera: 0, marca: null, recargaHasta: 0, tiroDesde: 0, curaHasta: 0, botiquines: 0, bajas: 0, lugar: 0, rastro: [], mente: null, equipo: reglas.modo === "defensa" ? 0 : g.equipo ?? i, noqueos: 0, sangra: 0, levanta: 0, noqDe: null, ayuda: null };
  });
  const cofres = revuelto(LUGARES_COFRE).map(([x, z, y], i): Cofre => ({ x, z, y, arma: (["fusil", "escopeta", "precision"] as const)[i % 3]!, extra: (k => (k < 0.37 ? "botiquin" : k < 0.72 ? "escudo" : k < 0.88 ? "batarang" : "pym"))(azar()), abierto: false }));
  const e: Arena = { reglas, rotas: [], podadas: [], golpes: {}, t: 0, fase: "cuenta", desde: 0, jugadores, cofres, sueltas: [], vuelan: [], bolsa: [], cuenta: 0, zona: { x: 0, z: 0, r: radioMapa(), x0: 0, z0: 0, r0: radioMapa(), x1: 0, z1: 0, r1: radioMapa(), fase: -1, cierra: false, hasta: 0 }, ganador: null, eventos: [], azar, dureza, ruta, areas: [], falsas: [], telas: [], portales: [], copias: [], muros: [], paquetes: [], lanzados: 0, boveda: { equipo: -1, k: 0 }, autos: [], amenazas: [] };
  tiposDeCofre(e); jugadores.forEach(j => deEntrada(e, j)); crearAutos(e, autos);
  // En Defensa no hay círculo que se cierre: la zona es todo el mapa.
  if (esDefensa(e)) { Object.assign(e.zona, { fase: 0, hasta: Infinity }); crearAmenazas(e); cajaHeroe(e, 0, 0, 46); } else siguienteZona(e, CUENTA_MS);
  return e;
}
function siguienteZona(e: Arena, t: number) {
  const z = e.zona, f = fasesZona(e.reglas)[z.fase + 1];
  if (!f) { z.hasta = Infinity; z.cierra = false; return; }
  z.fase++; z.cierra = false; z.hasta = t + f.espera * 1000; z.x0 = z.x; z.z0 = z.z; z.r0 = z.r;
  // El círculo nuevo cabe en el de antes, y el primero no se va a una orilla.
  const l = Math.min(z.r - f.r, (z.fase ? 24 : 36) * (MEDIO / 100)) * Math.sqrt(e.azar()), a = e.azar() * Math.PI * 2;
  z.x1 = z.x + Math.cos(a) * l; z.z1 = z.z + Math.sin(a) * l; z.r1 = f.r;
  cajaHeroe(e, z.x1, z.z1, Math.max(4, Math.min(46, f.r * 0.8)));
}
/** Una caja de héroe por fase, a cielo abierto y dentro del círculo que sigue. */
function cajaHeroe(e: Arena, x0: number, z0: number, r: number) {
  if (e.reglas.pelea === "poderes") return;
  if (!e.bolsa.length) e.bolsa = (Object.keys(HEROE) as HeroeId[]).map(v => [e.azar(), v] as const).sort((a, b) => a[0] - b[0]).map(p => p[1]);
  const l = lugarAbierto(e, x0, z0, r); if (l) e.sueltas.push({ id: ++e.cuenta, x: l.x, y: 0, z: l.z, arma: e.bolsa.pop()!, usos: 0, caja: true });
}
/** El arma de héroe que se gana y se pierde (la del dueño no cuenta). */
const suHeroe = (j: Jugador) => [...j.armas, ...j.guardadas].find((a): a is HeroeId => esHeroe(a) && !esSuyo(j, a));
/** Deja de traerla; si la tenía en la mano, saca la última que cargue. */
export function quitaArma(j: Jugador, h: ArmaId) { j.armas = j.armas.filter(a => a !== h); j.guardadas = j.guardadas.filter(a => a !== h); if (j.arma === h) { j.arma = j.armas.filter(a => !esExtra(a)).pop()!; j.pone = 0; j.recargaHasta = 0; } if (j.quiere === h) j.quiere = null; if (esHeroe(h)) Object.assign(j, { fuera: 0, marca: null, prepara: 0 }); }
function quitaHeroe(j: Jugador) { const h = suHeroe(j); if (h) quitaArma(j, h); }
export const cabeOtra = (j: Pick<Jugador, "armas" | "cupo">) => j.armas.length - 1 < j.cupo;
/** Solo trae su pistola sin balas y sin disparo propio: es lo único que se cambia al recoger algo. */
export const manoVacia = (j: Jugador) => j.armas.length === 1 && !j.propio && j.balas.pistola <= 0;
/** Toma un arma. Sin lugar rápido, la más vieja que no traiga en la mano pasa a la mochila. */
export function guarda(j: Jugador, a: ArmaId) { if (tiene(j, a)) return; if (!cabeOtra(j)) { const deja = j.armas.slice(1).find(x => x !== j.arma && !esSuyo(j, x)) ?? j.armas.slice(1).find(x => !esSuyo(j, x)); if (!deja) { j.guardadas.push(a); return; } quitaArma(j, deja); j.guardadas.push(deja); } j.armas.push(a); }
/** Deja un arma en el piso, con lo que le queda. */
export function sueltaArma(e: Arena, j: Jugador, a: ArmaId, en: { x: number; z: number }) { e.sueltas.push({ id: ++e.cuenta, x: en.x, y: suelo(en.x, en.z, j.y), z: en.z, arma: a, usos: j.balas[a], caja: false, ...(j.rareza[a] && { rareza: j.rareza[a] }) }); }
/** Se le cae con lo que le queda. */
function sueltaHeroe(e: Arena, j: Jugador) { const h = suHeroe(j); if (h && j.balas[h] > 0) sueltaArma(e, j, h, j); quitaHeroe(j); }
function pasoZona(e: Arena, dt: number) {
  const z = e.zona, fases = fasesZona(e.reglas), f = fases[z.fase]!;
  if (z.cierra) {
    const k = Math.min(1, 1 - (z.hasta - e.t) / (f.cierra * 1000));
    z.x = z.x0 + (z.x1 - z.x0) * k; z.z = z.z0 + (z.z1 - z.z0) * k; z.r = z.r0 + (z.r1 - z.r0) * k;
  }
  if (e.t >= z.hasta) { if (z.cierra) siguienteZona(e, e.t); else { z.cierra = true; z.hasta = e.t + f.cierra * 1000; } }
  const dano = fases[Math.min(fases.length - 1, z.fase)]!.dano * dt;
  for (const j of e.jugadores) if (j.vivo && !j.cae && Math.hypot(j.x - z.x, j.z - z.z) > z.r) quitar(e, j, dano, null);
}

const esRival = (a: Jugador, b: Jugador) => a !== b && a.equipo !== b.equipo;
const equiposVivos = (e: Arena) => new Set(e.jugadores.filter(j => j.vivo).map(j => j.equipo)).size;
/** Le quita vida o, si ya está noqueado, tiempo. En ceros cae: noqueado si alguien de su equipo sigue en pie. */
function quitar(e: Arena, j: Jugador, n: number, de: Jugador | null) {
  if (j.noq) { j.sangra -= n * NOQUEO.porDano; if (j.sangra <= 0) eliminar(e, j, de); return; }
  if (n > 0) j.dolio = e.t; if (formaAhora(j) === "inmortal") n = Math.min(n, j.vida - 1);
  j.vida -= n; if (j.vida > 0) return;
  if (j.prota === "mercenario" && !j.volvio) { Object.assign(j, { volvio: true, vida: VUELVE.vida, salvo: e.t + VUELVE.salvo, alzado: 0, pegado: 0, baila: 0, mareo: 0 }); e.eventos.push({ k: "revive", j: j.id }); return; }
  if (!e.jugadores.some(o => o !== j && o.equipo === j.equipo && o.vivo && !o.noq)) return eliminar(e, j, de);
  tumbar(j); Object.assign(j, { vida: 0, curaHasta: 0, recargaHasta: 0, pone: 0, pide: 0, marca: null, levanta: 0, ayuda: null, noqDe: de?.id ?? null }); j.sangra = duraNoqueo(++j.noqueos);
  e.eventos.push({ k: "noquea", j: j.id, de: j.noqDe });
}
/** Queda fuera. La baja es de quien lo noqueó; si con él cayó el último en pie, se va todo el equipo. */
function eliminar(e: Arena, j: Jugador, de: Jugador | null) {
  if (!j.vivo) return; const autor = (j.noq && e.jugadores.find(o => o.id === j.noqDe)) || de, lugar = equiposVivos(e) + (esDefensa(e) ? 1 : 0), suyos = e.jugadores.filter(o => o.equipo === j.equipo);
  sueltaHeroe(e, j); sueltaCartuchos(e, j); Object.assign(j, { vida: 0, vivo: false, noq: false, sangra: 0, curaHasta: 0, recargaHasta: 0, ayuda: null }); if (autor && autor !== j) { autor.bajas++; if (autor.prota === "patriota") autor.marcado = { equipo: -1, hasta: e.t + EGO * 1000 }; }
  e.eventos.push({ k: "baja", j: j.id, de: autor?.id ?? null });
  if (!suyos.some(o => o.vivo && !o.noq)) for (const o of suyos) eliminar(e, o, null);
  for (const o of suyos) o.lugar = lugar;
}
/** ¿Está al alcance para levantarlo? */
export const junto = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.z - b.z) < NOQUEO.alcance && Math.abs(a.y - b.y) < 1.6;
/** El tiempo del noqueado: baja solo y se detiene mientras lo levantan. */
function pasoNoqueado(e: Arena, j: Jugador, dt: number) {
  const o = e.jugadores.find(x => x.vivo && x.ayuda === j.id);
  if (!o) { j.levanta = 0; j.sangra -= dt; if (j.sangra <= 0) eliminar(e, j, null); return; }
  if ((j.levanta += dt) < NOQUEO.levanta) return;
  Object.assign(j, { noq: false, vida: NOQUEO.vida, sangra: 0, levanta: 0, noqDe: null }); o.ayuda = null; e.eventos.push({ k: "levanta", j: j.id, de: o.id });
}
/** Hulk: nada lo daña mientras dura; solo lo de afuera de la zona. */
const invencible = (j: Jugador) => j.prota === "coloso" && j.puesta > 0;
const enDomo = (a: Area, p: V3) => Math.hypot(p.x - a.x, p.z - a.z) < AREA.domo.r && Math.abs(p.y - a.y) < AREA.domo.r;
/** Sin armas que buscar, todos pelean al caer: pegan menos y empiezan con medio escudo, para que dure parecido a la clásica. */
export const SOLO_PODERES = { dano: 0.6, escudo: 50 } as const;
export function herir(e: Arena, j: Jugador, n: number, de: Jugador | null, cab = false, piso = false /* se azotó: no hay frente ni escudo que valga */, como: "cerca" | "fuego" | null = null) {
  if (de && e.reglas.pelea === "poderes") n *= SOLO_PODERES.dano;
  if (!j.vivo || j.cae || e.t < j.salvo || (de && !esRival(de, j))) return; /* hasta tocar tierra nadie le pega */ if (de && e.areas.length && e.areas.some(a => a.k === "domo" && e.t >= a.t && e.jugadores.find(o => o.id === a.de)!.equipo === j.equipo && enDomo(a, j) && !enDomo(a, de))) return; if (j.vuela) j.gas = Math.max(0, j.gas - n * 0.008); /* pegarle lo baja */ if (invencible(j)) { e.eventos.push({ k: "frena", j: j.id, n: 0, roto: false }); return; } if (j.activo > 0 && (j.clase === "escudo" || j.clase === "gigante")) { j.activo = Math.max(0.001, j.activo - n * GOLPE_QUITA); n *= j.clase === "escudo" ? 0.25 : 0.65; } if (j.pym > 0) n *= 0.65;
  // Con el escudo arriba no pasa nada de lo que viene de frente, hasta que se rompe.
  if (de && !piso && j.arma === "broquel" && j.pone > 0.6 && !j.fuera && !j.noq && !sinArmas(j)) {
    const dx = de.x - j.x, dz = de.z - j.z, l = Math.hypot(dx, dz);
    if (l < 0.5 || (dx * Math.sin(j.e.yaw) + dz * Math.cos(j.e.yaw)) / l > 0.35) { const f = Math.min(n, j.balas.broquel); n -= f; if (!esSuyo(j, "broquel")) j.balas.broquel -= f; const roto = j.balas.broquel < 0.5; e.eventos.push({ k: "frena", j: j.id, n: Math.round(f), roto }); if (roto) quitaHeroe(j); if (n < 0.01) return; }
  }
  if (de?.prota && !piso) { const l = Math.hypot(de.x - j.x, de.z - j.z); n *= de.prota === "murcielago" ? (Math.abs(cerca(j.e.yaw, Math.atan2(de.x - j.x, de.z - j.z))) > 2 ? PEGA.espalda : 1) : de.prota === "engano" ? PEGA.engano : de.prota === "mercenario" ? PEGA.mercenario : de.prota === "pantera" && l > PEGA.desde ? PEGA.lejos : de.prota === "forajido" && formaAhora(de) !== "musica" ? SIN_MUSICA : de.prota === "viltrumita" ? 1 + IRA * (1 - Math.max(0, de.vida) / de.vidaMax) : 1; }
  if (j.prota === "viltrumita" && como === "fuego") Object.assign(j, { mareo: Math.max(j.mareo, OIDO), vuela: false });
  if (j.prota === "mago" && de && !piso && Math.abs(cerca(j.e.yaw, Math.atan2(de.x - j.x, de.z - j.z))) > 2) n *= CAPA_CUBRE; if (j.prota === "acero" && j.mudo > 0) n *= KRIPTONITA.duele; if (formaAhora(j) === "super") n *= ERIZO.recibe;
  if (j.prota === "iman" && como === "cerca") n *= RECIBE.cerca; if (j.prota === "simbionte" && como === "fuego") n *= RECIBE.fuego;
  if (j.prota === "sith" && j.piso && Math.hypot(j.vx, j.vz) > 1) n *= RECIBE.paso; if (j.prota === "pantera" && j.activo > 0) { n *= RECIBE.guarda; j.guarda = Math.min(GUARDA_MAX, j.guarda + n); }
  if (j.prota === "capitan" && de && !piso && !como && j.activo <= 0 && j.puesta <= 0 && !j.noq && Math.abs(cerca(j.e.yaw, Math.atan2(de.x - j.x, de.z - j.z))) < 1) { n *= ESCUDO_PASA; e.eventos.push({ k: "frena", j: j.id, n: Math.round(n), roto: false }); }
  if (j.prota === "arbol" && como === "fuego") n *= RAIZ.fuego; if (chiquito(j)) n *= HORMIGA.recibe; if (formaAhora(j) === "gigantesco") n *= GIGANTE.recibe; if (formaAhora(j) === "hulkbuster") n *= BUSTER.recibe;
  if (formaAhora(j) === "fuego") n *= j.prota === "antorcha" ? EN_LLAMAS : FUEGO_RECIBE; if (j.prota === "joker" && de && !piso && Math.abs(cerca(j.e.yaw, Math.atan2(de.x - j.x, de.z - j.z))) < 1.1) n *= CAJA.frente; // de frente es débil
  // Pegarle a quien se transformó le quita tiempo; a los demás, hacer y recibir daño les llena el medidor.
  if (j.puesta > 0) { if (!FORMA[j.forma!].corta) j.puesta = Math.max(0.001, j.puesta - n * POR_DANO); } else if (j.forma && !j.noq) j.furia = Math.min(1, j.furia + n * FURIA.recibe * (j.prota === "coloso" ? BANNER.enoja : 1));
  if (de?.forma && de.puesta <= 0 && !j.noq) de.furia = Math.min(1, de.furia + Math.min(n, j.vida + j.escudo) * FURIA.hace);
  const total = n, an = de ? Math.min(Math.floor(j.anillos), n) : 0; j.anillos -= an; n -= an; // los anillos se van primero
  const esc = Math.min(j.escudo, n); j.escudo -= esc;
  e.eventos.push({ k: "dano", j: j.id, de: de?.id ?? null, n: Math.round(total), cab, esc: esc > 0 || an > 0 });
  quitar(e, j, n - esc, de);
}
/** Dónde estaba `j` hace rato (hora `t` de la partida). */
function dondeEstaba(j: Jugador, t: number): V3 & { alto: number; talla: number } {
  for (let i = j.rastro.length - 1; i > 0; i--) {
    const a = j.rastro[i - 1]!, b = j.rastro[i]!;
    if (t >= a[0] && t <= b[0]) { const k = (t - a[0]) / Math.max(1, b[0] - a[0]); return { x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k, z: a[3] + (b[3] - a[3]) * k, alto: b[4], talla: j.talla }; }
  }
  return j;
}

/** Lo primero que toca un rayo de `j`: el mapa o un rival, puesto donde `j` lo veía. */
function blancos(e: Arena, j: Jugador) {
  const veia = Math.max(e.t - REBOBINA_MS, Math.min(e.t, j.e.v));
  const otros = e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae).map(o => ({ o, p: j.cpu ? o : dondeEstaba(o, veia) }));
  const copias = e.copias.filter(c => esRival(j, duenoDe(e, c)));
  const primero = (o: V3, d: V3, max: number) => {
    let t = rayoMapa(o, d, max), q: Jugador | null = null, y = 0, copia: Copia | null = null, auto: Auto | null = null, amenaza: Amenaza | null = null, parte: Parte = 2;
    for (const a of e.autos) { if (a.id === j.auto) continue; const k = rayoAuto(o, d, a, t); if (k < t) { t = k; auto = a; } }
    for (const x of otros) { const k = rayoCuerpo(o, d, x.p); if (k < t) { t = k; q = x.o; y = o.y + d.y * k - x.p.y; auto = null; } }
    for (const c of copias) { const k = rayoCuerpo(o, d, c); if (k < t) { t = k; q = null; copia = c; auto = null; } }
    for (const a of e.amenazas) { const k = rayoAmenaza(o, d, a); if (k.t < t) { t = k.t; parte = k.p; amenaza = a; q = null; copia = null; auto = null; } }
    return { t, q, y, copia, auto, amenaza, parte, cab: !!q && !q.noq && y > (otros.find(x => x.o === q)!.p.alto - 0.75 * q.talla) };
  };
  return { otros, primero };
}
/** El batarang se va solo hacia el rival que esté casi en la mira. */
function corrige(e: Arena, j: Jugador, o: V3, d: V3, alcance: number): V3 | null {
  let m: V3 | null = null, cual: number = BATARANG.corrige;
  for (const { o: q, p } of blancos(e, j).otros) { const x = p.x - o.x, y = p.y + p.alto * 0.55 - o.y, z = p.z - o.z, l = Math.hypot(x, y, z), g = Math.acos(Math.min(1, (x * d.x + y * d.y + z * d.z) / l)); if (l < alcance && g < cual && !q.noq && libre(o, { x: o.x + x, y: o.y + y, z: o.z + z })) { cual = g; m = { x: x / l, y: y / l, z: z / l }; } }
  return m;
}
function disparar(e: Arena, j: Jugador) {
  const suya = ARMAS[j.arma], a = j.prota === "cartas" ? { ...suya, cae: suya.cae * CORTO, alcance: suya.alcance * CORTO } : suya, cam = camaraDe(j, j.e.yaw, j.e.pitch, j.pone, enPrimera(j.e.primera, j.arma, j.pone)), { primero } = blancos(e, j);
  const pecho = ojosDe(j), desde = mas(cam.pos, cam.dir, cam.atras);
  // Agachado o acostado tira más junto; en el aire o trotando, más abierto.
  const abre = (a.abre + (a.abreMira - a.abre) * j.pone) * (j.piso ? 1 : 1.8) * (j.alto < 1.4 * j.talla ? 0.55 : j.alto < 2.2 * j.talla ? 0.75 : 1) * (Math.hypot(j.vx, j.vz) > 4 ? 1.25 : 1) * (j.prota === "optico" ? VISOR.firme : 1);
  const puntas: number[][] = [], golpes = new Map<Jugador, { n: number; cab: boolean }>();
  for (let i = 0; i < a.perdigones; i++) {
    const g = e.azar() * Math.PI * 2, r = abre * Math.sqrt(e.azar());
    const d0 = (j.arma === "batarang" && corrige(e, j, desde, cam.dir, a.alcance)) || rumbo(j.e.yaw + (Math.cos(g) * r) / Math.max(0.3, Math.cos(j.e.pitch)), j.e.pitch + Math.sin(g) * r);
    // Primero, a qué apunta la mira; luego, si desde el cuerpo se llega ahí (un muro en medio tapa la bala).
    const meta = mas(desde, d0, primero(desde, d0, a.alcance).t);
    const dx = meta.x - pecho.x, dy = meta.y - pecho.y, dz = meta.z - pecho.z, l = Math.max(0.01, Math.hypot(dx, dy, dz)), d = { x: dx / l, y: dy / l, z: dz / l };
    const h = primero(pecho, d, l + 0.15), p = mas(pecho, d, h.t);
    puntas.push([p.x, p.y, p.z, h.q || h.amenaza ? 1 : 0].map(v => Math.round(v * 100) / 100));
    if (h.copia) quitaCopia(e, h.copia);
    if (h.auto) danaAuto(e, h.auto, a.dano * RAREZAS[j.rareza[j.arma] ?? 0]!.dano * 0.6, j.id);
    if (h.amenaza) danaAmenaza(e, h.amenaza, h.parte, a.dano * (h.t <= a.cae ? 1 : 1 - 0.5 * Math.min(1, (h.t - a.cae) / (a.alcance - a.cae))) * RAREZAS[j.rareza[j.arma] ?? 0]!.dano, j.id);
    if (h.q) {
      const cab = h.cab, n = a.dano * (cab ? 1.5 : 1) * (h.t <= a.cae ? 1 : 1 - 0.5 * Math.min(1, (h.t - a.cae) / (a.alcance - a.cae))), y = golpes.get(h.q);
      golpes.set(h.q, { n: (y?.n ?? 0) + n * RAREZAS[j.rareza[j.arma] ?? 0]!.dano, cab: cab || !!y?.cab });
    }
  }
  for (const [x, y, z, dio] of puntas) if (!dio) balazoObjetos(e, x!, y!, z!, ARMAS[j.arma].dano, j.id);
  e.eventos.push({ k: "tiro", j: j.id, arma: j.arma, a: puntas });
  // El sable en guardia frena lo que viene de frente y regresa una parte.
  for (const [q, g] of [...golpes]) if (cubreSable(q, j) && q.pone > 0.6) { golpes.delete(q); if (!esSuyo(q, "sable")) q.balas.sable -= g.n * SABLE.frena; e.eventos.push({ k: "frena", j: q.id, n: Math.round(g.n), roto: false, a: j.id }); herir(e, j, g.n * SABLE.devuelve, q, false, false, "cerca"); }
  for (const c of e.falsas) if (!c.mecha && puntas.some(([x, y, z]) => { const dx = x! - pecho.x, dy = y! - pecho.y, dz = z! - pecho.z, k = Math.max(0, Math.min(1, ((c.x - pecho.x) * dx + (c.y + 0.6 - pecho.y) * dy + (c.z - pecho.z) * dz) / Math.max(0.01, dx * dx + dy * dy + dz * dz))); return Math.hypot(pecho.x + dx * k - c.x, pecho.y + dy * k - c.y - 0.6, pecho.z + dz * k - c.z) < 1; })) c.mecha = e.t; // de un tiro truena antes
  // Magneto las regresa: no le pegan a él, le pegan a quien las tiró.
  for (const [q, g] of [...golpes]) if (q.prota === "iman" && q.activo > 0) { golpes.delete(q); e.eventos.push({ k: "devuelve", j: q.id, q: [j.id] }); herir(e, j, g.n * REGRESA, q); }
  // Flash a toda velocidad las esquiva, y cada una le cuesta aguante.
  for (const q of [...golpes.keys()]) if (q.prota === "flash" && q.racha >= ESQUIVA.desde && !q.cansado && q.aguante >= ESQUIVA.gasta) { golpes.delete(q); q.aguante = Math.max(0, q.aguante - ESQUIVA.gasta); q.descansa = 0.7; if (q.aguante < ESQUIVA.gasta) q.cansado = true; e.eventos.push({ k: "esquiva", j: q.id }); }
  for (const q of golpes.keys()) if (j.arma === "batarang") Object.assign(q, { curaHasta: 0, recargaHasta: 0, pide: 0, ayuda: null, tiroDesde: Math.max(q.tiroDesde, e.t + 500) });
  if (j.prota === "trueno" && j.arma === "pistola") for (const [q, g] of [...golpes]) { // el rayo de su martillo salta a otro
    const c = { x: q.x, y: q.y + q.alto * 0.55, z: q.z }, o = e.jugadores.filter(o => esRival(j, o) && o !== q && o.vivo && !o.cae && !golpes.has(o)).map(o => ({ o, p: { x: o.x, y: o.y + o.alto * 0.55, z: o.z } })).map(x => ({ ...x, l: Math.hypot(x.p.x - c.x, x.p.y - c.y, x.p.z - c.z) })).filter(x => x.l < SALTA.alcance && libre(c, x.p)).sort((a, b) => a.l - b.l)[0];
    if (o) { e.eventos.push({ k: "salta", j: j.id, de: punto3(c), a: punto3(o.p) }); golpes.set(o.o, { n: g.n * SALTA.parte, cab: false }); }
  }
  if (j.prota === "cartas" && j.arma === "pistola" && (j.cartas = (j.cartas + 1) % CARTA.cada) === 0) { const [x, y, z] = puntas[0]!, p = mas({ x: x!, y: y!, z: z! }, cam.dir, -0.3); e.eventos.push({ k: "carta", j: j.id, a: punto3(p), q: explota(e, j, p, CARTA.radio, CARTA.dano) }); }
  for (const [q, g] of golpes) herir(e, q, g.n * (formaAhora(q) === "hulk" ? HULK_BALAS : 1), j, g.cab);
}

/** Una explosión: les da a los rivales a menos de `r` sin pared en medio, menos entre más lejos. */
function explota(e: Arena, j: Jugador, p: V3, r: number, dano: number): string[] {
  danaAutos(e, p, r, dano * 2, j.id); danaAmenazas(e, p, r, dano, j.id);
  golpeaObjetos(e, p.x, p.y, p.z, r, dano * 3, j.id);
  const q: string[] = []; for (const o of e.jugadores) { const c = { x: o.x, y: o.y + o.alto * 0.55, z: o.z }, l = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z); if (!esRival(j, o) || !o.vivo || o.cae || l > r || !libre(p, c)) continue; q.push(o.id); herir(e, o, dano * (1 - 0.5 * l / r), j, false, false, "fuego"); } return q;
}
/** A la Antorcha la apagan el hielo y el soplo. */
function apaga(o: Jugador) { if (formaAhora(o) === "fuego") o.puesta = 0.001; if (o.prota === "antorcha" && o.activo > 0) o.activo = 0.001; }
/** Transformaciones a las que nada avienta. */
const FIRMES: ReadonlySet<Forma | null> = new Set<Forma | null>(["hulk", "combo", "hulkbuster", "gigantesco", "carga"]);
/** Lo avienta. En su pantalla llega como suceso. */
export function aventar(e: Arena, j: Jugador, x: number, y: number, z: number, s = 0.6) {
  if (!j.vivo || j.auto || j.noq || j.trepa || j.pegado > 0 || j.alzado > 0 || FIRMES.has(formaAhora(j)) || j.pym > 0 || (j.activo > 0 && (j.clase === "gigante" || j.clase === "escudo"))) return;
  empujar(j, x, y, z, s); e.eventos.push({ k: "avienta", j: j.id, v: [r2(x), r2(y), r2(z)] });
}
export function empujar(c: Cuerpo, x: number, y: number, z: number, s = 0.6) { Object.assign(c, { vx: x, vy: y, vz: z, piso: false, cubre: null, gancho: null, cuelga: null, escala: -1, aventado: s, vuela: false }); }
/** Lo que su poder les hace a los demás, en el momento en que lo usa. */
function lanzar(e: Arena, j: Jugador) {
  const clase = claseDe(j)!, forma = formaAhora(j), d = PODER[clase], pecho = ojosDe(j), dados: string[] = []; j.tocados = []; const pega = (q: Jugador, n: number) => { dados.push(q.id); herir(e, q, n, j, false, false, clase === "bomba" ? "fuego" : null); }; let punta: V3 | null = null; const antes = { carga: j.carga, pausa: j.pausa }; let gigante: [Amenaza, Parte] | null = null;
  /** Rivales a menos de `r` de un punto y sin muro en medio. */
  const cercanos = (p: V3, r: number) => e.jugadores.filter(o => esRival(j, o) && o.vivo).map(o => { const c = { x: o.x, y: o.y + o.alto * 0.55, z: o.z }; return { o, c, l: Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) }; }).filter(x => x.l < r && libre(p, x.c));
  if (APUNTA.has(clase) && (clase !== "gancho" || j.e.jala)) {
    const cam = camaraDe(j, j.e.yaw, j.e.pitch, j.pone, enPrimera(j.e.primera, j.arma, j.pone)), { primero } = blancos(e, j), desde = mas(cam.pos, cam.dir, cam.atras), meta = mas(desde, cam.dir, primero(desde, cam.dir, d.alcance).t);
    const l = Math.max(0.01, Math.hypot(meta.x - pecho.x, meta.y - pecho.y, meta.z - pecho.z)), dir = { x: (meta.x - pecho.x) / l, y: (meta.y - pecho.y) / l, z: (meta.z - pecho.z) / l }, h = primero(pecho, dir, l + 0.15); punta = mas(pecho, dir, h.t); if (h.copia) quitaCopia(e, h.copia); if (h.amenaza) gigante = [h.amenaza, h.parte];
    if (clase === "rayo" && h.q) {
      pega(h.q, d.dano);
      // El de Odín salta de uno a otro.
      if (forma === "odin") for (let i = 0, de = h.q; i < CADENA.cuantos; i++) { const c = { x: de.x, y: de.y + de.alto * 0.55, z: de.z }, o = cercanos(c, CADENA.alcance).filter(x => !dados.includes(x.o.id)).sort((a, b) => a.l - b.l)[0]?.o; if (!o) break; pega(o, CADENA.dano); de = o; }
    }
    else if (clase === "hielo" && h.q) { h.q.frio = 2.5; pega(h.q, d.dano); apaga(h.q); }
    else if (clase === "bomba") for (const { o, c, l: r } of cercanos(mas(punta, dir, -0.3), 5)) { const m = Math.max(0.5, Math.hypot(c.x - punta.x, c.z - punta.z)); aventar(e, o, (c.x - punta.x) / m * 6, 6, (c.z - punta.z) / m * 6); pega(o, d.dano * (1 - 0.5 * r / 5)); }
    else if (clase === "soplo") for (const { o, c, l: r } of cercanos(pecho, d.alcance)) { const q = { x: (c.x - pecho.x) / r, y: (c.y - pecho.y) / r, z: (c.z - pecho.z) / r }; if (r > 2 && q.x * cam.dir.x + q.y * cam.dir.y + q.z * cam.dir.z < 0.8) continue; aventar(e, o, q.x * 10, 4, q.z * 10); o.frio = 3; apaga(o); pega(o, d.dano); }
    else if (clase === "barrido") for (const { o, c, l: r } of cercanos(pecho, d.alcance)) { const q = { x: (c.x - pecho.x) / r, y: (c.y - pecho.y) / r, z: (c.z - pecho.z) / r }; if (q.x * cam.dir.x + q.y * cam.dir.y + q.z * cam.dir.z > BARRE) { dados.push(o.id); herir(e, o, d.dano * (1 - 0.4 * r / d.alcance), j, false, false, "fuego"); } }
    else if (clase === "lazo") { if (h.q) { h.q.pegado = LAZO.amarra; for (const o of e.jugadores) if (o.equipo === h.q.equipo) o.marcado = { equipo: j.equipo, hasta: e.t + LAZO.revela * 1000 }; pega(h.q, d.dano); } else j.carga = 0.5; }
    else if (clase === "desarma") { if (h.q) { desarmar(e, h.q); pega(h.q, d.dano); } else j.carga = 0.5; }
    else if (clase === "fuerza") for (const { o, c, l: r } of cercanos(pecho, d.alcance)) { const q = { x: (c.x - pecho.x) / r, y: (c.y - pecho.y) / r, z: (c.z - pecho.z) / r }; if (r > 2 && q.x * cam.dir.x + q.y * cam.dir.y + q.z * cam.dir.z < 0.86) continue; aventar(e, o, q.x * 13, 7, q.z * 13); pega(o, d.dano); }
    else if (clase === "gancho" || clase === "tentaculo") {
      if (h.q) { const dx = j.x - h.q.x, dz = j.z - h.q.z, m = Math.max(0.5, Math.hypot(dx, dz)), v = Math.max(0, m - 2.5) / 0.75; aventar(e, h.q, dx / m * v, 9 + Math.max(0, Math.min(6, (j.y - h.q.y) * 1.5)), dz / m * v, 0.8); pega(h.q, d.dano); }
      else if (clase === "tentaculo") j.carga = 0.5; else j.pausa = 1; // falló por poco: no pierde todo
    }
    else if (clase === "asfixia") { if (h.q && !h.q.noq && formaAhora(h.q) !== "hulk") { h.q.alzado = ALZA.dura; h.q.asido = { id: j.id, t: e.t }; dados.push(h.q.id); } else j.carga = 0.5; }
    else if (clase === "puf") { const a = alPiso(mas(punta, dir, -0.9)); if (cabe(a.x, a.z, a.y, ALTURAS[1])) cruza(e, j, "puf", a); else j.carga = 0.8; }
    else if (clase === "repulsor") { if (h.q) { aventar(e, h.q, dir.x * HIERRO.avienta, 6, dir.z * HIERRO.avienta); pega(h.q, d.dano); } }
    else if (clase === "escudazo") {
      const r = rebota(e, j, { q: h.q, a: punta }), s = Math.max(0.5, r.ida + r.vuelta) / HEROE.broquel.vuela; j.activo = Math.max(0.5, s); r.dados.forEach((a, i) => e.vuelan.push({ t: e.t + r.llega[i]! / HEROE.broquel.vuela * 1000, de: j, a, n: d.dano }));
      e.eventos.push({ k: "heroe", j: j.id, arma: "broquel", h: "lanza", a: r.ruta.map(punto3), q: r.dados.map(x => x.id), s: r2(j.activo) });
    }
    else if (clase === "cargado") { e.falsas.push({ id: ++e.cuenta, de: j.id, ...alPiso(mas(punta, dir, -0.7)), fin: e.t + CARGADO.dura * 1000, mecha: 0, o: true }); const suyas = e.falsas.filter(x => x.de === j.id && x.o); if (suyas.length > CARGADO.tope) e.falsas.splice(e.falsas.indexOf(suyas[0]!), 1); }
    else if (clase === "relampago") { const p = { ...alPiso(mas(punta, dir, h.q ? 0 : -0.4)) }; punta = p; for (const { o, c, l } of cercanos({ ...p, y: p.y + 1.4 }, RELAMPAGO)) { const m = Math.max(0.5, Math.hypot(c.x - p.x, c.z - p.z)); aventar(e, o, (c.x - p.x) / m * 4, 5, (c.z - p.z) / m * 4, 0.4); pega(o, d.dano * (1 - 0.4 * l / RELAMPAGO)); } }
    else if (clase === "pegajosa") e.telas.push({ id: ++e.cuenta, de: j.id, ...pecho, d: dir, fin: e.t + TELA.dura * 1000 });
    else if (clase === "portal") { e.portales = e.portales.filter(p => p.de !== j.id); e.portales.push({ id: ++e.cuenta, de: j.id, a: alPiso(mas(pecho, rumbo(j.e.yaw, 0), Math.max(0, Math.min(2.6, rayoMapa(pecho, rumbo(j.e.yaw, 0), 3.4) - 0.8)))), b: alPiso(mas(punta, dir, -0.9)), fin: e.t + PORTAL.dura * 1000 }); j.cruzo = e.t + 400; }
  } else if (j.gancho) punta = { ...j.gancho };
  else if (clase === "regreso") { const a = j.pasado.find(p => p[0] >= e.t - REGRESO_MS); if (a) { j.pegado = 0; cruza(e, j, "regreso", { x: a[1], y: a[2], z: a[3] }); j.pasado = []; } }
  else if (clase === "humo") e.areas.push({ id: ++e.cuenta, k: "humo", de: j.id, x: j.x, y: j.y, z: j.z, t: e.t, fin: e.t + AREA.humo.efecto * 1000, dados: [] });
  else if (clase === "copia") sacaCopia(e, j, j.e.yaw);
  else if (clase === "trueque") { // con la que quede más lejos de los rivales
    const riesgo = (c: V3) => Math.min(...e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae).map(o => Math.hypot(o.x - c.x, o.z - c.z))), c = e.copias.filter(c => c.de === j.id).sort((a, b) => riesgo(b) - riesgo(a))[0];
    if (c) { const a = { x: j.x, y: j.y, z: j.z }; cruza(e, j, "copia", c); Object.assign(c, a); }
  }
  else if (clase === "caja") { const f = rumbo(j.e.yaw, 0), c = alPiso(mas(pecho, f, Math.max(0, Math.min(1.8, rayoMapa(pecho, f, 2.6) - 0.8)))); e.falsas.push({ id: ++e.cuenta, de: j.id, ...c, fin: e.t + CAJA.dura * 1000, mecha: 0 }); const suyas = e.falsas.filter(x => x.de === j.id && !x.o); if (suyas.length > CAJA.tope) e.falsas.splice(e.falsas.indexOf(suyas[0]!), 1); }
  else if (clase === "raices") {
    const f = rumbo(j.e.yaw, 0), p = alPiso(mas(pecho, f, Math.max(1.6, Math.min(MURO.lejos, rayoMapa(pecho, f, MURO.lejos + 0.6) - 0.6)))), suyos = e.muros.filter(m => m.de === j.id); if (suyos.length >= MURO.tope) e.muros.splice(e.muros.indexOf(suyos[0]!), 1);
    e.muros.push({ id: ++e.cuenta, de: j.id, ...p, yaw: j.e.yaw, fin: e.t + MURO.dura * 1000, c: columnas(p, j.e.yaw) }); punta = p;
  }
  else if (clase === "aplauso") { for (const { o, c, l } of cercanos(pecho, d.alcance)) { const m = Math.max(0.5, Math.hypot(c.x - j.x, c.z - j.z)); if (l > 2 && ((c.x - j.x) * Math.sin(j.e.yaw) + (c.z - j.z) * Math.cos(j.e.yaw)) / m < 0.4) continue; aventar(e, o, (c.x - j.x) / m * 14, 8, (c.z - j.z) / m * 14); pega(o, d.dano); } }
  else if (clase === "mazo") for (const id of golpeaAlFrente(e, j, d.alcance, d.dano)) { const o = e.jugadores.find(x => x.id === id)!; dados.push(id); aventar(e, o, Math.sin(j.e.yaw) * MAZO.lanza, MAZO.sube, Math.cos(j.e.yaw) * MAZO.lanza, 0.9); }
  else if (clase === "descarga") { for (const { o, c, l } of cercanos(pecho, d.alcance)) if (l < 2 || ((c.x - pecho.x) * Math.sin(j.e.yaw) + (c.z - pecho.z) * Math.cos(j.e.yaw)) / l > 0.5) { Object.assign(o, { mareo: ATURDE, curaHasta: 0, ayuda: null, vuela: false }); pega(o, d.dano); } }
  else if (clase === "onda") for (const { o, c, l } of cercanos({ ...pecho, y: j.y + 1.2 }, d.alcance)) { const m = Math.max(0.5, Math.hypot(c.x - j.x, c.z - j.z)); aventar(e, o, (c.x - j.x) / m * 9, 7, (c.z - j.z) / m * 9); pega(o, d.dano * (1 - 0.5 * l / d.alcance)); }
  if (e.amenazas.length) gigantea(e, j, clase, d, pecho, punta, gigante, antes);
  e.eventos.push({ k: "poder", j: j.id, c: clase, f: forma, a: punta && [r2(punta.x), r2(punta.y), r2(punta.z)], q: dados });
}

/** Su poder contra el gigante: no lo mueve ni lo congela, pero le pega. */
const DIRECTOS: ReadonlySet<Clase> = new Set<Clase>(["rayo", "hielo", "repulsor", "lazo", "desarma", "gancho", "tentaculo", "asfixia", "escudazo"]), CONOS: ReadonlySet<Clase> = new Set<Clase>(["soplo", "barrido", "fuerza", "aplauso", "descarga"]);
function gigantea(e: Arena, j: Jugador, clase: Clase, d: { dano: number; alcance: number }, pecho: V3, punta: V3 | null, toco: [Amenaza, Parte] | null, antes: { carga: number; pausa: number }) {
  if (DIRECTOS.has(clase)) { if (toco) { danaAmenaza(e, toco[0], toco[1], d.dano * (clase === "asfixia" ? 3 : 1), j.id); Object.assign(j, antes); } }
  else if (CONOS.has(clase)) pegaAmenaza(e, j, d.alcance, d.dano, 0.5);
  else if (clase === "onda") danaAmenazas(e, pecho, d.alcance, d.dano, j.id);
  else if (punta && (clase === "bomba" || clase === "relampago")) { if (toco) danaAmenaza(e, toco[0], toco[1], d.dano, j.id); else danaAmenazas(e, { ...punta, y: punta.y + 0.4 }, clase === "bomba" ? 5 : RELAMPAGO, d.dano, j.id); }
}
/** Le tiran el arma de la mano. La suya no la pierde: solo tarda en volver a usarla. */
function desarmar(e: Arena, o: Jugador) {
  const a = o.arma; Object.assign(o, { recargaHasta: 0, pide: 0, tiroDesde: Math.max(o.tiroDesde, e.t + DESARMA_MS) }); if (a === "pistola" || o.prota === "garras" || esSuyo(o, a)) return;
  if (o.balas[a] > 0) sueltaArma(e, o, a, { x: o.x + Math.sin(o.e.yaw + 1.6) * 1.5, z: o.z + Math.cos(o.e.yaw + 1.6) * 1.5 }); quitaArma(o, a);
}
/** Qué toca `j` a donde apunta, saliendo de su pecho. */
function alApuntar(e: Arena, j: Jugador, k: number, alcance: number) {
  const pecho = ojosDe(j), cam = camaraDe(j, j.e.yaw, j.e.pitch, k, j.e.primera), { primero } = blancos(e, j), desde = mas(cam.pos, cam.dir, cam.atras), meta = mas(desde, cam.dir, primero(desde, cam.dir, alcance).t);
  const l = Math.max(0.01, Math.hypot(meta.x - pecho.x, meta.y - pecho.y, meta.z - pecho.z)), dir = { x: (meta.x - pecho.x) / l, y: (meta.y - pecho.y) / l, z: (meta.z - pecho.z) / l }, h = primero(pecho, dir, l + 0.15);
  return { q: h.q, a: mas(pecho, dir, h.t), dir, auto: h.auto, amenaza: h.amenaza, parte: h.parte };
}
/** Golpea a los rivales que tenga enfrente y los empuja. */
function golpeaAlFrente(e: Arena, j: Jugador, alcance: number, dano: number, para?: (o: Jugador) => boolean): string[] {
  const q: string[] = [], pecho = ojosDe(j);
  // Un golpe fuerte rompe lo que tenga enfrente; uno común, solo lo frágil.
  const fx = j.x + Math.sin(j.e.yaw) * alcance * 0.6, fz = j.z + Math.cos(j.e.yaw) * alcance * 0.6; if (dano >= FUERTE) golpeaObjetos(e, fx, j.y + 1.2, fz, alcance * 0.6, dano * 4, j.id); else balazoObjetos(e, fx, j.y + 1.2, fz, dano, j.id);
  pegaAmenaza(e, j, alcance, dano);
  for (const o of e.jugadores) {
    if (!esRival(j, o) || !o.vivo || o.cae) continue; const c = { x: o.x, y: o.y + o.alto * 0.55, z: o.z }, dx = o.x - j.x, dz = o.z - j.z, l = Math.hypot(dx, dz);
    if (l > alcance || o.y > j.y + j.alto || o.y + o.alto < j.y - 0.6 || (l > 1 && (dx * Math.sin(j.e.yaw) + dz * Math.cos(j.e.yaw)) / l < 0.45) || !libre(pecho, c)) continue;
    if (para?.(o)) continue;
    q.push(o.id); aventar(e, o, dx / Math.max(0.5, l) * 5, 3.5, dz / Math.max(0.5, l) * 5, 0.3); herir(e, o, dano, j, false, false, "cerca");
  }
  for (const c of e.copias.filter(c => esRival(j, duenoDe(e, c)) && Math.hypot(c.x - j.x, c.z - j.z) < alcance && Math.abs(c.y - j.y) < 2)) quitaCopia(e, c);
  return q;
}
/** Daño desde el que un golpe ya rompe cosas resistentes. */
const FUERTE = 25;
const punto3 = (p: V3): [number, number, number] => [r2(p.x), r2(p.y), r2(p.z)];
/** El escudo pega en lo que toca y rebota en otro rival. `llega`: metros hasta cada uno. */
function rebota(e: Arena, j: Jugador, t: { q: Jugador | null; a: V3 }) {
  const ruta = [t.a], dados: Jugador[] = t.q ? [t.q] : []; let ida = Math.hypot(t.a.x - j.x, t.a.y - j.y - 1.9, t.a.z - j.z); const llega = [ida];
  while (dados.length && dados.length < REBOTE.cuantos) {
    const p = ruta[ruta.length - 1]!, o = e.jugadores.filter(x => esRival(j, x) && x.vivo && !x.cae && !dados.includes(x)).map(x => ({ x, c: { x: x.x, y: x.y + x.alto * 0.55, z: x.z } })).map(x => ({ ...x, l: Math.hypot(x.c.x - p.x, x.c.y - p.y, x.c.z - p.z) })).filter(x => x.l < REBOTE.alcance && libre(p, x.c)).sort((a, b) => a.l - b.l)[0];
    if (!o) break; dados.push(o.x); ruta.push(o.c); ida += o.l; llega.push(ida);
  }
  const fin = ruta[ruta.length - 1]!; return { ruta, dados, llega, ida, vuelta: Math.hypot(fin.x - j.x, fin.y - j.y - 1.9, fin.z - j.z) };
}
/** Trae el sable en la mano y ve hacia `de`. */
const cubreSable = (q: Jugador, de: Jugador) => q.arma === "sable" && !q.fuera && !q.noq && !sinArmas(q) && Math.abs(cerca(q.e.yaw, Math.atan2(de.x - q.x, de.z - q.z))) < SABLE.cubre;
/** Un corte del combo. Contra otro sable en guardia o recién tirado, chocan y no pasa. */
function corta(e: Arena, j: Jugador) {
  const n = j.tajo && e.t - j.tajo.t < SABLE.cadena ? (j.tajo.n + 1) % 3 : 0, choco: string[] = [];
  j.tajo = { n, t: e.t }; j.tiroDesde = e.t + SABLE.cada[n]!; if (!esSuyo(j, "sable")) j.balas.sable -= SABLE.corte;
  const q = golpeaAlFrente(e, j, SABLE.alcance, SABLE.dano[n]!, o => { const para = cubreSable(o, j) && (o.pone > 0.6 || (!!o.tajo && e.t - o.tajo.t < SABLE.choque)); if (para) choco.push(o.id); return para; });
  golpeaObjetos(e, j.x + Math.sin(j.e.yaw) * 1.8, j.y + 1.2, j.z + Math.cos(j.e.yaw) * 1.8, 1.8, 120, j.id);
  e.eventos.push({ k: "heroe", j: j.id, arma: "sable", h: "golpe", a: [], q, s: n });
  if (choco.length) e.eventos.push({ k: "heroe", j: j.id, arma: "sable", h: "choca", a: [], q: choco, s: 0 });
}
/** El gatillo con un arma de héroe en la mano. */
function usarHeroe(e: Arena, j: Jugador, id: HeroeId) {
  const d = HEROE[id], avisa = (h: "golpe" | "lanza" | "prepara", a: V3[], q: string[], s = 0) => e.eventos.push({ k: "heroe", j: j.id, arma: id, h, a: a.map(punto3), q, s: r2(s) });
  if (id === "sable") { if (!j.e.mira) return corta(e, j); if (!esSuyo(j, "sable")) j.balas.sable -= SABLE.lanza - 1; }
  if (id === "martillo" && !j.e.mira) return avisa("golpe", [], golpeaAlFrente(e, j, MAZAZO.alcance, MAZAZO.dano));
  const t = alApuntar(e, j, j.pone, d.alcance);
  if (id === "telarana" || id === "repulsor") { j.balas[id]--; if (t.amenaza) danaAmenaza(e, t.amenaza, t.parte, d.dano, j.id); if (t.q) { if (id === "telarana") t.q.pegado = PEGA_TELA; herir(e, t.q, d.dano, j); } return e.eventos.push({ k: "heroe", j: j.id, arma: id, h: "rafaga", a: [punto3(t.a)], q: t.q ? [t.q.id] : [], s: 0 }); }
  if (id === "hacha") { const s = mas(t.a, t.dir, t.q ? 0 : -0.3); j.marca = { ...s, y: s.y - rayoMapa(s, { x: 0, y: -1, z: 0 }, 200) }; j.prepara = TRUENA.prepara; return avisa("prepara", [j.marca], [], TRUENA.prepara); }
  // Se lanza: les da cuando llega a cada uno, y mientras regresa no trae arma.
  const { ruta, dados, llega, ida, vuelta } = id === "broquel" ? rebota(e, j, t) : (l => ({ ruta: [t.a], dados: t.q ? [t.q] : [], llega: [l], ida: l, vuelta: l }))(Math.hypot(t.a.x - j.x, t.a.y - j.y - 1.9, t.a.z - j.z)); if (id !== "broquel") j.balas[id]--;
  for (const p of ruta) golpeaObjetos(e, p.x, p.y, p.z, 1.2, d.dano * 4, j.id);
  const s = Math.max(0.5, (ida + vuelta) / d.vuela); dados.forEach((a, i) => e.vuelan.push({ t: e.t + llega[i]! / d.vuela * 1000, de: j, a, n: d.dano }));
  if (t.amenaza) danaAmenaza(e, t.amenaza, t.parte, d.dano, j.id);
  j.fuera = e.t + s * 1000; j.pone = 0; avisa("lanza", ruta, dados.map(x => x.id), s);
}
/** Lo que sigue solo: el rayo que ya se preparó, el arma que regresa y la que se acabó. */
function pasoHeroe(e: Arena, j: Jugador) {
  if (j.marca && (j.aventado > 0 || j.arma !== "hacha")) { j.marca = null; j.prepara = 0; } // si lo avientan, lo pierde sin gastarlo
  if (j.marca && j.prepara <= 0) {
    const m = j.marca, alto = { ...m, y: m.y + 1.4 }, q: string[] = []; j.marca = null; j.balas.hacha--;
    for (const o of e.jugadores) if (esRival(j, o) && o.vivo && !o.cae && Math.hypot(o.x - m.x, o.z - m.z) < TRUENA.radio && Math.abs(o.y - m.y) < 5 && libre(alto, { x: o.x, y: o.y + o.alto * 0.55, z: o.z })) { q.push(o.id); herir(e, o, HEROE.hacha.dano, j); }
    golpeaObjetos(e, m.x, m.y + 1, m.z, TRUENA.radio, 300, j.id); danaAmenazas(e, alto, TRUENA.radio + 1, HEROE.hacha.dano, j.id);
    e.eventos.push({ k: "heroe", j: j.id, arma: "hacha", h: "rayo", a: [punto3(m)], q, s: 0 });
  }
  if (j.fuera && e.t >= j.fuera) j.fuera = 0;
  const h = suHeroe(j); if (h && !j.fuera && !j.marca && j.balas[h] <= 0) { quitaHeroe(j); e.eventos.push({ k: "roto", j: j.id, arma: h }); }
  for (const a of j.armas) if (esSuyo(j, a)) j.balas[a] = HEROE[a as HeroeId].usos; // la suya no se gasta
  j.cable = j.cableSuyo || j.armas.includes("telarana");
  for (const a of ["batarang", "pym"] as const) if (j.balas[a] <= 0 && j.armas.includes(a) && e.t >= j.tiroDesde - 300) quitaArma(j, a);
}

// ---------- Protagonistas ----------
/** Baja un punto al piso, fuera de paredes. */
function alPiso(p: V3): V3 { const c = { ...p, alto: 0.5 }; separa(c); return { x: c.x, y: Math.max(0, p.y - rayoMapa({ x: c.x, y: p.y, z: c.z }, { x: 0, y: -1, z: 0 }, 200)), z: c.z }; }
/** Lo cambia de lugar de golpe. En su pantalla llega como suceso. */
function cruza(e: Arena, j: Jugador, como: "portal" | "regreso" | "piso" | "puf" | "copia" | "cielo", a: V3) { const de = punto3(j); teletransporta(j, a.x, a.y, a.z); e.eventos.push({ k: "cruza", j: j.id, como, de, a: punto3(a) }); }
export function teletransporta(c: Cuerpo, x: number, y: number, z: number) { Object.assign(c, { auto: 0, x, y, z, vy: 0, piso: false, trepa: null, escala: -1, cubre: null, gancho: null, cuelga: null, zarpa: 0, rueda: 0 }); }
const duenoDe = (e: Arena, c: Copia) => e.jugadores.find(j => j.id === c.de)!;
function sacaCopia(e: Arena, j: Jugador, yaw: number) {
  const suyas = e.copias.filter(c => c.de === j.id); if (suyas.length >= COPIA.tope) quitaCopia(e, suyas.shift()!);
  e.copias.push({ ...cuerpoEn(j.x, j.z, j.y), piso: j.piso, id: ++e.cuenta, de: j.id, n: [0, 1, 2].find(n => !suyas.some(c => c.n === n))!, yaw, fin: e.t + COPIA.dura * 1000 });
}
function quitaCopia(e: Arena, c: Copia) { if (!e.copias.includes(c)) return; e.copias = e.copias.filter(x => x !== c); e.eventos.push({ k: "copia", j: c.de, a: punto3(c) }); }
/** Las definitivas que caminan con su dueño. */
const LO_SIGUE: ReadonlySet<TipoArea> = new Set<TipoArea>(["lento", "silencio", "devora", "torbellino", "musica"]);
/** Su definitiva, al empezar: marca en el piso dónde va a pegar. */
function definitiva(e: Arena, j: Jugador) {
  if (j.forma === "carga") { j.tocados = []; return; }
  if (j.forma === "copias") { for (const g of [0, 2.1, -2.1]) sacaCopia(e, j, j.e.yaw + g); return; }
  if (j.forma === "silbadores") {
    const l = e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae && !o.noq && Math.hypot(o.x - j.x, o.z - j.z) < SILBA.alcance && libre(ojosDe(j), ojosDe(o))).sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z));
    for (let i = 0; i < SILBA.cuantos; i++) e.telas.push({ id: ++e.cuenta, de: j.id, ...ojosDe(j), d: rumbo(j.e.yaw + (i - 2) * 0.4, 0.45), fin: e.t + SILBA.dura * 1000, misil: l.length ? l[i % l.length]!.id : null }); return;
  }
  let cual: Forma | "confeti" | null = j.forma;
  if (cual === "ruleta") {
    const n = Math.floor(e.azar() * 3); e.eventos.push({ k: "ruleta", j: j.id, n }); if (n === 1) Object.assign(j, { vida: Math.min(j.vidaMax, j.vida + RULETA.cura), aguante: 1, cansado: false, carga: 1 });
    if (n === 2) for (const o of e.jugadores) if (o === j || (esRival(j, o) && o.vivo && !o.cae && !o.noq && Math.hypot(o.x - j.x, o.z - j.z) < RULETA.radio)) o.baila = RULETA.baila; if (n) return; cual = "confeti";
  }
  const k = cual as TipoArea; if (!Object.hasOwn(AREA, k)) return; const pon = (p: V3) => e.areas.push({ id: ++e.cuenta, k, de: j.id, ...p, t: e.t + AREA[k].aviso * 1000, fin: e.t + (AREA[k].aviso + (SIGUE[k] ?? 0.1)) * 1000, dados: [] });
  if (k === "abismo" || k === "chatarra") { for (const o of e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae && Math.hypot(o.x - j.x, o.z - j.z) < CAIDA.alcance && libre(ojosDe(j), ojosDe(o))).sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z)).slice(0, CAIDA.cuantos)) pon(alPiso({ ...o, y: o.y + 0.5 })); }
  else if (k === "gas") { const h = alApuntar(e, j, j.pone, 16); pon(alPiso(mas(h.a, h.dir, -0.4))); }
  else if (k === "meteoro") { const h = alApuntar(e, j, j.pone, CAIDA.alcance); pon(alPiso(mas(h.a, h.dir, -0.6))); }
  else if (k === "patronus") {
    const d = rumbo(j.e.yaw, 0); e.areas.push({ id: ++e.cuenta, k, de: j.id, x: j.x, y: j.y, z: j.z, t: e.t + AREA.patronus.aviso * 1000, fin: e.t + (AREA.patronus.aviso + SIGUE.patronus!) * 1000, dados: [], d });
    for (const o of e.jugadores) if (o.equipo === j.equipo && o.vivo && !o.noq && Math.hypot(o.x - j.x, o.z - j.z) < PATRONUS.alcance) o.vida = Math.min(o.vidaMax, o.vida + PATRONUS.cura);
  }
  else pon({ x: j.x, y: j.y, z: j.z });
}
/** ¿Le toca lo que hay en ese círculo? Una pared lo tapa. */
const dentro = (a: Area, o: Jugador) => Math.hypot(o.x - a.x, o.z - a.z) < AREA[a.k].r && Math.abs(o.y - a.y) < (a.k === "abismo" ? 1.6 : 6) && (a.k === "lento" || a.k === "humo" || a.k === "silencio" || libre({ x: a.x, y: a.y + 1.4, z: a.z }, { x: o.x, y: o.y + o.alto * 0.55, z: o.z }));
function pasoProtas(e: Arena, dt: number) {
  const quien = (id: string) => e.jugadores.find(j => j.id === id)!;
  for (const j of e.jugadores) {
    if (!j.vivo || j.cae) { j.oculto = 0; j.asido = null; continue; }
    if (j.asoma > 0) j.delatado = e.t + ESCONDIDO.delata;
    j.oculto = j.prota === "engano" && j.piso && !j.noq && j.e.postura > 0 && Math.hypot(j.vx, j.vz) < 0.4 && j.asoma <= 0 ? 2 : e.areas.some(a => a.k === "humo" && dentro(a, j)) ? 1 : 0;
    if (j.asido) { // lo suelta si le pasa algo a quien lo sostiene
      const de = quien(j.asido.id); if (j.alzado <= 0 || !de.vivo || de.noq || de.aventado > 0 || de.pegado > 0 || de.baila > 0 || de.alzado > 0) { j.alzado = 0; j.asido = null; }
      else if (e.t >= j.asido.t) { j.asido.t = e.t + ALZA.cadaMs; herir(e, j, PODER.asfixia.dano, de); }
    }
    if (j.soltado) { if (j.vuela || j.cuelga || j.prota === "strange" || j.prota === "amazona" || j.noq) j.soltado = null; else if (j.piso) { const de = quien(j.soltado); j.soltado = null; e.eventos.push({ k: "azota", j: j.id }); herir(e, j, CAIDA.dano, de, false, true); } }
    if (j.marcado && e.t >= j.marcado.hasta) j.marcado = null;
    if (!j.prota || j.noq) continue;
    // Hecho bola o girando con el sable: le pega una vez a cada quien que toque.
    const va = j.bola ? bolaDe(j) : j.prota === "maestro" && j.zarpa > 0 ? GIRO : undefined;
    if (va) {
      const q = e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae && !j.tocados.includes(o.id) && Math.hypot(o.x - j.x, o.z - j.z) < va.radio && Math.abs(o.y - j.y) < 2.6 && libre(ojosDe(j), { x: o.x, y: o.y + o.alto * 0.55, z: o.z })), r = j.bola ? j.rumbo : j.e.yaw;
      if (q.length) { e.eventos.push({ k: "choca", j: j.id, q: q.map(o => o.id) }); j.tocados.push(...q.map(o => o.id)); for (const o of q) { aventar(e, o, Math.sin(r) * va.empuja, va.alza, Math.cos(r) * va.empuja); herir(e, o, va.dano, j, false, false, "cerca"); } }
      for (const c of e.copias.filter(c => esRival(j, duenoDe(e, c)) && Math.hypot(c.x - j.x, c.z - j.z) < va.radio)) quitaCopia(e, c);
      if (!j.tocados.includes("amenaza") && pegaAmenaza(e, j, va.radio, va.dano, -1)) { j.tocados.push("amenaza"); e.eventos.push({ k: "choca", j: j.id, q: [] }); }
    }
    if (j.prota === "erizo" && j.piso && j.aventado <= 0 && Math.hypot(j.vx, j.vz) > 5) j.anillos = Math.min(ERIZO.tope, j.anillos + Math.hypot(j.vx, j.vz) * dt / ERIZO.metros);
    if (j.prota === "arbol") { j.quieto = j.piso && !j.vuela && Math.hypot(j.vx, j.vz) < 0.3 ? j.quieto + dt : 0; if (j.quieto > RAIZ.espera) j.vida = Math.min(j.vidaMax, j.vida + RAIZ.porSeg * dt); }
    if (formaAhora(j) === "abanico" && e.t >= j.quema && j.alzado <= 0 && j.baila <= 0) {
      j.quema = e.t + ABANICO.cadaMs; const q = e.jugadores.filter(o => { const x = o.x - j.x, z = o.z - j.z, l = Math.hypot(x, z); return esRival(j, o) && o.vivo && !o.cae && l < ABANICO.alcance && Math.abs(o.y - j.y) < 5 && (l < 1.5 || (x * Math.sin(j.e.yaw) + z * Math.cos(j.e.yaw)) / l > ABANICO.abre) && libre(ojosDe(j), { x: o.x, y: o.y + o.alto * 0.55, z: o.z }); });
      e.eventos.push({ k: "baraja", j: j.id, yaw: r2(j.e.yaw), q: q.map(o => o.id) }); for (const o of q) herir(e, o, ABANICO.dano, j, false, false, "fuego"); pegaAmenaza(e, j, ABANICO.alcance, ABANICO.dano, ABANICO.abre);
    }
    if (formaAhora(j) === "sinvisor" && e.t >= j.quema && j.alzado <= 0 && j.baila <= 0 && j.pegado <= 0) { // ancho, se detiene en la primera pared y ahí salpica
      j.quema = e.t + SIN_VISOR.cadaMs; const o0 = ojosDe(j), { dir, amenaza, parte } = alApuntar(e, j, 0, SIN_VISOR.alcance), largo = Math.min(SIN_VISOR.alcance, rayoMapa(o0, dir, SIN_VISOR.alcance)), fin = mas(o0, dir, largo), junto_ = (p: V3, r: number) => Math.hypot(p.x - fin.x, p.y - fin.y, p.z - fin.z) < SIN_VISOR.salpica + r;
      const enRayo = (p: V3, r: number) => { const x = p.x - o0.x, y = p.y - o0.y, z = p.z - o0.z, l = x * dir.x + y * dir.y + z * dir.z; return l > 0 && l < largo + 0.6 && Math.hypot(x - dir.x * l, y - dir.y * l, z - dir.z * l) < r + SIN_VISOR.ancho; }, toca = (p: V3, r: number) => enRayo(p, r) || junto_(p, r);
      const pecho = (o: Jugador) => ({ x: o.x, y: o.y + o.alto * 0.55, z: o.z }), rivales = e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae), q = rivales.filter(o => enRayo(pecho(o), 0.4 * o.talla)), pared = mas(o0, dir, Math.max(0, largo - 0.3));
      const salpicados = largo < SIN_VISOR.alcance ? rivales.filter(o => !q.includes(o) && junto_(pecho(o), 0) && libre(pared, pecho(o))) : [];
      e.eventos.push({ k: "rayon", j: j.id, a: punto3(fin), q: [...q, ...salpicados].map(o => o.id) }); for (const o of q) herir(e, o, SIN_VISOR.dano, j); for (const o of salpicados) herir(e, o, SIN_VISOR.dano / 2, j); if (amenaza) danaAmenaza(e, amenaza, parte, SIN_VISOR.dano, j.id);
      const ajeno = (id: string) => esRival(j, quien(id)); e.muros = e.muros.filter(m => !ajeno(m.de) || !m.c.some(c => toca({ x: c.x, y: c.y + c.h / 2, z: c.z }, 0.7))); for (const c of e.falsas) if (!c.mecha && ajeno(c.de) && toca({ ...c, y: c.y + 0.6 }, 0.5)) c.fin = 0; for (const c of e.copias.filter(c => ajeno(c.de) && toca({ x: c.x, y: c.y + 1.4, z: c.z }, 0.4))) quitaCopia(e, c);
    }
    if (j.prota === "garras") {
      if (j.vida < j.vidaMax && e.t - j.dolio > SANA.espera * 1000) j.vida = Math.min(j.vidaMax, j.vida + SANA.porSeg * dt);
      const o = j.zarpa > 0 && e.jugadores.find(o => esRival(j, o) && o.vivo && !o.cae && Math.hypot(o.x - j.x, o.z - j.z) < ZARPA.alcance && Math.abs(o.y - j.y) < 2.8 && libre(ojosDe(j), ojosDe(o)));
      if (o) { j.zarpa = 0; j.vx *= 0.2; j.vz *= 0.2; e.eventos.push({ k: "garra", j: j.id, salto: true, q: [o.id] }); aventar(e, o, Math.sin(j.e.yaw) * 4, 3, Math.cos(j.e.yaw) * 4, 0.3); herir(e, o, ZARPA.dano, j, false, false, "cerca"); }
      else if (j.zarpa > 0 && pegaAmenaza(e, j, ZARPA.alcance, ZARPA.dano)) { j.zarpa = 0; e.eventos.push({ k: "garra", j: j.id, salto: true, q: [] }); }
    } else if (j.prota === "flash") { if (e.t - (j.pasado[j.pasado.length - 1]?.[0] ?? -1e9) >= 100) j.pasado.push([e.t, j.x, j.y, j.z]); while (j.pasado.length > 1 && j.pasado[1]![0] <= e.t - REGRESO_MS) j.pasado.shift(); }
    else if (j.prota === "mercenario") {
      if (formaAhora(j) === "balacera" && e.t >= j.quema && j.alzado <= 0 && j.baila <= 0) { j.quema = e.t + BALACERA.cadaMs; const q = e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae && Math.hypot(o.x - j.x, o.z - j.z) < BALACERA.alcance && libre(ojosDe(j), { x: o.x, y: o.y + o.alto * 0.55, z: o.z })); e.eventos.push({ k: "bala", j: j.id, q: q.map(o => o.id) }); for (const o of q) herir(e, o, BALACERA.dano, j); pegaAmenaza(e, j, BALACERA.alcance, BALACERA.dano, -1); for (const c of e.copias.filter(c => esRival(j, duenoDe(e, c)) && Math.hypot(c.x - j.x, c.z - j.z) < BALACERA.alcance)) quitaCopia(e, c); }
    }
    else if (j.prota === "arana") {
      const o = e.jugadores.find(o => { if (!esRival(j, o) || !o.vivo || o.noq || o.cae || !(o.e.mira || o.e.tira) || Math.abs(cerca(j.e.yaw, Math.atan2(o.x - j.x, o.z - j.z))) < 1.4) return false; const d = rumbo(o.e.yaw, o.e.pitch), p = ojosDe(o), x = j.x - p.x, y = j.y + j.alto * 0.55 - p.y, z = j.z - p.z, l = x * d.x + y * d.y + z * d.z; return l > 0 && l < SENTIDO.alcance && Math.hypot(x - d.x * l, y - d.y * l, z - d.z * l) < SENTIDO.margen && libre(p, ojosDe(j)); });
      j.aviso = o ? { id: o.id, r: Math.atan2(o.x - j.x, o.z - j.z) } : null;
    }
  }
  for (const c of e.falsas) {
    const C = c.o ? CARGADO : CAJA, de = quien(c.de), cercanos = (r: number) => e.jugadores.filter(o => esRival(de, o) && o.vivo && !o.cae && o.prota !== "iman" && Math.hypot(o.x - c.x, o.z - c.z) < r && Math.abs(o.y - c.y) < 3);
    if (!c.mecha) { if (cercanos(C.cerca).length || (e.amenazas.length && alcanzaAmenaza(e, { ...c, alto: 1, e: { yaw: 0 } }, C.cerca, -1))) { c.mecha = e.t + C.mecha * 1000; e.eventos.push({ k: "caja", j: c.de, h: "activa", a: punto3(c), q: [], ...(c.o && { o: true }) }); } continue; }
    if (e.t < c.mecha) continue; c.fin = 0; const q = cercanos(C.radio).filter(o => libre({ ...c, y: c.y + 0.9 }, { x: o.x, y: o.y + o.alto * 0.55, z: o.z }));
    e.eventos.push({ k: "caja", j: c.de, h: "truena", a: punto3(c), q: q.map(o => o.id), ...(c.o && { o: true }) }); danaAmenazas(e, { ...c, y: c.y + 0.9 }, C.radio, C.dano, c.de); if (q.length && !c.o) de.carga = 1; // alguien cayó: su poder regresa completo
    for (const o of q) { const x = o.x - c.x, z = o.z - c.z, l = Math.hypot(x, z), m = Math.max(0.5, l); aventar(e, o, x / m * 6, 7, z / m * 6); herir(e, o, C.dano * (1 - 0.5 * l / C.radio), de, false, false, "fuego"); }
  }
  e.falsas = e.falsas.filter(c => c.fin > e.t); e.muros = e.muros.filter(m => m.fin > e.t);
  for (const w of e.telas) {
    const de = quien(w.de), paso = (w.misil !== undefined ? SILBA.vel : TELA.vel) * dt;
    const va = w.misil ? quien(w.misil) : undefined; if (va?.vivo && !va.noq) { const x = va.x - w.x, y = va.y + va.alto * 0.55 - w.y, z = va.z - w.z, m = Math.max(0.1, Math.hypot(x, y, z)), k = Math.min(1, SILBA.gira * dt), d = { x: w.d.x + (x / m - w.d.x) * k, y: w.d.y + (y / m - w.d.y) * k, z: w.d.z + (z / m - w.d.z) * k }, n = Math.max(0.1, Math.hypot(d.x, d.y, d.z)); w.d = { x: d.x / n, y: d.y / n, z: d.z / n }; }
    let t = rayoMapa(w, w.d, paso + 0.1), q: Jugador | null = null; const choca = t < paso;
    for (const o of e.jugadores) if (esRival(de, o) && o.vivo && !o.cae) { const k = rayoCuerpo(w, w.d, { x: o.x, y: o.y, z: o.z, alto: o.alto, talla: o.talla * 1.35 }); if (k < Math.min(t, paso)) { t = k; q = o; } }
    let giga: [Amenaza, Parte] | null = null; for (const a of e.amenazas) { const k = rayoAmenaza(w, w.d, a); if (k.t < Math.min(t, paso)) { t = k.t; q = null; giga = [a, k.p]; } } if (giga) danaAmenaza(e, giga[0], giga[1], w.misil !== undefined ? SILBA.dano : TELA.dano, w.de);
    Object.assign(w, mas(w, w.d, Math.min(t, paso))); if (!q && !choca && !giga) continue;
    if (w.misil !== undefined) { w.fin = 0; e.eventos.push({ k: "misil", j: w.de, a: punto3(w), q: q?.id ?? null }); if (q) herir(e, q, SILBA.dano, de, false, false, "fuego"); continue; }
    w.fin = 0; e.eventos.push({ k: "tela", j: w.de, a: punto3(w), q: q?.id ?? null }); if (q) { q.pegado = TELA.pega; herir(e, q, TELA.dano, de); }
  }
  e.telas = e.telas.filter(w => w.fin > e.t);
  e.portales = e.portales.filter(p => p.fin > e.t);
  for (const p of e.portales) for (const j of e.jugadores) if (j.vivo && !j.cae && !j.noq && j.cruzo <= e.t) for (const [a, b] of [[p.a, p.b], [p.b, p.a]] as const) if (Math.hypot(j.x - a.x, j.z - a.z) < PORTAL.cerca && Math.abs(j.y - a.y) < 1.8) { j.cruzo = e.t + PORTAL.espera * 1000; cruza(e, j, "portal", b); break; }
  for (const c of [...e.copias]) { // corre derecho y, si topa, da vuelta
    if (e.t >= c.fin || !duenoDe(e, c).vivo) { quitaCopia(e, c); continue; } const x = c.x, z = c.z; mover(c, { mx: 0, mz: 1, yaw: c.yaw }, VEL.corre, false, dt); if (Math.hypot(c.x - x, c.z - z) < VEL.corre * dt * 0.4 && Math.hypot(c.vx, c.vz) > VEL.corre * 0.8) c.yaw += 1.3;
  }
  for (const a of e.areas) {
    if (a.k === "humo" || a.k === "domo") continue; const de = quien(a.de); if (LO_SIGUE.has(a.k)) { if (!de.vivo || de.noq) a.fin = 0; Object.assign(a, { x: de.x, y: de.y, z: de.z }); }
    if (a.k === "meteoro" && (!de.vivo || de.noq || de.alzado > 0)) a.fin = 0;
    if (e.t < a.t || e.t >= a.fin) continue; if (a.d) { const p = { x: a.x, y: a.y + 1.2, z: a.z }, n = PATRONUS.vel * dt; if (rayoMapa(p, a.d, n + 0.8) < n + 0.8) a.fin = e.t; else Object.assign(a, alPiso(mas(p, a.d, n))); }
    if (a.k === "meteoro" && !a.dados.length) cruza(e, de, "cielo", a); if ((a.k === "meteoro" || a.k === "sismo") && e.t >= a.t && e.t < a.fin) golpeaObjetos(e, a.x, a.y + 1, a.z, AREA[a.k].r, 250, de.id); const cada = TICS[a.k], toca = !cada || e.t >= (a.tic ?? 0); if (cada && toca) a.tic = e.t + cada * 1000;
    if (cada && toca && a.k === "musica") for (const o of e.jugadores) if (o.equipo === de.equipo && o.vivo && !o.noq && !o.cae && dentro(a, o)) o.vida = Math.min(o.vidaMax, o.vida + AREA.musica.efecto);
    const q = e.jugadores.filter(o => esRival(de, o) && o.vivo && !o.cae && !o.noq && !(a.k === "abismo" && o.prota === "iman") && dentro(a, o) && (a.k === "lento" || (cada ? toca : !a.dados.includes(o.id))));
    if (q.length || !a.dados.length) { const nuevos = q.filter(o => !a.dados.includes(o.id)); if (nuevos.length || !a.dados.length) e.eventos.push({ k: "area", j: a.de, c: a.k, a: punto3(a), q: nuevos.map(o => o.id) }); a.dados.push(a.de, ...nuevos.map(o => o.id)); }
    if (e.amenazas.length && PEGAN.has(a.k) && (cada ? toca : !a.dados.includes("amenaza")) && alcanzaAmenaza(e, { x: a.x, y: a.y, z: a.z, alto: 2, e: { yaw: 0 } }, AREA[a.k].r, -1)) { danaAmenazas(e, { x: a.x, y: a.y + 1.2, z: a.z }, AREA[a.k].r, a.k === "devora" ? DEVORA.dano : a.k === "redada" ? TELA.dano : AREA[a.k].efecto, de.id); if (!cada) a.dados.push("amenaza"); }
    if (a.k === "devora") { const o = q.filter(o => o.vida + o.escudo <= DEVORA.vida).sort((x, y) => x.vida - y.vida)[0]; for (const x of q) if (x !== o) herir(e, x, DEVORA.dano, de, false, false, "cerca"); if (o) { de.vida = Math.min(de.vidaMax, de.vida + DEVORA.cura); herir(e, o, 999, de, false, true, "cerca"); } continue; }
    for (const o of q) {
      if (cada) { const x = a.x - o.x, z = a.z - o.z, m = Math.max(0.5, Math.hypot(x, z)), v = a.k === "torbellino" ? Math.min(6, m * 2) : -6; aventar(e, o, x / m * v, a.k === "torbellino" ? 5 : 10, z / m * v, 0.4); herir(e, o, AREA[a.k].efecto, de); continue; }
      if (a.k === "meteoro" || a.k === "confeti" || a.k === "sismo" || a.k === "patronus") { const x = o.x - a.x, z = o.z - a.z, l = Math.hypot(x, z), m = Math.max(0.5, l); aventar(e, o, x / m * 9, 8, z / m * 9); herir(e, o, AREA[a.k].efecto * (a.k === "patronus" ? 1 : 1 - 0.5 * l / AREA[a.k].r), de, false, false, a.k === "patronus" ? null : "fuego"); continue; }
      if (a.k === "silencio") { Object.assign(o, { mudo: AREA.silencio.efecto, activo: 0, guarda: 0, vuela: false }); continue; }
      if (a.k === "chatarra") { const x = o.x - a.x, z = o.z - a.z, m = Math.max(0.5, Math.hypot(x, z)); aventar(e, o, x / m * 5, 5, z / m * 5); herir(e, o, AREA.chatarra.efecto, de); continue; }
      if (a.k === "lento") o.lento = 0.2; else if (a.k === "redada") { o.pegado = AREA.redada.efecto; herir(e, o, TELA.dano, de); } else if (a.k === "gas") o.baila = AREA.gas.efecto;
      else { const cabeza = o.y + o.alto, h = Math.min(CAIDA.alto, rayoMapa({ x: o.x, y: cabeza, z: o.z }, { x: 0, y: 1, z: 0 }, 60) - 0.3); o.soltado = de.id; if (h > 3) cruza(e, o, "piso", { x: o.x, y: o.y + h, z: o.z }); } // bajo techo no hay de dónde soltarlo: solo se azota
    }
  }
  e.areas = e.areas.filter(a => a.fin > e.t);
}

/** Áreas que también lastiman al gigante. */
const PEGAN: ReadonlySet<TipoArea> = new Set<TipoArea>(["meteoro", "confeti", "sismo", "patronus", "chatarra", "torbellino", "devora", "redada"]);
/** Pantera: lo que guardó sale alrededor. */
function sueltaGolpe(e: Arena, j: Jugador) {
  const d = PODER.cinetica, n = d.dano + j.guarda, q: string[] = []; j.guarda = 0;
  for (const o of e.jugadores) { const x = o.x - j.x, z = o.z - j.z, l = Math.hypot(x, z), m = Math.max(0.5, l); if (!esRival(j, o) || !o.vivo || o.cae || l > d.alcance || Math.abs(o.y - j.y) > 4 || !libre(ojosDe(j), { x: o.x, y: o.y + o.alto * 0.55, z: o.z })) continue; q.push(o.id); aventar(e, o, x / m * 9, 6, z / m * 9); herir(e, o, n * (1 - 0.3 * l / d.alcance), j); }
  danaAmenazas(e, ojosDe(j), d.alcance, n, j.id);
  e.eventos.push({ k: "suelta", j: j.id, n: Math.round(n), q });
}
/** Hulk rompe los autos y las cajas que tenga a `lejos` de su cuerpo; y, de sus rivales, los muros de raíces y las cajas falsas. */
function arrasa(e: Arena, j: Jugador, lejos: number, frente = false) {
  const R = RADIO * j.talla + lejos, llega = (c: { x: number; z: number; y: number; h: number; w: number; d: number }) => {
    const dx = Math.max(c.x - c.w / 2, Math.min(c.x + c.w / 2, j.x)) - j.x, dz = Math.max(c.z - c.d / 2, Math.min(c.z + c.d / 2, j.z)) - j.z, l = Math.hypot(dx, dz);
    return l < R && c.y < j.y + j.alto && c.y + c.h > j.y - 1 && (!frente || l < 1 || (dx * Math.sin(j.e.yaw) + dz * Math.cos(j.e.yaw)) / l > 0.3); };
  const b: number[] = []; CAJAS.forEach((c, i) => { if (seRompe(c) && !e.rotas.includes(i) && llega(c)) CAJAS.forEach((o, n) => { if (o.tipo === c.tipo && o.x === c.x && o.z === c.z && !b.includes(n)) b.push(n); }); });
  golpeaObjetos(e, j.x + (frente ? Math.sin(j.e.yaw) * R : 0), j.y + 1.2, j.z + (frente ? Math.cos(j.e.yaw) * R : 0), R, 400, j.id);
  b.splice(0, b.length, ...b.filter(i => !e.rotas.includes(i)));
  if (b.length) { e.rotas = [...e.rotas, ...b]; romper(e.rotas); for (const o of e.jugadores) if (o.cubre && b.includes(o.cubre.b)) o.cubre = null; e.eventos.push({ k: "rompe", j: j.id, b }); }
  if (!frente) return; const ajeno = (id: string) => { const o = e.jugadores.find(x => x.id === id); return !!o && esRival(j, o); };
  e.muros = e.muros.filter(m => !ajeno(m.de) || !m.c.some(llega)); for (const c of e.falsas) if (ajeno(c.de) && llega({ ...c, w: 1, d: 1, h: 1 })) c.fin = 0;
}
/** Su estilo ahora: Banner no pega como coloso hasta ser Hulk, y transformado manda su forma. */
const estiloAhora = (j: Jugador) => (j.prota === "coloso" ? j.puesta > 0 : j.puesta <= 0) ? j.estilo : null;
/** A quién alcanza el golpe de su estilo en este momento. */
export function alcanza(e: Arena, j: Jugador): Jugador[] {
  const s = e.reglas.pelea !== "armas" && estiloAhora(j), g = s && GOLPE[s]; if (!g) return []; const pecho = ojosDe(j);
  const q = e.jugadores.filter(o => { const dx = o.x - j.x, dz = o.z - j.z, l = Math.hypot(dx, dz);
    return esRival(j, o) && o.vivo && !o.cae && l < g.alcance && o.y < j.y + j.alto && o.y + o.alto > j.y - 0.6 && (g.alrededor || l < 1 || (dx * Math.sin(j.e.yaw) + dz * Math.cos(j.e.yaw)) / l > 0.6) && libre(pecho, { x: o.x, y: o.y + o.alto * 0.55, z: o.z }); });
  const lejos = (o: Jugador) => Math.hypot(o.x - j.x, o.z - j.z); return g.uno ? q.sort((a, b) => lejos(a) - lejos(b)).slice(0, 1) : q;
}
function pegaEstilo(e: Arena, j: Jugador, h: "golpe" | "caida", q: Jugador[], d: { dano: number; empuja: number; sube: number; mareo?: number; lento?: number }, n?: number) {
  e.eventos.push({ k: "estilo", j: j.id, h, q: q.map(o => o.id), ...(n !== undefined && { n }) });
  if (d.dano) pegaAmenaza(e, j, h === "golpe" ? GOLPE[estiloAhora(j)!]?.alcance ?? 3 : 5, d.dano, h === "golpe" ? 0.45 : -1);
  for (const o of q) { const x = o.x - j.x, z = o.z - j.z, m = Math.max(0.5, Math.hypot(x, z)), f = Math.max(d.empuja, -1.5 * m); /* al jalar no se pasa de largo */ aventar(e, o, x / m * f, d.sube, z / m * f, 0.4); if (!FIRMES.has(formaAhora(o)) && !invencible(o)) { if (d.mareo) o.mareo = Math.max(o.mareo, d.mareo); if (d.lento) o.lento = Math.max(o.lento, d.lento); } if (d.dano) herir(e, o, d.dano, j, false, false, "cerca"); }
}
/** Transformado sin armas: Hulk golpea a quien tenga enfrente; en llamas, lanza fuego a donde apunta. */
function atacar(e: Arena, j: Jugador) {
  if (j.prota === "garras") { e.eventos.push({ k: "garra", j: j.id, salto: false, q: golpeaAlFrente(e, j, GARRAS.alcance, GARRAS.dano) }); return; }
  const f = formaAhora(j)!, d = FORMA[f].ataque!; let q: string[] = [], a: V3 | null = null;
  if (invencible(j)) arrasa(e, j, ROMPE.golpe, true);
  if (f !== "fuego") q = golpeaAlFrente(e, j, d.alcance, d.dano * (j.prota === "coloso" ? BANNER.pega : 1));
  else { const h = alApuntar(e, j, 0, d.alcance); a = h.a; if (h.amenaza) danaAmenaza(e, h.amenaza, h.parte, d.dano, j.id); if (h.q) { q.push(h.q.id); herir(e, h.q, d.dano, j, false, false, "fuego"); } }
  e.eventos.push({ k: "ataque", j: j.id, f, a: a && punto3(a), q });
}

/** Tocó tierra: según cómo cae, avienta a quien esté cerca. */
function llego(e: Arena, j: Jugador) {
  const g = BAJADA[j.bajada].golpe, q: string[] = [], o = { x: j.x, y: j.y + 1.2, z: j.z };
  if (g) for (const r of e.jugadores) { const c = { x: r.x, y: r.y + r.alto * 0.55, z: r.z }, l = Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z); if (!esRival(j, r) || !r.vivo || r.cae || l > g.radio || !libre(o, c)) continue; const m = Math.max(0.5, Math.hypot(c.x - o.x, c.z - o.z)); q.push(r.id); aventar(e, r, (c.x - o.x) / m * 8, 7, (c.z - o.z) / m * 8); }
  if (g) golpeaObjetos(e, o.x, o.y, o.z, g.radio, 250, j.id);
  e.eventos.push({ k: "cayo", j: j.id, b: j.bajada, q });
}

/** El cofre cerrado que tiene al alcance, o -1. */
export const cofreCerca = (cofres: readonly Cofre[], p: V3) => cofres.findIndex(c => !c.abierto && !c.cerrado && Math.hypot(c.x - p.x, c.z - p.z) < 2.6 && Math.abs(c.y - p.y) < 1.6);

/** La caja de héroe o el arma caída que tiene al alcance. */
export const sueltaCerca = <S extends V3>(sueltas: readonly S[], p: V3): S | undefined => sueltas.find(c => Math.hypot(c.x - p.x, c.z - p.z) < 2.6 && Math.abs(c.y - p.y) < 1.6);

function pasoJugador(e: Arena, j: Jugador, dt: number) {
  const p = j.previa ?? j.e, crudo = j.prepara > 0 || j.baila > 0 || j.alzado > 0 || j.mareo > 0 ? { ...j.e, tira: false, tiros: p.tiros, usa: p.usa, cura: p.cura, ...((j.baila > 0 || j.alzado > 0 || j.mareo > 0) && { mira: false, recarga: p.recarga }) } : j.listo ? j.e : { ...j.e, tira: false, tiros: p.tiros }; j.previa = { ...j.e };
  const n = j.auto ? entradaEnAuto(j, crudo, p) : crudo;
  if (j.auto) { if (n.radio !== p.radio) cambiaEstacion(e, j); if (j.asiento && j.arma !== "pistola") Object.assign(j, { arma: "pistola", quiere: null, recargaHasta: 0, pone: 0 }); }
  if (n.bolsa !== p.bolsa && !j.noq && !j.cae) usaMochila(e, j, n.obj);
  if (j.piso) j.impulsado = false;
  // Mjolnir y Rompetormentas en la mano: tras el segundo salto, un impulso más.
  else if (n.salta !== p.salta && j.doble && !j.impulsado && !j.cae && (j.arma === "martillo" || j.arma === "hacha") && !j.fuera) { j.impulsado = true; aventar(e, j, Math.sin(j.e.yaw) * 14, 9, Math.cos(j.e.yaw) * 14, 0.4); }
  if (j.cae) {
    if (j.cae === 1) { const v = naveEn(e.ruta!, e.t); Object.assign(j, { x: v.x, y: v.y, z: v.z }); if ((n.salta !== p.salta && v.k > 0) || v.k >= 1) { j.cae = 2; j.vx = Math.sin(v.yaw) * 12; j.vz = Math.cos(v.yaw) * 12; j.vy = -3; e.eventos.push({ k: "salto", j: j.id }); } return; }
    andar(j, n, p, false, dt); if (!j.cae && !j.vuela) llego(e, j); return;
  }
  if (j.noq) { andar(j, n, p, false, dt); pasoNoqueado(e, j, dt); return; }
  if (j.lento > 0) { const k = dt * 1000 * (1 - CAMARA_LENTA); j.tiroDesde += k; if (j.recargaHasta) j.recargaHasta += k; if (j.curaHasta) j.curaHasta += k; } // también dispara, recarga y se cura lento
  // Levantar a un compañero: se empieza con el botón de usar y se corta al moverse, tirar o hacer otra cosa.
  const caido = n.usa !== p.usa && !j.curaHasta && j.piso ? e.jugadores.find(o => o !== j && o.equipo === j.equipo && o.vivo && o.noq && junto(o, j)) : undefined; if (caido) j.ayuda = caido.id;
  if (j.ayuda) { const o = e.jugadores.find(x => x.id === j.ayuda)!; if (!o.vivo || !o.noq || !junto(o, j) || !j.piso || Math.hypot(n.mx, n.mz) > 0.2 || n.tira || n.tiros !== p.tiros || n.salta !== p.salta || n.rueda !== p.rueda || n.poder !== p.poder || n.cura !== p.cura) j.ayuda = null; }
  const dibuja = LISTA_ARMAS[n.arma]!;
  if (n.arma !== p.arma) j.quiere = dibuja;
  // Un poder grande a la vez: transformado no usa armas de héroe. Con el arma en el aire o el rayo a medias, el cambio espera.
  if (j.quiere && !j.fuera && j.prepara <= 0) { const q = j.quiere; j.quiere = null; if (j.armas.includes(q) && q !== j.arma && !(j.puesta > 0 && esHeroe(q))) { j.arma = q; j.recargaHasta = 0; j.pone = 0; j.pide = 0; j.tiroDesde = e.t + 300; } }
  const a = ARMAS[j.arma];
  if (j.curaHasta && (n.tira || e.t >= j.curaHasta)) {
    if (e.t >= j.curaHasta) { j.vida = Math.min(j.vidaMax, j.vida + 50); j.botiquines--; e.eventos.push({ k: "cura", j: j.id }); }
    j.curaHasta = 0;
  }
  if (n.cura !== p.cura && formaAhora(j) !== "odin" && !j.curaHasta && j.botiquines > 0 && j.vida < j.vidaMax) { j.curaHasta = e.t + CURA_MS; j.recargaHasta = 0; }
  if (n.usa !== p.usa && !caido) {
    const i = cofreCerca(e.cofres, j), s = j.puesta > 0 || j.prota === "garras" ? undefined : sueltaCerca(e.sueltas, j);
    if (s || i >= 0) j.listo = true;
    if (j.auto) bajar(e, j);
    else if (!s && i < 0) subir(e, j);
    else if (s) {
      const antes = j.arma, cambia = manoVacia(j) || (esHeroe(s.arma) && esHeroe(antes) && !esSuyo(j, antes));
      if (esHeroe(s.arma) && !tiene(j, s.arma)) sueltaHeroe(e, j); e.sueltas.splice(e.sueltas.indexOf(s), 1); const nueva = !tiene(j, s.arma); guarda(j, s.arma); j.balas[s.arma] = s.caja && esHeroe(s.arma) ? usosDe(s.arma) : nueva ? s.usos : Math.max(j.balas[s.arma], s.usos); if (s.rareza) j.rareza[s.arma] = Math.max(j.rareza[s.arma] ?? 0, s.rareza);
      const saca = (cambia || !j.armas.includes(antes)) && j.armas.includes(s.arma); if (saca) Object.assign(j, { arma: s.arma, quiere: null, recargaHasta: 0, pone: 0, pide: 0, tiroDesde: e.t + 350 });
      e.eventos.push({ k: "toma", j: j.id, arma: s.arma, caja: s.caja, ...(!saca && { g: true as const }) });
    } else if (i >= 0) {
      if (j.prota === "acero" && i % KRIPTONITA.cada === 1) { Object.assign(j, { mudo: KRIPTONITA.dura, activo: 0, vuela: false }); e.eventos.push({ k: "kripto", j: j.id }); }
      abreCofre(e, j, i);
    }
  }
  if (j.recargaHasta && e.t >= j.recargaHasta) { recarga(e, j); j.recargaHasta = 0; }
  // El rayo se recarga como un arma: con el mismo botón, si no hay nada que recoger y el arma en la mano no lo necesita.
  const sola = j.cpu || e.reglas.recarga === "auto", A = ARMAS[j.arma], pidio = n.recarga !== p.recarga;
  const rayo = j.clase === "laser" && !j.recargaRayo && j.puesta <= 0 && j.carga < 1 && (pidio ? cofreCerca(e.cofres, j) < 0 && !sueltaCerca(e.sueltas, j) && (!A.recargaMs || j.balas[j.arma] >= A.cargador || j.carga <= LASER.minimo) : sola && j.activo <= 0 && j.carga <= LASER.minimo);
  if (rayo) { j.recargaRayo = LASER.recarga; j.activo = 0; }
  if (A.recargaMs && !j.recargaHasta && !j.curaHasta) {
    const hay = !gasta(e, j, j.arma) || j.reserva[j.arma as ConCartucho] > 0;
    if (hay && ((pidio && !rayo && j.balas[j.arma] < A.cargador) || (sola && j.balas[j.arma] <= 0))) j.recargaHasta = e.t + A.recargaMs;
    else if (j.balas[j.arma] <= 0 && n.tiros !== p.tiros) e.eventos.push({ k: "vacia", j: j.id });
  }
  const usos = j.usos, antes = formaAhora(j), traia = j.activo, caia = j.vuela ? 0 : -j.vy; andar(j, n, p, j.curaHasta > 0, dt); chocaAutos(j, e.autos);
  if (j.prota === "amazona" && j.piso && caia > SACUDE.desde) { const q = e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae && Math.hypot(o.x - j.x, o.z - j.z) < SACUDE.radio && Math.abs(o.y - j.y) < 2.5); danaAmenazas(e, ojosDe(j), SACUDE.radio, SACUDE.dano, j.id); e.eventos.push({ k: "sacude", j: j.id, q: q.map(o => o.id) }); for (const o of q) { const x = o.x - j.x, z = o.z - j.z, m = Math.max(0.5, Math.hypot(x, z)); aventar(e, o, x / m * 7, 7, z / m * 7); herir(e, o, SACUDE.dano, j, false, false, "cerca"); } }
  const cae = e.reglas.pelea !== "armas" && j.piso && caia > CAE_DESDE && j.prota !== "amazona" && e.t >= j.caeDesde ? CAIDA_ESTILO[estiloAhora(j)!] : undefined; // Mujer Maravilla ya trae la suya
  if (cae) { j.caeDesde = e.t + CAE_CADA_MS; pegaEstilo(e, j, "caida", e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae && Math.hypot(o.x - j.x, o.z - j.z) < cae.radio && Math.abs(o.y - j.y) < 2.5 && libre(ojosDe(j), ojosDe(o))), cae); }
  if (j.prota === "pantera" && (formaAhora(j) === "caceria" ? j.usos !== usos : traia > 0 && j.activo <= 0)) sueltaGolpe(e, j); if (j.usos !== usos) lanzar(e, j); pasoHeroe(e, j);
  if (formaAhora(j) !== antes) { j.recargaHasta = 0; j.pide = 0; j.tiroDesde = e.t + 350; if (!antes && esHeroe(j.arma)) j.arma = j.armas.filter(a => !esHeroe(a)).pop()!; e.eventos.push({ k: "forma", j: j.id, f: j.forma!, si: !antes }); if (!antes) definitiva(e, j); else if (j.prota === "coloso") j.vida = Math.min(j.vida, CALMA); }
  // Flash le pega a quien se lleve de paso.
  if (j.prota === "flash" && j.corriendo && j.racha >= ESQUIVA.desde && e.t >= j.quema) { const q = e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae && Math.hypot(o.x - j.x, o.z - j.z) < PASADA.alcance && Math.abs(o.y - j.y) < 2 && libre(ojosDe(j), ojosDe(o))); if (q.length) { j.quema = e.t + PASADA.cadaMs; e.eventos.push({ k: "choca", j: j.id, q: q.map(o => o.id) }); for (const o of q) { aventar(e, o, Math.sin(j.e.yaw) * 6, 4, Math.cos(j.e.yaw) * 6, 0.3); herir(e, o, PASADA.dano, j, false, false, "cerca"); } } }
  if (e.amenazas.length && j.prota === "flash" && j.corriendo && j.racha >= ESQUIVA.desde && e.t >= j.quema && pegaAmenaza(e, j, PASADA.alcance, PASADA.dano, -1)) { j.quema = e.t + PASADA.cadaMs; e.eventos.push({ k: "choca", j: j.id, q: [] }); }
  if (invencible(j)) { if (j.piso && caia > ROMPE.desde) arrasa(e, j, ROMPE.cae); else if (j.corriendo) arrasa(e, j, ROMPE.corre); }
  if (j.clase === "llamarada" && j.activo > 0 && j.puesta <= 0 && e.t >= j.quema) { j.quema = e.t + 500; danaAmenazas(e, ojosDe(j), PODER.llamarada.alcance, PODER.llamarada.dano, j.id); for (const o of e.jugadores) if (esRival(j, o) && o.vivo && !o.cae && Math.hypot(o.x - j.x, o.y - j.y, o.z - j.z) < PODER.llamarada.alcance && libre(ojosDe(j), ojosDe(o))) herir(e, o, PODER.llamarada.dano, j, false, false, "fuego"); }
  if (((j.clase === "llamas" && j.activo > 0) || formaAhora(j) === "fuego") && e.t >= j.quema) { j.quema = e.t + 500; danaAmenazas(e, ojosDe(j), PODER.llamas.alcance, PODER.llamas.dano, j.id); for (const o of e.jugadores) if (esRival(j, o) && o.vivo && Math.hypot(o.x - j.x, o.y - j.y, o.z - j.z) < PODER.llamas.alcance && libre(ojosDe(j), ojosDe(o))) herir(e, o, PODER.llamas.dano, j, false, false, "fuego"); }
  // Rayo continuo: mientras está prendido pega a lo que tenga en la mira, y no dispara otra cosa.
  if (j.clase === "laser" && j.activo > 0 && j.puesta <= 0) {
    if (!j.trepa && j.escala < 0 && j.rueda <= 0 && asomado(j, n) && e.t >= j.quema) { j.quema = e.t + LASER.cadaMs; const h = alApuntar(e, j, j.pone, PODER.laser.alcance); if (h.q) herir(e, h.q, PODER.laser.dano, j); else if (h.auto) danaAuto(e, h.auto, PODER.laser.dano, j.id); else if (h.amenaza) danaAmenaza(e, h.amenaza, h.parte, PODER.laser.dano, j.id); }
    j.pone = Math.max(0, Math.min(1, j.pone + (n.mira ? dt : -dt) * 1000 / a.apuntaMs)); return;
  }
  if (formaAhora(j) === "sinvisor") { j.pone = Math.max(0, j.pone - dt * 1000 / a.apuntaMs); return; } // no dispara otra cosa
  const manos = !j.trepa && j.escala < 0 && !j.gancho && j.rueda <= 0, sinArma = sinArmas(j), apunta = manos && !sinArma && !j.fuera && n.mira && !j.recargaHasta && !j.curaHasta;
  j.pone = Math.max(0, Math.min(1, j.pone + (apunta ? dt : -dt) * 1000 / ARMAS[j.arma].apuntaMs));
  if (n.tiros !== p.tiros) j.pide = e.t + (j.cubre ? 420 : 220);
  if (sinArma) { j.pone = 0; if (manos && asomado(j, n) && (n.tira || j.pide > e.t) && e.t >= j.tiroDesde) { j.pide = 0; j.tiroDesde = e.t + ataqueDe(j)!.cadaMs; atacar(e, j); } return; }
  if (j.estilo && manos && !j.fuera && !esHeroe(j.arma) && j.arma !== "pym" && !j.curaHasta && asomado(j, n) && (n.tira || j.pide > e.t) && (j.recargaHasta || j.balas[j.arma] <= 0) && e.t >= j.golpeDesde) {
    const q = alcanza(e, j); if (q.length || alcanzaAmenaza(e, j, GOLPE[j.estilo].alcance)) { const g = GOLPE[j.estilo], n = j.estilo === "caos" ? Math.floor(e.azar() * SORPRESAS.length) : undefined; j.golpeDesde = e.t + g.cadaMs; j.pide = 0; pegaEstilo(e, j, "golpe", q, n === undefined ? g : SORPRESAS[n]!, n);
      if (g.avanza && j.piso) aventar(e, j, Math.sin(j.e.yaw) * g.avanza, 3, Math.cos(j.e.yaw) * g.avanza, 0.25); return; } }
  if (esHeroe(j.arma)) { if (manos && asomado(j, n) && j.pide > e.t && !j.fuera && j.prepara <= 0 && !j.curaHasta && e.t >= j.tiroDesde) { j.pide = 0; j.tiroDesde = e.t + ARMAS[j.arma].cadaMs; usarHeroe(e, j, j.arma); } return; }
  if (j.arma === "pym") { if (manos && j.pide > e.t && e.t >= j.tiroDesde && j.puesta <= 0 && !j.curaHasta && j.balas.pym > 0) { j.pide = 0; j.balas.pym--; j.tiroDesde = e.t + 700; j.pym = n.mira ? PYM.dura : -PYM.dura; e.eventos.push({ k: "pym", j: j.id, si: n.mira }); } return; }
  if (!j.fuera && manos && asomado(j, n) && (a.modo === "auto" ? n.tira || j.pide > e.t : j.pide > e.t) && !j.recargaHasta && e.t >= j.tiroDesde && j.balas[j.arma] > 0) { j.balas[j.arma]--; j.pide = 0; j.tiroDesde = e.t + a.cadaMs; disparar(e, j); }
}

/** En Defensa cae una caja de héroe cada tanto (en la clásica, una por fase de la zona). */
const CAJA_CADA_MS = 60000;
/** Un paso (PASO segundos). Los eventos se juntan en `eventos`; quien los lea los vacía. */
export function pasoArena(e: Arena, dt = PASO): void {
  e.t += dt * 1000; romper(e.rotas); pelar(e.podadas); if (e.muros.length || vivas.length) vivas = e.muros.flatMap(m => m.c);
  if (e.fase === "cuenta") { for (const j of e.jugadores) { j.previa = { ...j.e }; if (j.cae && e.ruta) { const v = naveEn(e.ruta, e.t); j.x = v.x; j.z = v.z; } } if (e.t >= CUENTA_MS) { e.fase = "juego"; e.desde = e.t; } return; }
  if (e.fase === "fin") return;
  for (const j of e.jugadores) { if (!j.vivo) continue; j.rastro.push([e.t, j.x, j.y, j.z, j.alto]); if (j.rastro.length > 26) j.rastro.shift(); }
  const abre = e.t >= CUENTA_MS + Number(e.reglas.espera) * 1000, poder = e.reglas.pelea !== "armas";
  for (const j of e.jugadores) { if (!j.vivo) continue; if (abre) { j.listo = true; j.conPoder = poder; } if (j.cpu) pensar(e, j, dt); pasoJugador(e, j, dt); }
  for (const v of e.vuelan.filter(v => v.t <= e.t)) { e.vuelan.splice(e.vuelan.indexOf(v), 1); herir(e, v.a, v.n, v.de); }
  pasoAutos(e, dt); pasoProtas(e, dt);
  if (esDefensa(e)) { pasoBotin(e, dt); if (Math.floor(e.t / CAJA_CADA_MS) > Math.floor((e.t - dt * 1000) / CAJA_CADA_MS)) cajaHeroe(e, 0, 0, 46); pasoAmenazas(e, dt); return; }
  pasoZona(e, dt); pasoBotin(e, dt);
  // Queda un equipo (o uno solo, sin equipos). `ganador` es quien sigue en pie; de él sale el equipo.
  if (equiposVivos(e) <= 1) { e.fase = "fin"; e.desde = e.t; const g = e.jugadores.find(j => j.vivo && !j.noq); e.ganador = g?.id ?? null; if (g) for (const o of e.jugadores) if (o.equipo === g.equipo) { o.lugar = 1; o.noq = false; o.ayuda = null; } }
}

// ---------- CPU ----------
const cerca = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
/** Al principio el CPU junta cosas: solo pelea si lo lastiman o si tiene a alguien encima. */
const TREGUA_MS = 75000;
const IDEAL: Record<ArmaId, number> = { pistola: 14, escopeta: 6, fusil: 20, precision: 26, martillo: 9, hacha: 18, broquel: 8, telarana: 16, repulsor: 20, sable: 2.5, batarang: 16, pym: 14 };
/** A dónde cae cada equipo del CPU: repartidos a lo largo de la ruta, en tres carriles, para no toparse al aterrizar. */
function reparto(e: Arena, j: Jugador): V3 {
  const juntos = esDefensa(e), equipos = [...new Set(e.jugadores.map((o, i) => (juntos ? i : o.equipo)))], k = equipos.indexOf(juntos ? e.jugadores.indexOf(j) : j.equipo), tope = MEDIO - 14, dentro = (v: number) => Math.max(-tope, Math.min(tope, v));
  if (!e.ruta) { const l = LUGARES[Math.floor(e.azar() * LUGARES.length)]!; return { x: l.x, y: 0, z: l.z }; }
  const [x0, z0, x1, z1] = e.ruta, f = (k + 0.5) / equipos.length, largo = Math.hypot(x1 - x0, z1 - z0), lado = ((k % 3) - 1) * Math.min(115, MEDIO * 0.55);
  return { x: dentro(x0 + (x1 - x0) * f + ((z1 - z0) / largo) * lado + (e.azar() - 0.5) * 16), y: 0, z: dentro(z0 + (z1 - z0) * f - ((x1 - x0) / largo) * lado + (e.azar() - 0.5) * 16) };
}
/** Rumbo libre más parecido al que quiere. shortcut: esquiva con rayos cortos; en un mapa con pasillos en U hará falta buscar camino. */
function rodear(j: Jugador, ang: number, lado: number): number {
  const o = { x: j.x, y: j.y + ESCALON + 0.2, z: j.z };
  for (const g of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2]) { const d = rumbo(ang + g * lado, 0); if (rayoMapa(o, d, 3.2) >= 3.2) return ang + g * lado; }
  return ang + Math.PI;
}
/** Ve de frente y a los lados hasta 30 (`tope`, si es de noche); por la espalda, solo si lo tiene encima. */
const ve = (j: Jugador, o: Jugador, tope = 30, t = 0) => { const l = Math.hypot(o.x - j.x, o.z - j.z); if (o.cae) return false; if (o.activo > 0 && o.clase === "invisible") return l < 4; if (o.oculto) return l < 4; if (l > ESCONDIDO.ve && o.alto < 2.2 * o.talla && Math.hypot(o.vx, o.vz) < 0.4 && !((o.delatado ?? 0) > t) && escondido(o)) return false; return l < (o.prota === "pantera" ? SIGILO : 6) || (l < tope && Math.abs(cerca(j.e.yaw, Math.atan2(o.x - j.x, o.z - j.z))) < 1.2); };
/** ¿Es buen momento para su transformación o definitiva? `l`: qué tan lejos está el rival. */
const convieneForma = (j: Jugador, l: number, enMira: boolean) => { const k = j.forma!; return k === "redada" || k === "lento" ? l < AREA[k].r * 0.8 : k === "gas" ? l < 15 && enMira : k === "abismo" ? l < CAIDA.alcance : k === "inmortal" ? j.vida < 45 && l < 14 : k === "chatarra" ? l < CAIDA.alcance : k === "silencio" ? l < AREA.silencio.r * 0.8 : k === "devora" ? l < AREA.devora.r * 0.8 : k === "balacera" ? l < BALACERA.alcance * 0.7 : k === "meteoro" ? l < 26 && enMira : k === "combo" ? l < 9 : k === "ruleta" ? l < AREA.confeti.r * 0.8 : k === "torbellino" || k === "musica" ? l < 6 : k === "sismo" ? l < 8 : k === "desatado" ? l < 22 : k === "silbadores" ? l < 34 : k === "patronus" ? l < 28 && enMira : k === "hulkbuster" || k === "gigantesco" ? l < 12 : k === "carga" ? l < 15 && enMira : k === "domo" ? l < 30 && j.vida < 75 : k === "abanico" ? l < ABANICO.alcance * 0.75 && enMira : k === "sinvisor" ? l < 32 && enMira : l < 22; };
/** Una copia, vista por la CPU como si fuera su dueño. */
const comoRival = (e: Arena, c: Copia): Jugador => ({ ...duenoDe(e, c), id: "copia-" + c.id, x: c.x, y: c.y, z: c.z, vx: c.vx, vy: c.vy, vz: c.vz, alto: c.alto, talla: 1, noq: false, vivo: true, cae: 0, activo: 0, oculto: 0 });
function pensar(e: Arena, j: Jugador, dt: number) {
  const m = j.mente ??= { decide: 0, blanco: null, desde: 0, meta: null, lado: e.azar() < 0.5 ? 1 : -1, errX: 0, errY: 0, x: j.x, z: j.z, mide: e.t + 700, atora: 0, giro: 0, baja: false, dist: Infinity, vida: j.vida, dolor: -9999 };
  const n: Entrada = { ...j.e, sube: 0, arma: LISTA_ARMAS.indexOf(j.arma), tira: false, mira: false, corre: j.aguante > 0.5 || (j.corriendo && j.aguante > 0.05), postura: 0, v: e.t }, ojos = ojosDe(j);
  // En equipo siguen al primero que quede en pie (las personas van antes que el CPU).
  const lider = e.jugadores.find(o => o.equipo === j.equipo && o.vivo && !o.noq), sigue = lider && lider !== j && !e.amenazas.length ? lider : null, rumboA = (o: V3) => Math.atan2(o.x - j.x, o.z - j.z), lejosDe = (o: V3) => Math.hypot(o.x - j.x, o.z - j.z);
  if (j.noq) { // se arrastra hacia el compañero más cercano; si ya lo levantan, no se mueve
    const o = e.jugadores.filter(x => x.equipo === j.equipo && x.vivo && !x.noq).sort((a, b) => lejosDe(a) - lejosDe(b))[0], va = o && !j.levanta && lejosDe(o) > 1.8; if (o) n.yaw = j.e.yaw + Math.max(-3 * dt, Math.min(3 * dt, cerca(j.e.yaw, rumboA(o)))); n.mx = 0; n.mz = va ? 1 : 0; n.pitch = 0; j.e = n; m.meta = null; m.blanco = null; return;
  }
  if (j.cae) { // escoge a dónde caer, salta cuando ya no se acerca más y se guía hacia allá
    if (j.cae === 2 && !j.vuelo && j.y - suelo(j.x, j.z, j.y) < BAJADA[j.bajada].abre) n.salta++; // abre a la altura de su bajada
    if (sigue) { // salta poco después que su compañero y cae junto a él
      const a = e.jugadores.indexOf(j) * 2.1, q = sigue.cae && sigue.mente?.meta ? sigue.mente.meta : sigue; if (j.cae === 1 && sigue.cae !== 1 && e.azar() < dt * 2.5) n.salta++; m.meta = { x: q.x + Math.cos(a) * 5, y: 0, z: q.z + Math.sin(a) * 5 };
      const d = lejosDe(m.meta); Object.assign(n, { yaw: rumboA(m.meta), pitch: d < 25 ? -0.8 : -0.2, mx: 0, mz: Math.min(1, d / 8), corre: false }); j.e = n; m.x = j.x; m.z = j.z; m.mide = e.t + 700; return;
    }
    if (!m.meta) { m.meta = reparto(e, j); m.decide = e.t + 600 + e.azar() * 900; }
    const dx = m.meta.x - j.x, dz = m.meta.z - j.z, d = Math.hypot(dx, dz); if (j.cae === 1 && e.t > m.decide && (d > m.dist || d < 26)) n.salta++; m.dist = d;
    Object.assign(n, { yaw: Math.atan2(dx, dz), pitch: d < 25 ? -0.8 : -0.2, mx: 0, mz: Math.min(1, d / 8), corre: false }); j.e = n; m.x = j.x; m.z = j.z; m.mide = e.t + 700; return;
  }
  const pecho = (o: Jugador) => ({ x: o.x, y: o.y + o.alto * 0.55, z: o.z });
  if (e.t >= m.decide) {
    m.decide = e.t + 250 + e.azar() * 250;
    // De las copias de Loki, la mitad se cree cada una: para la CPU son un rival más.
    const tope = e.jugadores.some(o => esRival(j, o) && o.vivo && formaAhora(o) === "noche") ? NOCHE_VE : 30, copias = e.copias.filter(c => (c.id + e.jugadores.indexOf(j)) % 2 && c.de !== j.id).map(c => comoRival(e, c));
    const vistos = [...e.jugadores, ...copias].filter(o => esRival(j, o) && o.vivo && (!o.noq || lejosDe(o) < 14) && ve(j, o, tope, e.t) && libre(ojos, pecho(o))).sort((a, b) => lejosDe(a) + (a.noq ? 50 : 0) - lejosDe(b) - (b.noq ? 50 : 0)); // primero los que siguen en pie
    if (!vistos.length) for (const a of e.amenazas) { const g = comoBlanco(a, j, ojos); if (g) vistos.push(g); }
    const b = vistos[0]?.id ?? null; if (b !== m.blanco) { m.blanco = b; m.desde = e.t; } if (!b && j.aviso) { m.blanco = j.aviso.id; m.desde = e.t; } // el sentido arácnido le dice hacia dónde voltear
    const suelto = 0.17 - 0.14 * e.dureza; m.errX = (e.azar() - 0.5) * 2 * suelto; m.errY = (e.azar() - 0.5) * suelto; if (e.azar() < 0.25) { m.lado = -m.lado; m.baja = e.azar() < 0.3; }
    const z = e.zona, seco = !j.armas.some(a => quedan(e, j, a)), cargan = j.armas.filter(a => !esSuyo(j, a)).length, cofre = seco || cargan < 3 || (j.cupo > 2 && cargan < 4 && !m.blanco) ? e.cofres.filter(c => !c.abierto && c.y < 3 && !m.deja?.includes(c) && (j.listo ? Math.hypot(c.x - z.x1, c.z - z.z1) < Math.max(z.r1, 20) + 6 : Math.hypot(c.x - z.x, c.z - z.z) < z.r)).sort((a, c) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(c.x - j.x, c.z - j.z))[0] : undefined;
    const caja = suHeroe(j) || j.puesta > 0 || j.prota === "garras" ? undefined : [...e.sueltas, ...e.falsas.filter(c => !c.o && c.de !== j.id && (c.id + e.jugadores.indexOf(j)) % 2)] /* la mitad se cree las cajas falsas */.filter(s => s.y < 3 && !m.deja?.includes(s) && lejosDe(s) < 45 && Math.hypot(s.x - z.x, s.z - z.z) < z.r).sort((a, c) => lejosDe(a) - lejosDe(c))[0];
    const caza = !b && (formaAhora(j) === "noche" || formaAhora(j) === "caceria" || j.prota === "cazador" || j.prota === "patriota" || j.prota === "amazona" || e.jugadores.some(o => o.marcado?.equipo === -1)) ? e.jugadores.filter(o => esRival(j, o) && o.vivo && !o.cae && (formaAhora(j) === "noche" || formaAhora(j) === "caceria" ? lejosDe(o) < 60 : j.listo && lejosDe(o) < (o.marcado && (o.marcado.equipo === j.equipo || o.marcado.equipo < 0) ? 28 : j.prota === "cazador" || j.prota === "patriota" ? RAYOS_X : 0))).sort((a, c) => lejosDe(a) - lejosDe(c))[0] : undefined; // los ve tras las paredes
    // Corto de cartuchos, va por los que estén tirados cerca.
    const paquete = seco || (!b && CON_CARTUCHO.some(a => j.armas.includes(a) && gasta(e, j, a) && j.reserva[a] < ARMAS[a].cargador)) ? e.paquetes.filter(p => lejosDe(p) < (seco ? 90 : 30) && Math.hypot(p.x - z.x, p.z - z.z) < z.r).sort((a, c) => lejosDe(a) - lejosDe(c))[0] : undefined;
    // Lleva rato junto a algo que no alcanza (está arriba del techo que lo tapa): lo deja y busca otra cosa.
    const va = caja ?? cofre; if (!va || va !== m.tras || lejosDe(va) > 14) { m.tras = va; m.terco = e.t; } else if (e.t - m.terco! > 9000) (m.deja ??= []).push(va);
    if (caza) m.meta = { x: caza.x, y: 0, z: caza.z };
    else if (Math.hypot(j.x - z.x1, j.z - z.z1) > z.r1 - 1 && (z.cierra || z.hasta - e.t < 20000)) m.meta = { x: z.x1, y: 0, z: z.z1 };
    else if (paquete) m.meta = paquete;
    else if (caja && (!sigue || lejosDe(sigue) < 30)) m.meta = caja;
    else if (cofre && !(!seco && e.amenazas.length && e.t - e.desde > (j.listo ? 30000 : 45000) && lejosDe(cofre) > 12) && (!sigue || lejosDe(cofre) < 16 || lejosDe(sigue) < 30)) m.meta = cofre;
    else if (sigue && lejosDe(sigue) > 9) { const a = e.azar() * 6.28; m.meta = { x: sigue.x + Math.cos(a) * 4, y: 0, z: sigue.z + Math.sin(a) * 4 }; }
    else if (e.amenazas.length && (j.listo || e.t - e.desde > 45000)) { const g = e.amenazas[0]!, a = Math.atan2(j.x - g.x, j.z - g.z) + m.lado * 0.5; m.meta = { x: g.x + Math.sin(a) * 16, y: 0, z: g.z + Math.cos(a) * 16 }; } // va a donde está el gigante
    else if (!m.meta || Math.hypot(m.meta.x - j.x, m.meta.z - j.z) < 3 || e.azar() < 0.06) { const a = e.azar() * 6.28, l = Math.max(2, z.r1 * 0.75) * Math.sqrt(e.azar()); m.meta = { x: z.x1 + Math.cos(a) * l, y: 0, z: z.z1 + Math.sin(a) * l }; }
  }
  const falsa = m.blanco?.startsWith("copia-") ? e.copias.find(c => "copia-" + c.id === m.blanco) : undefined, gigante = esAmenaza(m.blanco) ? e.amenazas.find(a => "amenaza-" + a.id === m.blanco) : undefined, visto = gigante ? comoBlanco(gigante, j, ojos) ?? undefined : falsa ? comoRival(e, falsa) : m.blanco ? e.jugadores.find(o => o.id === m.blanco && o.vivo) : undefined;
  // Compañero noqueado: va por él si nadie más lo levanta, si alcanza a llegar y si no tiene a un rival encima.
  const caido = e.jugadores.filter(o => o !== j && o.equipo === j.equipo && o.vivo && o.noq && lejosDe(o) < Math.min(60, o.sangra * VEL.trota) && Math.hypot(o.x - e.zona.x, o.z - e.zona.z) < e.zona.r + 6 && !e.jugadores.some(x => x !== j && x.ayuda === o.id)).sort((a, b) => lejosDe(a) - lejosDe(b))[0];
  const rescata = caido && (!visto || gigante || lejosDe(visto) > (j.ayuda ? 10 : 22)) ? caido : null, calma = !!visto && !gigante && e.t - e.desde < TREGUA_MS && e.t - m.dolor > 4000 && lejosDe(visto) > 5, b = rescata || !j.listo || calma ? undefined : visto, peligro = !j.listo && visto?.listo && lejosDe(visto) < 26 ? visto : null; // sin arma no pelea: busca caja y huye de quien ya trae
  if (rescata) { m.meta = { x: rescata.x, y: 0, z: rescata.z }; if (junto(rescata, j) && lejosDe(rescata) < 2.1 && j.piso && !j.curaHasta) { if (!j.ayuda) n.usa++; m.mide = e.t + 700; m.x = j.x; m.z = j.z; Object.assign(n, { mx: 0, mz: 0, corre: false, postura: 1, yaw: j.e.yaw + Math.max(-6 * dt, Math.min(6 * dt, cerca(j.e.yaw, rumboA(rescata)))), pitch: -0.3 }); j.e = n; return; } }
  if (e.t >= m.mide) { if (Math.hypot(j.x - m.x, j.z - m.z) < 1) { m.atora = e.t + 900; m.giro = (e.azar() < 0.5 ? 1 : -1) * (0.9 + e.azar()); n.salta++; } m.x = j.x; m.z = j.z; m.mide = e.t + 700; }
  let ang = m.meta ? Math.atan2(m.meta.x - j.x, m.meta.z - j.z) : j.e.yaw, anda = 1, vuelta = 7, yaw = ang, pitch = 0;
  if (b) {
    const cam = camaraDe(j, j.e.yaw, j.e.pitch, j.pone, enPrimera(false, j.arma, j.pone)).pos, q = pecho(b), dx = q.x - cam.x, dz = q.z - cam.z, d = Math.hypot(dx, dz), l = Math.hypot(b.x - j.x, b.z - j.z);
    yaw = Math.atan2(dx, dz) + m.errX; pitch = Math.atan2(q.y - cam.y, d) + m.errY; vuelta = 3 + 3.5 * e.dureza; n.corre = false;
    const s = estiloAhora(j), golpe = (j.recargaHasta || j.balas[j.arma] <= 0) && lejosDe(b) < 10 && s ? GOLPE[s] : undefined; // sin balas y con el rival encima, se le acerca y le pega
    const ideal = golpe ? golpe.alcance * 0.7 : j.prota === "cartas" ? Math.min(12, IDEAL[j.arma]) : gigante && gigante.estado !== "rodillas" ? Math.max(IDEAL[j.arma], 13) : IDEAL[j.arma], directo = Math.atan2(b.x - j.x, b.z - j.z), huye = Math.hypot(j.x - e.zona.x, j.z - e.zona.z) > e.zona.r - 2;
    // Con un poder de cerca listo, se le va encima.
    if (!huye && l < 20 && (j.clase === "onda" || j.clase === "llamas" || j.clase === "fuerza" || j.clase === "mazo" || j.clase === "descarga" || j.clase === "embestida" || j.clase === "aplauso" || j.clase === "llamarada") && (quedaPoder(j) || ((j.clase === "llamas" || j.clase === "llamarada") && j.activo > 0))) ang = directo + 0.2 * m.lado;
    else if (!huye) ang = l > ideal + 4 ? directo + 0.5 * m.lado : l < ideal - 3 ? directo + Math.PI - 0.6 * m.lado : directo + (Math.PI / 2) * m.lado;
    const fp = formaAhora(j), puno = (fp && FORMA[fp].ataque) ?? FORMA.hulk.ataque!, pelea = fp !== "fuego" && !!fp && !!FORMA[fp].ataque; if ((pelea || j.prota === "garras") && !huye) ang = directo;
    n.tira = e.t - m.desde > 650 - 400 * e.dureza && l < ARMAS[j.arma].alcance * 0.8 * (j.prota === "cartas" ? CORTO : 1) && Math.abs(cerca(j.e.yaw, yaw)) < 0.12; n.mira = l > 12; if (n.tira && e.t >= j.tiroDesde && ARMAS[j.arma].modo !== "auto" && j.pide < e.t && e.azar() < (j.arma === "sable" && l > SABLE.alcance ? 0.015 : 0.12)) n.tiros++;
    if (golpe && e.t >= j.golpeDesde && e.t - m.desde > 650 - 400 * e.dureza && alcanza(e, j).length) n.tira = true;
    n.postura = m.baja ? 1 : 0; if (pelea) Object.assign(n, { tira: l < puno.alcance, mira: false, postura: 0, corre: l > 6 && j.aguante > 0.1 }); if (j.prota === "garras") Object.assign(n, { tira: l < GARRAS.alcance, mira: false, postura: 0, corre: l > 4 && j.aguante > 0.1 });
    // Flash no se detiene: agarra velocidad de lado, pasa pegando y da la vuelta. Solo dispara cansado o de lejos.
    if (j.prota === "flash" && !j.cansado && (l < 28 || j.racha < 0.62)) { if (!huye) ang = l < 3 && j.racha > 0.6 ? j.e.yaw : j.racha > 0.6 ? directo : directo + 1.9 * m.lado; yaw = ang; pitch = 0; vuelta = 9; Object.assign(n, { corre: true, tira: false, mira: false, postura: 0 }); }
    const h = j.puesta > 0 ? undefined : suHeroe(j); if (j.arma === "broquel" || (j.arma === "martillo" && l > MAZAZO.alcance) || (j.arma === "sable" && l > SABLE.alcance)) n.mira = true;
    const trae = (a: ArmaId) => j.armas.includes(a) && quedan(e, j, a), mejor: ArmaId = trae("pym") && !j.pym && j.puesta <= 0 && l < 25 && e.t - m.desde > 500 ? "pym" : h && j.armas.includes(h) && l < HEROE[h].alcance * 0.75 && (h !== "hacha" || l > 5) ? h : trae("sable") && l < 7 ? "sable" : trae("batarang") && l > 7 && l < 30 && j.vida < 80 ? "batarang" : l < 9 && trae("escopeta") ? "escopeta" : trae("precision") && l > 24 ? "precision" : trae("fusil") ? "fusil" : trae("escopeta") && l < 14 ? "escopeta" : trae("pistola") ? "pistola" : j.armas.find(trae) ?? "pistola";
    if (mejor !== j.arma) n.arma = LISTA_ARMAS.indexOf(mejor);
    if (j.arma === "pym") n.mira = m.lado > 0;
  } else if (!j.curaHasta && j.vida < 60 && j.botiquines > 0) n.cura++;
  else if (j.clase === "laser" && j.carga < 0.5 && !j.recargaRayo && j.activo <= 0 && j.balas[j.arma] >= ARMAS[j.arma].cargador) n.recarga++;
  else if (ARMAS[j.arma].recargaMs && j.balas[j.arma] < ARMAS[j.arma].cargador * 0.5 && !j.recargaHasta) n.recarga++;
  if (!b && !quedan(e, j, j.arma)) { const otra = j.armas.find(a => quedan(e, j, a)); if (otra) n.arma = LISTA_ARMAS.indexOf(otra); }
  if (cofreCerca(e.cofres, j) >= 0 || (!suHeroe(j) && j.puesta <= 0 && sueltaCerca(e.sueltas, j))) n.usa++;
  let brinca = 0; if (j.vida + j.escudo < m.vida && b && e.azar() < 0.15 + 0.3 * e.dureza) { m.lado = -m.lado; if (j.piso && e.azar() < 0.4) brinca = m.lado; else n.rueda++; } if (j.vida + j.escudo < m.vida) m.dolor = e.t; m.vida = j.vida + j.escudo;
  if (!j.piso && !j.doble && e.t < m.atora && j.vy < 1) n.salta++; // atorado: con el segundo salto pasa más cosas
  if (j.cable && !b && !!m.meta && lejosDe(m.meta) > 18 && (j.piso ? j.aguante > 0.5 && e.azar() < dt * 0.5 : !j.cuelga && !j.doble && j.vy < 2 && e.azar() < dt * 8)) n.salta++; // de camino, se columpia
  if (peligro) { const a = rumboA(peligro); if (Math.abs(cerca(a, ang)) < 1.1) ang = a + 1.7 * m.lado; n.corre = j.aguante > 0.05; }
  // Un círculo en el piso: sale de ahí, según qué tan bueno es.
  const riesgo = e.areas.length ? e.areas.find(a => e.t < (a.k === "lento" || TICS[a.k] || a.d ? a.fin : a.t) && esRival(e.jugadores.find(o => o.id === a.de)!, j) && Math.hypot(a.x - j.x, a.z - j.z) < AREA[a.k].r + 0.6 && (a.id * 7 + e.jugadores.indexOf(j) * 3) % 10 < 3 + 7 * e.dureza) : undefined;
  if (riesgo) { ang = rumboA(riesgo) + Math.PI; Object.assign(n, { corre: j.aguante > 0.05, postura: 0, mira: false }); }
  const aplasta = e.amenazas.length && (e.jugadores.indexOf(j) * 3 + Math.floor(e.t / 4000)) % 10 < 3 + 7 * e.dureza ? peligroAmenaza(e, j) : null; if (aplasta) { ang = rumboA(aplasta) + Math.PI; Object.assign(n, { corre: j.aguante > 0.05, postura: 0, mira: false }); }
  if (e.t < m.atora) ang += m.giro;
  ang = rodear(j, ang, m.lado); if (!b) { yaw = ang; if (j.vuela) pitch = -0.45; } // sin rival a la vista, aterriza
  const g = cerca(j.e.yaw, yaw); n.yaw = j.e.yaw + Math.max(-vuelta * dt, Math.min(vuelta * dt, g)); n.pitch = j.e.pitch + Math.max(-2 * dt, Math.min(2 * dt, pitch - j.e.pitch));
  // Poder: cada clase en su momento, y no en cuanto se carga.
  n.jala = false; const suya = claseDe(j);
  if (puedeForma(j, j.curaHasta > 0)) { if (b && convieneForma(j, Math.hypot(b.x - j.x, b.z - j.z), Math.abs(cerca(j.e.yaw, yaw)) < 0.15) && e.azar() < dt * 2) n.poder++; }
  else if (suya === "laser") { // lo prende con alguien en la mira y lo apaga cuando ya no hay nadie
    const enMira = !!b && e.t - m.desde > 400 && Math.abs(cerca(j.e.yaw, yaw)) < 0.12 && lejosDe(b) < PODER.laser.alcance * 0.75; if (j.activo > 0 ? !b && e.azar() < dt * 2 : enMira && j.carga > 0.2 && e.azar() < dt * 2) n.poder++;
  } else if (suya && quedaPoder(j) && e.azar() < dt * (1 + 2 * e.dureza)) {
    const l = b ? Math.hypot(b.x - j.x, b.z - j.z) : Infinity, enMira = !!b && e.t - m.desde > 500 && Math.abs(cerca(j.e.yaw, yaw)) < 0.1, k = suya, huye = Math.hypot(j.x - e.zona.x, j.z - e.zona.z) > e.zona.r - 1, lejos = !!m.meta && Math.hypot(m.meta.x - j.x, m.meta.z - j.z) > 14;
    if (k === "gancho") n.jala = enMira && l > 5 && l < PODER.gancho.alcance - 3;
    if (k === "rayo" || k === "hielo" || k === "bomba" ? enMira && l > (k === "bomba" ? 6 : 2) && l < PODER[k].alcance * 0.7 : k === "llamas" ? l < 12 : k === "fuerza" || k === "onda" ? l < PODER[k].alcance * 0.75 && (k !== "fuerza" || enMira) : k === "gancho" ? n.jala
      : k === "pegajosa" ? enMira && l > 3 && l < 24 : k === "zarpazo" ? !!b && l > 5 && l < 13 && Math.abs(cerca(j.e.yaw, yaw)) < 0.2 : k === "caja" ? (!b && !!m.meta && lejosDe(m.meta) < 9) || (!!b && l < 14) : k === "regreso" ? !!b && e.t - m.dolor < 500 && j.vida + j.escudo < 45
      : k === "humo" ? !!b && e.t - m.dolor < 700 && j.vida < 70 : k === "copia" ? !!b && l < 26 : k === "trueque" ? !!b && l < 14 && j.vida < 70 : k === "imanta" ? !!b && l > 5 && e.t - m.dolor < 500 : k === "cinetica" ? !!b && (e.t - m.dolor < 500 || l < 6)
      : k === "asfixia" ? enMira && l < PODER.asfixia.alcance * 0.8 : k === "tentaculo" ? enMira && l > 5 && l < PODER.tentaculo.alcance * 0.8 : k === "puf" ? huye || (!!b && e.t - m.dolor < 400 && j.vida < 55) || (!b && lejos)
      : k === "soplo" || k === "lazo" || k === "desarma" || k === "barrido" ? enMira && l < PODER[k].alcance * 0.75 : k === "mazo" ? l < PODER.mazo.alcance * 0.9 && Math.abs(cerca(j.e.yaw, yaw)) < 0.5 : k === "descarga" ? l < PODER.descarga.alcance * 0.8 && Math.abs(cerca(j.e.yaw, yaw)) < 0.6
      : k === "repulsor" || k === "escudazo" || k === "relampago" ? enMira && l > 3 && l < PODER[k].alcance * 0.7 : k === "raices" ? !!b && l > 5 && e.t - m.dolor < 700 : k === "cargado" ? enMira && l < 13 : k === "encoge" ? huye || (!!b && (e.t - m.dolor < 700 || l > 14)) || (!b && lejos) : k === "llamarada" ? l < PODER.llamarada.alcance + 1.5 : k === "aplauso" ? l < PODER.aplauso.alcance * 0.75 && Math.abs(cerca(j.e.yaw, yaw)) < 0.6
      : k === "giro" || k === "bolita" || k === "embestida" ? l > (k === "giro" ? 3 : 1.5) && l < PODER[k].alcance * 0.85 && Math.abs(cerca(j.e.yaw, yaw)) < 0.25 : k === "jet" ? huye || (!b && lejos) || (!!b && j.vida < 55)
      : k === "portal" ? huye || (!!b && j.vida < 50) || (!b && lejos) : k === "vuelo" || k === "rapido" ? huye || (!b && lejos) || (!!b && j.vida < 45) : !!b && (j.vida < 80 || l < 12)) n.poder++;
  }
  const r = cerca(n.yaw, ang); n.mz = Math.cos(r) * anda; n.mx = -Math.sin(r) * anda;
  if (brinca) { Object.assign(n, { mira: true, mx: brinca, mz: 0 }); n.salta++; }
  cpuAuto(e, j, n, m.meta, b ? lejosDe(b) : Infinity);
  j.e = n;
}

// ---------- Lo que ve cada pantalla ----------
export interface VistaJugador { /** Rareza del arma que trae en la mano. */ ra?: number; id: string; x: number; y: number; z: number; vx: number; vz: number; vy: number; piso: boolean; /** Ya puede usar armas. */ li: boolean; /** Ya puede usar poderes; medidor del rayo al piso; frenando con él; segundos de su recarga; brinco de lado; volando desde la nave. */ cp: boolean; im: number; fn?: 1; rr?: number; eq?: number; pl?: 1; /** Segundos para volver a lanzar su poder. */ pz: number; /** Alto, aguante, rumbo de lo que lo sujeta (pared o escalera), 1 trepando y 2 en escalera, y si se asoma. */ al: number; ag: number; cu: number | null; tr: number; as: boolean; /** Tamaño, carga del poder, segundos que le quedan puesto o congelado, y a dónde lo lleva el gancho. */ ta: number; pc: number; ac: number; fr: number; ga: number[] | null; /** 1 si va en el segundo salto, 2 si fue con el rayo; segundos que le quedan rodando y hacia dónde. */ sa: number; ru: number; rd: number; /** Segundos que le quedan noqueado (0: en pie), veces que lo han noqueado, cuánto llevan levantándolo (0 a 1) y a quién levanta. */ no: number; nq: number; le: number; ay: string | null; /** Medidor para transformarse, segundos que le quedan transformado y de cansancio. */ fu: number; tf: number; fa: number; /** Segundos que faltan para su rayo y para que regrese su arma. */ pr: number; hf: number; /** Partículas Pym (segundos con signo) y de dónde cuelga, con lo largo de la cuerda. */ py: number; cq: number[] | null; /** Nave o caída (0 a 3), si vuela y su tanque. */ ca: number; vo: number; gs: number; yaw: number; pitch: number; mira: boolean; vida: number; escudo: number; vivo: boolean; arma: number; armas: number[]; balas: number; recarga: number; cura: number; bot: number; bajas: number; lugar: number;
  /** Columpio; mochila: reserva por tipo (-1: sin límite), guardadas, balas y rareza por arma. */ cl?: 1; mo?: { r: number[]; g: number[]; b: number[]; q: number[] };
  /** Protagonistas (solo si aplica): racha, cámara lenta, pegado, bailando y salto con garras, sostenido y sin poderes; a dónde regresaría Flash; de dónde le apuntan a Spider-Man. */ pt?: number[]; re?: number[]; av?: number; /** Oculto (1 humo, 2 Loki quieto), daño que guarda Pantera y rumbo de la pared que trepa Venom. */ oc?: number; gu?: number; pa?: number; /** Anillos de Sonic; equipo que lo ve tras las paredes (-1: todos); Groot echó raíces. */ an?: number; vi?: number; rz?: 1; /** En auto: cuál y en qué lugar. */ vh?: number[] }
/** Lo que dejaron los protagonistas: definitivas (id, cuál, x, y, z, segundos para pegar, segundos que quedan), cajas falsas (id, x, y, z, activada, 1 si es un objeto cargado), telarañas (id, x, y, z) portales (id, los dos lugares, segundos) y copias (id, de quién por su lugar en la lista, cuál, x, y, z, vx, vz, rumbo). */
export interface VistaProtas { a: number[][]; c: number[][]; t: number[][]; p: number[][]; s: number[][]; /** Muros de raíces: id, x, y, z, rumbo y segundos. */ m: number[][] }
export const TIPOS_AREA: readonly TipoArea[] = ["redada", "abismo", "lento", "gas", "humo", "chatarra", "silencio", "devora", "meteoro", "confeti", "torbellino", "patronus", "musica", "sismo", "domo"];
export interface Vista { /** Autos (ver `vistaAutos`). */ au?: number[][]; /** Gigantes de Defensa (ver `vistaAmenazas`) y, al terminar, lo que aportó cada quien (%). */ am?: number[][]; ap?: number[]; pr?: VistaProtas; /** Cajas del mapa ya rotas. */ ro?: readonly number[]; /** Adornos sin colisión ya rotos. */ po?: readonly number[];  t: number; fase: Arena["fase"]; desde: number; ganador: string | null; zona: [number, number, number, number, number, number, number, number]; cofres: number[]; /** Suministros (lugar en cofres, x, y, z, segundos que le faltan por caer), bóveda (cuál, avance) y cartuchos tirados (id, x, y, z). */ su: number[][]; bo: number[]; pq?: number[][]; /** Cajas de héroe y armas caídas: id, x, y, z, arma (-1: caja cerrada) y usos. */ sueltas: number[][]; ruta: Ruta | null; j: VistaJugador[]; ev: Evento[] }
const r2 = (v: number) => Math.round(v * 100) / 100;
export function poseDe(c: Cuerpo): Pick<VistaJugador, "al" | "ag" | "cu" | "tr" | "as" | "ta" | "pc" | "ac" | "fr" | "ga" | "sa" | "ru" | "rd" | "ca" | "vo" | "gs" | "fu" | "tf" | "fa" | "pr" | "py" | "cq" | "pz" | "pt" | "pa" | "cp" | "im" | "fn" | "rr" | "eq" | "pl" | "vh"> {
  const s = ESCALERAS[c.escala], t = c.trepa, cu = t ? Math.atan2(t.x1 - t.x0, t.z1 - t.z0) : s ? Math.atan2(-s.nx, -s.nz) : c.cubre ? Math.atan2(c.cubre.nx, c.cubre.nz) : null;
  const pt = [c.racha, c.lento, c.pegado, c.baila, c.zarpa, c.alzado, c.mudo, c.bola ? 1 : 0, c.mareo];
  return { ...(c.auto && { vh: [c.auto, c.asiento] }), ...(pt.some(v => v > 0) && { pt: pt.map(v => r2(Math.max(0, v))) }), ...(c.pared !== null && { pa: r2(c.pared) }), cp: c.conPoder, im: r2(c.impulso), ...(c.frenando && { fn: 1 as const }), ...(c.recargaRayo > 0 && { rr: r2(c.recargaRayo) }), ...(c.esquiva && { eq: r2(c.esquiva) }), ...(c.planea && { pl: 1 as const }), al: r2(c.alto), ag: r2(c.aguante), cu: cu === null ? null : r2(cu), tr: t ? 1 : s ? 2 : 0, as: c.asoma > 0, ta: r2(c.talla), pc: Math.floor(c.carga * 100) / 100, ac: r2(c.activo), fr: r2(Math.max(0, c.frio)), ga: c.gancho && [r2(c.gancho.x), r2(c.gancho.y), r2(c.gancho.z)], sa: c.doble ? (c.extra ? 3 : c.mega ? 2 : 1) : 0, pz: r2(Math.max(0, c.pausa)), ru: r2(c.rueda), rd: r2(c.rumbo), ca: c.cae, vo: c.vuela ? 1 : 0, gs: r2(c.gas), fu: Math.floor(c.furia * 100) / 100, tf: r2(c.puesta), fa: r2(c.agota), pr: r2(c.prepara), py: r2(c.pym), cq: c.cuelga && [c.cuelga.x, c.cuelga.y, c.cuelga.z, c.cuelga.l, c.cuelga.meta, c.cuelga.t].map(r2) };
}
export function vistaDe(e: Arena, ev: Evento[]): Vista {
  const z = e.zona;
  const s = (hasta: number) => r2(Math.max(0, (hasta - e.t) / 1000)), hay = e.areas.length + e.falsas.length + e.telas.length + e.portales.length + e.copias.length + e.muros.length;
  return { ...(e.autos.length && { au: vistaAutos(e) }), ...(e.amenazas.length && { am: vistaAmenazas(e), ...(e.fase === "fin" && { ap: aporte(e) }) }), ...(e.rotas.length && { ro: e.rotas }), ...(e.podadas.length && { po: e.podadas }), ...(hay && { pr: { a: e.areas.map(a => [a.id, TIPOS_AREA.indexOf(a.k), ...punto3(a), s(a.t), s(a.fin)]), c: e.falsas.map(c => [c.id, ...punto3(c), c.mecha ? 1 : 0, c.o ? 1 : 0]), m: e.muros.map(m => [m.id, ...punto3(m), r2(m.yaw), s(m.fin)]), t: e.telas.map(w => [w.id, ...punto3(w), w.misil === undefined ? 0 : 1]), p: e.portales.map(p => [p.id, ...punto3(p.a), ...punto3(p.b), s(p.fin)]), s: e.copias.map(c => [c.id, e.jugadores.findIndex(j => j.id === c.de), c.n, ...punto3(c), r2(c.vx), r2(c.vz), r2(c.yaw)]) } }), t: Math.round(e.t), fase: e.fase, desde: Math.round(e.desde), ganador: e.ganador, zona: [r2(z.x), r2(z.z), r2(z.r), r2(z.x1), r2(z.z1), z.r1, z.cierra ? 1 : 0, z.hasta === Infinity ? -1 : Math.round(z.hasta)],
    cofres: e.cofres.map(c => (c.abierto ? 1 : c.cerrado ? 2 : 0)), su: e.cofres.flatMap((c, i) => (c.tipo === "suministros" ? [[i, r2(c.x), r2(c.y), r2(c.z), r2(Math.max(0, ((c.listo ?? 0) - e.t) / 1000))]] : [])), bo: [e.cofres.findIndex(c => c.tipo === "boveda" && !c.abierto), r2(e.boveda.k)], ...(e.paquetes.length && { pq: e.paquetes.map(p => [p.id, ...punto3(p)]) }), sueltas: e.sueltas.map(s => [s.id, r2(s.x), r2(s.y), r2(s.z), s.caja ? -1 : LISTA_ARMAS.indexOf(s.arma), Math.ceil(s.usos)]), ruta: e.ruta && (e.ruta.map(r2) as Ruta), ev,
    j: e.jugadores.map(j => ({ id: j.id, x: r2(j.x), y: r2(j.y), z: r2(j.z), vx: r2(j.vx), vy: r2(j.vy), vz: r2(j.vz), piso: j.piso, ...poseDe(j), li: j.listo, yaw: Math.round(j.e.yaw * 1000) / 1000, pitch: Math.round(j.e.pitch * 1000) / 1000, mira: j.e.mira,
      vida: Math.ceil(j.vida), escudo: Math.ceil(j.escudo), vivo: j.vivo, arma: LISTA_ARMAS.indexOf(j.arma), armas: j.armas.map(a => LISTA_ARMAS.indexOf(a)), balas: Math.ceil(j.balas[j.arma]), hf: j.fuera ? Math.max(0.01, r2((j.fuera - e.t) / 1000)) : 0, recarga: Math.round(j.recargaHasta), cura: Math.round(j.curaHasta), bot: j.botiquines, bajas: j.bajas, lugar: j.lugar, no: j.noq ? Math.max(0.1, r2(j.sangra)) : 0, nq: j.noqueos, le: r2(j.levanta / NOQUEO.levanta), ay: j.ayuda, ...(j.prota === "flash" && j.pasado.length > 1 && { re: j.pasado[0]!.slice(1).map(r2) }), ...(j.aviso && { av: r2(j.aviso.r) }), ...(j.oculto && { oc: j.oculto }), ...(j.guarda > 0 && { gu: Math.ceil(j.guarda) }), ...(j.anillos >= 1 && { an: Math.floor(j.anillos) }), ...(j.marcado && { vi: j.marcado.equipo }), ...(j.quieto > RAIZ.espera && { rz: 1 as const }), ...(j.cable && { cl: 1 as const }), ...(j.rareza[j.arma] && { ra: j.rareza[j.arma] }), ...(!j.cpu && { mo: { r: CON_CARTUCHO.map(a => (gasta(e, j, a) ? j.reserva[a] : -1)), g: j.guardadas.map(a => LISTA_ARMAS.indexOf(a)), b: LISTA_ARMAS.map(a => Math.ceil(j.balas[a])), q: LISTA_ARMAS.map(a => j.rareza[a] ?? 0) } }) })) };
}
