// Cada carta como imagen, para pegarla en una pieza 3D de la mesa. Dibuja lo mismo que CartaV2.tsx y carta-v2.css (1 unidad = 1 % del
// ancho), en chico y en grande, y el reverso con sus habilidades y su ficha.
import { arteCartaV2, arteComodin, artePersonaje, emblemaCategoria } from "../../app/portadas";
import { fotoEspecial } from "../../content/cartasEspeciales";
import { cartaV2, HABILIDADES, NOMBRE_EDICION, overall, type Edicion } from "../../content/cartasV2";
import { CATEGORIAS, categoriaDe } from "../../content/categoriasPersonajes";
import { numeroAlbum, tresCifras } from "../../personajes/integracion";
import { categoria, COLOR_EDICION, DE_HABILIDAD, fichaDe, IDEA, LAPIZ, logoDe, logoDebut, logoSaga, tipoDe, urlArte } from "../../personajes/niveles/paraAlbum";
import { logoCarta, nivelDe } from "../CartaV2";
import type { CartaAlbum } from "../coleccionDatos";
import { acomodaNombre } from "../nombreCarta";

type Ctx = CanvasRenderingContext2D;
const RUSSO = '"Russo One", sans-serif', BARLOW = '"Barlow Condensed", sans-serif', NUNITO = "Nunito, sans-serif";
const METAL: Readonly<Record<Edicion, readonly string[]>> = { comun: ["#6d737c", "#f2f4f7", "#8b919b", "#e6e9ee"], poco: ["#17603c", "#d9c48a", "#2f9e4a", "#e9dcae"], rara: ["#0e2f9a", "#dfe9f8", "#2f6dff", "#bcd6ff"],
  epica: ["#5a20c8", "#f3d6ff", "#a14dff", "#e9c2ff"], legendaria: ["#7a4a10", "#ffedb8", "#c98a35", "#fff3cf"], unica: ["#7a4a10", "#ffedb8", "#c98a35", "#fff3cf"] };

let letras: Promise<unknown> | null = null;
const conLetras = () => letras ??= Promise.all([document.fonts?.load(`20px ${RUSSO}`, "A1"), document.fonts?.load(`700 20px ${BARLOW}`, "A1"), document.fonts?.load(`italic 800 20px ${BARLOW}`, "A1"), document.fonts?.load(`700 20px ${NUNITO}`, "a")]).catch(() => {});
const chicas = new Map<string, Promise<ImageBitmap | null>>();
async function baja(url: string): Promise<ImageBitmap | null> {
  for (const cache of ["default", "reload"] as const) { // si el navegador la guardó sin permiso para dibujarla, se pide otra vez
    try { const r = await fetch(url, { cache }); if (r.ok) return await createImageBitmap(await r.blob()); } catch { /* otra vez */ }
  }
  return null;
}
/** Logos y emblemas se repiten en muchas cartas: se bajan una vez. */
const comun = (url: string) => { let p = chicas.get(url); if (!p) chicas.set(url, p = baja(url)); return p; };

const metal = (x: Ctx, e: Edicion, r: number, cx: number, cy: number) => { const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r), m = METAL[e]; [0, .35, .6, 1].forEach((p, k) => g.addColorStop(p, m[k]!)); return g; };
const caja = (x: Ctx, a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
function letra(x: Ctx, t: string, a: number, b: number, fuente: string, color: string, alinea: CanvasTextAlign = "left", sombra = .4) {
  x.font = fuente; x.textAlign = alinea; x.textBaseline = "middle"; if (sombra) { x.fillStyle = "#000a"; x.fillText(t, a, b + sombra); } x.fillStyle = color; x.fillText(t, a, b);
}
function dentro(x: Ctx, i: ImageBitmap, a: number, b: number, w: number, h: number, izq = false, medio = false) { const k = Math.min(w / i.width, h / i.height), W = i.width * k, H = i.height * k; x.drawImage(i, izq || medio ? a : a + (w - W) / 2, izq ? b : b + (h - H) / 2, W, H); }
function circulo(x: Ctx, cx: number, cy: number, r: number, grueso: number, e: Edicion, total: number, color: string, tam: number) {
  x.fillStyle = metal(x, e, r, cx, cy); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  const R = r * .86; x.fillStyle = "#2a2e3b"; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  x.fillStyle = color; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + total / 100 * Math.PI * 2); x.fill();
  const g = x.createRadialGradient(cx, cy - r * .3, 0, cx, cy, R); g.addColorStop(0, "#2b3042"); g.addColorStop(.72, "#0a0c13"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R - grueso, 0, 7); x.fill();
  letra(x, String(total), cx, cy + tam * .06, `${tam}px ${RUSSO}`, "#fff", "center");
}
const lienzo = (ancho: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement("canvas"); c.width = ancho; c.height = Math.round(ancho * 1.4); const x = c.getContext("2d")!; x.scale(ancho / 100, ancho / 100); x.imageSmoothingQuality = "high"; return [c, x]; };

