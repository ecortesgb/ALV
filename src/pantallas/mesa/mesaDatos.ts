// La mesa del Coleccionador (propuestas/ALV_COLLECTION_DIRECCION.md): cómo se reparten las cartas en mazos, dónde va cada mazo y qué cartas
// dejó sueltas la persona. Todo sale del mismo inventario que el álbum (armarAlbum); aquí solo se guardan claves, nunca cantidades. Puro.
import { EDICIONES, nivelEdicion, NOMBRE_EDICION, type Edicion } from "../../content/cartasV2";
import { cartaDe, figurasDe, nombreSaga, subsagaDe, subsagasCon, type Principal } from "../../personajes/integracion";
import { COLOR2_SAGA, colorSaga, logoSaga, lugarDeSaga, urlArte } from "../../personajes/niveles/paraAlbum";
import { ambienteDe } from "../album/ambientes";
import { SIN_SAGA, sitioDe } from "../album/sitios";
import { repetidas, type CartaAlbum } from "../coleccionDatos";

/** Un mazo de la mesa. Con hijos se reparte en otros mazos; sin ellos, se abre en abanico. */
export interface Mazo { clave: string; nombre: string; color: string; color2: string; logo?: string; /** Imagen de arte/lugares para el tapete. */ lugar: string; cartas: readonly CartaAlbum[]; hijos: readonly Mazo[]; /** Cuántas hay en total, con las que faltan. */ total?: number }
export type Agrupa = "sagas" | "rarezas" | "tipos" | "repetidas";
export const NOMBRE_AGRUPA: Readonly<Record<Agrupa, string>> = { sagas: "Por saga", rarezas: "Por rareza", tipos: "Por tipo", repetidas: "Repetidas" };

const COLOR_EDICION: Readonly<Record<Edicion, string>> = { comun: "#aeb6c4", poco: "#35b566", rara: "#3b82ff", epica: "#a855f7", legendaria: "#ffb52e", unica: "#ff5fa2" };
/** Arriba del mazo, lo que ya es tuyo y lo de mejor edición. */
const luciendo = (l: readonly CartaAlbum[]) => [...l].sort((a, b) => Number(b.mia) - Number(a.mia) || nivelEdicion(b.edicion) - nivelEdicion(a.edicion));
const OTROS = { nombre: "Otros mundos", color: "#8a4bf0", color2: "#4fe3ff", lugar: "feria" };

/** Las sagas, con sus secciones, sus personajes y las versiones de cada uno. Cada carta sale una sola vez. */
export function porSagas(cartas: readonly CartaAlbum[], gente: readonly Principal[]): Mazo[] {
  const de = new Map(cartas.map(c => [c.clave, c])), sueltas = cartas.filter(c => c.tipo !== "personaje");
  const persona = (p: Principal, base: Omit<Mazo, "clave" | "nombre" | "cartas" | "hijos" | "logo">): Mazo => {
    const suyas = [...new Set(figurasDe(p).map(t => "personaje:" + cartaDe(t.id)))].flatMap(k => de.get(k) ?? []);
    return { ...base, clave: "p." + p.id, nombre: p.nombre, hijos: [], cartas: [...suyas, ...sueltas.filter(c => sitioDe(c).junto === p.id)] };
  };
  const seccion = (clave: string, nombre: string, saga: string, sub: string | undefined, l: readonly Principal[], logo?: string): Mazo => {
    const a = ambienteDe(saga, sub), base = { color: a.color, color2: a.color2, lugar: a.fondo }, ids = new Set(l.map(p => p.id));
    const solas = sueltas.filter(c => { const s = sitioDe(c); return s.saga === saga && (sub === undefined || s.sub === sub) && !(s.junto && ids.has(s.junto)); });
    const hijos = l.map(p => persona(p, base)).filter(m => m.cartas.length);
    if (solas.length) hijos.push({ ...base, clave: clave + ".solas", nombre: "Especiales", cartas: solas, hijos: [] });
    return { ...base, clave, nombre, logo, hijos, cartas: luciendo(hijos.flatMap(h => h.cartas)) };
  };
  const sagas = [...new Set(gente.map(p => p.cara.saga))].map((s): Mazo => {
    const l = gente.filter(p => p.cara.saga === s), subs = subsagasCon(s, l.map(p => p.cara.id)), logo = urlArte(logoSaga(s));
    if (subs.length < 2) return seccion("s." + s, nombreSaga(s), s, undefined, l, logo);
    const hijos = subs.map(x => seccion(`s.${s}.${x.id}`, x.nombre, s, x.id, l.filter(p => subsagaDe(p.cara.id, s)?.id === x.id))), dentro = new Set(hijos.flatMap(h => h.cartas.map(c => c.clave)));
    const perdidas = sueltas.filter(c => sitioDe(c).saga === s && !dentro.has(c.clave)), a = { color: colorSaga(s), color2: COLOR2_SAGA[s] ?? colorSaga(s), lugar: lugarDeSaga(s) };
    if (perdidas.length) hijos.push({ ...a, clave: `s.${s}.solas`, nombre: "Especiales", cartas: perdidas, hijos: [] });
    return { ...a, clave: "s." + s, nombre: nombreSaga(s), logo, hijos, cartas: luciendo(hijos.flatMap(h => h.cartas)) };
  });
  const puestas = new Set(sagas.flatMap(s => s.cartas.map(c => c.clave))), resto = cartas.filter(c => !puestas.has(c.clave));
  return resto.length ? [...sagas, { clave: "s." + SIN_SAGA, ...OTROS, cartas: luciendo(resto), hijos: [] }] : sagas;
}

