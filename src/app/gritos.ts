// Toca los quejidos y gritos de quien recibe un golpe o se cae. Siguen el volumen de efectos.
import { GRITOS, vozDeGrito, type Grito } from "../content/gritos";
import { preferencias } from "./preferencias";
import { rutaAudio } from "./vozNarrador";

const bajados = new Map<string, HTMLAudioElement>(), ultimo = new Map<string, number>();
let sonando = 0;
function audio(k: string): HTMLAudioElement {
  let a = bajados.get(k);
  if (!a) { a = new Audio(rutaAudio(`gritos/${k}`)); a.preload = "auto"; a.addEventListener("ended", () => { sonando = Math.max(0, sonando - 1); }); bajados.set(k, a); }
  return a;
}
/** Bájalos antes de empezar, para que el primer golpe ya suene. */
export function prepararGritos(): void {
  if (typeof Audio === "undefined" || !preferencias().efectos) return;
  for (const v of ["m", "h"]) for (const [g, n] of Object.entries(GRITOS)) for (let i = 1; i <= n; i++) audio(`${v}-${g}-${i}`);
}
/** `quien`: su id en la partida; no se queja dos veces en menos de 0.7 s. Con tres gritos a la vez ya no se entiende nada. */
export function gritar(quien: string, personaje: string, cual: Grito, alto?: number): void {
  const p = preferencias(), t = Date.now();
  if (typeof Audio === "undefined" || !p.efectos || p.volumenEfectos <= 0 || sonando >= 3 || t - (ultimo.get(quien) ?? 0) < 700) return;
  ultimo.set(quien, t);
  const { voz, tono } = vozDeGrito(personaje, alto), a = audio(`${voz}-${cual}-${1 + Math.floor(Math.random() * GRITOS[cual])}`);
  if (!a.paused) return;
  a.currentTime = 0; a.volume = Math.min(1, p.volumenEfectos / 110); a.preservesPitch = false; a.playbackRate = tono * (0.96 + Math.random() * 0.08);
  sonando++; void a.play().catch(() => { sonando = Math.max(0, sonando - 1); });
}
