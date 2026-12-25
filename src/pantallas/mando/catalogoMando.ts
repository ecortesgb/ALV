// Los juegos que se eligen desde el celular: los de partida, los minijuegos y los retos de vasos, globos y pelotas, juntos.
import { JUEGOS } from "../../content/catalogo";
import { ARTE_JUEGOS } from "../../content/arteJuegos";
import { JUEGOS_NAVIDAD, MODALIDADES_JUEGO } from "../../content/configurar";
import { RETOS_FIESTA } from "../../content/fiestaVivo";
import { MAX_JUGADORES_PARTY, MINIJUEGOS } from "../../content/party";
import type { Pedido } from "../../app/pedidoJuego";
import { FILAS, colorDe, duracion } from "../Catalogo";

export interface Tarjeta { p: Pedido; nombre: string; texto: string; /** Ilustración; los retos se dibujan. */ arte: string | null; color: string; minutos: number; min: number; max: number; pares: boolean; equipos: boolean; grupos: string[] }

const CUPO = MAX_JUGADORES_PARTY;
const partida = (id: string): Tarjeta[] => {
  const j = JUEGOS.find(x => x.id === id); if (!j?.motor || !(id in MODALIDADES_JUEGO)) return [];
  return [{ p: { tipo: "juego", id }, nombre: j.nombre, texto: j.descripcion, arte: ARTE_JUEGOS[id] ?? null, color: colorDe(id), minutos: id === "tablero" ? 30 : parseInt(duracion(j)), min: j.minJugadores, max: j.maxJugadores, pares: !!j.soloParejas,
    equipos: MODALIDADES_JUEGO[id]!.includes("equipos"), grupos: JUEGOS_NAVIDAD.includes(id) ? ["navidad"] : FILAS.filter(f => f.juegos.includes(id)).map(f => (f.id.startsWith("risa") ? "reir" : f.id)) }];
};
const mini = (id: string, nombre: string, texto: string, arte: string, color: string, minutos: number, equipos: boolean): Tarjeta =>
  ({ p: { tipo: "mini", id }, nombre, texto, arte, color, minutos, min: 2, max: CUPO, pares: false, equipos, grupos: ["mini"] });

export const TARJETAS: Tarjeta[] = [
  ...JUEGOS_NAVIDAD.flatMap(partida),
  ...partida("tablero"),
  mini("copa", "Copa ALV", "Varios minijuegos seguidos, con puntos y campeón.", MINIJUEGOS[0]!.portada, "#ff7a1a", 6, false),
  ...MINIJUEGOS.map(m => mini(m.id, m.nombre, m.descripcion, m.portada, m.color, parseInt(m.duracion) || 3, !!m.modalidades?.includes("equipos"))),
  ...[...new Set(FILAS.flatMap(f => f.juegos))].filter(id => !JUEGOS_NAVIDAD.includes(id) && id !== "tablero").flatMap(partida),
  ...RETOS_FIESTA.map((r): Tarjeta => ({ p: { tipo: "reto", id: r.id }, nombre: r.nombre, texto: r.pasos.join(" "), arte: null, color: "#2f9e5b", minutos: 3, min: 2, max: CUPO, pares: false, equipos: r.formas.includes("equipos"), grupos: ["retos"] })),
];

const FILTROS = [
  { id: "todos", nombre: "Todos" }, { id: "navidad", nombre: "Navidad" }, { id: "mini", nombre: "Minijuegos" }, { id: "retos", nombre: "Retos con cosas" }, { id: "rapidos", nombre: "5 min o menos" }, { id: "equipos", nombre: "Por equipos" },
  { id: "miente", nombre: "¿Quién miente?" }, { id: "reir", nombre: "Para reír" }, { id: "empezar", nombre: "Para empezar" }, { id: "secretos", nombre: "Secretos" }, { id: "competir", nombre: "A competir" }, { id: "pareja", nombre: "En pareja" },
];
export const filtrosDe = (navidad: boolean) => FILTROS.filter(f => navidad || f.id !== "navidad");
export const tarjetasDe = (filtro: string, navidad: boolean) => TARJETAS.filter(t => (navidad || !t.grupos.includes("navidad"))
  && (filtro === "todos" || (filtro === "rapidos" ? t.minutos <= 5 : filtro === "equipos" ? t.equipos : t.grupos.includes(filtro))));

/** Por qué no se puede con la gente que hay, o null si sí. */
export function razonDe(t: Pick<Tarjeta, "min" | "max" | "pares">, n: number): string | null {
  if (n < t.min) return t.min - n === 1 ? "Falta 1" : `Faltan ${t.min - n}`;
  if (n > t.max) return `Máximo ${t.max}`;
  return t.pares && n % 2 ? "Número par" : null;
}
