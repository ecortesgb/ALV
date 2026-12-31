// Una versión del personaje como carta del abanico: se pasa de lado como las de un sobre, se voltea con un toque y se elige
// dejándola apretada (menús, 30 dic 2026).
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { vibrar } from "../app/preferencias";
import { sonar } from "../app/sonido";
import { SOSTENER_MS } from "../pantallas/azotea/sostener";

export function CartaVersion({ frente, dorso, alFrente, volteada, puedeElegir, etiqueta, clase = "", estilo, ir, alVer, alPasar, alVoltear, alElegir }: {
  frente: ReactNode; dorso: ReactNode; alFrente: boolean; volteada: boolean; puedeElegir: boolean; etiqueta: string; clase?: string; estilo: CSSProperties; ir?: string;
  alVer: () => void; alPasar: (d: number) => void; alVoltear: () => void; alElegir: () => void;
}) {
  const [va, setVa] = useState(false), reloj = useRef(0), inicio = useRef<number | null>(null), movida = useRef(false), hecho = useRef(false);
  const parar = () => { clearTimeout(reloj.current); reloj.current = 0; setVa(false); };
  useEffect(() => () => clearTimeout(reloj.current), []);
  useEffect(() => { if (!alFrente) parar(); }, [alFrente]);
  const arrastre = (e: HTMLElement, dx: number) => e.style.setProperty("--jala", `${dx}px`);

  const baja = (e: PointerEvent<HTMLButtonElement>) => {
    if (!alFrente || e.button > 0 || reloj.current) return;
    if (e.pointerId >= 0) try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
    inicio.current = e.pointerId >= 0 ? e.clientX : null; movida.current = hecho.current = false;
    if (!puedeElegir) return;
    setVa(true);
    reloj.current = window.setTimeout(() => { parar(); hecho.current = true; vibrar(40); alElegir(); }, SOSTENER_MS);
  };
  const mueve = (e: PointerEvent<HTMLButtonElement>) => {
    if (inicio.current == null) return;
    const dx = e.clientX - inicio.current;
    if (Math.abs(dx) > 10) { movida.current = true; parar(); }
    if (movida.current) arrastre(e.currentTarget, dx);
  };
  const sube = (e: PointerEvent<HTMLButtonElement>) => {
    const x = inicio.current; inicio.current = null; parar(); arrastre(e.currentTarget, 0);
    if (x == null || hecho.current || e.type === "pointercancel") return;
    const dx = e.clientX - x;
    // El navegador manda además un clic a esta misma carta, que ya no está al frente: sin esto se regresaba sola.
    if (movida.current) window.setTimeout(() => { movida.current = false; });
    if (Math.abs(dx) > 40) alPasar(dx < 0 ? 1 : -1);
    else if (!movida.current) { sonar("voltear"); alVoltear(); }
  };
  const tecla = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "f" && alFrente) { sonar("voltear"); alVoltear(); } };

  return (
    <button type="button" className={"sp-version " + clase + (volteada ? " volteada" : "")} aria-pressed={alFrente} aria-label={etiqueta} style={estilo} data-ir={ir}
      data-sostener={alFrente && puedeElegir ? "" : undefined} data-llenando={va ? "" : undefined} onKeyDown={tecla}
      onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube} onContextMenu={e => e.preventDefault()}
      // Sin puntero (cruceta o lector de pantalla): la de atrás pasa al frente; la del frente se elige.
      onClick={e => { if (movida.current) return; if (!alFrente) alVer(); else if (e.detail === 0 && puedeElegir) alElegir(); }}>
      <span className="sp-giro"><span className="sp-cara">{frente}</span><span className="sp-dorso" aria-hidden={!volteada}>{dorso}</span></span>
    </button>
  );
}
