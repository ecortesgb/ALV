// El latido de la sala: cada celular dice «aquí estoy» por un canal que no se guarda (servicios/difusion.ts).
// `useLatido` lo usan las pantallas del anfitrión fuera de la sala (elegir modo, configurar, Party): así los demás saben
// que sigue armando la partida. `useAnfitrionAusente`, el invitado en el lobby: nadie se queda esperando a quien no está.
import { useEffect, useState } from "react";
import { latidosEnSala } from "../servicios/difusion";

/** Lo que se espera a oír al anfitrión antes de decir que no está (su celular late cada 3 s; se da por callado a los 8). */
export const GRACIA_ANFITRION_MS = 12_000;

export function useLatido(salaId: string | undefined, yo: string) {
  useEffect(() => {
    if (!salaId || !yo) return;
    return latidosEnSala(salaId, yo, true, () => { /* solo late */ });
  }, [salaId, yo]);
}

export function useAnfitrionAusente(activo: boolean, seOye: boolean, salaId: string | undefined): boolean {
  const [ausente, setAusente] = useState(false);
  useEffect(() => {
    setAusente(false);
    if (!activo || seOye) return;
    const t = setTimeout(() => setAusente(true), GRACIA_ANFITRION_MS);
    return () => clearTimeout(t);
  }, [activo, seOye, salaId]);
  return ausente && activo && !seOye;
}
