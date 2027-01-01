// Lo impreso en cada página del libro, dibujado en un lienzo, y las zonas que se pueden tocar. Las cartas colocadas van dibujadas en su
// bolsa: así se doblan con la hoja.
import { fondoDe } from "../../personajes/niveles/paraAlbum";
import type { CartaAlbum } from "../coleccionDatos";
import { frente } from "./frente";
import { lugarBolsa, LUGAR_FIGURA, PAGINA, type Cara, type Hueco, type Seccion } from "./libroDatos";

/** Puntos del lienzo por cada carta de ancho. */
export const PX = 200;
export const ANCHO = PAGINA.ancho * PX, ALTO = PAGINA.alto * PX;
export interface Zona { x: number; y: number; w: number; h: number; /** Una bolsa. */ hueco?: Hueco; /** Un renglón que lleva a otro lado. */ seccion?: Seccion; saga?: string; texto: string }

const alPx = (x: number, y: number) => ({ x: (x + PAGINA.ancho / 2) * PX, y: (PAGINA.alto / 2 - y) * PX });
const TIPO = (c: CartaAlbum) => c.tipo === "personaje" ? "Personaje" : c.tipo === "comodin" ? "Táctica" : "Arte";

export function zonas(c: Cara): Zona[] {
  if (c.tipo === "indice") return c.sagas.map((s, i) => { const paso = Math.min(100, 800 / c.sagas.length); return { x: 70, y: 170 + i * paso, w: ANCHO - 140, h: paso - 12, saga: s.clave, texto: `${s.nombre}, ${s.mias} de ${s.total}` }; });
  if (c.tipo === "portada") return c.apartados.map((s, i) => ({ x: 80, y: 560 + i * 190, w: ANCHO - 160, h: 160, seccion: s.seccion, texto: `${s.nombre}, ${s.mias} de ${s.total}` }));
  if (c.tipo === "bolsas" || c.tipo === "armaduras" || c.tipo === "especiales") return c.huecos.map((h, i) => {
    const l = lugarBolsa(c.tipo as "bolsas", i), p = alPx(l.x - .5, l.y + .7), k = h.carta;
    return { x: p.x, y: p.y, w: PX, h: PX * 1.4, hueco: h, texto: k ? `${k.nombre}, ${TIPO(k)}` : `${h.pronto![1]}, próximamente` };
  });
  return [];
}
/** Dónde se para la figura, en puntos del lienzo. */
export const zonaFigura = (): { x: number; y: number; w: number; h: number } => { const p = alPx(LUGAR_FIGURA.x - LUGAR_FIGURA.ancho / 2, LUGAR_FIGURA.y + LUGAR_FIGURA.alto / 2); return { x: p.x, y: p.y, w: LUGAR_FIGURA.ancho * PX, h: LUGAR_FIGURA.alto * PX }; };

