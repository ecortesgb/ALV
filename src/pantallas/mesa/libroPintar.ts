// Lo impreso en cada página del libro, dibujado en un lienzo, y las zonas que se pueden tocar. Cada sección tiene su papel (color, textura
// y logo); las cartas colocadas van dibujadas en su bolsa: así se doblan con la hoja.
import { fondoDe, urlArte } from "../../personajes/niveles/paraAlbum";
import type { CartaAlbum } from "../coleccionDatos";
import { frente } from "./frente";
import { esEmblema, heroesDe, lugarBolsa, PAGINA, PERSONAJES_LIBRO, personajeDe, SAGA_LIBRO, type Cara, type Emblema, type Hueco, type Retrato, type Seccion } from "./libroDatos";

/** Puntos del lienzo por cada carta de ancho. */
export const PX = 200;
export const ANCHO = PAGINA.ancho * PX, ALTO = PAGINA.alto * PX;
export interface Zona { x: number; y: number; w: number; h: number; /** Una bolsa. */ hueco?: Hueco; /** A otra sección. */ seccion?: Seccion; /** Al álbum de esa saga. */ saga?: string; /** A una página. */ cara?: number; /** A la página de alguien, y su carta de cerca. */ quien?: Retrato; texto: string }

const alPx = (x: number, y: number) => ({ x: (x + PAGINA.ancho / 2) * PX, y: (PAGINA.alto / 2 - y) * PX });
const TIPO = (c: CartaAlbum) => c.tipo === "personaje" ? "Personaje" : c.tipo === "comodin" ? "Táctica" : "Arte";
const BOTON = { x: 150, y: 868, w: ANCHO - 300, h: 96 };

export function zonas(c: Cara): Zona[] {
  if (c.tipo === "portada") return [{ ...BOTON, saga: c.saga, texto: `Ver cartas de ${c.nombre}, ${c.cuenta.mias} de ${c.cuenta.total}` }];
  if (c.tipo === "bolsas") return c.huecos.map((h, i) => {
    const l = lugarBolsa(i), p = alPx(l.x - .5, l.y + .7), k = h.carta;
    return { x: p.x, y: p.y, w: PX, h: PX * 1.4, hueco: h, texto: k ? `${k.nombre}, ${TIPO(k)}` : `${h.pronto![1]}, próximamente` };
  });
  if (c.tipo !== "mapa") return [];
  const gente = (r: Retrato) => ({ quien: r, texto: `${r.nombre}, ir a su página` });
  const a2 = (r: Retrato): Pick<Zona, "quien" | "seccion" | "texto"> => r.seccion ? { quien: r, seccion: r.seccion, texto: `${r.nombre}, ver su sección` } : gente(r);
  if (c.apartados.length) return c.apartados.flatMap((a, i): Zona[] => { const y = 336 + i * 320, x0 = (ANCHO - a.gente.length * 154) / 2; return [{ x: 44, y, w: ANCHO - 88, h: 108, seccion: a.seccion, texto: `${a.nombre}, ${a.mias} de ${a.total}` }, ...a.gente.map((r, k) => ({ x: x0 + k * 154, y: y + 108, w: 154, h: 192, ...a2(r) }))]; });
  const grandes: Zona[] = c.personajes.map((a, i) => ({ x: 44 + (i % 2) * 324, y: 296 + Math.floor(i / 2) * 250, w: 308, h: 240, seccion: a.seccion, quien: a.gente[0], texto: `${a.nombre}, ${a.mias} de ${a.total}` }));
  // hasta tres van más altos; cada renglón queda centrado
  const alto = c.gente.length > 3 ? 232 : 450, retratos = c.gente.map((r, i): Zona => { const enRenglon = Math.min(3, c.gente.length - Math.floor(i / 3) * 3); return { x: (ANCHO - enRenglon * 200 - (enRenglon - 1) * 16) / 2 + (i % 3) * 216, y: 296 + Math.floor(i / 3) * 246, w: 200, h: alto, ...a2(r) }; });
  const n = c.minis.length, w = Math.min(112, (ANCHO - 80 - (n - 1) * 12) / Math.max(1, n)), x0 = (ANCHO - n * w - (n - 1) * 12) / 2;
  return [...grandes, ...retratos, ...c.minis.map((m, i) => ({ x: x0 + i * (w + 12), y: 810, w, h: 166, cara: m.cara, texto: `${m.titulo}, página ${i + 1}, ${m.mias} de ${m.total}` }))];
}

