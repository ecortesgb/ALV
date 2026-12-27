// La palanca derecha gira un sobre o una carta (Elías, 27 dic 2026). Al soltarla se acomoda en la cara más cercana.
// El elemento usa --palanca dentro de su rotateY.
import { useEffect, useRef, type RefObject } from "react";
import { alPedirGiro } from "./giro";

/** Cuántos pasos enteros hay más cerca de esos grados. */
export const pasosDe = (grados: number, paso = 180) => Math.round(grados / paso) || 0;
export function useGiroLibre(ref: RefObject<HTMLElement>, asentar: (pasos: number) => void, activo = true, paso = 180) {
  const fin = useRef(asentar); fin.current = asentar;
  useEffect(() => {
    if (!activo) return;
    let grados = 0, reloj = 0;
    const quieto = () => {
      const e = ref.current; e?.removeAttribute("data-arrastre"); e?.style.removeProperty("--palanca");
      const n = pasosDe(grados, paso); grados = 0; if (n) fin.current(n);
    };
    const fuera = alPedirGiro((jugador, cuanto) => {
      const e = ref.current; if (jugador !== null || !e) return false;
      grados += cuanto * 180 / Math.PI; e.setAttribute("data-arrastre", ""); e.style.setProperty("--palanca", grados.toFixed(1) + "deg");
      clearTimeout(reloj); reloj = window.setTimeout(quieto, 450);
      return true;
    });
    return () => { fuera(); clearTimeout(reloj); if (grados) { grados = 0; quieto(); } };
  }, [ref, activo, paso]);
}
