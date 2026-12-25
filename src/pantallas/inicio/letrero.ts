// Pinta el letrero de ladrillos con volumen: cara con brillo, tapa con tacos redondos, costado, sombra y chispas al encajar.
// Al frente amarillo y atrás azul, como el logo. La luz viene de arriba a la izquierda.
import { ALTO_FILA, ARMADO, CAIDA, caida, COLUMNAS, FILAS, ladrillos, tacos, type Ladrillo } from "./ladrillos";

/** Hacia dónde se va el fondo (en tacos): a la derecha y arriba. */
const FX = 0.95, FY = 0.62;
type Rgb = [number, number, number];
const CLARO: Rgb = [255, 226, 62], OSCURO: Rgb = [255, 168, 10], AZUL: Rgb = [47, 108, 226];
const mezcla = (a: Rgb, b: Rgb, k: number): Rgb => a.map((n, i) => n + (b[i]! - n) * Math.max(0, Math.min(1, k))) as Rgb;
/** `luz` de -1 (negro) a 1 (blanco). */
const css = (c: Rgb, luz = 0) => { const [r, g, b] = luz < 0 ? mezcla(c, [40, 14, 0], -luz) : mezcla(c, [255, 255, 255], luz); return `rgb(${r | 0},${g | 0},${b | 0})`; };

