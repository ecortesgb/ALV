// El mazo del selector (Elías, 31 dic 2026: «las cartas pasan una sobre otra, con segmentos y buscador»). Lógica pura: qué cartas
// entran según los segmentos y dónde va cada una. Se pinta en Mazo.tsx.
import { CATEGORIAS, categoriaDe, type Categoria } from "../content/categoriasPersonajes";
import { NUMEROS_PERSONAJES } from "../content/numerosPersonajes";
import { rarezaPersonaje } from "../content/personajesTienda";
import type { Rareza } from "../content/rarezas";
import { cartaDe } from "./formas";
import { nombreSaga, type Tarjeta } from "./galeriaDatos";
import { subsagaDe } from "./subsagas";
import type { Bando, Id } from "./tipos";
import { figurasDe, type Principal } from "./variantes";

export interface FiltroMazo { /** null = todas las sagas juntas. */ saga: Id | null; rol: Bando | null; categoria: Categoria | null; rareza: Rareza | null; texto: string }
export const sinSegmentos = (saga: Id | null): FiltroMazo => ({ saga, rol: null, categoria: null, rareza: null, texto: "" });
export const conSegmentos = (f: FiltroMazo) => !!(f.rol || f.categoria || f.rareza || f.texto.trim());

const plano = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Todo por lo que se puede buscar una figura. */
function palabras(p: Principal, t: Tarjeta): string {
  const v = p.variantes.find(x => x.trajes.some(y => y.t.id === t.id)), sub = subsagaDe(p.cara.id, t.saga);
  return plano([p.nombre, p.seccion?.nombre, v?.corto, v?.trajes.find(y => y.t.id === t.id)?.texto, t.nombre, t.id, nombreSaga(t.saga), nombreSaga(t.grupo),
    sub && sub.id !== "otros" ? sub.nombre : "", CATEGORIAS.find(c => c.id === categoriaDe(t.id))?.nombre].filter(Boolean).join(" "));
}
/** ¿Esta figura entra con estos segmentos? */
export function cumple(p: Principal, t: Tarjeta, f: FiltroMazo): boolean {
  if (f.saga && p.cara.saga !== f.saga || f.rol && t.bando !== f.rol || f.categoria && categoriaDe(t.id) !== f.categoria || f.rareza && rarezaPersonaje(cartaDe(t.id)) !== f.rareza) return false;
  const q = f.texto.trim(); if (!q) return true;
  if (/^#?\s*\d+$/.test(q)) return NUMEROS_PERSONAJES[cartaDe(t.id)] === Number(q.replace(/\D/g, ""));
  const terminos = plano(q).split(" ").filter(Boolean), texto = palabras(p, t), junto = texto.replace(/ /g, "");
  return terminos.length > 0 && terminos.every(x => texto.includes(x) || junto.includes(x));
}
export const filtrarMazo = (todos: readonly Principal[], f: FiltroMazo): Principal[] => todos.filter(p => figurasDe(p).some(t => cumple(p, t, f)));
/** Cuántos personajes quedarían al cambiar un segmento; con 0 no se ofrece. */
export const cuantos = (todos: readonly Principal[], f: FiltroMazo, cambio: Partial<FiltroMazo>) => filtrarMazo(todos, { ...f, ...cambio }).length;
/** Con qué figura se enseña a un personaje: una que se pueda usar y cumpla; si no, la primera que cumpla. */
export function figuraPara(p: Principal, f: FiltroMazo, puedeUsar: (id: Id) => boolean): Tarjeta {
  const l = p.variantes.flatMap(v => [v.cara, ...v.trajes.map(x => x.t)]).filter(t => cumple(p, t, f));
  return l.find(t => puedeUsar(t.id)) ?? l[0] ?? p.cara;
}

/** Cartas que se pintan a cada lado de la elegida: 9 en total. */
export const LADO = 4;
/** Qué tan lejos está la carta `j` de la elegida, por el lado más corto (el mazo da la vuelta). */
export function distancia(j: number, i: number, n: number): number {
  const d = ((j - i) % n + n) % n; return d > n / 2 ? d - n : d;
}
/** Los lugares del mazo que se pintan, de izquierda a derecha, sin repetir. */
export const cercanas = (i: number, n: number): number[] => Array.from({ length: n }, (_, j) => j).filter(j => Math.abs(distancia(j, i, n)) <= LADO).sort((a, b) => distancia(a, i, n) - distancia(b, i, n));

export interface LugarCarta { x: number; y: number; giro: number; escala: number; z: number; opacidad: number }
/** Dónde va una carta a `d` lugares de la elegida (con decimales mientras se arrastra), en un hueco de `ancho` con cartas de `carta`. */
export function lugarEnMazo(d: number, ancho: number, carta: number): LugarCarta {
  const a = Math.abs(d), cerca = Math.min(a, 1), s = Math.sign(d) || 0, paso = Math.max(0, Math.min(carta * .3, (ancho - carta * 1.45) / 2 / LADO));
  return { x: s * (cerca * carta * .36 + a * paso), y: a * a * carta * .009, giro: d * 3.6, escala: 1 - .15 * cerca - .035 * a, z: 40 - Math.round(a * 2), opacidad: Math.max(0, Math.min(1, LADO + 1 - a)) };
}
/** Cuántas cartas avanza un arrastre al soltarlo: cuenta la distancia y un poco el impulso (px/ms). */
export function pasosArrastre(dx: number, impulso: number, porCarta: number): number {
  const n = Math.round((dx + impulso * 90) / porCarta) || (Math.abs(dx) > 40 ? Math.sign(dx) : 0);
  return Math.max(-LADO, Math.min(LADO, -n)) || 0;
}
