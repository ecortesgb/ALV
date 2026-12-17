// Sonidos de la partida: cuenta atrás del reloj (últimos 5 s) y aviso de «te toca». Decisiones puras para poder probarlas.
import { useEffect, useRef } from "react";
import { sonar } from "./sonido";

/** Segundos restantes → sonido: tic de 5 a 1, «tiempo» al llegar a 0; nada si el reloj no bajó (o se reinició). */
export function sonidoDeReloj(quedan: number, previo: number): "tic" | "tiempo" | null {
  if (quedan >= previo) return null;
  if (quedan === 0) return "tiempo";
  return quedan <= 5 ? "tic" : null;
}

/** ¿El turno acaba de pasar a `yo`? */
export const suenaMiTurno = (previo: string | undefined, ahora: string | undefined, yo: string) => !!yo && ahora === yo && previo !== yo;

/** Suena la cuenta atrás mientras `activo` y el reloj corre (`quedan` en segundos enteros; `null` = sin reloj). */
export function useCuentaAtras(quedan: number | null, activo: boolean) {
  const previo = useRef<number | null>(null);
  useEffect(() => {
    const antes = previo.current;
    previo.current = quedan;
    if (!activo || quedan === null || antes === null) return;
    const s = sonidoDeReloj(quedan, antes);
    if (s) sonar(s);
  }, [quedan, activo]);
}

/** «Te toca»: un sonido al pasar el turno a `yo`. */
export function useAvisoDeTurno(turnoDe: string | undefined, yo: string, activo: boolean) {
  const previo = useRef<string | undefined>(undefined);
  useEffect(() => {
    const antes = previo.current;
    previo.current = turnoDe;
    if (activo && suenaMiTurno(antes, turnoDe, yo)) sonar("paso");
  }, [turnoDe, yo, activo]);
}
