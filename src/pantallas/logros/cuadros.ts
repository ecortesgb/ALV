// Lo que se pinta en la galería: los cuadros de mosaico (piezas redondas de 1×1) y sus placas. Todo en lienzos; el dibujo de cada logro es
// el de public/arte/ui/logros.
import { RAREZA_TEXTO, type Rareza } from "../../content/logros";
import { arteHub } from "../azotea/Cabecera";
import { LETRA } from "../tienda3d/local";
import { parte, type Pieza } from "./salas";

export const COLOR: Record<Rareza, string> = { comun: "#c9d3e2", rara: "#3f97ff", epica: "#b56bff", legendaria: "#ffc21a" };
/** Centro y orilla del mosaico. */
const FONDO: Record<Rareza, [number[], number[]]> = { comun: [[150, 172, 206], [52, 68, 100]], rara: [[70, 156, 255], [14, 40, 110]], epica: [[190, 116, 255], [56, 20, 110]], legendaria: [[255, 206, 70], [150, 62, 8]] };
const PENUMBRA: [number[], number[]] = [[66, 72, 98], [26, 29, 46]], XP: [number[], number[]] = [[255, 150, 60], [128, 26, 30]], HECHO: [number[], number[]] = [[70, 200, 120], [10, 76, 54]];
const BASE = import.meta.env.BASE_URL;
export const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Mexico_City" });

const imagenes = new Map<string, Promise<HTMLImageElement | null>>();
const imagen = (src: string) => { let p = imagenes.get(src); if (!p) { p = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); imagenes.set(src, p); } return p; };
const dibujo = async (clave: string) => await imagen(`${BASE}arte/ui/logros/logro-${clave}.webp`) ?? imagen(arteHub("icono-logros"));

type X = CanvasRenderingContext2D;
function mosaico(x: X, L: number, [a, b]: [number[], number[]], semilla: string) {
  const n = 16, c = L / n; let s = 7; for (const k of semilla) s = (s * 31 + k.charCodeAt(0)) >>> 0;
  const azar = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  x.fillStyle = `rgb(${b.map(v => v * .45).join()})`; x.fillRect(0, 0, L, L);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const d = Math.min(1, Math.hypot(i - 7.5, j - 7.5) / 9.6), t = Math.min(1, Math.max(0, Math.round((d + azar() * .16 - .08) * 7) / 7)), q = a.map((v, k) => v + (b[k]! - v) * t), X = (i + .5) * c, Y = (j + .5) * c;
    x.fillStyle = `rgb(${q.map(v => v * .62).join()})`; x.beginPath(); x.arc(X, Y + c * .05, c * .47, 0, 7); x.fill();
    x.fillStyle = `rgb(${q.join()})`; x.beginPath(); x.arc(X, Y - c * .02, c * .43, 0, 7); x.fill();
    x.strokeStyle = "rgba(255,255,255,.2)"; x.lineWidth = c * .07; x.beginPath(); x.arc(X, Y - c * .02, c * .27, 3.5, 5.6); x.stroke();
  }
}
function cabe(x: X, texto: string, ancho: number, px: number, min = px * .5) { let p = px; do { x.font = LETRA(p); p -= 2; } while (p > min && x.measureText(texto).width > ancho); }
/** El texto en dos renglones como mucho, del tamaño que quepa. */
function renglones(x: X, texto: string, cx: number, cy: number, ancho: number, px: number) {
  const ps = texto.split(" "); let corte = [texto];
  x.font = LETRA(px);
  if (ps.length > 1 && x.measureText(texto).width > ancho) { let mejor = Infinity; for (let i = 1; i < ps.length; i++) { const r = [ps.slice(0, i).join(" "), ps.slice(i).join(" ")], w = Math.max(...r.map(k => x.measureText(k).width)); if (w < mejor) { mejor = w; corte = r; } } }
  const larga = [...corte].sort((a, b) => x.measureText(b).width - x.measureText(a).width)[0]!; cabe(x, larga, ancho, px);
  const alto = parseFloat(/(\d+(?:\.\d+)?)px/.exec(x.font)![1]!) * .95; corte.forEach((r, i) => x.fillText(r, cx, cy + (i - (corte.length - 1) / 2) * alto));
}
const sombra = (x: X, L: number, si: boolean) => { x.shadowColor = si ? "rgba(6,8,22,.6)" : "transparent"; x.shadowBlur = si ? L * .035 : 0; x.shadowOffsetY = si ? L * .022 : 0; };
function pon(x: X, i: HTMLImageElement, L: number, lado: number, apagado = false) {
  const k = Math.min(lado / i.naturalWidth, lado / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k, X = (L - w) / 2, Y = (L - h) / 2;
  if (!apagado) { sombra(x, L, true); x.drawImage(i, X, Y, w, h); sombra(x, L, false); return; }
  const c = document.createElement("canvas"); c.width = c.height = L; const q = c.getContext("2d")!; q.drawImage(i, X, Y, w, h); q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(15,17,32,.8)"; q.fillRect(0, 0, L, L); x.drawImage(c, 0, 0);
}

/** Pinta el cuadro. Devuelve una promesa si hay que esperar un dibujo: al cumplirse, el lienzo ya cambió. */
export function pintarCuadro(x: X, L: number, p: Pieza): Promise<void> | void {
  x.textAlign = "center"; x.textBaseline = "middle"; const m = L / 2, letras = (t: string, y: number, ancho: number, px: number, color = "#fff") => { sombra(x, L, true); x.fillStyle = color; renglones(x, t, m, y, ancho, px); sombra(x, L, false); };
  if (p.tipo === "logro") {
    const l = p.l, ya = !!l.ganado; mosaico(x, L, ya ? FONDO[l.rareza] : PENUMBRA, l.clave);
    if (!l.nombre) return letras("?", m, L, L * .7, "#8a90b4");
    return dibujo(l.clave).then(i => { if (i) pon(x, i, L, L * .8, !ya); });
  }
  if (p.tipo === "insignia") { mosaico(x, L, p.hay ? FONDO[p.rareza] : PENUMBRA, p.id); return imagen(`${BASE}arte/ui/logros/insignia-${p.hay ? p.rareza : "bloqueada"}.webp`).then(i => { if (i) pon(x, i, L, L * .86); }); }
  if (p.tipo === "objetivo") {
    const { o } = p, listo = o.va >= o.meta; mosaico(x, L, o.reclamado ? HECHO : listo ? FONDO.legendaria : XP, o.clave);
    letras(`+${o.xp}`, L * .44, L * .84, L * .4); letras("XP", L * .74, L, L * .2, "#ffe27a"); return;
  }
  if (p.tipo === "titulo") { mosaico(x, L, p.l ? FONDO[p.l.rareza] : PENUMBRA, "titulo"); letras(p.l?.nombre ? `«${p.l.nombre}»`.toUpperCase() : "SIN TÍTULO", m, L * .88, L * .2); return; }
  // Lienzo en blanco: el lugar que falta llenar.
  x.fillStyle = "#e9e2d2"; x.fillRect(0, 0, L, L); x.strokeStyle = "rgba(90,70,40,.1)"; x.lineWidth = 1; for (let i = 0; i < L; i += 5) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, L); x.moveTo(0, i); x.lineTo(L, i); x.stroke(); }
  x.strokeStyle = "#b3a68c"; x.lineWidth = L * .018; x.setLineDash([L * .05, L * .035]); x.strokeRect(L * .09, L * .09, L * .82, L * .82); x.setLineDash([]);
  x.fillStyle = "#b3a68c"; x.fillRect(m - L * .15, m - L * .028, L * .3, L * .056); x.fillRect(m - L * .028, m - L * .15, L * .056, L * .3);
}

