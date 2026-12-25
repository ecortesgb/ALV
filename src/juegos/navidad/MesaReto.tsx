// Dos personajes detrás de una mesa hacen el reto de vasos, globos o pelotas; ustedes lo repiten de verdad.
// Las cosas de la mesa se pintan en un lienzo encima de la escena 3D (content/escenasReto.ts dice dónde va cada una).
import { useEffect, useMemo, useRef, useState } from "react";
import { ESCENAS_RETO, MESA, type Pieza } from "../../content/escenasReto";
import { Elenco } from "../../pantallas/comun";
import { leerV3, trajeDe, useCatalogoV3 } from "../../personajes/integracion";
import type { Miembro } from "../../servicios/enlace";
import "./mesa.css";

const VUELTA_MS = 7000;
const COLORES = ["#e2364a", "#1fa35c", "#f4c430", "#2f7fd6", "#8e5bd8", "#5cc8f2", "#ff8a3c", "#f27bb5", "#e9edf7", "#ffcf3f"];
const color = (c = 0) => COLORES[((c % COLORES.length) + COLORES.length) % COLORES.length]!;
type C2 = CanvasRenderingContext2D;
const bola = (g: C2, x: number, y: number, r: number, c: string, ry = r) => {
  const d = g.createRadialGradient(x - r * 0.35, y - ry * 0.4, r * 0.1, x, y, Math.max(r, ry)); d.addColorStop(0, "#fff"); d.addColorStop(0.28, c); d.addColorStop(1, c);
  g.fillStyle = d; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill();
};
function pintar(g: C2, p: Pieza) {
  g.save(); g.lineJoin = g.lineCap = "round";
  switch (p.k) {
    case "vaso": {
      g.translate(p.x, p.y - 3.5); g.rotate(p.g ?? 0); const a = p.boca ? 3.1 : 2.3, b = p.boca ? 2.3 : 3.1, c = color(p.c);
      const d = g.createLinearGradient(-3, 0, 3, 0); d.addColorStop(0, c); d.addColorStop(0.3, "#ffffffb0"); d.addColorStop(0.42, c); d.addColorStop(1, "#0007");
      for (const f of [c, d]) { g.fillStyle = f; g.beginPath(); g.moveTo(-a, -3.5); g.lineTo(a, -3.5); g.lineTo(b, 3.5); g.lineTo(-b, 3.5); g.closePath(); g.fill(); }
      g.strokeStyle = "#0d0e1a88"; g.lineWidth = 0.35; g.stroke();
      g.fillStyle = p.boca ? "#0d0e1a66" : "#ffffff55"; g.beginPath(); g.ellipse(0, -3.5, a, 0.7, 0, 0, 7); g.fill(); break;
    }
    case "globo": g.translate(p.x, p.y); g.rotate(p.g ?? 0); g.fillStyle = "#ff9d27"; g.beginPath(); g.moveTo(0, p.r); g.lineTo(-1, p.r * 1.35 + 1); g.lineTo(1, p.r * 1.35 + 1); g.fill(); bola(g, 0, 0, p.r * 0.86, "#ff7a2f", p.r * 1.08); break;
    case "pelota": bola(g, p.x, p.y, 1.7, p.c === undefined ? "#ffb347" : color(p.c)); break;
    case "lata": { const d = g.createLinearGradient(p.x - 2, 0, p.x + 2, 0); d.addColorStop(0, "#7d8798"); d.addColorStop(0.4, "#f3f6fb"); d.addColorStop(1, "#5c6577"); g.fillStyle = d; g.fillRect(p.x - 2, p.y - 2.6, 4, 5.2); break; }
    case "rollo": bola(g, p.x, p.y, 4.4, "#eef1f7"); g.fillStyle = "#b98d5a"; g.beginPath(); g.arc(p.x, p.y, 1.5, 0, 7); g.fill(); g.fillStyle = "#6d4c28"; g.beginPath(); g.arc(p.x, p.y, 0.9, 0, 7); g.fill(); break;
    case "regalo": g.fillStyle = "#1fa35c"; g.fillRect(p.x - 2.2, p.y - 4.2, 4.4, 4.2); g.fillStyle = "#ffcf3f"; g.fillRect(p.x - 0.5, p.y - 4.2, 1, 4.2); g.beginPath(); g.ellipse(p.x - 1, p.y - 4.7, 1.1, 0.7, 0.5, 0, 7); g.ellipse(p.x + 1, p.y - 4.7, 1.1, 0.7, -0.5, 0, 7); g.fill(); break;
    case "mono": g.fillStyle = color(p.c); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 3, p.y - 2); g.lineTo(p.x - 3, p.y + 2); g.lineTo(p.x + 3, p.y - 2); g.lineTo(p.x + 3, p.y + 2); g.closePath(); g.fill(); bola(g, p.x, p.y, 1, color(p.c)); break;
    case "tazon": g.fillStyle = "#e9edf7"; g.beginPath(); g.arc(p.x, p.y - 6, 7, 0, Math.PI); g.fill(); g.fillStyle = "#9aa6bd"; g.beginPath(); g.ellipse(p.x, p.y - 6, 7, 1.2, 0, 0, 7); g.fill(); break;
    // La mano amarilla en forma de «C» de las figuras.
    case "mano": g.strokeStyle = "#0d0e1a"; g.lineWidth = 2.7; g.beginPath(); g.arc(p.x, p.y, 2.1, 0.6, 5.7); g.stroke(); g.strokeStyle = "#ffd02e"; g.lineWidth = 2; g.stroke(); break;
    case "caja": g.fillStyle = "#b8814a"; g.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); g.strokeStyle = "#7d5227"; g.lineWidth = 0.6; g.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); break;
    case "naipe": g.translate(p.x, p.y); g.rotate(p.g ?? 0); g.fillStyle = "#fff"; g.fillRect(-5.4, -0.45, 10.8, 0.9); g.fillStyle = "#e2364a"; g.fillRect(-5.4, -0.45, 1.4, 0.9); break;
    case "espatula": g.translate(p.x, p.y); g.rotate(p.g ?? 0); g.fillStyle = "#2b3148"; g.fillRect(-14, -0.5, 11, 1); g.fillStyle = "#c9d2e3"; g.fillRect(-3.4, -0.6, 7, 1.2); break;
    case "papel": g.strokeStyle = "#6fc3f2"; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x2, p.y2); g.stroke(); break;
    case "cuerda": g.strokeStyle = "#ffe14a"; g.lineWidth = 0.7; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x2, p.y2); g.stroke(); break;
    case "aire": g.strokeStyle = "#ffffffcc"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + 5, p.y); g.stroke(); break;
    case "zona": g.fillStyle = "#ffffff30"; g.fillRect(p.x - p.w / 2, MESA + 1, p.w, 9); g.fillStyle = "#fff"; g.font = "800 6px sans-serif"; g.textAlign = "center"; g.fillText(p.t, p.x, MESA + 8); break;
    case "texto": g.font = "italic 800 6px 'Barlow Condensed', sans-serif"; g.textAlign = "center"; g.strokeStyle = "#0d0e1a"; g.lineWidth = 1.6; g.strokeText(p.t, p.x, p.y); g.fillStyle = "#ffe14a"; g.fillText(p.t, p.x, p.y); break;
  }
  g.restore();
}
function cuadro(lienzo: HTMLCanvasElement, id: string, t: number) {
  const g = lienzo.getContext("2d"), an = lienzo.clientWidth, al = lienzo.clientHeight; if (!g || !an || !al) return;
  const d = Math.min(2, devicePixelRatio || 1); if (lienzo.width !== Math.round(an * d) || lienzo.height !== Math.round(al * d)) { lienzo.width = Math.round(an * d); lienzo.height = Math.round(al * d); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, lienzo.width, lienzo.height);
  // El dibujo de 100 × 56 va centrado; la mesa cruza todo el ancho.
  const e = Math.min(lienzo.width / 100, lienzo.height / 56), x0 = (lienzo.width / e - 100) / 2; g.scale(e, e); g.translate(x0, lienzo.height / e - 56);
  const m = g.createLinearGradient(0, MESA, 0, 56); m.addColorStop(0, "#c8223a"); m.addColorStop(1, "#7d1020"); g.fillStyle = m; g.fillRect(-x0, MESA - 0.5, 100 + x0 * 2, 14);
  g.fillStyle = "#f7f8fc"; g.fillRect(-x0, MESA - 1.2, 100 + x0 * 2, 1.7); for (let x = -x0; x < 100 + x0; x += 5) { g.beginPath(); g.moveTo(x, MESA + 0.4); g.lineTo(x + 5, MESA + 0.4); g.lineTo(x + 2.5, MESA + 3); g.fill(); }
  for (const p of ESCENAS_RETO[id]?.(t) ?? []) pintar(g, p);
}

