// Movimiento del álbum: lo que pasa de una página a la siguiente (de dónde despegó la carta, qué universo se tocó, hacia qué sección se
// salta) y la inclinación de las cartas con el cursor. Solo transform y opacity.
import type { PointerEvent } from "react";
import { movimientoReducido } from "../app/preferencias";

interface Pasos {
  /** La carta que se tocó en su bolsa: la ficha la hace crecer desde ahí. */ carta: { rect: DOMRect };
  /** El universo que se tocó: su imagen crece hasta ser el fondo de la página. */ universo: { rect: DOMRect; src: string };
  /** Hojas en bloque hacia otra sección (o una sola, hacia la saga de al lado). */ salto: { d: 1 | -1; hojas: number; color: string };
  /** La carta recién ganada que cae en su bolsa. */ llega: { clave: string };
}
const VIVE: Record<keyof Pasos, number> = { carta: 900, universo: 900, salto: 900, llega: 4000 };
const pasos: { [K in keyof Pasos]?: Pasos[K] & { t: number } } = {};
/** Se anota al tocar y lo lee la página que sigue; caduca solo, así regresar después no lo repite. */
export function anotar<K extends keyof Pasos>(k: K, dato: Pasos[K]): void { if (!movimientoReducido() || k === "llega") (pasos as Record<K, unknown>)[k] = { ...dato, t: performance.now() }; }
export function reciente<K extends keyof Pasos>(k: K): Pasos[K] | null { const p = pasos[k]; return p && performance.now() - p.t < VIVE[k] ? p : null; }

/** Lleva un elemento desde donde estaba `rect` hasta su lugar. Devuelve la animación, o null si no hay de dónde. */
export function desde(e: HTMLElement, rect: DOMRect, opciones: { dura: number; cubrir?: boolean; gira?: number }): Animation | null {
  const b = e.getBoundingClientRect(); if (!b.width || !rect.width || typeof e.animate !== "function") return null;
  const z = b.width / (e.offsetWidth || b.width), s = opciones.cubrir ? Math.max(rect.width / b.width, rect.height / b.height) : rect.width / b.width;
  const x = (rect.left + rect.width / 2 - b.left - b.width / 2) / z, y = (rect.top + rect.height / 2 - b.top - b.height / 2) / z, g = opciones.gira ?? 0;
  return e.animate([{ transform: `translate(${x}px, ${y}px) scale(${s}) rotateY(${g}deg)` }, { transform: "translate(0, 0) scale(1) rotateY(0deg)" }], { duration: opciones.dura, easing: "cubic-bezier(.22, .9, .28, 1)", fill: "backwards" });
}

const tope = (v: number) => Math.max(-1, Math.min(1, v)).toFixed(2);
/** Va en la caja quieta; lo de adentro se inclina con --ix y --iy (-1 a 1). Solo con cursor: en el celular no se usa ningún sensor. */
export const inclina = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse" || movimientoReducido()) return;
    const c = e.currentTarget, b = c.getBoundingClientRect();
    c.style.setProperty("--ix", tope((e.clientX - b.left) / b.width * 2 - 1)); c.style.setProperty("--iy", tope((e.clientY - b.top) / b.height * 2 - 1));
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) { e.currentTarget.style.removeProperty("--ix"); e.currentTarget.style.removeProperty("--iy"); },
};

export const estaCompleto = (mias: number, total: number) => total > 0 && mias >= total;
/** Los sellos que ya se vieron caer; lo guardado en el aparato no es confiable. */
export function sellosVistos(crudo: string | null): string[] { try { const l: unknown = JSON.parse(crudo ?? "[]"); return Array.isArray(l) ? l.filter((x): x is string => typeof x === "string").slice(-200) : []; } catch { return []; } }

/** Qué hoja gira y hacia dónde. En pliego de dos, cada hoja tiene dos caras: una sale y la otra entra por el lomo. */
export type Papel = "quieta" | "sale" | "entra";
export function paginasDelGiro(de: number, a: number, dos: boolean): { n: number; papel: Papel; vieja: boolean }[] {
  const d = a > de ? 1 : -1;
  if (!dos) return d > 0 ? [{ n: a, papel: "quieta", vieja: false }, { n: de, papel: "sale", vieja: true }] : [{ n: de, papel: "quieta", vieja: true }, { n: a, papel: "entra", vieja: false }];
  const [A, B, C, D] = [de * 2, de * 2 + 1, a * 2, a * 2 + 1];
  return d > 0 ? [{ n: A, papel: "quieta", vieja: true }, { n: D, papel: "quieta", vieja: false }, { n: B, papel: "sale", vieja: true }, { n: C, papel: "entra", vieja: false }]
    : [{ n: C, papel: "quieta", vieja: false }, { n: B, papel: "quieta", vieja: true }, { n: A, papel: "sale", vieja: true }, { n: D, papel: "entra", vieja: false }];
}
/** En qué hoja está una carta. `antes`: páginas que van primero (la portada de la sección). La -1 es la portada. */
export const hojaDe = (carta: number, porPagina: number, antes: number, dos: boolean) => Math.floor((carta < 0 ? 0 : Math.floor(carta / Math.max(1, porPagina)) + antes) / (dos ? 2 : 1));
/** La primera carta de una hoja (-1 si la hoja empieza con la portada). */
export const primeraDe = (hoja: number, porPagina: number, antes: number, dos: boolean) => { const p = hoja * (dos ? 2 : 1) - antes; return p < 0 ? -1 : p * porPagina; };