const arteDe = (c: CartaAlbum): string | null => c.tipo === "personaje" ? arteCartaV2(c.id)?.arte ?? artePersonaje(c.id) : c.tipo === "coleccionable" ? fotoEspecial(c.id) : arteComodin(c.id) ?? `${import.meta.env.BASE_URL}arte/tienda/${c.comodin.arte}`;

function sinArte(c: CartaAlbum, x: Ctx) {
  const m = METAL[c.edicion], g = x.createLinearGradient(0, 0, 100, 140), n = acomodaNombre(c.nombre, 80, 12, 7, 9); g.addColorStop(0, "#27304c"); g.addColorStop(1, "#10131f"); x.fillStyle = g; x.fillRect(0, 0, 100, 140);
  x.lineWidth = 3; x.strokeStyle = m[2]!; caja(x, 3.5, 3.5, 93, 133, 4); x.stroke(); n.lineas.forEach((t, k) => letra(x, t, 50, 70 + (k - (n.lineas.length - 1) / 2) * n.letra * 1.05, `italic 800 ${n.letra * 1.15}px ${BARLOW}`, "#fff", "center"));
}
/** El frente de una carta. `grande`: para verla de cerca. `falta`: su imagen no llegó y va solo el nombre. */
export async function frente(c: CartaAlbum, grande: boolean): Promise<{ lz: HTMLCanvasElement; falta?: boolean }> {
  await conLetras();
  const [lz, x] = lienzo(grande ? 760 : 320); x.fillStyle = "#12141d"; x.fillRect(0, 0, 100, 140);
  const url = arteDe(c), i = url ? await baja(url) : null; if (!i) { sinArte(c, x); return { lz, falta: true }; }
  x.drawImage(i, 0, 0, 100, 140); i.close();
  const v = c.tipo === "personaje" && arteCartaV2(c.id) ? cartaV2(c.id) : undefined; if (!v || c.tipo !== "personaje") return { lz };
  const n = numeroAlbum(c.id), [nivel, color] = nivelDe(c.id), total = overall(v), e = v.edicion, marco = e === "rara" || e === "epica";
  const tinta = e === "epica" ? "#fbefff" : e === "legendaria" ? "#ffe9b0" : "#fff";
  if (!grande) {
    const m = acomodaNombre(v.nombre, e === "rara" ? 66 : 72, 9.4, 4.7, 4.7); m.lineas.forEach((t, k) => letra(x, t.toUpperCase(), 50, 130 + (k - (m.lineas.length - 1) / 2) * m.letra, `${m.letra}px ${RUSSO}`, tinta, "center"));
    circulo(x, 16.5, 16.5, 13.5, 2, e, total, color, 12);
    if (n) { x.font = `700 8.6px ${BARLOW}`; const t = tresCifras(n), w = x.measureText(t).width + 4; x.fillStyle = "#0c0e15e0"; caja(x, 96 - w, 4.2, w, 10.6, 1.6); x.fill(); letra(x, t, 96 - w / 2, 9.9, `700 8.6px ${BARLOW}`, "#f2f4f8", "center", 0); }
    return { lz };
  }
  const cat = CATEGORIAS.find(k => k.id === categoriaDe(c.id)), urlCat = cat && emblemaCategoria(cat.id), [logo, emblema] = await Promise.all([comun(logoCarta(c.tarjeta)), urlCat ? comun(urlCat) : null]);
  if (logo) { x.shadowColor = "#000c"; x.shadowBlur = 6; dentro(x, logo, marco ? 12 : e === "legendaria" ? 7 : 9.5, marco ? 13 : e === "legendaria" ? 7 : 9.8, 22, 13, true); x.shadowBlur = 0; }
  if (n) { x.font = `700 5.2px ${BARLOW}`; const t = tresCifras(n), w = x.measureText(t).width + 3.4, d = 100 - (marco ? 10.5 : e === "legendaria" ? 6.5 : 7.5), y = marco ? 12 : e === "legendaria" ? 6.7 : 9; x.fillStyle = "#0c0e15e0"; caja(x, d - w, y, w, 7.2, 1); x.fill(); letra(x, t, d - w / 2, y + 3.9, `700 5.2px ${BARLOW}`, "#f2f4f8", "center", 0); }
  if (emblema) { const r = 10, cx = 13.2, cy = 128.7; x.fillStyle = metal(x, e, r, cx, cy); x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(cx + r * Math.sin(k * Math.PI / 3), cy - r * Math.cos(k * Math.PI / 3)); x.fill(); dentro(x, emblema, cx - r, cy - r, r * 2, r * 2); }
  const m = acomodaNombre(v.nombre, 40 + (nivel ? 0 : 9), 6.4, 3.7, 4.3), conReal = v.real && m.lineas.length < 2;
  m.lineas.forEach((t, k) => letra(x, t.toUpperCase(), 23.5, 130 - (conReal ? 1.7 : 0) + (k - (m.lineas.length - 1) / 2) * m.letra * 1.08, `${m.letra}px ${RUSSO}`, tinta));
  if (conReal) letra(x, v.real!, 23.5, 130 + m.letra * .62, `700 ${Math.max(2.7, Math.min(3.3, m.letra * .72))}px ${BARLOW}`, "#ffffffdd", "left", .2);
  if (nivel) letra(x, nivel.toUpperCase(), 77.5, 130.4, `700 4px ${BARLOW}`, color, "right");
  circulo(x, 87.6, 129, 9, 1.3, e, total, color, 8);
  return { lz };
}

