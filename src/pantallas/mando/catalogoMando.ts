// Los juegos que se eligen desde el celular: los de partida, los minijuegos y los retos de vasos, globos y pelotas, juntos.
import { JUEGOS } from "../../content/catalogo";
import { ARTE_JUEGOS } from "../../content/arteJuegos";
import { ARTE_RETOS } from "../../content/arteRetos";
import { CATEGORIAS, categoriaDe } from "../../content/categorias";
import { MODALIDADES_JUEGO } from "../../content/configurar";
import { RETOS_FIESTA } from "../../content/fiestaVivo";
import { MAX_JUGADORES_PARTY, MINIJUEGOS } from "../../content/party";
import type { Pedido } from "../../app/pedidoJuego";
import { duracion } from "../Catalogo";

export interface Tarjeta { p: Pedido; nombre: string; texto: string; /** Ilustración (null: se dibuja su mesa). */ arte: string | null; color: string; minutos: number; min: number; max: number; pares: boolean; equipos: boolean; /** Se puede jugar de dos en dos. */ parejas: boolean; grupos: string[] }

const CUPO = MAX_JUGADORES_PARTY;
const partida = (id: string): Tarjeta[] => {
  const j = JUEGOS.find(x => x.id === id); if (!j?.motor || !(id in MODALIDADES_JUEGO)) return [];
  return [{ p: { tipo: "juego", id }, nombre: j.nombre, texto: j.descripcion, arte: ARTE_JUEGOS[id] ?? null, color: categoriaDe(id)?.color ?? "#e2338f", minutos: id === "tablero" ? 30 : parseInt(duracion(j)), min: j.minJugadores, max: j.maxJugadores, pares: !!j.soloParejas,
    equipos: MODALIDADES_JUEGO[id]!.includes("equipos"), parejas: MODALIDADES_JUEGO[id]!.includes("parejas"), grupos: CATEGORIAS.filter(c => c.juegos.includes(id)).map(c => c.id) }];
};
const mini = (id: string, nombre: string, texto: string, arte: string, color: string, minutos: number, equipos: boolean, parejas: boolean): Tarjeta =>
  ({ p: { tipo: "mini", id }, nombre, texto, arte, color, minutos, min: 2, max: CUPO, pares: false, equipos, parejas, grupos: ["minijuegos"] });

export const TARJETAS: Tarjeta[] = [
  ...MINIJUEGOS.map(m => mini(m.id, m.nombre, m.descripcion, m.portada, m.color, parseInt(m.duracion) || 3, !!m.modalidades?.includes("equipos"), !!m.modalidades?.includes("parejas"))),
  ...[...new Set(CATEGORIAS.flatMap(c => c.juegos))].flatMap(partida),
  ...RETOS_FIESTA.map((r): Tarjeta => ({ p: { tipo: "reto", id: r.id }, nombre: r.nombre, texto: r.pasos.join(" "), arte: ARTE_RETOS[r.id] ?? null, color: "#1fa35c", minutos: 3, min: 2, max: CUPO, pares: false, equipos: r.formas.includes("equipos"), parejas: false, grupos: ["fisicos"] })),
];

const TEMAS = CATEGORIAS.map(c => ({ id: c.id as string, nombre: c.nombre }));
/** En el celular: los temas y dos atajos para decidir rápido. */
export const FILTROS = [{ id: "todos", nombre: "Todos" }, ...TEMAS, { id: "rapidos", nombre: "5 min o menos" }, { id: "equipos", nombre: "Por equipos" }];
/** En el orden de su tema: así el primero de «Físicos» es uno físico y no el que salió antes en otra lista. */
export function tarjetasDe(filtro: string): Tarjeta[] {
  if (filtro === "todos") return TARJETAS;
  const l = TARJETAS.filter(t => (filtro === "rapidos" ? t.minutos <= 5 : filtro === "equipos" ? t.equipos : t.grupos.includes(filtro)));
  const orden = CATEGORIAS.find(c => c.id === filtro)?.juegos, i = (t: Tarjeta) => { const k = t.p.tipo === "juego" ? orden!.indexOf(t.p.id) : 99; return k < 0 ? 99 : k; };
  return orden?.length ? [...l].sort((a, b) => i(a) - i(b)) : l;
}

/** El tablero ya no es un juego del catálogo, es una modalidad: su ficha solo sirve para armarlo en «Juego rápido». */
export const TARJETA_TABLERO: Tarjeta = partida("tablero")[0]!;
export const tarjetaDe = (p: Pedido) => [...TARJETAS, TARJETA_TABLERO].find(t => t.p.tipo === p.tipo && t.p.id === p.id);

/** Por qué no se puede con la gente que hay, o null si sí. */
export function razonDe(t: Pick<Tarjeta, "min" | "max" | "pares">, n: number): string | null {
  if (n < t.min) return t.min - n === 1 ? "Falta 1" : `Faltan ${t.min - n}`;
  if (n > t.max) return `Máximo ${t.max}`;
  return t.pares && n % 2 ? "Número par" : null;
}
