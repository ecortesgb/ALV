// La voz de Don ALVur: la del propio navegador (gratis, sin llaves y capaz de decir los nombres). Apagada de fábrica, porque
// las voces «en línea» de Edge y Chrome mandan el texto, con los nombres de los jugadores, a Microsoft o Google.
// La mejor es la mexicana de Edge («Jorge»). Si el aparato no tiene voz en español, queda el globo.
import { useSyncExternalStore } from "react";
import { duraVoz, elegirVoz } from "../content/narrador";
import { preferencias } from "./preferencias";

const CLAVE = "alv-narrador-voz";
const oyentes = new Set<() => void>();
const sintesis = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

export function leerVozNarrador(): boolean { try { return localStorage.getItem(CLAVE) === "si"; } catch { return false; } }
export function guardarVozNarrador(si: boolean): void {
  try { localStorage.setItem(CLAVE, si ? "si" : "no"); } catch { /* sin almacenamiento */ }
  if (!si) callarVoz();
  oyentes.forEach(f => f());
}
const vozDelAparato = () => { const s = sintesis(); return s ? elegirVoz(s.getVoices()) : null; };
// El navegador entrega sus voces un poco después de cargar.
sintesis()?.addEventListener?.("voiceschanged", () => oyentes.forEach(f => f()));
vozDelAparato();

const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useVozNarrador = () => useSyncExternalStore(suscribir, leerVozNarrador, () => false);
/** Nombre de la voz que se usaría aquí, o "" si no hay ninguna en español. */
export const useNombreVoz = () => useSyncExternalStore(suscribir, () => vozDelAparato()?.name ?? "", () => "");

export function callarVoz(): void { sintesis()?.cancel(); }
/** Lo dice, si está encendida y cabe en `ms`. */
export function decirVoz(texto: string, ms = Infinity): void {
  const s = sintesis(), pref = preferencias();
  if (!s || !leerVozNarrador() || !pref.efectos || pref.volumenEfectos <= 0 || duraVoz(texto) > ms) return;
  const voz = vozDelAparato(); if (!voz) return;
  const u = new SpeechSynthesisUtterance(texto.replace(/[«»]/g, ""));
  u.voice = voz; u.lang = voz.lang; u.rate = voz.localService ? 1.15 : 1.3; u.pitch = 0.92; u.volume = Math.min(1, pref.volumenEfectos / 80);
  s.cancel(); s.speak(u);
}
