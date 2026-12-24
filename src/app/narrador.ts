// Don ALVur, el narrador de los minijuegos (Elías, 24 dic 2026): familiar, pícaro o apagado. Se guarda en este aparato,
// porque sale en la pantalla que muestra el juego.
import { useSyncExternalStore } from "react";

export type TonoNarrador = "familiar" | "picaro" | "apagado";
const CLAVE = "alv-narrador", TONOS: TonoNarrador[] = ["familiar", "picaro", "apagado"];
const oyentes = new Set<() => void>();

export function leerNarrador(): TonoNarrador {
  try { const v = localStorage.getItem(CLAVE) as TonoNarrador; return TONOS.includes(v) ? v : "familiar"; } catch { return "familiar"; }
}
export function guardarNarrador(t: TonoNarrador): void {
  try { localStorage.setItem(CLAVE, t); } catch { /* sin almacenamiento: queda el de siempre */ }
  oyentes.forEach(f => f());
}
const suscribir = (f: () => void) => {
  oyentes.add(f);
  const otra = (e: StorageEvent) => { if (e.key === CLAVE) f(); };
  window.addEventListener("storage", otra);
  return () => { oyentes.delete(f); window.removeEventListener("storage", otra); };
};
export const useNarrador = () => useSyncExternalStore(suscribir, leerNarrador, () => "familiar" as TonoNarrador);
