// Temporada navideña (Elías, 22 dic 2026): del 1 de diciembre al 6 de enero la app trae nieve y guirnalda, y el
// configurador enseña la categoría «Navidad en familia». Se puede apagar en Configuración; se guarda en este aparato.
import { useSyncExternalStore } from "react";

export type PreferenciaTemporada = "auto" | "apagada";
const CLAVE = "alv-temporada";
const oyentes = new Set<() => void>();

export function leerTemporada(): PreferenciaTemporada {
  try { return localStorage.getItem(CLAVE) === "apagada" ? "apagada" : "auto"; } catch { return "auto"; }
}

export function guardarTemporada(p: PreferenciaTemporada): void {
  try { localStorage.setItem(CLAVE, p); } catch { /* sin espacio: queda para esta vez */ }
  oyentes.forEach(f => f());
}

/** ¿Es temporada navideña? Por la fecha de este aparato: del 1 dic al 6 ene inclusive. */
export function enTemporadaNavidad(fecha: Date = new Date(), pref: PreferenciaTemporada = leerTemporada()): boolean {
  if (pref === "apagada") return false;
  const m = fecha.getMonth(), d = fecha.getDate();
  return m === 11 || (m === 0 && d <= 6);
}

const suscribir = (f: () => void) => {
  oyentes.add(f);
  const otra = (e: StorageEvent) => { if (e.key === CLAVE) f(); };
  window.addEventListener("storage", otra);
  return () => { oyentes.delete(f); window.removeEventListener("storage", otra); };
};

/** La preferencia, al día si cambia en este aparato (también en otra pestaña). */
export const usePreferenciaTemporada = () => useSyncExternalStore(suscribir, leerTemporada, () => "auto" as PreferenciaTemporada);
/** ¿Se ve la Navidad aquí ahora? */
export const useNavidad = () => enTemporadaNavidad(new Date(), usePreferenciaTemporada());