/** Otra forma de repartir la mesa: primero por `grupos` y, dentro, por saga. */
function partir(grupos: readonly { id: string; nombre: string; color: string; cartas: readonly CartaAlbum[] }[], sagas: readonly Mazo[]): Mazo[] {
  return grupos.filter(g => g.cartas.length).map(g => {
    const van = new Set(g.cartas.map(c => c.clave)), hijos = sagas.flatMap((s): Mazo[] => { const l = s.cartas.filter(c => van.has(c.clave)); return l.length ? [{ ...s, clave: g.id + "/" + s.clave, cartas: l, hijos: [] }] : []; });
    return { clave: g.id, nombre: g.nombre, color: g.color, color2: g.color, lugar: "otros", cartas: luciendo(g.cartas), hijos: hijos.length > 1 ? hijos : [] };
  });
}
export function repartir(como: Agrupa, cartas: readonly CartaAlbum[], sagas: readonly Mazo[]): Mazo[] {
  if (como === "sagas") return [...sagas];
  if (como === "rarezas") return partir([...EDICIONES].reverse().map(e => ({ id: "r." + e, nombre: NOMBRE_EDICION[e], color: COLOR_EDICION[e], cartas: cartas.filter(c => c.edicion === e) })), sagas);
  if (como === "tipos") return partir([{ id: "t.personaje", nombre: "Personajes", color: "#ffc21a", cartas: cartas.filter(c => c.tipo === "personaje") }, { id: "t.coleccionable", nombre: "Portadas", color: "#ff5b6e", cartas: cartas.filter(c => c.tipo === "coleccionable") },
    { id: "t.comodin", nombre: "Tácticas", color: "#3fc7ff", cartas: cartas.filter(c => c.tipo === "comodin") }], sagas);
  const van = new Set(repetidas(cartas).map(r => `${r.tipo}:${r.id}`));
  return sagas.flatMap(s => { const l = s.cartas.filter(c => van.has(c.clave)); return l.length ? [{ ...s, clave: como + "/" + s.clave, cartas: l, hijos: [] }] : []; });
}
/** En la mesa solo están las cartas que ya son tuyas (Elías, 31 dic 2026); las que faltan se ven en el álbum. */
export const soloMias = (l: readonly Mazo[]): Mazo[] => l.flatMap(m => { const cartas = m.cartas.filter(c => c.mia); return cartas.length ? [{ ...m, total: m.cartas.length, cartas, hijos: soloMias(m.hijos) }] : []; });
/** Baja por los mazos hasta donde se pueda; lo que ya no existe se ignora. */
export function camino(raiz: readonly Mazo[], claves: readonly string[]): Mazo[] {
  const r: Mazo[] = []; let l = raiz;
  for (const k of claves) { const m = l.find(x => x.clave === k); if (!m?.hijos.length) break; r.push(m); l = m.hijos; }
  return r;
}