export interface Letrero { pintar: (t: number) => void; dura: number }
export function crearLetrero(g: CanvasRenderingContext2D, w: number, h: number): Letrero {
  const lista = ladrillos(), anchoT = COLUMNAS + FX, altoT = FILAS * ALTO_FILA + FY + 0.3;
  const u = Math.min(w / (anchoT + 1), h / (altoT + 1.6)), H = ALTO_FILA * u, fx = FX * u, fy = FY * u;
  const x0 = (w - anchoT * u) / 2, y0 = (h - altoT * u) / 2 + (FY + 0.3) * u, fino = Math.max(1, u * 0.05);
  const camino = (p: number[][], relleno: string | CanvasGradient) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!))); g.closePath(); g.fillStyle = relleno; g.fill(); };
  const vertical = (y1: number, y2: number, pasos: [number, string][]) => { const d = g.createLinearGradient(0, y1, 0, y2); pasos.forEach(([k, c]) => d.addColorStop(k, c)); return d; };

  function taco(x: number, y: number, c: Rgb) {
    const r = u * 0.31, ry = r * 0.42, alto = u * 0.2;
    g.fillStyle = "rgba(60,20,0,.28)"; g.beginPath(); g.ellipse(x + r * 0.35, y + ry * 0.35, r * 1.08, ry * 1.1, 0, 0, 7); g.fill();
    const lado = g.createLinearGradient(x - r, 0, x + r, 0);
    lado.addColorStop(0, css(c, 0.18)); lado.addColorStop(0.3, css(c, 0.42)); lado.addColorStop(0.62, css(c, -0.08)); lado.addColorStop(1, css(c, -0.42));
    g.fillStyle = lado; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, Math.PI); g.lineTo(x - r, y - alto); g.lineTo(x + r, y - alto); g.closePath(); g.fill();
    g.fillStyle = css(c, 0.3); g.beginPath(); g.ellipse(x, y - alto, r, ry, 0, 0, 7); g.fill();
    g.fillStyle = css(c, 0.1); g.beginPath(); g.ellipse(x + r * 0.05, y - alto + ry * 0.1, r * 0.8, ry * 0.74, 0, 0, 7); g.fill();
  }
  function ladrillo(l: Ladrillo, y: number) {
    const c = mezcla(CLARO, OSCURO, l.tono), b = y + H, [ia, ib, da, db] = [l.ia, l.ib, l.da, l.db].map(x => x0 + x * u) as [number, number, number, number];
    const mx = fx / 2, my = fy / 2;
    // Costado y tapa, mitad azul (atrás) y mitad amarilla.
    camino([[da + mx, y - my], [da + fx, y - fy], [db + fx, b - fy], [db + mx, b - my]], css(AZUL, -0.42));
    camino([[da, y], [da + mx, y - my], [db + mx, b - my], [db, b]], css(c, -0.42));
    camino([[ia + mx, y - my], [ia + fx, y - fy], [da + fx, y - fy], [da + mx, y - my]], css(AZUL, 0.16));
    camino([[ia, y], [ia + mx, y - my], [da + mx, y - my], [da, y]], css(c, 0.22));
    const xs = tacos(l).map(x => x0 + x * u);
    xs.forEach(x => taco(x + fx * 0.75, y - fy * 0.75, AZUL)); xs.forEach(x => taco(x + fx * 0.25, y - fy * 0.25, c));
    // Cara: degradado suave, filo claro arriba y a la izquierda, sombra abajo y a la derecha.
    camino([[ia, y], [da, y], [db, b], [ib, b]], vertical(y, b, [[0, css(c, 0.2)], [0.16, css(c, 0.05)], [0.7, css(c, -0.04)], [1, css(c, -0.2)]]));
    g.save(); g.beginPath(); g.moveTo(ia, y); g.lineTo(da, y); g.lineTo(db, b); g.lineTo(ib, b); g.closePath(); g.clip();
    const brillo = g.createLinearGradient(ia, y, ia + H * 1.5, b); brillo.addColorStop(0, "rgba(255,255,255,.5)"); brillo.addColorStop(0.32, "rgba(255,255,255,.1)"); brillo.addColorStop(0.36, "rgba(255,255,255,0)");
    g.fillStyle = brillo; g.fillRect(Math.min(ia, ib), y, da - ia + Math.abs(ib - ia) + fx, H);
    g.lineWidth = fino * 2; g.strokeStyle = "rgba(255,255,255,.62)"; g.beginPath(); g.moveTo(ib, b); g.lineTo(ia, y); g.lineTo(da, y); g.stroke();
    g.strokeStyle = "rgba(110,48,0,.5)"; g.beginPath(); g.moveTo(da, y); g.lineTo(db, b); g.lineTo(ib, b); g.stroke();
    g.restore();
  }

  function pintar(t: number) {
    g.clearRect(0, 0, w, h);
    const luz = Math.min(1, t / ARMADO), halo = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.5);
    halo.addColorStop(0, `rgba(120,160,255,${0.34 * luz})`); halo.addColorStop(1, "rgba(120,160,255,0)"); g.fillStyle = halo; g.fillRect(0, 0, w, h);
    const piso = y0 + FILAS * H, s = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    s.addColorStop(0, `rgba(0,2,20,${0.7 * luz})`); s.addColorStop(1, "rgba(0,2,20,0)");
    g.save(); g.translate(w / 2 + fx * 0.4, piso + u * 0.1); g.scale(COLUMNAS * u * 0.58, u * 1.1); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore();
    for (const l of lista) if (t >= l.cae) { const y = y0 + l.y * H; ladrillo(l, y - (1 - caida(t, l.cae)) * (y + H * 2)); }
    // Chispas al encajar.
    for (const [i, l] of lista.entries()) {
      const k = (t - l.cae - CAIDA * 0.8) / 0.32; if (k <= 0 || k >= 1 || i % 2) continue;
      g.fillStyle = `rgba(255,244,190,${1 - k})`;
      for (let n = 0; n < 5; n++) { const a = -Math.PI * (0.12 + n * 0.19), r = u * (0.4 + k * 1.7), z = u * 0.13 * (1 - k); g.beginPath(); g.arc(x0 + ((l.ib + l.db) / 2) * u + Math.cos(a) * r * 1.5, y0 + (l.y + 1) * H + Math.sin(a) * r, z, 0, 7); g.fill(); }
    }
    // Barrido de luz cuando ya quedó armado.
    const k = (t - ARMADO) / 0.6;
    if (k > 0 && k < 1) {
      const x = -w * 0.2 + k * w * 1.4, d = g.createLinearGradient(x - w * 0.08, 0, x + w * 0.08, h * 0.25);
      d.addColorStop(0, "rgba(255,255,255,0)"); d.addColorStop(0.5, "rgba(255,255,255,.6)"); d.addColorStop(1, "rgba(255,255,255,0)");
      g.save(); g.beginPath();
      for (const l of lista) { const y = y0 + l.y * H; [[l.ia, y], [l.da, y], [l.db, y + H], [l.ib, y + H]].forEach(([a, b], i) => (i ? g.lineTo(x0 + a! * u, b!) : g.moveTo(x0 + a! * u, b!))); g.closePath(); }
      g.clip(); g.fillStyle = d; g.fillRect(0, 0, w, h); g.restore();
    }
  }
  return { pintar, dura: ARMADO + 0.7 };
}
