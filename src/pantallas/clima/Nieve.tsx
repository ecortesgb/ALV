// Nieve que cae sobre los menús, del 1 dic al 6 ene (app/temporada.ts). Es solo clima: no recibe toques, se detiene con la pestaña oculta y no se mueve si el aparato pide menos movimiento.
import { useEffect, useRef } from "react";
import { movimientoReducido } from "../../app/preferencias";
import { useNieve } from "../../app/temporada";
import "./nieve.css";

interface Copo { x: number; y: number; r: number; v: number; fase: number; a: number }

function Nieve() {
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

/** Nieve encima del menú, solo en temporada. */
export function NieveTemporada() {
  return useNieve() ? <Nieve /> : null;
}
