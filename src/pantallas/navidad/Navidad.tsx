// Temporada navideña (Elías, 22 dic 2026): nieve que cae y una guirnalda de focos arriba, del 1 dic al 6 ene. Es solo
// adorno: no recibe toques, se detiene con la pestaña oculta y no se mueve si el aparato pide menos movimiento.
import { useEffect, useRef } from "react";
import { movimientoReducido } from "../../app/preferencias";
import { useNavidad } from "../../app/temporada";
import "./navidad.css";

interface Copo { x: number; y: number; r: number; v: number; fase: number; a: number }

export function Nieve() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = lienzo.current, ctx = c?.getContext("2d");
    if (!c || !ctx || movimientoReducido()) return;
    let w = 0, h = 0, copos: Copo[] = [], cuadro = 0, antes = performance.now();
    const nuevo = (arriba: boolean): Copo => ({ x: Math.random() * w, y: arriba ? -10 : Math.random() * h, r: 1.2 + Math.random() * 2.6, v: 18 + Math.random() * 34, fase: Math.random() * 6.28, a: .45 + Math.random() * .45 });
    const medir = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth; h = c.clientHeight; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 768 ? 40 : 90;
      copos = Array.from({ length: n }, () => nuevo(false));
    };
    const pintar = (t: number) => {
      const dt = Math.min(0.05, (t - antes) / 1000); antes = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff"; // cambiar el tamaño del lienzo borra el color
      for (const k of copos) {
        k.y += k.v * dt; k.fase += dt * .9; k.x += Math.sin(k.fase) * 12 * dt;
        if (k.y > h + 6) Object.assign(k, nuevo(true));
        ctx.globalAlpha = k.a; ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, 6.2832); ctx.fill();
      }
      cuadro = requestAnimationFrame(pintar);
    };
    medir();
    const arrancar = () => { cancelAnimationFrame(cuadro); if (!document.hidden) { antes = performance.now(); cuadro = requestAnimationFrame(pintar); } };
    arrancar();
    window.addEventListener("resize", medir);
    document.addEventListener("visibilitychange", arrancar);
    return () => { cancelAnimationFrame(cuadro); window.removeEventListener("resize", medir); document.removeEventListener("visibilitychange", arrancar); };
  }, []);
  return <canvas ref={lienzo} className="nv-nieve" aria-hidden="true" />;
}

const FOCOS = ["#ff3b3b", "#ffd23b", "#3bd16f", "#3ba7ff", "#ff7ad9"];

/** Guirnalda de focos de colores colgando arriba. */
export function Guirnalda() {
  const n = 22;
  return (
    <svg className="nv-guirnalda" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 8 Q 50 34 100 8 T 200 8 T 300 8 T 400 8 T 500 8 T 600 8 T 700 8 T 800 8 T 900 8 T 1000 8" fill="none" stroke="#1d3b22" strokeWidth="3" />
      {Array.from({ length: n }, (_, i) => {
        const x = (i + .5) * (1000 / n), y = 8 + 18 * Math.abs(Math.sin(((x % 100) / 100) * Math.PI));
        return <g key={i} className="nv-foco" style={{ animationDelay: `${(i % 5) * .4}s` }}>
          <rect x={x - 3} y={y - 2} width="6" height="5" rx="1" fill="#3b3b3b" />
          <ellipse cx={x} cy={y + 9} rx="5.5" ry="8" fill={FOCOS[i % FOCOS.length]} />
        </g>;
      })}
    </svg>
  );
}

/** Nieve y guirnalda, solo en temporada (o nada). */
export function TemporadaNavidad({ guirnalda = true }: { guirnalda?: boolean }) {
  const si = useNavidad();
  if (!si) return null;
  return <>{guirnalda && <Guirnalda />}<Nieve /></>;
}
