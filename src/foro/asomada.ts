// La sección asomada del menú: cuál se ve en el inicio sin haber entrado. Vive fuera de la dirección a propósito:
// pasar de una a otra no acumula entradas en el historial, y al salir de una sección el inicio sabe cuál mostrar.
import { useSyncExternalStore } from "react";
import type { SeccionForo } from "./dibujos";

let actual: SeccionForo = "jugar";
const oyentes = new Set<() => void>();

export const asomada = () => actual;
export function asomar(s: SeccionForo) {
  if (s === actual) return;
  actual = s;
  oyentes.forEach((f) => f());
}
const oir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useAsomada = () => useSyncExternalStore(oir, asomada, asomada);