// ---------- Dónde va cada mazo ----------
export interface Area { x0: number; x1: number; /** Abajo. */ y0: number; /** Arriba. */ y1: number }
export interface Acomodo { escala: number; /** Cuánto se puede correr la mesa de lado. */ corre: number; lugares: { x: number; y: number }[] }
/** Alto de una carta a escala 1 y el hueco entre dos mazos. */
export const ALTO = 1.4, HUECO = .34;
/** Reparte `n` mazos en el área, lo más grandes que se pueda. Si quedan más chicos que `min`, la mesa se corre de lado.
 *  `letrero`: lo que mide el nombre debajo de cada mazo; no se achica con ellos. */
export function acomodaMazos(n: number, a: Area, min: number, max: number, letrero: number): Acomodo {
  const W = a.x1 - a.x0, H = a.y1 - a.y0, celW = 1 + HUECO, celH = (s: number) => ALTO * 1.06 * s + letrero; let cols = 1, escala = 0;
  if (!n) return { escala: max, corre: 0, lugares: [] };
  for (let c = 1; c <= n; c++) { const s = Math.min(max, W / (c * celW), (H / Math.ceil(n / c) - letrero) / (ALTO * 1.06)); if (s > escala + 1e-6) { escala = s; cols = c; } }
  if (escala < min) { escala = min; cols = Math.ceil(n / Math.max(1, Math.floor(H / celH(min)))); }
  const filas = Math.ceil(n / cols), pw = celW * escala, ph = Math.min(H / filas, celH(escala) * 1.1), ancho = cols * pw, cx = (a.x0 + a.x1) / 2, cy = (a.y0 + a.y1) / 2, corre = Math.max(0, ancho - W);
  return { escala, corre, lugares: Array.from({ length: n }, (_, i) => {
    const f = Math.floor(i / cols), en = f === filas - 1 && !corre ? n - f * cols : cols;
    return { x: cx + corre / 2 + (i % cols - (en - 1) / 2) * pw, y: cy + ((filas - 1) / 2 - f) * ph + letrero / 2 };
  }) };
}
/** Una carta del abanico a `d` lugares de la del centro. `ancho`: lo que hay para abrirlo; `s`: escala de la del centro. */
export function enAbanico(d: number, n: number, ancho: number, s: number) {
  const a = Math.abs(d), g = Math.sign(d), u = Math.min(1, a), lados = Math.min(LADO, Math.max(1, (n - 1) / 2)), paso = Math.min(.62 * s, Math.max(0, (ancho - 2.7 * s) / 2 / Math.max(1, lados - 1)));
  return { x: g * (u * .86 * s + Math.max(0, a - 1) * paso), y: -Math.pow(a, 1.6) * .021 * s, z: .9 - u * .3 - a * .05, giro: -d * .04, vuelta: -g * u * .16, escala: s * (1 - u * .2 - Math.max(0, a - 1) * .012) };
}
/** Cartas a cada lado de la del centro. */
export const LADO = 7;

// ---------- Cartas sueltas en la mesa ----------
/** Un montón que armó la persona. `x`, `y`: del 0 al 1 en lo que se ve de la mesa. */
export interface Monton { id: string; x: number; y: number; cartas: string[] }
const TOPE = 30;
export const sacar = (l: readonly Monton[], carta: string): Monton[] => l.map(m => ({ ...m, cartas: m.cartas.filter(c => c !== carta) })).filter(m => m.cartas.length);
/** Deja una carta en la mesa: encima de un montón o en un lugar nuevo. */
export function dejar(l: readonly Monton[], carta: string, donde: { en: string } | { x: number; y: number }): Monton[] {
  const limpio = sacar(l, carta);
  if ("en" in donde && limpio.some(m => m.id === donde.en)) return limpio.map(m => m.id === donde.en ? { ...m, cartas: [...m.cartas, carta] } : m);
  const p = "en" in donde ? { x: .5, y: .1 } : donde, id = `${carta}@${limpio.reduce((n, m) => Math.max(n, Number(m.id.split("@")[1]) || 0), 0) + 1}`;
  return [...limpio, { id, x: p.x, y: p.y, cartas: [carta] }].slice(-TOPE);
}
/** Lo guardado en el aparato no es confiable: solo cartas que existen y son tuyas, sin repetir. */
export function leerMontones(crudo: string | null, vale: (clave: string) => boolean): Monton[] {
  const vistas = new Set<string>(), de01 = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1 ? v : .5;
  try {
    const l: unknown = JSON.parse(crudo ?? "[]"); if (!Array.isArray(l)) return [];
    return l.slice(0, TOPE).flatMap((m: Partial<Monton> | null, k) => {
      const cartas = Array.isArray(m?.cartas) ? m.cartas.filter((c): c is string => typeof c === "string" && vale(c) && !vistas.has(c) && !!vistas.add(c)) : [];
      return cartas.length ? [{ id: cartas[0] + "@" + k, x: de01(m?.x), y: de01(m?.y), cartas }] : [];
    });
  } catch { return []; }
}