/** Parte un texto en renglones que caben en `w`; lo que no cabe en `max` termina en puntos. */
export function renglones(mide: (t: string) => number, texto: string, w: number, max: number): string[] {
  const r: string[] = []; let va = "";
  for (const p of texto.split(/\s+/)) { const t = va ? va + " " + p : p; if (mide(t) <= w || !va) va = t; else { r.push(va); va = p; } }
  if (va) r.push(va);
  if (r.length <= max) return r;
  const u = r.slice(0, max); let f = u[max - 1]!; while (f && mide(f + "…") > w) f = f.slice(0, -1); u[max - 1] = f.replace(/[\s,.;:]+$/, "") + "…"; return u;
}
/** El reverso: el mismo del selector de personajes (`.dorso` en niveles.css y plantillas.ts), pasado a imagen. `1em` = 3.55 % del ancho.
 *  Las portadas y las tácticas usan ese mismo acomodo con sus datos. */
export async function reverso(c: CartaAlbum, ambiente: string): Promise<HTMLCanvasElement> {
  await conLetras();
  const [lz, x] = lienzo(900), tono = COLOR_EDICION[c.edicion], t = c.tipo === "personaje" ? c.tarjeta : undefined, v = t && cartaV2(c.id), f = t && fichaDe(t.id), s = c.tipo === "coleccionable" ? c.especial : undefined, cat = t && categoria(t.id), total = v ? overall(v) : null, nivel = t ? nivelDe(t.id)[1] : tono;
  const trae = (u: string | null | undefined) => u ? comun(u) : null, suSaga = c.tipo === "comodin" ? null : urlArte(logoSaga(c.saga)), [logo, icono, debut] = await Promise.all([trae(t ? urlArte(logoDe(t)) : suSaga), trae(cat?.icono), trae(t ? urlArte(logoDebut(t)) : suSaga)]);
  type Fila = [ImageBitmap | string | null, string, string]; const filas: Fila[] = [], pon = (i: Fila[0], n: string, d?: string) => { if (d) filas.push([i, n, d]); };
  if (f) { pon(debut, t!.saga === "futbol" ? "Debut" : "Primera aparición", f.primera.replace(/^Debut con/, "Con")); pon(LAPIZ, "Creado por", f.autores); pon(IDEA, "Dato curioso", f.dato); }
  if (s) { pon(debut, s.primera ? "Primera aparición" : "Fecha", s.primera ? `${s.primera} · ${s.fecha}` : s.fecha); pon(LAPIZ, "Creado por", s.autores); pon(IDEA, "Dato curioso", s.dato); }
  const q = f?.descripcion ?? (s ? s.personajes : c.tipo === "comodin" ? c.comodin.efecto : ""), renglon = [t ? tipoDe(t) : s ? [s.tipo, s.numero].filter(Boolean).join(" · ") : "Táctica", NOMBRE_EDICION[c.edicion]] as const;
  // Fondo y marco
  x.fillStyle = "#ffd23f"; x.fillRect(0, 0, 100, 140); x.fillStyle = tono; caja(x, .9, .9, 98.2, 138.2, 3.2); x.fill();
  const fondo = (k: string) => { x.fillStyle = k; caja(x, 2.4, 2.4, 95.2, 135.2, 1.9); x.fill(); }; fondo("#10131f"); x.globalAlpha = .46; fondo(ambiente); x.globalAlpha = 1;
  const g = x.createLinearGradient(32, 3, 62, 115); g.addColorStop(0, "#0c0f1a00"); g.addColorStop(.58, "#0c0f1a"); fondo("#0000"); x.fillStyle = g; x.fill();

  const X = 7.4, W = 85.2, Y = 7.5, H = 125.5, ancho = (fuente: string) => (k: string) => { x.font = fuente; return x.measureText(k).width; }, mas = (k: number) => `italic 800 ${k}px ${BARLOW}`, texto = (k: number) => `600 ${k}px ${NUNITO}`;
  /** Cada bloque con su alto; lo que sobra se reparte entre ellos. */
  const arma = (em: number) => {
    const b: { h: number; dibuja: (y: number) => void }[] = [];
    b.push({ h: 11, dibuja: y => { if (logo) dentro(x, logo, X, y, 32, 11, false, true); if (total !== null) letra(x, String(total), X + W, y + 5.9, mas(2.7 * em), nivel, "right", 0); } });
    const t2 = 2.15 * em, nombre = renglones(ancho(mas(t2)), (v?.nombre ?? c.nombre).toUpperCase(), W, 3); b.push({ h: nombre.length * t2 + (v?.real ? 1.4 * em : 0), dibuja: y => { nombre.forEach((l, k) => letra(x, l, X, y + (k + .54) * t2, mas(t2), "#fff", "left", 0)); if (v?.real) letra(x, v.real, X, y + nombre.length * t2 + .78 * em, texto(1.08 * em), "#ffffffcf", "left", 0); } });
    const t3 = 1.25 * em, ic = icono ? 1.9 * t3 : 0; b.push({ h: Math.max(ic, t3 * 1.2), dibuja: y => { const m = Math.max(ic, t3 * 1.2) / 2; if (icono) dentro(x, icono, X, y, ic, ic); const a = X + (icono ? ic + .6 * t3 : 0), w = ancho(mas(t3))(renglon[0].toUpperCase()); letra(x, renglon[0].toUpperCase(), a, y + m, mas(t3), "#fff", "left", 0); letra(x, renglon[1].toUpperCase(), a + w + .6 * t3, y + m, mas(t3), tono, "left", 0); } });
    if (q) { const k = (c.tipo === "comodin" ? 1.5 : 1.08) * em, l = renglones(ancho(texto(k)), q, W, 99); b.push({ h: l.length * k * 1.35, dibuja: y => l.forEach((r, i) => letra(x, r, X, y + (i + .5) * k * 1.35, texto(k), "#fff", "left", 0)) }); }
    if (filas.length) {
      const l = filas.map(([i, n, d]) => { const r = renglones(ancho(texto(em)), d, W - 5.5 * em, 99); return { i, n, r, h: Math.max(2.7 * em, 1.19 * em + r.length * 1.35 * em) }; });
      b.push({ h: l.reduce((a, r) => a + r.h, 0) + (l.length - 1) * .6 * em, dibuja: y => { for (const r of l) { const m = y + r.h / 2, a = X + 5.5 * em; if (typeof r.i === "string") trazo(r.i, X + 1.25 * em, m - 1.05 * em, 2.1 * em, "#ffd23f"); else if (r.i) dentro(x, r.i, X, m - 1.35 * em, 4.6 * em, 2.7 * em); let z = m - (1.19 * em + r.r.length * 1.35 * em) / 2; letra(x, r.n.toUpperCase(), a, z + .6 * em, mas(1.08 * em), "#ffffffc9", "left", 0); z += 1.19 * em; for (const k of r.r) { letra(x, k, a, z + .68 * em, texto(em), "#fff", "left", 0); z += 1.35 * em; } y += r.h + .6 * em; } } });
    }
    if (v) { const k = .95 * em, fila = 2.35 * k, w = (W - 1.4 * em) / 2; b.push({ h: 3 * fila + .6 * em, dibuja: y => HABILIDADES.forEach((n, i) => { const a = X + (i % 2) * (w + 1.4 * em), z = y + Math.floor(i / 2) * (fila + .3 * em), p = v.habilidades[i] ?? 0; trazo(DE_HABILIDAD[i]!, a, z + .1 * k, 1.4 * k, "#fff"); letra(x, n, a + 2 * k, z + .82 * k, texto(k), "#fff", "left", 0); letra(x, String(p), a + w, z + .84 * k, mas(1.25 * k), "#fff", "right", 0); x.fillStyle = "#ffffff26"; caja(x, a, z + 1.72 * k, w, .36 * k, .18 * k); x.fill(); if (p > 1) { x.fillStyle = nivel; caja(x, a, z + 1.72 * k, w * p / 100, .36 * k, .18 * k); x.fill(); } }) }); }
    return b;
  };
  const trazo = (d: string, a: number, b: number, w: number, color: string) => { x.save(); x.translate(a, b); x.scale(w / 24, w / 24); x.lineWidth = 2; x.lineCap = x.lineJoin = "round"; x.strokeStyle = color; x.stroke(new Path2D(d)); x.restore(); };
  let b = arma(3.55); for (let em = 3.4; em > 2.3 && b.reduce((n, k) => n + k.h, 0) + (b.length - 1) * 2.2 > H; em -= .15) b = arma(em); // las fichas largas, con letra un poco menor
  const sobra = (H - b.reduce((n, k) => n + k.h, 0)) / Math.max(1, b.length - 1), hueco = v ? sobra : Math.min(sobra, 9); let y = Y; for (const k of b) { k.dibuja(y); y += k.h + hueco; }
  return lz;
}