const fotos = new Map<string, HTMLImageElement | null>(), caras = new Map<string, HTMLCanvasElement | null>(), siluetas = new Map<string, HTMLCanvasElement>();
/** Quién espera cada dibujo: una página y un separador pueden pedir el mismo a la vez. */
const esperan = new Map<string, Set<() => void>>();
const espera = (k: string, llego: () => void) => { const l = esperan.get(k); if (l) l.add(llego); else esperan.set(k, new Set([llego])); };
const avisa = (k: string) => { const l = esperan.get(k); esperan.delete(k); l?.forEach(f => f()); };
function foto(url: string, llego: () => void): HTMLImageElement | null {
  const ya = fotos.get(url); if (ya) return ya; espera(url, llego); if (ya === null) return null;
  fotos.set(url, null); const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => { fotos.set(url, i); avisa(url); }; i.onerror = () => { fotos.delete(url); esperan.delete(url); }; i.src = url; return null;
}
function carta(c: CartaAlbum, llego: () => void): HTMLCanvasElement | null {
  const ya = caras.get(c.clave); if (ya) return ya; espera(c.clave, llego); if (ya === null) return null;
  caras.set(c.clave, null); void frente(c, false).then(({ lz, falta }) => { caras.set(c.clave, lz); avisa(c.clave); if (falta) setTimeout(() => caras.delete(c.clave), 6000); }, () => caras.delete(c.clave)); return null;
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
/** Los emblemas, dibujados por nosotros: no son los logos oficiales. Un lienzo de 400 con el centro en (0, 0). */
const EMBLEMAS: Readonly<Record<Emblema, (x: CanvasRenderingContext2D) => void>> = { reactor, estrella, martillo, puno };
const dibujados = new Map<string, HTMLCanvasElement>();
function emblema(cual: Emblema): HTMLCanvasElement {
  let c = dibujados.get(cual); if (c) return c;
  c = document.createElement("canvas"); c.width = c.height = 400; const x = c.getContext("2d")!; x.translate(200, 200); EMBLEMAS[cual](x); dibujados.set(cual, c); return c;
}
const circulo = (x: CanvasRenderingContext2D, r: number, estilo: string | CanvasGradient) => { x.fillStyle = estilo; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
const anillo = (x: CanvasRenderingContext2D, r: number, w: number, estilo: string | CanvasGradient) => { x.strokeStyle = estilo; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
const figura = (x: CanvasRenderingContext2D, estilo: string | CanvasGradient, p: readonly number[], borde?: string, w = 7) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? "lineTo" : "moveTo"](p[i]!, p[i + 1]!); x.closePath(); x.fillStyle = estilo; x.fill(); if (borde) { x.lineJoin = "round"; x.strokeStyle = borde; x.lineWidth = w; x.stroke(); } };
function metal(x: CanvasRenderingContext2D, claro: string, medio: string, oscuro: string) { const g = x.createLinearGradient(-190, -190, 190, 190); g.addColorStop(0, claro); g.addColorStop(.3, medio); g.addColorStop(.5, oscuro); g.addColorStop(.7, claro); g.addColorStop(1, oscuro); return g; }
/** Iron Man: un aro dorado con luz al centro. */
function reactor(x: CanvasRenderingContext2D) {
  const oro = x.createLinearGradient(-190, -190, 190, 190); oro.addColorStop(0, "#fff0b0"); oro.addColorStop(.3, "#e9a92c"); oro.addColorStop(.5, "#8a5410"); oro.addColorStop(.7, "#f6c64b"); oro.addColorStop(1, "#7a4609");
  circulo(x, 192, "#2a0a0a"); anillo(x, 176, 30, oro); anillo(x, 192, 3, "#5d3306"); anillo(x, 159, 3, "#5d3306");
  for (let i = 0; i < 10; i++) { x.save(); x.rotate(i * Math.PI / 5); x.fillStyle = "#bff4ff"; x.shadowColor = "#4fd8ff"; x.shadowBlur = 18; x.beginPath(); x.moveTo(-26, -142); x.lineTo(26, -142); x.lineTo(19, -106); x.lineTo(-19, -106); x.closePath(); x.fill(); x.shadowBlur = 0; x.fillStyle = oro; x.fillRect(-4, -192, 8, 32); x.restore(); }
  anillo(x, 94, 12, oro); const luz = x.createRadialGradient(0, 0, 4, 0, 0, 84); luz.addColorStop(0, "#ffffff"); luz.addColorStop(.45, "#a9f1ff"); luz.addColorStop(1, "#1487b8"); circulo(x, 84, luz);
  x.strokeStyle = "#0b4a68"; x.lineWidth = 9; x.lineJoin = "round"; for (const r of [70, 42]) { x.beginPath(); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3; x[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.stroke(); }
}
/** Capitán América: una estrella en un disco azul con canto de plata. */
function estrella(x: CanvasRenderingContext2D) {
  const plata = metal(x, "#ffffff", "#b9c4d4", "#5d6a80");
  circulo(x, 192, "#0a1530"); anillo(x, 170, 36, plata); anillo(x, 138, 8, "#c62b33");
  for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * Math.PI / 12); x.fillStyle = "#0a1530"; x.beginPath(); x.arc(0, -170, 5, 0, 7); x.fill(); x.restore(); }
  const p: number[] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 50 : 124; p.push(Math.cos(a) * r, Math.sin(a) * r); }
  figura(x, plata, p, "#eef3fa");
}
/** Thor: un martillo cruzado por un rayo. */
function martillo(x: CanvasRenderingContext2D) {
  const oro = metal(x, "#fff0b0", "#e2a92f", "#7a4d0a"), acero = metal(x, "#eef2f8", "#8d97a8", "#3d4554");
  circulo(x, 192, "#141a27"); anillo(x, 178, 22, oro);
  x.save(); x.rotate(-.62);
  figura(x, "#6b3f1f", [-22, -10, 22, -10, 22, 138, -22, 138], "#2d190a"); for (let y = 24; y < 130; y += 24) figura(x, "#3b210f", [-22, y, 22, y + 12, 22, y + 22, -22, y + 10]);
  figura(x, oro, [-30, 132, 30, 132, 20, 164, -20, 164], "#5d3a06");
  figura(x, acero, [-104, -112, -82, -134, 82, -134, 104, -112, 104, -20, 82, 2, -82, 2, -104, -20], "#222937", 9);
  x.restore();
  x.shadowColor = "#5cc8ff"; x.shadowBlur = 24; figura(x, "#d9f4ff", [58, -166, -4, -34, 38, -38, -52, 150, -14, 10, -58, 18], "#3aa6e8", 5); x.shadowBlur = 0;
}
/** Hulk: un puño de frente. */
function puno(x: CanvasRenderingContext2D) {
  const verde = metal(x, "#a6e67a", "#5cae35", "#2c661a"), morado = metal(x, "#e3c2ff", "#9a55d6", "#4a1f73");
  circulo(x, 192, "#150b20"); anillo(x, 174, 30, morado);
  figura(x, verde, [-62, 60, 62, 60, 52, 146, -52, 146], "#12300a");
  for (let i = 0; i < 4; i++) { const a = -104 + i * 52; x.fillStyle = verde; redondo(x, a, -116 + Math.abs(i - 1.5) * 12, 50, 112, 22); x.fill(); x.strokeStyle = "#12300a"; x.lineWidth = 7; x.stroke(); }
  x.fillStyle = verde; redondo(x, -104, -22, 206, 100, 34); x.fill(); x.stroke();
  x.fillStyle = verde; redondo(x, -110, 4, 148, 50, 25); x.fill(); x.stroke();
}
type Dibujo = HTMLImageElement | HTMLCanvasElement;
const medida = (i: Dibujo) => i instanceof HTMLImageElement ? { w: i.naturalWidth || 1, h: i.naturalHeight || 1 } : { w: i.width, h: i.height };
export const imagenLogo = (logo: string, llego: () => void): Dibujo | null => esEmblema(logo) ? emblema(logo.slice(8) as Emblema) : foto(logo.includes(":") ? logo : urlArte(logo), llego);
/** Una imagen entera dentro de una caja, centrada. Devuelve el ancho con que quedó. */
export function cabe(x: CanvasRenderingContext2D, i: Dibujo, cx: number, cy: number, w: number, h: number) { const m = medida(i), k = Math.min(w / m.w, h / m.h); x.drawImage(i, cx - m.w * k / 2, cy - m.h * k / 2, m.w * k, m.h * k); return m.w * k; }
/** Estos logos traen al lado el sello de la marca: en el libro va solo el nombre de la saga. */
const SIN_SELLO: Readonly<Record<string, number>> = { "star-wars": .32, "harry-potter": .32, batman: .3 };
const calcas = new Map<string, HTMLCanvasElement>();
/** El logo como calcomanía: recortado, con un filo claro u oscuro según sus tonos, para leerse sobre cualquier color. */
export function calcomania(logo: string, llego: () => void): Dibujo | null {
  const ya = calcas.get(logo); if (ya) return ya; const i = imagenLogo(logo, llego); if (!i || esEmblema(logo)) return i;
  const m = medida(i), n = /([\w-]+)\.webp$/.exec(logo)?.[1] ?? "", x0 = m.w * (SIN_SELLO[n] ?? 0), k = Math.min(640 / (m.w - x0), 400 / m.h), w = Math.round((m.w - x0) * k), h = Math.round(m.h * k), b = 12;
  const solo = document.createElement("canvas"); solo.width = w + b * 2; solo.height = h + b * 2; const s = solo.getContext("2d", { willReadFrequently: true })!; s.drawImage(i, x0, 0, m.w - x0, m.h, b, b, w, h);
  const q = s.getImageData(0, 0, solo.width, solo.height).data; let luz = 0, cuantos = 0; for (let j = 0; j < q.length; j += 16) if (q[j + 3]! > 128) { luz += q[j]! * .3 + q[j + 1]! * .59 + q[j + 2]! * .11; cuantos++; }
  const sombra = document.createElement("canvas"); sombra.width = solo.width; sombra.height = solo.height; const o = sombra.getContext("2d")!; o.drawImage(solo, 0, 0); o.globalCompositeOperation = "source-in"; o.fillStyle = luz / Math.max(1, cuantos) > 150 ? "#14121c" : "#fff8ea"; o.fillRect(0, 0, solo.width, solo.height);
  const c = document.createElement("canvas"); c.width = solo.width; c.height = solo.height; const x = c.getContext("2d")!; for (let a = 0; a < 20; a++) x.drawImage(sombra, Math.cos(a * Math.PI / 10) * (b - 2), Math.sin(a * Math.PI / 10) * (b - 2)); x.drawImage(solo, 0, 0);
  calcas.set(logo, c); return c;
}
/** El logo de la sección o, si no tiene, su nombre en la letra del juego. */
function marca(x: CanvasRenderingContext2D, c: Cara, cx: number, cy: number, w: number, h: number, llego: () => void) {
  if (!c.logo) return rotulo(x, c.nombre.toUpperCase(), cx, cy + h * .3, w, h * .9);
  const i = calcomania(c.logo, llego); if (i) { x.save(); x.shadowColor = "#000c"; x.shadowBlur = 16; x.shadowOffsetY = 5; cabe(x, i, cx, cy, w, h); x.restore(); }
}

