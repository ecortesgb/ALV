// Primera pantalla de ALV: caen ladrillos que arman el logo, barra de bloques con el avance real y los derechos
// (propuesta aprobada por Elías, 24 dic 2026). Va encima de la portada mientras esta se prepara.
import { useEffect, useRef } from "react";
import { movimientoReducido } from "../../app/preferencias";
import { CREDITOS, MARCAS_CORTO } from "../../content/terminos";
import { BotonMando } from "../azotea/Mando";
import { ARMADO } from "./ladrillos";
import { crearLetrero } from "./letrero";
import "./inicio.css";

const BLOQUES = 14;

function Letrero() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = lienzo.current, g = c?.getContext("2d");
    if (!c || !g) return;
    const quieto = movimientoReducido(), t0 = performance.now();
    let cuadro = 0, letrero: ReturnType<typeof crearLetrero> | null = null;
    const pintar = () => {
      const t = quieto ? ARMADO : (performance.now() - t0) / 1000, dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
      if (!letrero || c.width !== w || c.height !== h) { c.width = w; c.height = h; letrero = crearLetrero(g, w, h); }
      letrero.pintar(t);
      if (!quieto && t < letrero.dura) cuadro = requestAnimationFrame(pintar);
    };
    pintar();
    const medir = () => { cancelAnimationFrame(cuadro); pintar(); };
    addEventListener("resize", medir);
    return () => { cancelAnimationFrame(cuadro); removeEventListener("resize", medir); };
  }, []);
  return <canvas ref={lienzo} className="ini-letrero" role="img" aria-label="ALV" />;
}

/** `avance` de 0 a 1 (sin él, los bloques corren sin decir cuánto falta). `onSaltar`: ya se puede pasar a la portada. */
export function PantallaCarga({ avance, texto, sale = false, onSaltar }: { avance?: number; texto: string; sale?: boolean; onSaltar?: () => void }) {
  const llenos = avance === undefined ? 0 : Math.round(avance * BLOQUES);
  return (
    <div className={"ini-carga" + (sale ? " sale" : "")} aria-hidden={sale || undefined}>
      <Letrero />
      <div className="ini-centro">
        <div className={"ini-bloques" + (avance === undefined ? " corre" : "")} role="progressbar" aria-label="Cargando" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={avance === undefined ? undefined : Math.round(avance * 100)}>
          {Array.from({ length: BLOQUES }, (_, i) => <i key={i} className={i < llenos ? "si" : ""} style={{ animationDelay: `${i * 0.07}s` }} />)}
        </div>
        <p className="ini-estado" role="status">{texto}</p>
        <div className="ini-saltar">{onSaltar && !sale && <BotonMando b="x" onClick={onSaltar}>Saltar</BotonMando>}</div>
      </div>
      <footer className="ini-legal"><b>{CREDITOS.derechos}</b><span>{MARCAS_CORTO}</span></footer>
    </div>
  );
}