/** Nombre y segundo renglón de la placa; con `va`, el segundo es una barra. */
export function textoPlaca(p: Pieza, tapado: boolean): { nombre: string; abajo: string; va?: number; oro: boolean } {
  if (p.tipo === "logro") {
    const l = p.l; if (tapado) return { nombre: "Nuevo logro", abajo: "Descúbrelo", oro: true };
    return { nombre: l.nombre ?? "Logro secreto", abajo: l.ganado ? fecha(l.ganado) : `${l.va} de ${l.meta}`, va: l.ganado ? undefined : parte(l.va, l.meta), oro: !!l.ganado };
  }
  if (p.tipo === "insignia") return { nombre: RAREZA_TEXTO[p.rareza], abajo: `${p.hay} de ${p.de}`, va: parte(p.hay, p.de), oro: p.hay > 0 };
  if (p.tipo === "objetivo") { const o = p.o, listo = o.va >= o.meta; return { nombre: o.nombre, abajo: o.reclamado ? "Cobrado" : listo ? "Listo para cobrar" : `${o.va} de ${o.meta}`, va: listo ? undefined : parte(o.va, o.meta), oro: listo }; }
  if (p.tipo === "titulo") return { nombre: "Tu título", abajo: p.l ? RAREZA_TEXTO[p.l.rareza] : "Elige uno", oro: !!p.l };
  return { nombre: `Lugar ${p.n}`, abajo: "Elige un logro", oro: false };
}
export function pintarPlaca(x: X, W: number, H: number, p: Pieza, tapado: boolean) {
  const { nombre, abajo, va, oro } = textoPlaca(p, tapado), g = x.createLinearGradient(0, 0, W, H);
  (oro ? ["#f6d98a", "#c99a3c", "#f1cd74"] : ["#30344f", "#22253c", "#2b2f49"]).forEach((c, i) => g.addColorStop(i / 2, c)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = oro ? "#7c5717" : "#4b5175"; x.lineWidth = H * .03; x.strokeRect(H * .05, H * .05, W - H * .1, H - H * .1);
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = oro ? "#2b1b04" : "#f1f3ff"; cabe(x, nombre.toUpperCase(), W * .9, H * .44); x.fillText(nombre.toUpperCase(), W / 2, H * .35);
  x.fillStyle = oro ? "#4d3408" : "#cfd4ea";
  if (va === undefined) { cabe(x, abajo, W * .88, H * .32); x.fillText(abajo, W / 2, H * .72); return; }
  x.font = LETRA(H * .3); const a = x.measureText(abajo).width, X = H * .2, w = W - a - H * .58; x.textAlign = "right"; x.fillText(abajo, W - H * .2, H * .72);
  x.fillStyle = oro ? "rgba(60,38,4,.45)" : "#0d0e1a"; x.fillRect(X, H * .64, w, H * .17); x.fillStyle = oro ? "#7a3c00" : "#ffd21a"; x.fillRect(X, H * .64, w * va, H * .17);
}