// ---------- Papeles ----------
/** Azar fijo: la misma textura cada vez que se pinta. */
const azar = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function cepillado(x: CanvasRenderingContext2D, w: number, h: number, claro: number, oscuro: number) { const r = azar(71); for (let y = 0; y < h; y += 2) { const v = r(); x.fillStyle = v > .5 ? `rgba(255,255,255,${(v - .5) * claro})` : `rgba(0,0,0,${(.5 - v) * oscuro})`; x.fillRect(0, y, w, 1 + r() * 2); } }
const TONO: Readonly<Record<string, readonly [arriba: string, abajo: string, filo: string]>> = { marvel: ["#b3121d", "#4a060c", "#ffd9a0"], avengers: ["#2b62ab", "#0d2149", "#bcd8ff"], "x-men": ["#2b2719", "#0c0b08", "#ffd21f"], ...Object.fromEntries(PERSONAJES_LIBRO.map(p => [p.id, p.tono])) };
/** Los tres tonos del papel: arriba, abajo y el filo. */
const tono = (c: Cara) => TONO[c.seccion] ?? [c.color, "#0c1022", c.color2] as const;
export const filoDe = (c: Cara) => tono(c)[2];
function textura(x: CanvasRenderingContext2D, c: Cara, llego: () => void) {
  const [a, b, filo] = tono(c), W = ANCHO, H = ALTO, g = x.createLinearGradient(0, 0, W * .25, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const lugar = (alfa: number, modo: GlobalCompositeOperation = "source-over") => { const i = foto(fondoDe(c.lugar, true), llego); if (!i) return; const z = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * z, h = i.naturalHeight * z; x.globalAlpha = alfa; x.globalCompositeOperation = modo; x.drawImage(i, (W - w) / 2, (H - h) / 2, w, h); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; };
  const linea = (color: string, ancho: number, ...p: number[]) => { x.strokeStyle = color; x.lineWidth = ancho; x.lineJoin = "round"; x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? "lineTo" : "moveTo"](p[i]! * W, p[i + 1]! * H); x.stroke(); };
  const papel = personajeDe(c.seccion)?.papel;
  if (c.seccion === "marvel") { // viñetas de cómic con trama de puntos
    lugar(.4, "luminosity");
    for (let f = 0; f < 34; f++) for (let k = 0; k < 25; k++) { const r = 9 * (1 - (f * .7 + k * .5) / 30); if (r > .6) { x.fillStyle = "#ffffff17"; x.beginPath(); x.arc(W - k * 30 - (f % 2) * 15, f * 30, r, 0, 7); x.fill(); } }
    for (const p of [[0, .3, 1, .22], [0, .68, 1, .76], [.42, .258, .36, 0], [.6, .24, .52, .72], [.3, .705, .36, 1]]) { linea("#1a0204", 15, ...p); linea("#ffe9d2", 7, ...p); }
    x.fillStyle = "#3a040970"; x.fillRect(0, 0, W, H);
  } else if (c.seccion === "avengers") { // acero azul en placas
    lugar(.22, "luminosity"); cepillado(x, W, H, .16, .3);
    for (const [k, s] of [[0, 1], [1, -1]] as const) for (let i = 0; i < 4; i++) { const y = .1 + i * .26; linea("#050d22aa", 9, k, y, k + s * .2, y + .06, k + s * .2, y + .2, k, y + .26); linea(filo + "55", 2, k, y + .004, k + s * .194, y + .063, k + s * .194, y + .197, k, y + .256); }
  } else if (papel === "franjas") { // azul marino cepillado con franjas rojas y blancas al pie y arriba
    cepillado(x, W, H, .22, .34); x.save(); x.globalAlpha = .9;
    for (const [y0, s] of [[H, -1], [0, 1]] as const) for (let i = 0; i < 5; i++) { const alto = s < 0 ? 20 : 7; x.fillStyle = i % 2 ? "#e9edf3" : "#b3202c"; x.fillRect(0, y0 + s * i * alto - (s < 0 ? alto : 0), W, alto); }
    x.restore();
  } else if (papel === "rayos") { // acero oscuro con relámpagos tenues
    cepillado(x, W, H, .18, .36); const r = azar(19);
    for (let k = 0; k < 6; k++) { let px = k % 2 ? 1 : 0, py = .06 + k * .15; const p = [px, py]; for (let i = 0; i < 7; i++) { px += (k % 2 ? -1 : 1) * (.03 + r() * .06); py += (r() - .4) * .09; p.push(px, py); } linea("#5cc8ff2e", 14, ...p); linea("#d6f3ff70", 3, ...p); linea("#d6f3ff40", 2, p[6]!, p[7]!, p[6]! + (r() - .5) * .14, p[7]! + .07); }
  } else if (papel === "grietas") { // verde con piedra cuarteada
    const r = azar(53); for (let i = 0; i < 900; i++) { x.fillStyle = r() > .5 ? "#ffffff0d" : "#00000022"; x.beginPath(); x.arc(r() * W, r() * H, 2 + r() * 9, 0, 7); x.fill(); }
    for (const [ox, oy] of [[0, .18], [1, .34], [0, .8], [1, .92], [.5, 1]] as const) for (let k = 0; k < 3; k++) { let px: number = ox, py: number = oy, a = Math.atan2(.5 - oy, .5 - ox) + (k - 1) * .8; const p = [px, py]; for (let i = 0; i < 5; i++) { a += (r() - .5) * 1.1; px += Math.cos(a) * .055; py += Math.sin(a) * .04; p.push(px, py); } linea("#07160390", 8 - k * 2, ...p); linea("#c8f5a030", 2, ...p.map((v, i) => i % 2 ? v + .004 : v)); }
  } else if (papel === "placas") { // placas de la armadura: rojo cepillado con juntas y filo dorado
    cepillado(x, W, H, .3, .4);
    for (const s of [0, 1]) { const q = (v: number) => s ? 1 - v : v; for (const [color, ancho] of [["#2b0306", 13], [filo, 4]] as const) { linea(color, ancho, q(0), .11, q(.16), .11, q(.24), .04, q(.5), .04); linea(color, ancho, q(0), .89, q(.16), .89, q(.24), .965, q(.5), .965); linea(color, ancho, q(.025), .11, q(.025), .89); } }
    for (const px of [.075, .925]) for (const py of [.05, .95]) { x.fillStyle = "#3c0508"; x.beginPath(); x.arc(px * W, py * H, 13, 0, 7); x.fill(); x.fillStyle = filo; x.beginPath(); x.arc(px * W, py * H - 1, 9, 0, 7); x.fill(); x.fillStyle = "#6b3c08"; x.fillRect(px * W - 7, py * H - 2, 14, 3); }
  } else if (c.seccion === "x-men") { // negro con bandas amarillas
    lugar(.24, "luminosity"); x.save(); x.fillStyle = filo;
    for (const [px, py, s] of [[0, 0, 1], [W, H, -1]] as const) for (let i = 0; i < 3; i++) { const d = 210 + i * 84, e = 44 - i * 12; x.globalAlpha = .95 - i * .28; x.beginPath(); x.moveTo(px + s * d, py); x.lineTo(px + s * (d + e), py); x.lineTo(px, py + s * (d + e)); x.lineTo(px, py + s * d); x.closePath(); x.fill(); }
    x.restore();
  } else { lugar(c.tipo === "bolsas" ? .3 : .62); const v = x.createLinearGradient(0, 0, 0, H); v.addColorStop(0, a + "a0"); v.addColorStop(.5, a + "20"); v.addColorStop(1, "#060916e6"); x.fillStyle = v; x.fillRect(0, 0, W, H); }
  if (papel !== "placas") { x.strokeStyle = filo + "90"; x.lineWidth = papel ? 9 : 4; x.strokeRect(14, 14, W - 28, H - 28); }
}
/** Solo el papel con su marca de agua: las láminas y la tapa por dentro. */
export function pintaLamina(lz: HTMLCanvasElement, c: Cara, lado: "izq" | "der", llego: () => void) {
  const x = lz.getContext("2d")!; x.clearRect(0, 0, ANCHO, ALTO); textura(x, c, llego); const l = heroesDe(c), m = ANCHO / 2, filo = filoDe(c);
  const sola = c.seccion === c.saga && c.saga !== SAGA_LIBRO, sube = sola ? -ALTO * .13 : 0; // enfrente de una portada: sin repetir su logo
  if (!sola) marca(x, c, m, l.length ? ALTO * .17 : ALTO * .46, ANCHO * .62, esEmblema(c.logo) ? 250 : 210, llego);
  if (l.length) {
    const luz = x.createRadialGradient(m, ALTO * .62 + sube, 20, m, ALTO * .62 + sube, ANCHO * .56); luz.addColorStop(0, filo + "70"); luz.addColorStop(.5, filo + "24"); luz.addColorStop(1, filo + "00"); x.fillStyle = luz; x.fillRect(0, 0, ANCHO, ALTO); // la luz detrás de ellos
    for (const k of [1, 2, 0]) posa(x, l[k], k ? m + (k === 1 ? -1 : 1) * ANCHO * .26 : m, (k ? ALTO * .84 : ALTO * .91) + sube, k ? 300 : 340, k ? 400 : 490, llego);
  }
  lomo(x, lado);
}
/** Alguien de pie, con su sombra en el piso; si no lo tienes, su silueta. */
function posa(x: CanvasRenderingContext2D, r: Retrato | undefined, cx: number, piso: number, w: number, h: number, llego: () => void) {
  const k = r?.carta, url = k?.tipo === "personaje" ? k.tarjeta.foto : null, i = url ? k!.mia ? foto(url, llego) : silueta(url, llego) : null; if (!i) return;
  const m = medida(i), e = Math.min(w / m.w, h / m.h), a = m.w * e, b = m.h * e, s = x.createRadialGradient(0, 0, 4, 0, 0, a * .55); s.addColorStop(0, "#000000c0"); s.addColorStop(1, "#00000000");
  x.save(); x.translate(cx, piso - 6); x.scale(1, .2); x.fillStyle = s; x.fillRect(-a, -a, a * 2, a * 2); x.restore();
  x.save(); x.shadowColor = "#000b"; x.shadowBlur = 22; if (!k!.mia) x.globalAlpha = .8; x.drawImage(i, cx - a / 2, piso - b, a, b); x.restore();
}
function lomo(x: CanvasRenderingContext2D, lado: "izq" | "der") { const a = lado === "izq" ? ANCHO : 0, b = lado === "izq" ? ANCHO - 90 : 90, s = x.createLinearGradient(a, 0, b, 0); s.addColorStop(0, "#000000a0"); s.addColorStop(1, "#00000000"); x.fillStyle = s; x.fillRect(Math.min(a, b), 0, 90, ALTO); }
/** El metal de las placas (Iron Man): qué tanto refleja cada parte de la hoja (azul) y qué tan áspera es (verde). Las cartas y los letreros no reflejan. */
export function pintaMetal(c: Cara): HTMLCanvasElement | null {
  if (personajeDe(c.seccion)?.papel !== "placas") return null;
  const z = document.createElement("canvas"); z.width = ANCHO / 2; z.height = ALTO / 2; const x = z.getContext("2d")!, r = azar(37);
  for (let y = 0; y < z.height; y++) { x.fillStyle = `rgb(0,${Math.round(78 + r() * 52)},205)`; x.fillRect(0, y, z.width, 1); }
  x.scale(.5, .5); x.fillStyle = "rgb(0,150,20)"; for (const q of zonas(c)) { redondo(x, q.x - 8, q.y - 8, q.w + 16, q.h + 16, 16); x.fill(); } return z;
}

