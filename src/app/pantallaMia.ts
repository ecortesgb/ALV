// La pantalla que este celular ya conectó con su QR (Elías, 26 dic 2026): si la sala se cierra, «Mando» vuelve a entrar en
// ella sin escanear otra vez. Vale mientras viva la pestaña, igual que la clave en la pantalla.
import { leerClaveTele } from "../servicios/tele";

const CLAVE = "alv-mi-pantalla", RECIEN_MS = 15_000, REGRESO_MS = 5000;
let clave = (() => { try { return leerClaveTele(sessionStorage.getItem(CLAVE) ?? undefined); } catch { return null; } })() ?? null;
let conectada = -Infinity, regreso = -Infinity;

export const miPantalla = () => clave;
export function recordarPantalla(c: string, ahora = Date.now()) { clave = c; conectada = ahora; regreso = -Infinity; try { sessionStorage.setItem(CLAVE, c); } catch { /* sin almacenamiento */ } }
/** Recién conectada: todavía no manda su primer aviso, pero ya se puede ir a su sala. */
export const recienConectada = (ahora = Date.now()) => ahora - conectada < RECIEN_MS;
/** «Mando» sin escanear: la pantalla de conectar toca el botón sola y no vuelve a preguntar la modalidad. */
export const pedirRegreso = (ahora = Date.now()) => { regreso = ahora; };
/** Vale un momento y no se gasta al leerla: React puede armar la pantalla dos veces. Se apaga al conectar. */
export const deRegreso = (ahora = Date.now()) => ahora - regreso < REGRESO_MS;

/** Qué hacer al elegir «Mando». `viva`: la pantalla ya contesta; `sala`: la última que se manejó. */
export function caminoAlMando(o: { viva: string | null; sala: string | null; recien: boolean; clave: string | null }): { a: "sala"; codigo: string } | { a: "conectar"; clave: string } | { a: "guia" } {
  if (o.viva) return { a: "sala", codigo: o.viva };
  if (o.sala && o.recien) return { a: "sala", codigo: o.sala };
  return o.clave ? { a: "conectar", clave: o.clave } : { a: "guia" };
}
