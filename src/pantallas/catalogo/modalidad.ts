// Las modalidades (Elías, 26 dic 2026): la Copa y el tablero no son juegos, son formas de jugar los juegos.
// Primero se escoge cómo y luego qué. Aquí van las reglas de la elección; las comparten lobby, «Juego rápido» y el mando.
import { JUEGOS_TORNEO, MAX_LISTA_TABLERO, leerItem, textoPedido, type Pedido } from "../../app/pedidoJuego";
import { MODALIDADES as TIPOS } from "../../content/configurar";
import { MINIS_TABLERO } from "../../engine/tablero/enPartida";
import { conRivales, itemConCpu } from "../formas/rapido";
import { TARJETAS, razonDe, type Tarjeta } from "../mando/catalogoMando";

export type Modalidad = "normal" | "mejor3" | "torneo" | "tablero" | "parejas" | "equipos" | "handicap";
export const MODALIDADES: { id: Modalidad; nombre: string; texto: string; arte: string; color: string }[] = [
  { id: "normal", nombre: "Partida rápida", texto: "Un juego y ya.", arte: "party/partida.webp", color: "#7b3fd0" },
  { id: "mejor3", nombre: "Al mejor de 3", texto: "El mismo juego hasta que alguien gane 2.", arte: "party/mejor3.webp", color: "#c8471f" },
  { id: "torneo", nombre: "Torneo", texto: "De 2 a 7 juegos con puntos; el último vale doble.", arte: "party/copa.webp", color: "#b57a10" },
  { id: "tablero", nombre: "Tablero", texto: "Dado y casillas; los juegos salen en el camino.", arte: "party/tablero.webp", color: "#1f8f4e" },
  { id: "parejas", nombre: "Parejas", texto: "De dos en dos; la pareja suma junta.", arte: "tipos/parejas.webp", color: "#c22a7c" },
  { id: "equipos", nombre: "Equipos", texto: "Un equipo contra otro.", arte: "tipos/equipos.webp", color: "#1f66c9" },
  { id: "handicap", nombre: "Hándicap", texto: "A ganar 3. Quien elijas empieza con ventaja.", arte: "party/vistas/handicap.webp", color: "#c4302b" },
];
/** Hándicap: lo más que se puede empezar ganado (se juega a 3). */
export const VENTAJAS = 2;

/** ¿Este juego se puede jugar así? Los retos con cosas arman sus equipos en su propia pantalla. */
export const admiteModo = (t: Tarjeta, m: Modalidad) => (m === "parejas" ? t.parejas : m === "equipos" ? t.equipos && t.p.tipo !== "reto" : true);
/** Con cuántos se puede armar así un juego: los hechos para parejas valen con una sola; los minijuegos completan con el CPU. */
export function razonModo(t: Tarjeta, m: Modalidad, n: number): string | null {
  if ((m !== "parejas" && m !== "equipos") || t.p.tipo !== "juego" || (t.pares && n === 2)) return null;
  const x = TIPOS.find(y => y.id === m)!;
  return n < x.minimo ? (x.minimo - n === 1 ? "Falta 1" : `Faltan ${x.minimo - n}`) : x.par && n % 2 ? "Número par" : null;
}
/** Por qué no se puede ese juego con `n` personas, o null. Si el CPU puede completar, sí se puede (Elías, 26 dic 2026: solo no había nada que escoger). */
export const razonCon = (t: Tarjeta, m: Modalidad, n: number): string | null => (conRivales(t, n, m) ? null : razonDe(t, n) ?? razonModo(t, m, n));
/** Por qué nadie puede jugar así con `n` personas, o null. La ventaja del hándicap se reparte entre personas. */
export const falta = (m: Modalidad, n: number): string | null => m === "handicap" && n < 2 ? "Falta 1"
  : (m === "parejas" || m === "equipos") && !TARJETAS.some(t => admiteModo(t, m) && !razonCon(t, m, n)) ? "Falta gente" : null;

/** Agrega o quita de la lista; devuelve por qué no se pudo, o la lista nueva. */
export function alternar(modo: "torneo" | "tablero", lista: string[], p: Pedido): string[] | string {
  const x = textoPedido({ tipo: p.tipo, id: p.id });
  if (lista.includes(x)) return lista.filter(y => y !== x);
  if (!leerItem(x)) return "Ese no se puede escoger.";
  if (modo === "tablero" && p.tipo === "reto") return "Los retos con cosas no salen en el tablero.";
  if (modo === "tablero" && p.tipo === "mini" && !(MINIS_TABLERO as readonly string[]).includes(p.id)) return "Ese minijuego todavía no sale en el tablero.";
  const max = modo === "torneo" ? JUEGOS_TORNEO.max : MAX_LISTA_TABLERO;
  return lista.length >= max ? `Máximo ${max} juegos.` : [...lista, x];
}

/** El pedido del botón de empezar (torneo y tablero), o null si todavía no alcanza. */
export function pedidoDeLista(modo: Modalidad, lista: string[]): Pedido | null {
  if (modo === "tablero") return { tipo: "juego", id: "tablero", ...(lista.length ? { lista } : {}) };
  const primero = modo === "torneo" && lista.length >= JUEGOS_TORNEO.min ? leerItem(lista[0]) : null;
  return primero ? { ...primero, modo: "torneo", lista } : null;
}

/** Sin ganador claro: se pueden escoger a mano, pero no salen al azar en un torneo. */
const SIN_GANADOR = ["juego:yo-nunca", "juego:reloj", "juego:ruleta", "juego:verdad-reto"];
/** «Elígelos por mí»: tres mezclados que coincidan en cuántos juegan. Los retos y los físicos se escogen a mano. */
export function elegirTorneo(tarjetas: Tarjeta[], cuantos = 3, azar: () => number = Math.random): string[] {
  const quedan = tarjetas.filter(t => itemConCpu(textoPedido(t.p)) && !SIN_GANADOR.includes(textoPedido(t.p))), sale: Tarjeta[] = [];
  const cabe = (t: Tarjeta) => Math.max(t.min, ...sale.map(x => x.min)) <= Math.min(t.max, ...sale.map(x => x.max)) && !(t.pares || sale.some(x => x.pares));
  while (sale.length < cuantos) {
    const libres = quedan.filter(t => !sale.includes(t) && cabe(t)), nuevos = libres.filter(t => !sale.some(x => x.p.tipo === t.p.tipo)), de = nuevos.length ? nuevos : libres;
    if (!de.length) break;
    sale.push(de[Math.floor(azar() * de.length)]!);
  }
  return sale.map(t => textoPedido(t.p));
}