function bolsa(x: CanvasRenderingContext2D, z: Zona, puesta: boolean, llego: () => void) {
  const { x: a, y: b, w, h } = z, c = z.hueco!.carta, m = 8;
  x.fillStyle = "#00000070"; redondo(x, a - m, b - m, w + m * 2, h + m * 2, 16); x.fill();
  const lz = puesta && c ? carta(c, llego) : null;
  if (lz) x.drawImage(lz, a, b, w, h);
  else {
    if (c?.tipo === "personaje") { const s = c.tarjeta.foto ? silueta(c.tarjeta.foto, llego) : null; if (s) { const k = Math.min((w - 20) / s.width, (h - 90) / s.height); x.globalAlpha = .72; x.drawImage(s, a + (w - s.width * k) / 2, b + h - 78 - s.height * k, s.width * k, s.height * k); x.globalAlpha = 1; } }
    else rotulo(x, z.hueco!.pronto ? "★" : "?", a + w / 2, b + h * .52, w, 100, "#ffffff3a");
    const nombre = c?.nombre ?? z.hueco!.pronto![1];
    rotulo(x, nombre, a + w / 2, b + h - 44, w - 14, 30); rotulo(x, z.hueco!.pronto ? "PRÓXIMAMENTE" : TIPO(c!).toUpperCase(), a + w / 2, b + h - 16, w - 14, 19, "#ffd23f");
  }
  // el plástico: canto, la boca de arriba y dos reflejos
  x.strokeStyle = "#ffffff55"; x.lineWidth = 2; redondo(x, a - m, b - m, w + m * 2, h + m * 2, 16); x.stroke();
  x.strokeStyle = "#ffffff80"; x.beginPath(); x.moveTo(a - m + 10, b - m + 5); x.lineTo(a + w + m - 10, b - m + 5); x.stroke();
  x.save(); redondo(x, a - m, b - m, w + m * 2, h + m * 2, 16); x.clip();
  const g = x.createLinearGradient(a, b, a + w, b + h * .7); g.addColorStop(.16, "#ffffff00"); g.addColorStop(.26, "#ffffff38"); g.addColorStop(.34, "#ffffff00"); g.addColorStop(.62, "#ffffff00"); g.addColorStop(.66, "#ffffff22"); g.addColorStop(.72, "#ffffff00"); x.fillStyle = g; x.fillRect(a - m, b - m, w + m * 2, h + m * 2);
  x.restore();
}