// ---------- Fundas, acrílicos y favoritas ----------
/** Con qué se cuida una carta: las de mejor edición van en acrílico; las demás, en funda. */
export type Guarda = "funda" | "acrilico";
export const guardaDe = (e: Edicion): Guarda => nivelEdicion(e) >= nivelEdicion("epica") ? "acrilico" : "funda";
/** Lo que la persona decidió de sus cartas. Por ahora vive en el aparato. */
export interface Cuidado { guardadas: readonly string[]; favoritas: readonly string[] }
export const alternar = (l: readonly string[], clave: string): string[] => l.includes(clave) ? l.filter(k => k !== clave) : [...l, clave];
/** Favorita = protegida: al marcarla recibe su funda o acrílico y no sale de ahí mientras lo sea. Quitarla de favoritas se la deja. */
export function cuidar(c: Cuidado, que: keyof Cuidado, clave: string): Cuidado {
  if (que === "guardadas") return c.favoritas.includes(clave) ? c : { ...c, guardadas: alternar(c.guardadas, clave) };
  const favoritas = alternar(c.favoritas, clave);
  return { favoritas, guardadas: favoritas.includes(clave) && !c.guardadas.includes(clave) ? [...c.guardadas, clave] : c.guardadas };
}
/** Personajes cuya figura no corresponde a su carta: sin 3D hasta corregirla. */
export const SIN_3D: Readonly<Record<string, string>> = { "harley-quinn": "otro traje", "mace-windu": "sin sable", mandaloriano: "sin Grogu", "spider-man-cientifico": "la carta va con traje y máscara, la figura con bata" };
/** En los artes sin dueño donde sí sale alguien, el que más destaca en el dibujo. El resto sale de `junto` (album/sitios). */
export const PRINCIPAL: Readonly<Record<string, string>> = {
  "x-men-1": "magneto", "vengadores-unidos": "iron-man", endgame: "capitan-america", "doomsday-grupo": "doctor-doom", "guardianes-2": "star-lord-pelicula",
  "simpson-familia": "bart-simpson", "harry-potter-reliquias": "harry-potter",
};
/** La figura en 3D que le toca a una carta: la suya, o la del principal de un arte o una táctica. Solo si la tenemos y corresponde. */
export function figuraDe(c: CartaAlbum, hayFicha: (id: string) => boolean): string | null {
  const id = c.tipo === "personaje" ? c.id : PRINCIPAL[c.id] ?? sitioDe(c).junto;
  return id && !Object.hasOwn(SIN_3D, id) && hayFicha(id) ? id : null;
}
/** Lo guardado en el aparato no es confiable. No se quitan las que hoy no son tuyas: eso se revisa al ponerlas en la mesa. */
export function leerCuidado(crudo: string | null): Cuidado {
  const claves = (v: unknown) => Array.isArray(v) ? [...new Set(v.filter((k): k is string => typeof k === "string" && k.length > 0 && k.length < 90))].slice(0, 3000) : [];
  try { const o = JSON.parse(crudo ?? "{}") as Partial<Record<keyof Cuidado, unknown>> | null; const favoritas = claves(o?.favoritas); return { guardadas: [...new Set([...claves(o?.guardadas), ...favoritas])], favoritas }; } catch { return { guardadas: [], favoritas: [] }; }
}
export const FAVORITAS = "favoritas";
/** El mazo de favoritas abre la mesa, junto al álbum. Sus cartas siguen también en su saga. La última que se marcó queda arriba. */
export function conFavoritas(mazos: readonly Mazo[], cartas: readonly CartaAlbum[], favoritas: readonly string[]): Mazo[] {
  const de = new Map(cartas.filter(c => c.mia).map(c => [c.clave, c])), l = [...favoritas].reverse().flatMap(k => de.get(k) ?? []);
  return l.length ? [{ clave: FAVORITAS, nombre: "Favoritas", color: "#ffd23f", color2: "#ff8a1f", lugar: "otros", cartas: l, hijos: [] }, ...mazos] : [...mazos];
}
