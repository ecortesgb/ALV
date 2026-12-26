// Las tres formas de jugar (Elías, 25 dic 2026): se elige una sola vez, antes del menú, y cada una va por su camino.
//   mando: se ve en una tele o computadora y el celular solo controla.
//   solo: todo se ve y se juega en este celular; los demás se conectan igual o los lleva el CPU.
//   rapido: se escoge un juego de la lista y empieza, sin pasar por el menú.
import { useSyncExternalStore } from "react";
import { type Pedido, leerPedido, textoPedido } from "./pedidoJuego";
import { LIBRES } from "./puerta";
import type { Ruta } from "./rutas";

export type Forma = "mando" | "solo" | "rapido";
export const FORMAS: readonly Forma[] = ["mando", "solo", "rapido"];
const CLAVE = "alv-forma", ULTIMA = "alv-forma-ultima", ESPERA = "alv-rapido-espera";
export const limpiarForma = (x: unknown): Forma | null => (typeof x === "string" && (FORMAS as readonly string[]).includes(x) ? x as Forma : null);
const leer = (a: () => Storage, k: string) => { try { return a().getItem(k); } catch { return null; } };
const poner = (a: () => Storage, k: string, v: string | null) => { try { if (v === null) a().removeItem(k); else a().setItem(k, v); } catch { /* sin almacenamiento */ } };
const pestana = () => sessionStorage, aparato = () => localStorage;

let forma = limpiarForma(leer(pestana, CLAVE));
const oyentes = new Set<() => void>();
/** null: todavía no se elige en esta visita. */
export const leerForma = () => forma;
export function ponerForma(f: Forma | null) {
  forma = f; poner(pestana, CLAVE, f); if (f) poner(aparato, ULTIMA, f);
  oyentes.forEach(o => o());
}
export const useForma = () => useSyncExternalStore(o => { oyentes.add(o); return () => { oyentes.delete(o); }; }, () => forma, () => null);
/** La de la vez pasada: sale marcada, pero siempre se pregunta. */
export const formaPasada = () => limpiarForma(leer(aparato, ULTIMA));

/** ¿Toca preguntar? En el celular, en el inicio: quien llega por un QR ya viene a algo. En la computadora, antes que nada
 *  (Elías, 26 dic 2026), menos si ya es la pantalla de una sala o se abrió con la liga que solo proyecta (`tele`). */
export const preguntaForma = (o: { ruta: Ruta; forma: Forma | null; grande: boolean; pase?: boolean; tele?: boolean }) =>
  !o.forma && (o.grande ? !o.pase && !o.tele && o.ruta !== "tele" && o.ruta !== "modo" && !LIBRES.has(o.ruta) : o.ruta === "inicio");

// Tocar «Pantalla» en una computadora que ya tiene la cuenta busca (o abre) su sala para que el celular se conecte sin escanear.
// Vale una vez por toque: al volver de una sala cerrada solo sale el código.
let tocoPantalla = false;
export const pedirPantalla = () => { tocoPantalla = true; };
export const pidioPantalla = () => tocoPantalla;
export const gastarPantalla = () => { tocoPantalla = false; };

// El juego que se eligió en «Juego rápido» para verlo en una pantalla que aún no se conecta: el mando lo pide al conectarse.
export const guardarEspera = (p: Pedido | null) => poner(pestana, ESPERA, p && textoPedido(p));
export function tomarEspera(): Pedido | null { const p = leerPedido(leer(pestana, ESPERA)); poner(pestana, ESPERA, null); return p; }
