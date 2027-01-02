// La sala de trofeos y la galería traen su propia escena y tapan la pared por completo: mientras están, la pared no dibuja.
import { useEffect, useSyncExternalStore } from "react";

let cuantas = 0;
const oyentes = new Set<() => void>();
const suma = (n: number) => { cuantas += n; oyentes.forEach(f => f()); };
const oir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

/** Duerme la pared mientras `si` (la escena de encima ya está lista). */
export const useTaparPared = (si: boolean) => useEffect(() => { if (!si) return; suma(1); return () => suma(-1); }, [si]);
export const useParedTapada = () => useSyncExternalStore(oir, () => cuantas > 0, () => false);