/** Solo la mesa con el reto en movimiento (tarjetas y Fiesta en Vivo). */
export function LienzoReto({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { cuadro(c, id, 0.5); return; }
    // La ventana del propio lienzo: en la TV aparte, la de la app puede estar tapada y no dar cuadros.
    const w = c.ownerDocument.defaultView ?? window;
    let r = 0, t0 = -1; const paso = (a: number) => { if (t0 < 0) t0 = a; cuadro(c, id, ((a - t0) % VUELTA_MS) / VUELTA_MS); r = w.requestAnimationFrame(paso); };
    r = w.requestAnimationFrame(paso); return () => w.cancelAnimationFrame(r);
  }, [id]);
  return <canvas ref={ref} className="mr-lienzo" aria-hidden="true" />;
}

export type GenteReto = readonly Pick<Miembro, "id" | "figura">[];
const SUPLENTES = ["mujer-maravilla", "deadpool"];
export function MesaReto({ id, gente }: { id: string; gente: GenteReto }) {
  const cat = useCatalogoV3(), [n, setN] = useState(0), quienes = gente.map(g => g.id).join();
  useEffect(() => { setN(0); const r = setInterval(() => setN(x => x + 1), VUELTA_MS / 2); return () => clearInterval(r); }, [id]);
  const dos = useMemo(() => SUPLENTES.map((s, i) => { const m = gente[i]; return { id: `reto-${i}-${m?.id ?? "x"}`, figura: (m?.figura && leerV3(m.figura) ? m.figura : null) ?? ((cat && trajeDe(cat, s)) as Miembro["figura"]) ?? m?.figura }; }), [quienes, cat]); // eslint-disable-line react-hooks/exhaustive-deps
  // Media vuelta haciendo el reto y, al final, festeja quien ganó.
  const momentos = useMemo(() => [{ id: dos[n % 2 ? 1 : 0]!.id, cual: n % 2 ? ("victoria" as const) : ("punto" as const), n: n + 1 }], [n, dos]);
  return <div className="mr" aria-hidden="true"><div className="mr-gente"><Elenco gente={dos} momentos={momentos} alto="100%" /></div><LienzoReto id={id} /></div>;
}