/** La etiqueta del acrílico: nombre, edición y número de verdad. No lleva calificación: nadie la gradeó. Mide 1.06 x .25 cartas. */
export async function etiqueta(c: CartaAlbum): Promise<HTMLCanvasElement> {
  await conLetras();
  const lz = document.createElement("canvas"); lz.width = 848; lz.height = 200; const x = lz.getContext("2d")!; x.scale(8, 8);
  const n = c.tipo === "personaje" ? numeroAlbum(c.id) : 0, m = METAL[c.edicion], g = x.createLinearGradient(0, 0, 106, 25); [0, .35, .6, 1].forEach((p, k) => g.addColorStop(p, m[k]!));
  x.fillStyle = g; x.fillRect(0, 0, 106, 25); x.fillStyle = "#f6f3ea"; x.fillRect(1.3, 1.3, 103.4, 22.4); x.fillStyle = COLOR_EDICION[c.edicion]; x.fillRect(1.3, 1.3, 3, 22.4);
  const W = n ? 72 : 94, nombre = acomodaNombre(c.nombre, W, 9, 5, 6.5), L = nombre.letra * 1.12;
  nombre.lineas.forEach((t, k) => letra(x, t.toUpperCase(), 8, (nombre.lineas.length > 1 ? 7.4 : 8.8) + (k - (nombre.lineas.length - 1) / 2) * L * .92, `italic 800 ${L}px ${BARLOW}`, "#14161f", "left", 0));
  letra(x, NOMBRE_EDICION[c.edicion].toUpperCase(), 8, 19.2, `700 5.6px ${BARLOW}`, "#4a4f5e", "left", 0);
  if (n) letra(x, tresCifras(n), 101, 13.2, `12px ${RUSSO}`, "#14161f", "right", 0);
  return lz;
}
