// Abrir un juego en la pantalla desde el catálogo del celular (Elías, 25 dic 2026). El celular solo dice cuál; la pantalla
// revisa que exista y abre su configurador en ese juego, con lo demás por elegir.
import { useSyncExternalStore } from "react";
import { JUEGOS } from "../content/catalogo";
import { MODALIDADES_JUEGO, admite } from "../content/configurar";
import { retoFiesta } from "../content/fiestaVivo";
import { miniDe } from "../content/party";
import type { Ruta } from "./rutas";

/** juego: del configurador de partida · mini: ALV Party · reto: vasos, globos y pelotas. «copa» vale en los dos últimos. */
export interface Pedido { tipo: "juego" | "mini" | "reto"; id: string; /** «Juego rápido»: con cuántos más y quién los lleva. */ gente?: Relleno;
  /** Cómo se juega; sin nada, una partida. */ modo?: "mejor3" | "torneo" | "parejas" | "equipos" | /** No viaja: la ventaja se reparte en la pantalla. */ "handicap";
  /** Torneo: sus juegos en orden. Tablero: los que pueden salir (sin lista, todos). Textos «tipo:id». */ lista?: string[] }
export interface Relleno { como: "cpu" | "yo"; n: number; /** Pasa por los ajustes en vez de empezar sola. */ ajustar?: true }
export const textoPedido = (p: Pedido) => `${p.tipo}:${p.id}${p.gente ? `+${p.gente.como}${p.gente.n}${p.gente.ajustar ? "!" : ""}` : ""}${p.modo ? `~${p.modo}` : ""}${p.lista?.length ? `=${p.lista.join(",")}` : ""}`;
export const JUEGOS_TORNEO = { min: 2, max: 7 } as const;
export const MAX_LISTA_TABLERO = 12;

const existe = (tipo: Pedido["tipo"], id: string) => tipo === "juego" ? Object.hasOwn(MODALIDADES_JUEGO, id) && JUEGOS.some(j => j.id === id && !!j.motor)
  : id === "copa" || (tipo === "mini" ? !!miniDe(id) : !!retoFiesta(id));
/** Un juego suelto («tipo:id») de un torneo o del tablero: ni la Copa ni el tablero mismo. */
export function leerItem(x: unknown): Pedido | null {
  const m = typeof x === "string" ? /^(juego|mini|reto):([a-z0-9-]{1,40})$/.exec(x) : null;
  if (!m) return null;
  const tipo = m[1] as Pedido["tipo"], id = m[2]!;
  return id !== "copa" && id !== "tablero" && existe(tipo, id) ? { tipo, id } : null;
}

/** Lo que llega de un celular no es confiable: solo pasan juegos que existen y se pueden configurar. */
export function leerPedido(x: unknown): Pedido | null {
  const m = typeof x === "string" && x.length <= 800 ? /^(juego|mini|reto):([a-z0-9-]{1,40})(?:\+(cpu|yo)([1-9]|1[0-3])(!)?)?(?:~(mejor3|torneo|parejas|equipos))?(?:=([a-z0-9:,-]+))?$/.exec(x) : null;
  if (!m) return null;
  const tipo = m[1] as Pedido["tipo"], id = m[2]!;
  if (!existe(tipo, id)) return null;
  const modo = m[6] as Pedido["modo"], lista = m[7]?.split(",");
  if ((modo === "parejas" || modo === "equipos") && !(tipo === "juego" ? admite(id, modo) : tipo === "mini" && miniDe(id)?.modalidades?.includes(modo))) return null;
  const limpia = (max: number) => !!lista && lista.length <= max && new Set(lista).size === lista.length && lista.every(i => !!leerItem(i));
  // El torneo trae su lista y abre el primero; el tablero puede traer los juegos que salen (sin retos).
  if (modo === "torneo" ? !(limpia(JUEGOS_TORNEO.max) && lista!.length >= JUEGOS_TORNEO.min && lista![0] === `${tipo}:${id}`)
    : lista && !(!modo && tipo === "juego" && id === "tablero" && limpia(MAX_LISTA_TABLERO) && !lista.some(i => i.startsWith("reto:")))) return null;
  return { tipo, id, ...(m[3] ? { gente: { como: m[3] as Relleno["como"], n: Number(m[4]), ...(m[5] ? { ajustar: true as const } : {}) } } : {}), ...(modo ? { modo } : {}), ...(lista ? { lista } : {}) };
}
/** A qué pantalla lleva. */
export const destinoPedido = (p: Pedido): Ruta => (p.id === "arena" ? "arena" : p.tipo === "mini" ? "party" : p.tipo === "reto" ? "modos" : "configurar");

// El pedido espera aquí a que lo tome la pantalla que lo abre. `n` cambia con cada uno, para volver a armarla aunque ya esté abierta.
let actual: { codigo: string; p: Pedido; ya: boolean } | null = null, n = 0;
const oyentes = new Set<() => void>();
/** `ya`: «Juego rápido» empieza sin pasar por los ajustes. */
export const pedirJuego = (codigo: string, p: Pedido, ya = false) => { actual = { codigo, p, ya }; n++; oyentes.forEach(f => f()); };
export const pedidoDe = (codigo: string, tipo: Pedido["tipo"]): string | null => (actual?.codigo === codigo && actual.p.tipo === tipo ? actual.p.id : null);
export const modoPedido = (codigo: string, tipo: Pedido["tipo"]) => (actual?.codigo === codigo && actual.p.tipo === tipo ? actual.p.modo ?? null : null);
/** Los juegos que pueden salir en el tablero («juego:id» y «mini:id»), o null: todos. Lo lee su configurador al abrirse. */
export const listaPedida = (codigo: string): string[] | null => (actual?.codigo === codigo && actual.p.tipo === "juego" && actual.p.id === "tablero" ? actual.p.lista ?? null : null);
/** Cuánta gente se espera para empezar sola, o null si hay que pasar por los ajustes. */
export const pedidoYa = (codigo: string, tipo: Pedido["tipo"]): number | null => (actual?.codigo === codigo && actual.p.tipo === tipo && actual.ya ? 1 + (actual.p.gente?.n ?? 0) : null);
/** Ya se abrió: si luego se regresa a esa pantalla, abre normal. Cada pantalla olvida solo los suyos: al pedir, la que se va
 *  se vuelve a armar un instante antes de cambiar y borraba el de la siguiente. */
export const olvidarPedido = (tipo: Pedido["tipo"]) => { if (actual?.p.tipo === tipo) actual = null; };
export const usePedidoN = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => n, () => 0);