// ---------- Imágenes: se piden una vez y avisan al llegar ----------
const fotos = new Map<string, HTMLImageElement | null>(), caras = new Map<string, HTMLCanvasElement | null>(), siluetas = new Map<string, HTMLCanvasElement>();
function foto(url: string, llego: () => void): HTMLImageElement | null {
  const ya = fotos.get(url); if (ya !== undefined) return ya;
  fotos.set(url, null); const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => { fotos.set(url, i); llego(); }; i.src = url; return null;
}
function carta(c: CartaAlbum, llego: () => void): HTMLCanvasElement | null {
  const ya = caras.get(c.clave); if (ya !== undefined) return ya;
  caras.set(c.clave, null); void frente(c, false).then(({ lz, falta }) => { caras.set(c.clave, lz); llego(); if (falta) setTimeout(() => caras.delete(c.clave), 6000); }, () => caras.delete(c.clave)); return null;
}
function silueta(url: string, llego: () => void): HTMLCanvasElement | null {
  const ya = siluetas.get(url); if (ya) return ya;
  const i = foto(url, llego); if (!i) return null;
  const c = document.createElement("canvas"); c.width = i.naturalWidth || 1; c.height = i.naturalHeight || 1; const x = c.getContext("2d")!; x.drawImage(i, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#05070f"; x.fillRect(0, 0, c.width, c.height);
  siluetas.set(url, c); return c;
}

const redondo = (x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
const letra = (px: number) => `italic 800 ${px}px "Barlow Condensed", sans-serif`;
/** Texto centrado que se encoge hasta caber. */
function rotulo(x: CanvasRenderingContext2D, t: string, cx: number, y: number, ancho: number, px: number, color = "#fff") { x.font = letra(px); const w = x.measureText(t).width; if (w > ancho) x.font = letra(Math.floor(px * ancho / w)); x.fillStyle = color; x.textAlign = "center"; x.fillText(t, cx, y); }
function barra(x: CanvasRenderingContext2D, a: number, b: number, w: number, mias: number, total: number, color: string) { x.fillStyle = "#0008"; redondo(x, a, b, w, 12, 6); x.fill(); if (mias) { x.fillStyle = color; redondo(x, a, b, Math.max(12, w * mias / Math.max(1, total)), 12, 6); x.fill(); } }

/** El papel de la página: el lugar de su apartado, apagado, con su color. */
function papel(x: CanvasRenderingContext2D, c: Cara | null, llego: () => void, lado: "izq" | "der") {
  x.fillStyle = "#121935"; x.fillRect(0, 0, ANCHO, ALTO);
  if (c) {
    const i = foto(fondoDe(c.lugar, true), llego);
    if (i) { const z = Math.max(ANCHO / i.naturalWidth, ALTO / i.naturalHeight); x.globalAlpha = .34; x.drawImage(i, (ANCHO - i.naturalWidth * z) / 2, (ALTO - i.naturalHeight * z) / 2, i.naturalWidth * z, i.naturalHeight * z); x.globalAlpha = 1; }
    const g = x.createLinearGradient(0, 0, 0, ALTO); g.addColorStop(0, c.color + "66"); g.addColorStop(.45, c.color + "12"); g.addColorStop(1, "#00000070"); x.fillStyle = g; x.fillRect(0, 0, ANCHO, ALTO);
  }
  // la sombra del lomo
  const a = lado === "izq" ? ANCHO : 0, b = lado === "izq" ? ANCHO - 90 : 90, s = x.createLinearGradient(a, 0, b, 0); s.addColorStop(0, "#000000a0"); s.addColorStop(1, "#00000000"); x.fillStyle = s; x.fillRect(Math.min(a, b), 0, 90, ALTO);
  x.strokeStyle = "#ffffff22"; x.lineWidth = 3; x.strokeRect(16, 16, ANCHO - 32, ALTO - 32);
}

function bolsa(x: CanvasRenderingContext2D, z: Zona, color: string, puesta: boolean, llego: () => void) {
  const { x: a, y: b, w, h } = z, c = z.hueco!.carta, m = 8;
  x.fillStyle = "#0000004d"; redondo(x, a - m, b - m, w + m * 2, h + m * 2, 16); x.fill();
  const lz = puesta && c ? carta(c, llego) : null;
  if (lz) x.drawImage(lz, a, b, w, h);
  else {
    if (c?.tipo === "personaje") { const s = c.tarjeta.foto ? silueta(c.tarjeta.foto, llego) : null; if (s) { const k = Math.min((w - 20) / s.width, (h - 90) / s.height); x.globalAlpha = .72; x.drawImage(s, a + (w - s.width * k) / 2, b + h - 78 - s.height * k, s.width * k, s.height * k); x.globalAlpha = 1; } }
    else rotulo(x, z.hueco!.pronto ? "★" : "?", a + w / 2, b + h * .52, w, 100, "#ffffff3a");
    const nombre = c?.nombre ?? z.hueco!.pronto![1];
    rotulo(x, nombre, a + w / 2, b + h - 44, w - 14, 30); rotulo(x, z.hueco!.pronto ? "PRÓXIMAMENTE" : TIPO(c!).toUpperCase(), a + w / 2, b + h - 16, w - 14, 19, color === "#000" ? "#fff" : "#ffd23f");
  }
  // el plástico: canto, la boca de arriba y dos reflejos
  x.strokeStyle = "#ffffff55"; x.lineWidth = 2; redondo(x, a - m, b - m, w + m * 2, h + m * 2, 16); x.stroke();
  x.strokeStyle = "#ffffff80"; x.beginPath(); x.moveTo(a - m + 10, b - m + 5); x.lineTo(a + w + m - 10, b - m + 5); x.stroke();
  x.save(); redondo(x, a - m, b - m, w + m * 2, h + m * 2, 16); x.clip();
  const g = x.createLinearGradient(a, b, a + w, b + h * .7); g.addColorStop(.16, "#ffffff00"); g.addColorStop(.26, "#ffffff38"); g.addColorStop(.34, "#ffffff00"); g.addColorStop(.62, "#ffffff00"); g.addColorStop(.66, "#ffffff22"); g.addColorStop(.72, "#ffffff00"); x.fillStyle = g; x.fillRect(a - m, b - m, w + m * 2, h + m * 2);
  x.restore();
}

/** `puesta`: si esa carta se ve en su bolsa (tuya, metida y no en la mano). */
export function pinta(lz: HTMLCanvasElement, c: Cara | null, lado: "izq" | "der", puesta: (c: CartaAlbum) => boolean, llego: () => void) {
  const x = lz.getContext("2d")!; papel(x, c, llego, lado); if (!c || c.tipo === "blanca") { rotulo(x, "ALV", ANCHO / 2, ALTO / 2, ANCHO, 150, "#ffffff14"); return; }
  const z = zonas(c), m = ANCHO / 2;
  if (c.tipo === "indice") {
    rotulo(x, "ÍNDICE", m, 120, ANCHO - 120, 84, "#ffd23f");
    c.sagas.forEach((s, i) => { const r = z[i]!; x.fillStyle = "#000000a6"; redondo(x, r.x, r.y, r.w, r.h, 16); x.fill(); x.fillStyle = s.color; redondo(x, r.x, r.y, 14, r.h, 7); x.fill(); x.textAlign = "left"; x.fillStyle = "#fff"; x.font = letra(Math.min(46, r.h * .55)); x.fillText(s.nombre, r.x + 36, r.y + r.h * .62, r.w - 180); x.textAlign = "right"; x.fillStyle = "#ffd23f"; x.fillText(`${s.mias}/${s.total}`, r.x + r.w - 24, r.y + r.h * .62); barra(x, r.x + 36, r.y + r.h - 18, r.w - 60, s.mias, s.total, s.color); });
  } else if (c.tipo === "portada") {
    const logo = c.logo && !c.logo.endsWith("/lego.webp") ? foto(c.logo, llego) : null;
    if (logo) { const k = Math.min(520 / logo.naturalWidth, 300 / logo.naturalHeight); x.drawImage(logo, m - logo.naturalWidth * k / 2, 250 - logo.naturalHeight * k / 2, logo.naturalWidth * k, logo.naturalHeight * k); } else rotulo(x, c.nombre.toUpperCase(), m, 300, ANCHO - 100, 160);
    c.apartados.forEach((s, i) => { const r = z[i]!; x.fillStyle = "#000000a6"; redondo(x, r.x, r.y, r.w, r.h, 22); x.fill(); x.strokeStyle = s.color; x.lineWidth = 6; redondo(x, r.x, r.y, r.w, r.h, 22); x.stroke(); rotulo(x, s.nombre.toUpperCase(), m, r.y + 82, r.w - 60, 74); rotulo(x, `${s.mias}/${s.total}`, m, r.y + 122, r.w, 34, "#ffd23f"); barra(x, r.x + 60, r.y + 134, r.w - 120, s.mias, s.total, s.color); });
  } else if (c.tipo === "presenta") {
    rotulo(x, c.nombre.toUpperCase(), m, ALTO * .42, ANCHO - 90, 150); rotulo(x, c.lema, m, ALTO * .42 + 80, ANCHO - 120, 44, "#ffd23f"); rotulo(x, `${c.cuenta.mias} de ${c.cuenta.total} cartas`, m, ALTO * .72, ANCHO, 46); barra(x, 130, ALTO * .72 + 26, ANCHO - 260, c.cuenta.mias, c.cuenta.total, c.color);
  } else {
    rotulo(x, c.titulo.toUpperCase(), c.tipo === "especiales" ? ANCHO * .34 : m, 88, c.tipo === "especiales" ? ANCHO * .6 : ANCHO - 100, 58);
    if (c.tipo === "especiales") { const f = zonaFigura(), g = x.createRadialGradient(f.x + f.w / 2, f.y + f.h - 40, 8, f.x + f.w / 2, f.y + f.h - 40, f.w * .6); g.addColorStop(0, c.color); g.addColorStop(1, c.color + "00"); x.fillStyle = g; x.save(); x.translate(0, f.y + f.h - 40); x.scale(1, .34); x.translate(0, -(f.y + f.h - 40)); x.fillRect(f.x - 20, f.y + f.h - 40 - f.w, f.w + 40, f.w * 2); x.restore(); }
    for (const r of z) bolsa(x, r, c.color, !!r.hueco!.carta && puesta(r.hueco!.carta), llego);
  }
}