/** Un retrato recortado sobre su placa; si no la tienes, su silueta. */
function retrato(x: CanvasRenderingContext2D, r: Retrato, z: Zona, color: string, filo: string, pie: number, llego: () => void) {
  const { x: a, y: b, w, h } = z, k = r.carta, url = k.tipo === "personaje" ? k.tarjeta.foto : null, i = url ? k.mia ? foto(url, llego) : silueta(url, llego) : null;
  x.save(); redondo(x, a + 4, b + 4, w - 8, h - 8, 16); x.clip();
  const g = x.createRadialGradient(a + w / 2, b + h * .4, 6, a + w / 2, b + h * .45, h * .75); g.addColorStop(0, filo + "b0"); g.addColorStop(.5, color + "c0"); g.addColorStop(1, "#05070fe0"); x.fillStyle = "#05070f90"; x.fillRect(a, b, w, h); x.fillStyle = g; x.fillRect(a, b, w, h);
  if (i) { if (!k.mia) x.globalAlpha = .75; cabe(x, i, a + w / 2, b + (h - pie) / 2 + 8, w - 12, h - pie - 10); x.globalAlpha = 1; }
  // un nombre largo va en dos renglones, no más chico
  const t = r.nombre.split(" "), q = r.nombre.length > 11 && t.length > 1 ? t.length - (t.length > 2 && t.at(-1)!.length < 3 ? 2 : 1) : 0, alto = q ? pie * 1.5 : pie;
  x.fillStyle = "#05070fd8"; x.fillRect(a, b + h - alto, w, alto); if (q) { rotulo(x, t.slice(0, q).join(" "), a + w / 2, b + h - pie * .92, w - 22, pie * .64); rotulo(x, t.slice(q).join(" "), a + w / 2, b + h - pie * .3, w - 22, pie * .64); } else rotulo(x, r.nombre, a + w / 2, b + h - pie * .32, w - 22, pie * .68); x.restore();
  x.strokeStyle = k.mia ? filo : "#ffffff50"; x.lineWidth = 3; redondo(x, a + 4, b + 4, w - 8, h - 8, 16); x.stroke();
}

