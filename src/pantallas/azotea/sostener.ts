// Confirmar dejando apretado (Elías, 27 dic 2026: «un botón directo para comprar dejando presionado mientras se llena en
// cuadrito para confirmar»). Sirve igual con el dedo, el control, el celular y el teclado: app/mando.ts manda los dos últimos.
import { useEffect, useRef, useState } from "react";
import { vibrar } from "../../app/preferencias";
import { sonar } from "../../app/sonido";
import "./mando.css";

export const SOSTENER_MS = 900;
/** Propiedades para el botón. `alClic`: quien no puede sostener (lector de pantalla) contesta una pregunta normal. `puede`: si no, avisa él y no empieza. */
export function useSostener(alCompletar: () => void, alClic: () => void, puede: () => boolean = () => true) {
  const [va, setVa] = useState(false), reloj = useRef(0), hecho = useRef(alCompletar);
  hecho.current = alCompletar;
  const parar = () => { clearTimeout(reloj.current); reloj.current = 0; setVa(false); };
  const quita = useRef(0), letrero = useRef<HTMLElement | null>(null);
  const limpiar = () => { clearTimeout(quita.current); letrero.current?.remove(); letrero.current = null; };
  useEffect(() => () => { clearTimeout(reloj.current); limpiar(); }, []);
  // Soltó antes: el llenado baja suave y el propio botón lo dice un momento (así no parece roto).
  const soltar = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!reloj.current) return; parar(); limpiar();
    const l = document.createElement("span"); l.className = "mn-corto"; l.setAttribute("role", "status"); l.textContent = "Mantén presionado";
    e.currentTarget.append(l); letrero.current = l; quita.current = window.setTimeout(limpiar, 1400);
  };
  return {
    "data-sostener": "", "data-llenando": va ? "" : undefined,
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (reloj.current || e.button > 0 || e.currentTarget.disabled || !puede()) return;
      if (e.pointerId >= 0) try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
      limpiar(); sonar("tic"); setVa(true);
      reloj.current = window.setTimeout(() => { parar(); vibrar(40); hecho.current(); }, SOSTENER_MS);
    },
    onPointerUp: soltar, onPointerCancel: soltar,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: (e: React.MouseEvent) => { if (e.detail === 0) alClic(); },
  };
}
