// Abrir un juego en la pantalla desde el catálogo del celular (Elías, 25 dic 2026). El celular solo dice cuál; la pantalla
// revisa que exista y abre su configurador en ese juego, con lo demás por elegir.
import { useSyncExternalStore } from "react";
import { JUEGOS } from "../content/catalogo";
import { JUEGOS_FISICO, JUEGOS_NAVIDAD, MODALIDADES_JUEGO } from "../content/configurar";
import { retoFiesta } from "../content/fiestaVivo";
import { miniDe } from "../content/party";
import type { Ruta } from "./rutas";

/** juego: del configurador de partida · mini: ALV Party · reto: vasos, globos y pelotas. «copa» vale en los dos últimos. */
export interface Pedido { tipo: "juego" | "mini" | "reto"; id: string }
export const textoPedido = (p: Pedido) => `${p.tipo}:${p.id}`;

/** Lo que llega de un celular no es confiable: solo pasan juegos que existen y se pueden configurar. */
export function leerPedido(x: unknown): Pedido | null {
  const m = typeof x === "string" ? /^(juego|mini|reto):([a-z0-9-]{1,40})$/.exec(x) : null;
  if (!m) return null;
  const tipo = m[1] as Pedido["tipo"], id = m[2]!;
  const vale = tipo === "juego" ? Object.hasOwn(MODALIDADES_JUEGO, id) && JUEGOS.some(j => j.id === id && !!j.motor)
    : id === "copa" || (tipo === "mini" ? !!miniDe(id) : !!retoFiesta(id));
  return vale ? { tipo, id } : null;
}
/** A qué pantalla lleva y con qué modo («alv-modo») se abre. */
export function destinoPedido(p: Pedido): { ruta: Ruta; modo: "party" | "navidad" | "tablero" | "fisico" | "desmadre" | null } {
  if (p.tipo === "mini") return { ruta: "party", modo: "party" };
  if (p.tipo === "reto") return { ruta: "modos", modo: null };
  return { ruta: "configurar", modo: p.id === "tablero" ? "tablero" : JUEGOS_NAVIDAD.includes(p.id) ? "navidad" : JUEGOS_FISICO.includes(p.id) ? "fisico" : "desmadre" };
}

// El pedido espera aquí a que lo tome la pantalla que lo abre. `n` cambia con cada uno, para volver a armarla aunque ya esté abierta.
let actual: { codigo: string; p: Pedido } | null = null, n = 0;
const oyentes = new Set<() => void>();
export const pedirJuego = (codigo: string, p: Pedido) => { actual = { codigo, p }; n++; oyentes.forEach(f => f()); };
export const pedidoDe = (codigo: string, tipo: Pedido["tipo"]): string | null => (actual?.codigo === codigo && actual.p.tipo === tipo ? actual.p.id : null);
/** Ya se abrió: si luego se regresa a esa pantalla, abre normal. Cada pantalla olvida solo los suyos: al pedir, la que se va
 *  se vuelve a armar un instante antes de cambiar y borraba el de la siguiente. */
export const olvidarPedido = (tipo: Pedido["tipo"]) => { if (actual?.p.tipo === tipo) actual = null; };
export const usePedidoN = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => n, () => 0);