/** `puesta`: si esa carta se ve en su bolsa (tuya, metida y no en la mano). */
export function pinta(lz: HTMLCanvasElement, c: Cara, lado: "izq" | "der", puesta: (c: CartaAlbum) => boolean, llego: () => void) {
  if (c.tipo === "lamina") return pintaLamina(lz, c, lado, llego);
  const x = lz.getContext("2d")!, z = zonas(c), m = ANCHO / 2, filo = filoDe(c); x.clearRect(0, 0, ANCHO, ALTO); textura(x, c, llego);
  const placa = (a: number, b: number, w: number, h: number, r: number, borde = filo) => { x.fillStyle = "#05070fc4"; redondo(x, a, b, w, h, r); x.fill(); x.strokeStyle = borde; x.lineWidth = 3; x.stroke(); };
  const progreso = (y: number) => { const k = "cuenta" in c ? c.cuenta : { mias: 0, total: 0 }; placa(150, y, ANCHO - 300, 44, 22); barra(x, 174, y + 16, ANCHO - 470, k.mias, k.total, filo); x.textAlign = "right"; x.font = letra(32); x.fillStyle = "#fff"; x.fillText(`${k.mias}/${k.total}`, ANCHO - 168, y + 33); };
  const minis = (m2: Cara & { tipo: "mapa" }) => m2.minis.forEach((p, i) => { const r = z[m2.personajes.length + m2.gente.length + i]!; placa(r.x, r.y, r.w, r.h, 10); const u = (r.w - 16) / 3, v = 40; p.huecos.forEach((h, k) => { x.fillStyle = h.carta?.mia ? filo : "#ffffff26"; x.fillRect(r.x + 10 + (k % 3) * u, r.y + 10 + Math.floor(k / 3) * v, u - 4, v - 5); }); rotulo(x, `${i + 1} · ${p.mias}/${p.total}`, r.x + r.w / 2, r.y + r.h - 10, r.w - 10, 25); });
  if (c.tipo === "portada") {
    marca(x, c, m, 210, ANCHO * .74, 250, llego); const n = c.gente.length; x.save(); x.shadowColor = "#000d"; x.shadowBlur = 24;
    [...c.gente.keys()].sort((p, q) => q - p).forEach(i => { const r = c.gente[i]!, k = r.carta, url = k.tipo === "personaje" ? k.tarjeta.foto : null, f = url ? k.mia ? foto(url, llego) : silueta(url, llego) : null, lugar = n > 1 ? [0, -1, 1][i]! : 0; if (f) cabe(x, f, m + lugar * 190, i ? 570 : 590, 300, i ? 350 : 430); }); x.restore();
    progreso(806); const b = BOTON, g = x.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, "#ffe27a"); g.addColorStop(1, "#f5a800"); x.fillStyle = "#6b4300"; redondo(x, b.x, b.y + 8, b.w, b.h, 24); x.fill(); x.fillStyle = g; redondo(x, b.x, b.y, b.w, b.h - 4, 24); x.fill(); rotulo(x, "VER CARTAS", m, b.y + 64, b.w - 40, 60, "#16100a");
  } else if (c.tipo === "mapa") {
    marca(x, c, m, 126, c.apartados.length ? 520 : 440, c.apartados.length ? 170 : 168, llego);
    if (c.apartados.length) {
      progreso(252);
      c.apartados.forEach(a => {
        const r = z.find(q => q.seccion === a.seccion && !q.quien)!, f = TONO[a.seccion]?.[2] ?? a.color; placa(r.x, r.y, r.w, 300, 22, f);
        const g = x.createLinearGradient(r.x, 0, r.x + r.w, 0); g.addColorStop(0, (TONO[a.seccion]?.[0] ?? a.color) + "f0"); g.addColorStop(1, a.color + "00"); x.fillStyle = g; redondo(x, r.x + 2, r.y + 2, r.w - 4, r.h - 6, 20); x.fill();
        const l = a.logo && calcomania(a.logo, llego); if (l) cabe(x, l, r.x + 150, r.y + 52, 250, 88); else if (!a.logo) rotulo(x, a.nombre.toUpperCase(), r.x + 150, r.y + 74, 250, 64);
        rotulo(x, `${a.nombre} · ${a.mias}/${a.total}`, r.x + 466, r.y + 52, 300, 34); barra(x, r.x + 326, r.y + 68, 280, a.mias, a.total, f);
        a.gente.forEach(p => retrato(x, p, z.find(q => q.quien === p && q.y === r.y + 108)!, a.color, f, 36, llego));
      });
    } else if (c.personajes.length) {
      progreso(236);
      c.personajes.forEach((a, i) => {
        const r = z[i]!, f = TONO[a.seccion]?.[2] ?? a.color; retrato(x, a.gente[0]!, r, a.color, f, 46, llego);
        const e = a.logo && imagenLogo(a.logo, llego); if (e) cabe(x, e, r.x + 48, r.y + 48, 72, 72);
        placa(r.x + r.w - 104, r.y + 14, 90, 40, 20, f); rotulo(x, `${a.mias}/${a.total}`, r.x + r.w - 59, r.y + 44, 80, 30);
        barra(x, r.x + 20, r.y + r.h - (a.gente[0]!.nombre.length > 11 && a.gente[0]!.nombre.includes(" ") ? 84 : 62), r.w - 40, a.mias, a.total, f);
      });
      minis(c);
    } else {
      progreso(236); c.gente.forEach((p, i) => retrato(x, p, z[i]!, c.color, filo, 46, llego));
      minis(c);
    }
  } else {
    if (c.logo) { const i = imagenLogo(c.logo, llego); if (i) { x.globalAlpha = .3; cabe(x, i, m, ALTO * .55, ANCHO * .8, ALTO * .5); x.globalAlpha = 1; } }
    placa(120, 32, ANCHO - 240, 62, 31); marca(x, c, 92, 62, 150, 92, llego);
    const t = c.titulo.toUpperCase(), tengo = c.huecos.filter(h => h.carta?.mia).length, hay = c.huecos.filter(h => h.carta).length;
    rotulo(x, t, m + 10, 79, 300, 50); x.textAlign = "right"; x.font = letra(32); x.fillStyle = filo; x.fillText(`${tengo}/${hay}`, ANCHO - 142, 75);
    for (const r of z) bolsa(x, r, !!r.hueco!.carta && puesta(r.hueco!.carta), llego);
  }
  lomo(x, lado);
}
