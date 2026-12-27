// Nieve en los menús (Elías, 27 dic 2026: «solo deja la nieve como clima»): cae sola del 1 de diciembre al 6 de enero.
// Se prende o se apaga en Configuración; se guarda en este aparato.
import { useSyncExternalStore } from "react";

/** «auto»: por fecha. «encendida»: nieve en cualquier fecha. «apagada»: nunca. */
export type PreferenciaTemporada = "auto" | "encendida" | "apagada";
const CLAVE = "alv-temporada";
const oyentes = new Set<() => void>();

export function leerTemporada(): PreferenciaTemporada {
  try { const v = localStorage.getItem(CLAVE); return v === "apagada" || v === "encendida" ? v : "auto"; } catch { return "auto"; }
}

export function guardarTemporada(p: PreferenciaTemporada): void {
  try { localStorage.setItem(CLAVE, p); } catch { /* sin espacio: queda para esta vez */ }
  oyentes.forEach(f => f());
}

/** ¿Cae nieve? Por la fecha de este aparato: del 1 dic al 6 ene inclusive. */
export function enTemporadaNieve(fecha: Date = new Date(), pref: PreferenciaTemporada = leerTemporada()): boolean {
  if (pref !== "auto") return pref === "encendida";
  const m = fecha.getMonth(), d = fecha.getDate();
  return m === 11 || (m === 0 && d <= 6);
}

const suscribir = (f: () => void) => {
  oyentes.add(f);
  const otra = (e: StorageEvent) => { if (e.key === CLAVE) f(); };
  window.addEventListener("storage", otra);
  return () => { oyentes.delete(f); window.removeEventListener("storage", otra); };
};

/** El interruptor «Nieve»: encendido en temporada vuelve a «auto», para que se quite solo cuando acabe. */
export const preferenciaModo = (si: boolean, fecha: Date = new Date()): PreferenciaTemporada => (!si ? "apagada" : enTemporadaNieve(fecha, "auto") ? "auto" : "encendida");

/** La preferencia, al día si cambia en este aparato (también en otra pestaña). */
export const usePreferenciaTemporada = () => useSyncExternalStore(suscribir, leerTemporada, () => "auto" as PreferenciaTemporada);
/** ¿Cae nieve aquí ahora? */
export const useNieve = () => enTemporadaNieve(new Date(), usePreferenciaTemporada());
