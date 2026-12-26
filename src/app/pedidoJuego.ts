// Abrir un juego en la pantalla desde el catálogo del celular (Elías, 25 dic 2026). El celular solo dice cuál; la pantalla
// revisa que exista y abre su configurador en ese juego, con lo demás por elegir.
import { useSyncExternalStore } from "react";
import { JUEGOS } from "../content/catalogo";
import { MODALIDADES_JUEGO } from "../content/configurar";
import { retoFiesta } from "../content/fiestaVivo";
import { miniDe } from "../content/party";
import type { Ruta } from "./rutas";

/** juego: del configurador de partida · mini: ALV Party · reto: vasos, globos y pelotas. «copa» vale en los dos últimos. */
export interface Pedido { tipo: "juego" | "mini" | "reto"; id: string; /** «Juego rápido»: con cuántos más y quién los lleva. */ gente?: Relleno }
export interface Relleno { como: "cpu" | "yo"; n: number }
export const textoPedido = (p: Pedido) => `${p.tipo}:${p.id}${p.gente ? `+${p.gente.como}${p.gente.n}` : ""}`;

/** Lo que llega de un celular no es confiable: solo pasan juegos que existen y se pueden configurar. */
export function leerPedido(x: unknown): Pedido | null {
  const m = typeof x === "string" ? /^(juego|mini|reto):([a-z0-9-]{1,40})(?:\+(cpu|yo)([1-9]|1[0-3]))?$/.exec(x) : null;
  if (!m) return null;
  const tipo = m[1] as Pedido["tipo"], id = m[2]!;
  const vale = tipo === "juego" ? Object.hasOwn(MODALIDADES_JUEGO, id) && JUEGOS.some(j => j.id === id && !!j.motor)
    : id === "copa" || (tipo === "mini" ? !!miniDe(id) : !!retoFiesta(id));
  return vale ? { tipo, id, ...(m[3] ? { gente: { como: m[3] as Relleno["como"], n: Number(m[4]) } } : {}) } : null;
}
/** A qué pantalla lleva. */
export const destinoPedido = (p: Pedido): Ruta => (p.tipo === "mini" ? "party" : p.tipo === "reto" ? "modos" : "configurar");

// El pedido espera aquí a que lo tome la pantalla que lo abre. `n` cambia con cada uno, para volver a armarla aunque ya esté abierta.
let actual: { codigo: string; p: Pedido; ya: boolean } | null = null, n = 0;
const oyentes = new Set<() => void>();
/** `ya`: «Juego rápido» empieza sin pasar por los ajustes. */
export const pedirJuego = (codigo: string, p: Pedido, ya = false) => { actual = { codigo, p, ya }; n++; oyentes.forEach(f => f()); };
export const pedidoDe = (codigo: string, tipo: Pedido["tipo"]): string | null => (actual?.codigo === codigo && actual.p.tipo === tipo ? actual.p.id : null);
/** Cuánta gente se espera para empezar sola, o null si hay que pasar por los ajustes. */
export const pedidoYa = (codigo: string, tipo: Pedido["tipo"]): number | null => (actual?.codigo === codigo && actual.p.tipo === tipo && actual.ya ? 1 + (actual.p.gente?.n ?? 0) : null);
/** Ya se abrió: si luego se regresa a esa pantalla, abre normal. Cada pantalla olvida solo los suyos: al pedir, la que se va
 *  se vuelve a armar un instante antes de cambiar y borraba el de la siguiente. */
export const olvidarPedido = (tipo: Pedido["tipo"]) => { if (actual?.p.tipo === tipo) actual = null; };
export const usePedidoN = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => n, () => 0);
