// Primera pantalla de ALV: caen ladrillos que arman el logo, barra de bloques con el avance real y los derechos
// (propuesta aprobada por Elías, 24 dic 2026). Va encima de la portada mientras esta se prepara.
import { useEffect, useRef } from "react";
import { movimientoReducido } from "../../app/preferencias";
import { CREDITOS, MARCAS_CORTO } from "../../content/terminos";
import { BotonMando } from "../azotea/Mando";
import { ARMADO, CAIDA, caida, COLUMNAS, FILAS, ladrillos } from "./ladrillos";
import "./inicio.css";

const BLOQUES = 14;

function Letrero() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = lienzo.current, g = c?.getContext("2d");
    if (!c || !g) return;
    const lista = ladrillos(), quieto = movimientoReducido(), t0 = performance.now();
    let cuadro = 0;
    const pintar = () => {
      const t = quieto ? ARMADO : (performance.now() - t0) / 1000, dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      g.clearRect(0, 0, w, h);
      // El letrero va centrado; el resto del lienzo es aire para que los ladrillos caigan desde arriba.
      const u = Math.min(w / (COLUMNAS + 1), h / (FILAS + 1.4)), alto = u * 0.98, x0 = (w - COLUMNAS * u) / 2 - u / 2, y0 = (h - FILAS * alto) / 2 + u * 0.25;
      for (const l of lista) {
        if (t < l.cae) continue;
        const x = x0 + l.x * u, y = y0 + l.y * alto - (1 - caida(t, l.cae)) * (y0 + (l.y + 2) * alto), ancho = l.ancho * u;
        // Canto azul como el del logo, tacos, cara y brillo.
        g.fillStyle = "#1f3f96"; g.fillRect(x + u * 0.16, y + u * 0.18, ancho, alto);
        g.fillStyle = l.color;
        for (let i = 0; i < l.ancho; i++) g.fillRect(x + (i + 0.22) * u, y - u * 0.17, u * 0.56, u * 0.2);
        g.fillRect(x, y, ancho, alto);
        g.fillStyle = "rgba(255,255,255,.42)"; g.fillRect(x, y, ancho, u * 0.1);
        g.fillStyle = "rgba(120,60,0,.34)"; g.fillRect(x, y + alto - u * 0.12, ancho, u * 0.12); g.fillRect(x + ancho - u * 0.07, y, u * 0.07, alto);
      }
      // Barrido de luz cuando ya quedó armado.
      const k = (t - ARMADO) / 0.55;
      if (k > 0 && k < 1) {
        const x = -w * 0.2 + k * w * 1.4, d = g.createLinearGradient(x - w * 0.09, 0, x + w * 0.09, h * 0.25);
        d.addColorStop(0, "rgba(255,255,255,0)"); d.addColorStop(0.5, "rgba(255,255,255,.75)"); d.addColorStop(1, "rgba(255,255,255,0)");
        g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = d; g.fillRect(0, 0, w, h); g.restore();
      }
      if (t < ARMADO + CAIDA + 0.6) cuadro = requestAnimationFrame(pintar);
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
