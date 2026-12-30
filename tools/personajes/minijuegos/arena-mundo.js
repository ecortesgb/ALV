// ALV Arena (prototipo): cómo se ve el lugar. Todo se dibuja con código, sin descargas. Las cajas con las que se choca viven en arena.ts;
// lo que aquí se agrega (marcos, letreros, grúas, barco, ciudad) es solo adorno y no estorba.
// Calidad: ultra, alta → media → baja; cada ajuste se puede mover por separado (arena-graficos.js). Sin brillo se dibuja directo. Para fijarla: ?calidad=ultra|alta|media|baja.
import { pintaCalles } from "./arena-calles-dibujo.js";
import { crearFondo } from "./arena-fondo.js";
import { PISOS_PUERTO } from "/src/personajes/minijuegos/arena-zonas.ts";
import { ADORNOS, CALLES, CAJAS, cajasEn, EDIFICIOS, ESCALERAS, ESCONDITES, girar, MAPA, MEDIO, MEDIO_PUERTO, TECHOS } from "/src/personajes/minijuegos/arena-mapa.ts";
import { juntar } from "./arena-armas.js";
import { crearVegetacion, plastico } from "./arena-arboles.js";
import { crearNubes, NUBES_EN_CIELO, RAYOS_SOL } from "./arena-cielo.js";
import { crearLiso } from "./arena-extras.js";
import { vestirValle } from "./arena-valle.js";
import { CLIMAS, crearFocos } from "./arena-clima.js";
import { crearLluvia, planoMexico, vestirMexico } from "./arena-mexico.js";
const T = window.THREE, lin = h => new T.Color(h).convertSRGBToLinear(), V = (x, y, z) => new T.Vector3(x, y, z);
/** Color de cada caja: también lo usa el mapa chico. */
export const COLORES = ["#d3c7ae", "#c08542", "#8f5c36", "#c23b30", "#2c6fb5", "#2f9358", "#d9dcdc", "#8a929b", "#5aa552", "#8d9298", "#e0457b", "#f0b52e", "#2b9db0", "#e8702a", "#7a4bb0", "#efe2c4", "#d99a86", "#d9cfb4", "#f2efe6", "#4f9a7a",
  // El valle (del 20 en adelante; su lugar es `C` en arena-mapa-valle.ts).
  "#a96e3c", "#7a4e2c", "#9aa0a6", "#2fb7b0", "#3a6fc4", "#b9834a", "#f2c14e", "#c8452f", "#efdcb4", "#8cc5e6", "#9fd6a8", "#b8322a", "#2c4a73", "#e4e0d6", "#8b9bb0", "#d0805a", "#8fae3a", "#b3ab97", "#e3bd4f"];
/** Cuánto se recorrió la orilla cuando el mapa creció. */
const K = MEDIO - MEDIO_PUERTO, cercaDe = (x, z, m) => [...new Set([-m, m].flatMap(a => [-m, m].flatMap(b => cajasEn(x + a, z + b))))];

// ---------- Ruido y texturas ----------
const azar = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Ruido que se repite cada `p` celdas: la textura no enseña la unión. */
function ruido(x, y, p) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = n => ((n % p) + p) % p, a = azar(m(i), m(j)), b = azar(m(i + 1), m(j)), c = azar(m(i), m(j + 1)), d = azar(m(i + 1), m(j + 1)); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const nubes = (u, v, p) => ruido(u * p, v * p, p) * 0.5 + ruido(u * p * 2, v * p * 2, p * 2) * 0.3 + ruido(u * p * 4, v * p * 4, p * 4) * 0.2;
const paso = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** De una función (u, v) → [alto, tono, aspereza] saca color, relieve y aspereza. `mide`: cuántas unidades del mundo cubre. */
function textura(w, h, mide, relieve, f) {
  const alto = new Float32Array(w * h), lienzos = [0, 1, 2].map(() => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }), cx = lienzos.map(c => c.getContext("2d")), im = cx.map(c => c.createImageData(w, h));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, [a, t, r] = f((x + 0.5) / w, 1 - (y + 0.5) / h), k = i * 4, tt = Array.isArray(t) ? t : [t, t, t]; alto[i] = a; for (let n = 0; n < 3; n++) { im[0].data[k + n] = Math.max(0, Math.min(1, tt[n])) * 255; im[2].data[k + n] = Math.max(0.03, Math.min(1, r)) * 255; } im[0].data[k + 3] = im[1].data[k + 3] = im[2].data[k + 3] = 255; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = (a, b) => alto[((b + h) % h) * w + ((a + w) % w)], dx = (e(x - 1, y) - e(x + 1, y)) * relieve, dy = (e(x, y + 1) - e(x, y - 1)) * relieve, l = Math.hypot(dx, dy, 1), k = (y * w + x) * 4; im[1].data[k] = (dx / l * 0.5 + 0.5) * 255; im[1].data[k + 1] = (dy / l * 0.5 + 0.5) * 255; im[1].data[k + 2] = (1 / l * 0.5 + 0.5) * 255; }
  const [map, normalMap, roughnessMap] = lienzos.map((c, i) => { cx[i].putImageData(im[i], 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / mide[0], 1 / mide[1]); if (!i) t.encoding = T.sRGBEncoding; return t; });
  return { map, normalMap, roughnessMap };
}
const TEX = {
  // Ladrillo de 2 × 1: orilla redondeada, marcas finas de uso.
  ladrillo: () => textura(512, 256, [4, 2], 5, (u, v) => { const f = Math.floor(v * 2), a = ((u * 2 + f * 0.5) % 1 + 1) % 1, b = (v * 2) % 1, d = Math.min(Math.min(a, 1 - a) * 2, Math.min(b, 1 - b)), n = nubes(u, v, 8), ray = ruido(u * 90, v * 6, 90) > 0.93 ? 0.05 : 0; return [paso(0, 0.075, d) + n * 0.02, 0.86 + n * 0.14 - (1 - paso(0, 0.03, d)) * 0.42, 0.3 + n * 0.22 + ray + (1 - paso(0, 0.05, d)) * 0.4]; }),
  // Lámina acanalada con pintura gastada.
  lamina: () => textura(512, 512, [4, 4], 9, (u, v) => { const o = (u * 8) % 1, c = paso(0.08, 0.22, o) - paso(0.58, 0.72, o), n = nubes(u, v, 6), g = nubes(u * 1, v * 1 + 0.37, 14), gasto = paso(0.7, 0.78, g) * (0.35 + 0.4 * paso(0.3, 0.7, n)); const t = 0.8 + n * 0.2 - (c < 0.5 ? 0.08 : 0); return [c * 0.9 - gasto * 0.06, [t * (1 - gasto * 0.35), t * (1 - gasto * 0.62), t * (1 - gasto * 0.75)], 0.38 + n * 0.2 + gasto * 0.4]; }),
  // Tablas con veta.
  madera: () => textura(512, 512, [2.4, 1.5], 5, (u, v) => { const t = Math.floor(v * 4), b = (v * 4) % 1, d = Math.min(b, 1 - b), ve = ruido(u * 5 + t * 1.7, v * 70, 1e6), nudo = nubes(u + t * 0.31, v, 5), c = 0.74 + ve * 0.17 + azar(t, 3) * 0.12 - paso(0.62, 0.75, nudo) * 0.18 - (1 - paso(0, 0.05, d)) * 0.5; return [paso(0, 0.06, d) + ve * 0.12, [c, c * 0.97, c * 0.92], 0.6 + ve * 0.25]; }),
  concreto: () => textura(512, 512, [5, 5], 2.4, (u, v) => { const n = nubes(u, v, 7), f = ruido(u * 120, v * 120, 120), poro = ruido(u * 50, v * 50, 50) > 0.9 ? 1 : 0, mancha = nubes(u + 0.5, v, 3), t = 0.72 + n * 0.2 + f * 0.05 - poro * 0.14 - paso(0.55, 0.8, mancha) * 0.12; return [n * 0.3 + f * 0.12 - poro * 0.5, t, 0.72 + n * 0.2]; }),
  // Placa antiderrapante.
  placa: () => textura(256, 256, [1, 1], 4, (u, v) => { const a = (u * 4) % 1 - 0.5, b = (v * 4) % 1 - 0.5, s = (Math.floor(u * 4) + Math.floor(v * 4)) % 2 ? 1 : -1, x = (a + s * b) * 0.7, y = (a - s * b) * 0.7, r = 1 - paso(0.6, 1, Math.hypot(x / 0.1, y / 0.36)), o = Math.min(u, 1 - u, v, 1 - v), n = nubes(u, v, 6); return [r * 0.8 + paso(0, 0.03, o) * 0.7, 0.8 + n * 0.16 + r * 0.05 - (1 - paso(0, 0.025, o)) * 0.4, 0.42 + n * 0.2 - r * 0.1]; }),
  asfalto: () => textura(512, 512, [6, 6], 2.6, (u, v) => { const f = ruido(u * 170, v * 170, 170), g = ruido(u * 80, v * 80, 80), n = nubes(u, v, 5); return [f * 0.5 + g * 0.4, 0.78 + f * 0.13 + n * 0.12, 0.82 + g * 0.14]; }),
};
/** Dibujo del piso visto desde arriba: calles, líneas, zonas. Es igual girado media vuelta, como el mapa. Regresa el color y dónde hay botones de placa. */
function planoPiso(lado) {
  const hace = l => { const c = document.createElement("canvas"); c.width = c.height = l; const g = c.getContext("2d"); g.scale(l / 90, l / 90); g.translate(45, 45); return [c, g]; }, [c, g] = hace(lado), [cm, m] = hace(512);
  const dos = f => { for (const s of [0, Math.PI]) { g.save(); g.rotate(s); m.save(); m.rotate(s); f(); g.restore(); m.restore(); } };
  g.fillStyle = "#5b6167"; g.fillRect(-45, -45, 90, 90); m.fillStyle = "#000"; m.fillRect(-45, -45, 90, 90);
  const placa = (x, z, w, d, color) => { g.fillStyle = color; g.fillRect(x, z, w, d); m.fillStyle = "#fff"; m.fillRect(x, z, w, d); g.strokeStyle = "#0004"; g.lineWidth = 0.12; g.strokeRect(x, z, w, d); };
  dos(() => { placa(-45, 41, 90, 4, "#a3a9ab"); placa(41, -45, 4, 90, "#a3a9ab"); placa(35, 35, 10, 10, "#56a05c"); placa(35, -45, 8, 9, "#56a05c"); placa(-37, 16, 18, 18, "#c4b48f"); placa(-21, -9, 11, 13, "#b3b8ba"); placa(-10, -10, 20, 10, "#c9b98f"); placa(7, 20, 16, 4, "#6f9f5d"); });
  const linea = (color, ancho, pts, raya = []) => { g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(raya); g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); g.setLineDash([]); };
  dos(() => {
    linea("#f3f0e2", 0.22, [[-41, 12], [41, 12]], [2.2, 1.6]); linea("#f3f0e2", 0.22, [[26, 41], [26, -12]], [2.2, 1.6]); linea("#f2b921", 0.2, [[-41, 40.4], [34, 40.4]]); linea("#f2b921", 0.2, [[40.4, 34], [40.4, -35]]);
    for (let i = 0; i < 6; i++) { g.fillStyle = "#f0ede0"; g.fillRect(-3.6 + i * 1.25, 10.4, 0.7, 3.4); } // paso de peatones
    for (let i = 0; i < 5; i++) linea("#f3f0e2", 0.16, [[27.5 + i * 2.6, 28.5], [27.5 + i * 2.6, 33.5]]); // cajones
    g.save(); g.beginPath(); g.rect(-31.5, 13.6, 7, 1.8); g.clip(); for (let i = -4; i < 12; i++) { g.fillStyle = i % 2 ? "#23262b" : "#f2b921"; g.beginPath(); g.moveTo(-32 + i, 16); g.lineTo(-31 + i, 16); g.lineTo(-29.6 + i, 13); g.lineTo(-30.6 + i, 13); g.fill(); } g.restore();
    g.fillStyle = "#f3f0e2"; for (const [x, z, a] of [[14, 15.5, 0], [29, 0, -1.57]]) { g.save(); g.translate(x, z); g.rotate(a); g.beginPath(); g.moveTo(1.6, 0); g.lineTo(0.2, -1); g.lineTo(0.2, -0.32); g.lineTo(-1.8, -0.32); g.lineTo(-1.8, 0.32); g.lineTo(0.2, 0.32); g.lineTo(0.2, 1); g.fill(); g.restore(); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = 'italic 800 5px "Barlow Condensed",sans-serif'; g.fillStyle = "#f3f0e2"; g.fillText("ALV", 33, 38.4 - 4); g.font = 'italic 800 3.4px "Barlow Condensed",sans-serif'; g.fillStyle = "#f2b921"; g.fillText("MUELLE 1", -4, 32.4);
  });
  g.strokeStyle = "#f3f0e2"; g.lineWidth = 0.28; g.beginPath(); g.arc(0, 0, 12.4, 0, 7); g.stroke();
  // Desgaste: la pintura se come con motas; huellas de llanta y manchas de aceite.
  const r = (i, k) => azar(i, k); for (let i = 0; i < 5200; i++) { g.fillStyle = r(i, 1) > 0.4 ? "rgba(80,86,92,.5)" : "rgba(40,43,48,.32)"; const s = 0.03 + r(i, 2) * 0.13; g.fillRect(r(i, 3) * 90 - 45, r(i, 4) * 90 - 45, s * (1 + r(i, 5) * 3), s); }
  for (let i = 0; i < 34; i++) { const x = r(i, 6) * 84 - 42, z = r(i, 7) * 84 - 42, l = 0.7 + r(i, 8) * 2.2, d = g.createRadialGradient(x, z, 0, x, z, l); d.addColorStop(0, "rgba(22,24,28,.42)"); d.addColorStop(0.6, "rgba(22,24,28,.24)"); d.addColorStop(1, "rgba(22,24,28,0)"); g.fillStyle = d; g.fillRect(x - l, z - l, l * 2, l * 2); }
  g.lineCap = "round"; for (let i = 0; i < 12; i++) { const x = r(i, 9) * 70 - 35, z = r(i, 10) * 70 - 35, a = r(i, 11) * 6.28, k = 5 + r(i, 12) * 8; for (const s of [-0.7, 0.7]) { g.strokeStyle = "rgba(20,22,26,.2)"; g.lineWidth = 0.34; g.beginPath(); g.arc(x, z, k + s, a, a + 0.9 + r(i, 13)); g.stroke(); } }
  { const im = m.getImageData(0, 0, 512, 512), d = im.data; for (let i = 0; i < 512 * 512; i++) d[i * 4 + 1] = nubes((i % 512) / 512, Math.floor(i / 512) / 512, 12) * 255; m.putImageData(im, 0, 0); } // verde: dónde hay charcos
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 16; const tm = new T.CanvasTexture(cm); return [t, tm];
}
/** El piso de alrededor del puerto: calles, pasto, tierra, vías y pista. */
function planoMapa(lado) {
  const L = 2 * MEDIO, hace = l => { const c = document.createElement("canvas"); c.width = c.height = l; const g = c.getContext("2d"); g.scale(l / L, l / L); g.translate(MEDIO, MEDIO); return [c, g]; }, [c, g] = hace(lado), [cm, m] = hace(1024), r = azar;
  const cubre = (x, z, w, d, color, placa = false) => { g.fillStyle = color; g.fillRect(x, z, w, d); m.fillStyle = placa ? "#fff" : "#000"; m.fillRect(x, z, w, d); if (placa) { g.strokeStyle = "#0003"; g.lineWidth = 0.15; for (let a = x; a < x + w; a += 16) for (let b = z; b < z + d; b += 16) g.strokeRect(a, b, Math.min(16, x + w - a), Math.min(16, z + d - b)); } };
  const linea = (color, ancho, pts, raya = []) => { g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(raya); g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); g.setLineDash([]); };
  cubre(-MEDIO, -MEDIO, L, L, "#5b6167");
  cubre(54, -44, 46, 92, "#57a04f", true); cubre(-100, -44, 46, 92, "#57a04f", true); // bosque y parque
  cubre(54, 54, 46, 46, "#b08d5b"); cubre(66, 68, 16, 16, "#c9c3b4", true); // obra
  cubre(54, -100, 46, 46, "#68ab58", true); cubre(47, -78, 53, 12, "#565c63"); for (const [x, z] of [[60, -58], [78, -58], [60, -86], [78, -86]]) cubre(x - 6, z - 5, 12, 10, "#c4b48f", true); cubre(88, -78, 12, 12, "#c4b48f", true); // barrio
  cubre(-42, 56, 84, 44, "#b9b2a2", true); cubre(-42, 69.5, 84, 6, "#565c63"); cubre(-6, 68, 12, 12, "#d8cfb8", true); cubre(-1.5, 54, 5, 14, "#d8cfb8", true); // centro
  cubre(-42, -100, 84, 40, "#8b8272"); for (const z of [-70, -79]) { for (let x = -42; x < 42; x += 1.5) { g.fillStyle = "#5d4630"; g.fillRect(x, z - 1.7, 0.7, 3.4); } } cubre(-42, -100, 84, 15, "#b9b2a2", true); // estación
  cubre(-100, -100, 46, 46, "#8f969c"); cubre(-78, -100, 24, 46, "#474c53"); linea("#f3f0e2", 0.5, [[-66, -99], [-66, -55]], [4, 3]); for (const x of [-77, -55]) linea("#f3f0e2", 0.3, [[x, -99], [x, -55]]); for (let i = 0; i < 7; i++) { g.fillStyle = "#f3f0e2"; g.fillRect(-75 + i * 2.8, -98.5, 1.4, 6); } // aeródromo
  for (const x of [-96, -84, -72, -60]) linea("#f2b921", 0.25, [[x, 56], [x, 98]]); linea("#f2b921", 0.25, [[-98, 70], [-54, 70]], [2, 1.4]);
  for (const [x, z, w, d, color, placa] of PISOS_PUERTO) cubre(x, z, w, d, color, placa);
  for (const z of [-117, -139]) { for (let x = -44; x < 44; x += 1.5) { g.fillStyle = "#5d4630"; g.fillRect(x, z - 1.7, 0.7, 3.4); } }
  pintaCalles(g, CALLES, m);
  linea("#f3f0e2", 0.22, [[54, -72], [98, -72]], [2.4, 2]); linea("#f3f0e2", 0.22, [[-41, 72.5], [-7, 72.5]], [2.4, 2]); linea("#f3f0e2", 0.22, [[7, 72.5], [41, 72.5]], [2.4, 2]);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r(i, 21) > 0.4 ? "rgba(90,96,100,.32)" : "rgba(30,33,36,.22)"; const k = 0.06 + r(i, 22) * 0.2; g.fillRect(r(i, 23) * L - MEDIO, r(i, 24) * L - MEDIO, k * (1 + r(i, 25) * 3), k); }
  for (let i = 0; i < 70; i++) { const x = r(i, 26) * L - MEDIO, z = r(i, 27) * L - MEDIO, l = 1 + r(i, 28) * 4, d = g.createRadialGradient(x, z, 0, x, z, l); d.addColorStop(0, "rgba(22,24,20,.26)"); d.addColorStop(1, "rgba(22,24,20,0)"); g.fillStyle = d; g.fillRect(x - l, z - l, l * 2, l * 2); }
  { const im = m.getImageData(0, 0, 1024, 1024), d = im.data; for (let i = 0; i < 1024 * 1024; i++) d[i * 4 + 1] = nubes((i % 1024) / 1024, Math.floor(i / 1024) / 1024, 20) * 235; m.putImageData(im, 0, 0); }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 16; return [t, new T.CanvasTexture(cm)];
}
function letrero(texto, { fondo = null, color = "#fff", w = 512, h = 160, borde = null } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, w, h); } if (borde) { g.strokeStyle = borde; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, h - 18); }
  g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; let s = h * 0.82; do { g.font = `italic 800 ${s}px "Barlow Condensed",Impact,sans-serif`; s -= 4; } while (g.measureText(texto).width > w * 0.88 && s > 12); g.fillText(texto, w / 2, h * 0.53);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
}

// ---------- Luz que llega a cada rincón, calculada una vez al cargar ----------
const RAYOS = n => Array.from({ length: n }, (_, i) => { const y = 1 - (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function choca(ox, oy, oz, dx, dy, dz, max, cajas) {
  if (dy < -1e-6 && -oy / dy < max) return -oy / dy; let mejor = max;
  for (const c of cajas) {
    let a = 0, b = mejor; const t1 = (c.x - c.w / 2 - ox) / dx, t2 = (c.x + c.w / 2 - ox) / dx; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2)); if (a > b) continue;
    const t3 = (c.y - oy) / dy, t4 = (c.y + c.h - oy) / dy; a = Math.max(a, Math.min(t3, t4)); b = Math.min(b, Math.max(t3, t4)); if (a > b) continue;
    const t5 = (c.z - c.d / 2 - oz) / dz, t6 = (c.z + c.d / 2 - oz) / dz; a = Math.max(a, Math.min(t5, t6)); b = Math.min(b, Math.max(t5, t6)); if (a <= b) mejor = a;
  }
  return mejor;
}
/** Cuánto cielo se ve desde cada vértice (0 a 1): rincones y cuartos quedan oscuros. */
function abertura(geo, rayos, centro) {
  const p = geo.attributes.position, n = geo.attributes.normal, oc = new Float32Array(p.count), MAX = 5, memo = new Map(), t = V(0, 0, 0), b = V(0, 0, 0), k = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    k.fromBufferAttribute(n, i); let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const clave = [x, y, z, k.x, k.y, k.z].map(v => Math.round(v * 20)).join(); if (memo.has(clave)) { oc[i] = memo.get(clave); continue; }
    if (centro) { const j = 0.06, c = centro(i); x += Math.sign(c.x - x) * j * (1 - Math.abs(k.x)); y += Math.sign(c.y - y) * j * (1 - Math.abs(k.y)); z += Math.sign(c.z - z) * j * (1 - Math.abs(k.z)); }
    x += k.x * 0.04; y += k.y * 0.04; z += k.z * 0.04; t.set(Math.abs(k.y) > 0.9 ? 1 : 0, Math.abs(k.y) > 0.9 ? 0 : 1, 0).cross(k).normalize(); b.crossVectors(k, t);
    const cerca = cercaDe(x, z, MAX).filter(c => Math.abs(x - c.x) < c.w / 2 + MAX && Math.abs(z - c.z) < c.d / 2 + MAX && Math.abs(y - c.y - c.h / 2) < c.h / 2 + MAX); let s = 0;
    for (const [rx, ry, rz] of rayos) { const d = choca(x, Math.max(0.01, y), z, (t.x * rx + k.x * ry + b.x * rz) || 1e-7, (t.y * rx + k.y * ry + b.y * rz) || 1e-7, (t.z * rx + k.z * ry + b.z * rz) || 1e-7, MAX, cerca) / MAX; s += d * d * (3 - 2 * d) * 0.35 + d * 0.65; }
    const v = 0.12 + 0.88 * Math.min(1, s / rayos.length * 1.12); oc[i] = v; memo.set(clave, v);
  }
  geo.setAttribute("oc", new T.BufferAttribute(oc, 1));
}

// ================= El mundo =================
export function crearMundo({ renderer, scene, camera, dedo, calidad }) {
  const ORDEN = ["baja", "media", "alta", "ultra"], MX = MAPA === "mexico", VALLE = MAPA === "valle", U = { uT: { value: 0 } }, uE = { uEspejo: { value: null }, uEM: { value: new T.Matrix4() }, uEK: { value: 0 } }; let nivel = ORDEN.includes(calidad) ? calidad : dedo ? "media" : "alta";
  const PRESETS = {
    baja: { res: dedo ? 0.8 : 0.8, sombras: 1, brillo: false, color: false, rayos: false, nubes: false, detalles: 1, niebla: true, reflejos: false, desenfoque: false, lluvia: false, ciudadanos: !dedo },
    media: { res: 1, sombras: dedo ? 1 : 2, brillo: true, color: true, rayos: false, nubes: false, detalles: 2, niebla: true, reflejos: false, desenfoque: false, lluvia: !dedo, ciudadanos: true },
    alta: { res: 1, sombras: 3, brillo: true, color: true, rayos: true, nubes: true, detalles: 3, niebla: true, reflejos: false, desenfoque: true, lluvia: true, ciudadanos: true },
    ultra: { res: 1.25, sombras: 3, brillo: true, color: true, rayos: true, nubes: true, detalles: 3, niebla: true, reflejos: true, desenfoque: true, lluvia: true, ciudadanos: true },
  }; let op = { ...PRESETS[nivel], velocidad: 0 }, listo = false;
  const compone = o => o.brillo || o.color || o.rayos || o.reflejos || o.desenfoque;
  const SOL = V(0.62, 0.62, 0.4).normalize(), TINTA = "\n#include <tonemapping_fragment>\n#include <encodings_fragment>";
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMappingExposure = 0.94; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.info.autoReset = false;

  // ---------- Cielo, luz y mar ----------
  const RUIDO = "float hz(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float rz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}float fz(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*rz(p);p=p*2.03+17.;a*=.5;}return s;}";
  const uC = Object.fromEntries(["cH", "cM", "cA", "cS", "cB", "cD", "cN", "cF"].map(k => [k, { value: V(0, 0, 0) }])); uC.cubre = { value: 0.85 }; uC.estrellas = { value: 0 };
  const COLOR_CIELO = `uniform vec3 cH,cM,cA,cS;vec3 colorCielo(vec3 d){float h=max(d.y,0.);vec3 c=mix(cH,cM,smoothstep(0.,.22,h));c=mix(c,cA,smoothstep(.12,.85,h));float s=max(dot(d,sol),0.);c+=cS*(pow(s,6.)*.28+pow(s,60.)*.5);return c;}`;
  const cielo = new T.Mesh(new T.SphereGeometry(460, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { sol: { value: SOL }, uT: U.uT, ...uC },
    vertexShader: "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;uniform vec3 sol,cB,cD,cN;uniform float uT,cubre,estrellas;${RUIDO}${COLOR_CIELO}void main(){vec3 d=normalize(v),c=colorCielo(d);if(d.y>.015){vec2 p=d.xz/(d.y+.12)*.85+uT*.004;float n=fz(p),k=smoothstep(.5,.78,n)*smoothstep(.015,.2,d.y),b=fz(p+sol.xz*.12);c=mix(c,mix(cB,cD,clamp((n-b)*4.+.62,0.,1.)),k*cubre);}
      float s=max(dot(d,sol),0.);c+=cN*smoothstep(.9994,.9998,s);if(estrellas>0.&&d.y>.04){vec2 q=d.xz/(d.y+.6)*170.;c+=vec3(1.3)*step(.9962,hz(floor(q)))*smoothstep(.35,.1,length(fract(q)-.5))*estrellas;}if(d.y<0.)c=mix(c,cH*.45,smoothstep(0.,-.12,d.y));gl_FragColor=vec4(c,1.);${TINTA}}` }));
  scene.fog = new T.Fog(new T.Color(0.63, 0.64, 0.64), 90, 430);
  const aparte = new T.Scene(), pinta = cielo.material; aparte.add(cielo.clone()); const prefiltro = new T.PMREMGenerator(renderer); let ambiente = null;
  // Las nubes se calculan una sola vez y se guardan en un cubo: hacerlas en cada cuadro costaba más que todo el patio.
  const cubo = new T.WebGLCubeRenderTarget(dedo ? 512 : 1024, { type: T.HalfFloatType, format: T.RGBAFormat, generateMipmaps: false, minFilter: T.LinearFilter }), foto = new T.CubeCamera(1, 700, cubo);
  function horneaCielo() { const cubre = uC.cubre.value; const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; aparte.children[0].material = pinta; ambiente?.dispose(); ambiente = prefiltro.fromScene(aparte, 0.02); scene.environment = ambiente.texture; if (op.nubes) uC.cubre.value = 0; foto.update(renderer, aparte); uC.cubre.value = cubre; renderer.setRenderTarget(null); renderer.toneMapping = tm; }
  const nv = crearNubes(renderer, { dedo, sol: SOL, uC });
  cielo.material = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { cubo: { value: cubo.texture }, ...nv.u }, vertexShader: "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec3 v;uniform samplerCube cubo;${NUBES_EN_CIELO}void main(){gl_FragColor=vec4(conNubes(textureCube(cubo,v).rgb,normalize(v)),1.);${TINTA}}` }); cielo.renderOrder = 20; scene.add(cielo);
  const cieloLuz = new T.HemisphereLight(0xc4d8f2, 0xb09a80, 0.62); scene.add(cieloLuz);
  const sol = new T.DirectionalLight(0xffdcae, 3.1); sol.castShadow = true; sol.shadow.normalBias = 0.045; sol.shadow.bias = -0.00025; scene.add(sol, sol.target);
  let amplia = false; const lado = () => (amplia ? MEDIO * 1.28 : op.sombras === 3 ? 54 : 30);
  function medida() { const l = lado(); Object.assign(sol.shadow.camera, { left: -l, right: l, top: l, bottom: -l, near: 1, far: 220 + lado() * 2 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.needsUpdate = true; }
  function sombra() { const n = op.sombras === 3 ? 3072 : op.sombras === 2 ? 2048 : 1024; medida(); sol.shadow.mapSize.set(n, n); sol.shadow.map?.dispose(); sol.shadow.map = null; }
  const ejeX = V(0, 0, 0), ejeY = V(0, 0, 0), centro = V(0, 0, 0), puesto = V(1e9, 0, 0); let movio = true;
  /** La sombra sigue a la cámara, saltando de punto en punto para que no tiemble. Desde muy arriba (nave y caída) cubre todo el mapa. */
  function luzEn(x, z) {
    cielo.position.copy(camera.position); if (!mar.userData.fijo) { mar.position.x = camera.position.x; mar.position.z = camera.position.z; } const alto = camera.position.y > (amplia ? 24 : 30); if (alto !== amplia) { amplia = alto; medida(); movio = true; } if (amplia) centro.set(0, 0, 0);
    else { const p0 = 2 * lado() / sol.shadow.mapSize.x, p = op.sombras === 3 ? p0 * Math.round(7 / p0) : p0; ejeX.set(0, 1, 0).cross(SOL).normalize(); ejeY.crossVectors(SOL, ejeX); centro.set(x, 0, z); const a = Math.round(centro.dot(ejeX) / p) * p, b = Math.round(centro.dot(ejeY) / p) * p, c = Math.round(centro.dot(SOL) / 7) * 7; centro.copy(ejeX).multiplyScalar(a).addScaledVector(ejeY, b).addScaledVector(SOL, c); }
    if (centro.distanceToSquared(puesto) > 1e-6) { puesto.copy(centro); movio = true; } sol.target.position.copy(centro); sol.position.copy(centro).addScaledVector(SOL, 200);
  }
  const mar = new T.Mesh(new T.CircleGeometry(455, 64).rotateX(-Math.PI / 2), new T.ShaderMaterial({ fog: false, uniforms: { sol: { value: SOL }, uT: U.uT, ...uC }, vertexShader: "varying vec3 m;void main(){vec4 w=modelMatrix*vec4(position,1.);m=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `varying vec3 m;uniform vec3 sol,cF;uniform float uT;${RUIDO}${COLOR_CIELO}float al(vec2 p){return rz(p*.35+uT*.12)*.7+rz(p*1.1-uT*.4)*.45;}void main(){vec3 e=normalize(cameraPosition-m);float l=distance(cameraPosition.xz,m.xz),k=1./(1.+l*.03);vec2 o=vec2(al(m.xz+vec2(.15,0.))-al(m.xz-vec2(.15,0.)),al(m.xz+vec2(0.,.15))-al(m.xz-vec2(0.,.15)));vec3 n=normalize(vec3(-o.x*1.5*k,1.,-o.y*1.5*k)),r=reflect(-e,n);r.y=abs(r.y);
      float f=.03+.97*pow(1.-max(dot(e,n),0.),5.);vec3 c=mix(vec3(.02,.12,.17)+vec3(.0,.10,.10)*rz(m.xz*.07),colorCielo(r),f);c+=vec3(9.,6.,3.4)*pow(max(dot(r,sol),0.),420.);c=mix(c,cF,smoothstep(140.,440.,l)*.85);gl_FragColor=vec4(c,1.);${TINTA}}` })); mar.position.y = -2.4; mar.renderOrder = 19; mar.visible = !VALLE; scene.add(mar);

  // ---------- Materiales ----------
  const tex = {}, mats = {};
  /** Oscurece los rincones (`oc`) y, si se pide, da a cada ladrillo un tono apenas distinto. */
  function parche(m, clave, { tono = false, extra = null } = {}) {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float oc;varying float vOc;varying vec2 vLad;varying vec3 vMundo;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOc=oc;vLad=uv;vMundo=(modelMatrix*vec4(position,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vOc;varying vec2 vLad;varying vec3 vMundo;float hL(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}").replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse*=vOc;reflectedLight.indirectSpecular*=vOc*vOc;reflectedLight.directDiffuse*=mix(.78,1.,vOc);");
      if (tono) s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n{float fl=floor(vLad.y+.001);vec2 cl=vec2(floor(vLad.x*.5+fl*.5),fl);float h1=hL(cl);diffuseColor.rgb*=.9+.17*h1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.12*hL(cl+7.));}");
      if (extra) extra(s); else plastico(s, true);
    };
    m.customProgramCacheKey = () => "arena-" + clave; return m;
  }
  const mat = (id, t, color, o = {}, p = {}) => (mats[id] ||= parche(new T.MeshStandardMaterial({ ...(t ? (tex[t] ||= TEX[t]()) : {}), color: lin(color), roughness: 1, envMapIntensity: 0.75, ...o }), (t || "") + JSON.stringify(p), p));
  const MAT = {
    ladrillo: c => mat("lad" + c, "ladrillo", COLORES[c], {}, { tono: true }), lamina: c => mat("lam" + c, "lamina", COLORES[c], { metalness: 0.25 }), madera: c => mat("mad" + c, "madera", c === 1 ? "#d99a55" : "#a86a3c"), marco: c => mat("mar" + c, "madera", c === 1 ? "#a8692f" : "#75431f"),
    concreto: () => mat("con", "concreto", "#d8d6cf"), roca: () => mat("rca", "concreto", "#8f959c"), pasto: () => mat("pas", null, "#4f9b48", { roughness: 0.5 }), agua: () => mat("agu", null, "#2f8fd0", { roughness: 0.08, metalness: 0.1 }), hoja: i => mat("hoj" + i, null, ["#3f8f4b", "#5aa63f", "#2f7a46"][i], { roughness: 0.5 }), pintura: c => mat("pin" + c, null, COLORES[c], { roughness: 0.28, metalness: 0.1 }), placa: () => mat("pla", "placa", "#9aa3ac", { metalness: 0.35 }), acero: () => mat("ace", null, "#5b646d", { roughness: 0.42, metalness: 0.6 }), oscuro: () => mat("osc", null, "#2b3037", { roughness: 0.5, metalness: 0.4 }), amarillo: () => mat("ama", null, "#f2b01e", { roughness: 0.4 }), blanco: () => mat("bla", null, "#ece9df", { roughness: 0.45 }), rojo: () => mat("roj", null, "#c9352c", { roughness: 0.42 }), azul: () => mat("azu", null, "#2a66ad", { roughness: 0.42 }), verde: () => mat("ver", null, "#3f8f4b", { roughness: 0.5 }), tronco: () => mat("tro", null, "#8a5a34", { roughness: 0.7 }), foco: () => (mats.foco ||= new T.MeshBasicMaterial({ color: new T.Color(4.2, 3.1, 1.7), fog: false })),
  };
  const franja = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#f2b01e"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#24272c"; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 64, 64); g.lineTo(i * 64 + 32, 64); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 32, 0); g.fill(); } const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; })();

  // ---------- Cajas del mapa ----------
  const porMat = new Map(), rayos = RAYOS(dedo ? 12 : 26);
  // Todo se junta por material y por zona de 50 × 50: lo que queda fuera de la vista no se dibuja.
  const ZONA = MEDIO > 250 ? 90 : 100, zonaDe = (x, z) => Math.max(-8, Math.min(8, Math.floor(x / ZONA))) * 32 + Math.max(-8, Math.min(8, Math.floor(z / ZONA)));
  const suma = (m, geo) => { const g = geo.index ? geo.toNonIndexed() : geo; g.computeBoundingBox(); const { min, max } = g.boundingBox, id = zonaDe((min.x + max.x) / 2, (min.z + max.z) / 2); if (!porMat.has(m)) porMat.set(m, new Map()); const l = porMat.get(m); if (!l.has(id)) l.set(id, { position: [], normal: [], uv: [], oc: [], orilla: [] }); const o = l.get(id), n = g.attributes.position.count; for (const k of ["position", "normal", "uv"]) for (const v of g.attributes[k].array) o[k].push(v); const oc = g.attributes.oc; for (let i = 0; i < n; i++) o.oc.push(oc ? oc.array[i] : 1); const or = g.attributes.orilla; for (let i = 0; i < n * 4; i++) o.orilla.push(or ? or.array[i] : 0); };
  /** Caja con la textura medida en unidades del mundo. `luz`: calcula sus rincones. */
  function bloque(m, x, y, z, w, h, d, { luz = false, giro = 0, corte = 1.3 } = {}) {
    const s = v => (luz ? Math.max(1, Math.min(40, Math.ceil(v / corte))) : 1), g = new T.BoxGeometry(w, h, d, s(w), s(h), s(d)), uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const a = Math.abs(n.getX(i)) > 0.5 ? d : w, b = Math.abs(n.getY(i)) > 0.5 ? d : h; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); }
    const or = new Float32Array(uv.count * 4); for (let i = 0; i < uv.count; i++) or.set([uv.getX(i), uv.getY(i), Math.abs(n.getX(i)) > 0.5 ? d : w, Math.abs(n.getY(i)) > 0.5 ? d : h], i * 4); g.setAttribute("orilla", new T.BufferAttribute(or, 4));
    if (giro) g.rotateY(giro); g.translate(x, y + h / 2, z); if (luz) abertura(g, rayos, () => ({ x, y: y + h / 2, z })); suma(m, g);
  }
  const palo = (m, x, y, z, r, h, r2 = r, n = 12) => suma(m, new T.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z));
  const delMapa = [], tuercas = [], lotes = [], liso = crearLiso(scene, { zonaDe }), veg = crearVegetacion(scene, { dedo }); const cantera = c => mat("cat" + c, "concreto", COLORES[c]);
  /** Jacaranda: tronco que se abre y copa de racimos redondos, con flores en el piso. */
  const jacaranda = (i, x, y, z) => { const tono = ["#a884dd", "#b897e8", "#9672cf", "#c4a6ee"]; veg.pon("jacaranda", { id: i, x, y, z, k: 0.88 + azar(i, 3) * 0.3, giro: i }); for (let k = 0; k < 16; k++) { const a = azar(i, k) * 6.28, r = 0.6 + azar(k, i) * 2.2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (!cajasEn(X, Z).some(o => o.tipo !== "arbol" && Math.abs(X - o.x) < o.w / 2 && Math.abs(Z - o.z) < o.d / 2)) liso.pinta(new T.CylinderGeometry(0.09, 0.09, 0.03, 6).translate(X, 0.03, Z), tono[k % 4]); } };
  const palma = (i, x, y, z) => veg.pon("palma", { id: i, x, y, z, k: 0.9 + azar(i, 3) * 0.35, giro: azar(i, 8) * 6.28 });
  for (const [i, c] of VALLE ? [] : CAJAS.entries()) {
    const { x, y, z, w, d, h } = c, L = { luz: true }; if (c.tipo === "oculta") continue;
    if (c.tipo === "arbol" && c.color === 11) { palma(i, x, y, z); continue; } if (c.tipo === "arbol" && c.color === 14) { jacaranda(i, x, y, z); continue; }
    if (c.tipo === "arbol") { veg.pon(i % 3 ? "pino" : "roble", { id: i, x, y, z, k: 0.85 + azar(i, 3) * 0.3, giro: azar(i, 8) * 6.28 }); continue; }
    if (c.tipo === "auto") continue; // son vehículos de verdad: arena-autos.js
    if (c.tipo === "contenedor") {
      bloque(MAT.lamina(c.color), x, y + 0.02, z, w - 0.1, h - 0.06, d - 0.1, L); const o = MAT.oscuro(), a = 0.16;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bloque(o, x + sx * (w - a) / 2, y, z + sz * (d - a) / 2, a, h, a); for (const yy of [y, y + h - a]) { for (const sz of [-1, 1]) bloque(o, x, yy, z + sz * (d - a) / 2, w, a, a); for (const sx of [-1, 1]) bloque(o, x + sx * (w - a) / 2, yy, z, a, a, d); }
      const largoX = w > d; for (const s of [-1, 1]) for (const k of [-1.35, -0.45, 0.45, 1.35]) { const px = largoX ? x + s * (w / 2 + 0.01) : x + k, pz = largoX ? z + k : z + s * (d / 2 + 0.01); if (s * (largoX ? x : z) < 0) continue; palo(MAT.acero(), px, y + 0.2, pz, 0.045, h - 0.4); bloque(MAT.acero(), px, y + 1.5, pz, largoX ? 0.1 : 0.42, 0.1, largoX ? 0.42 : 0.1); }
    } else if (c.tipo === "caja") {
      const a = 0.17, m = MAT.marco(c.color); bloque(MAT.madera(c.color), x, y, z, w - 0.1, h - 0.03, d - 0.1, { luz: true, corte: 0.8 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bloque(m, x + sx * (w - a) / 2, y, z + sz * (d - a) / 2, a, h, a, { luz: true, corte: 0.8 }); for (const yy of [y, y + h - a]) { for (const sz of [-1, 1]) bloque(m, x, yy, z + sz * (d - a) / 2, w - 0.02, a, a, L); for (const sx of [-1, 1]) bloque(m, x + sx * (w - a) / 2, yy, z, a, a, d - 0.02, L); }
    } else if (c.tipo === "loma") bloque(MAT.pasto(), x, y, z, w, h, d, { luz: true, corte: 2 });
    else if (c.tipo === "piedra") bloque(cantera(c.color), x, y, z, w, h, d, { luz: true, corte: Math.max(w, h, d) > 12 ? 2 : 1.2 });
    else if (c.tipo === "roca" || c.color === 9) bloque(MAT.roca(), x, y, z, w, h, d, { luz: true, corte: 1 });
    else if (c.tipo === "bloque" && c.color < 6) bloque(h < 0.4 ? MAT.agua() : MAT.pintura(c.color), x, y, z, w, h, d, { luz: true, corte: 1.4 });
    else if (c.color === 6) {
      bloque(MAT.concreto(), x, y, z, w, h, d, { luz: true, corte: 0.7 }); const m = (mats.franja ||= parche(new T.MeshStandardMaterial({ map: franja, roughness: 0.6 }), "franja")); franja.repeat.set(0.6, 1 / 0.4); bloque(m, x, y + h - 0.55, z, w + 0.03, 0.4, d + 0.03);
    } else if (c.color === 7) bloque(MAT.placa(), x, y, z, w, h, d, { luz: true, corte: 0.9 });
    else bloque(MAT.ladrillo(c.color), x, y, z, w, h, d, { luz: true, corte: c.h < 2 ? 0.9 : 1.2 });
    const paso = c.tipo === "loma" ? 2 : 1, nx = Math.max(1, Math.floor(w / paso)), nz = Math.max(1, Math.floor(d / paso)); if (c.color === 4 && h < 0.4) continue;
    if (c.tipo === "caja") { const n = Math.max(1, Math.floor(w / 0.55)), m = Math.max(1, Math.floor(d / 0.55)); for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const px = x + ((a + 0.5) / n - 0.5) * w, pz = z + ((b + 0.5) / m - 0.5) * d; if (!cajasEn(px, pz).some(o => o.y <= y + h + 0.05 && o.y + o.h > y + h + 0.05 && Math.abs(o.x - px) < o.w / 2 && Math.abs(o.z - pz) < o.d / 2)) tuercas.push([px, y + h, pz, c.color === 1 ? "#d99a55" : "#a86a3c", 0.55]); } continue; }
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const px = x + ((i + 0.5) / nx - 0.5) * w, py = y + h, pz = z + ((k + 0.5) / nz - 0.5) * d; if (!cajasEn(px, pz).some(o => o.y <= py + 0.05 && o.y + o.h > py + 0.05 && Math.abs(o.x - px) < o.w / 2 && Math.abs(o.z - pz) < o.d / 2)) tuercas.push([px, py, pz, c.color === 6 ? "#cfccc4" : COLORES[c.color], paso > 1 ? 1.7 : 1]); }
  }
  // Escaleras de mano.
  for (const e of ESCALERAS) { const lx = e.nz, lz = -e.nx, m = VALLE ? MAT.tronco() : MAT.amarillo(), p = 0.14; for (const s of [-0.5, 0.5]) palo(m, e.x + lx * s + e.nx * p, 0, e.z + lz * s + e.nz * p, 0.055, e.h + 0.7); for (let y = 0.45; y < e.h; y += 0.5) suma(m, new T.CylinderGeometry(0.04, 0.04, 1, 10).rotateZ(Math.PI / 2).rotateY(Math.atan2(e.nx, e.nz)).translate(e.x + e.nx * p, y, e.z + e.nz * p)); }

  // ---------- Barda y muelle ----------
  const B = MEDIO + 0.6, tapa = MX ? MAT.pintura(10) : MAT.rojo(), punta = MX ? COLORES[10] : "#c9352c"; if (!VALLE) for (const s of [1, -1]) {
    bloque(MAT.concreto(), 0, 0, s * B, MEDIO * 2 + 2.4, 2.6, 1.2, { luz: true, corte: 2.2 }); bloque(MAT.concreto(), s * B, 0, 0, 1.2, 2.6, MEDIO * 2, { luz: true, corte: 2.2 }); bloque(tapa, 0, 2.6, s * B, MEDIO * 2 + 2.6, 0.3, 1.35); bloque(tapa, s * B, 2.6, 0, 1.35, 0.3, MEDIO * 2);
    for (let k = 3 - MEDIO; k <= MEDIO - 3; k += 6) { bloque(MAT.concreto(), k, 0, s * (B - 0.65), 0.7, 2.75, 0.4); bloque(MAT.concreto(), s * (B - 0.65), 0, k, 0.4, 2.75, 0.7); }
    for (let k = -MEDIO; k <= MEDIO; k++) { tuercas.push([k, 2.9, s * B, punta]); if (Math.abs(k) < MEDIO) tuercas.push([s * B, 2.9, k, punta]); }
  }
  if (MAPA === "puerto") for (const s of [1, -1]) { bloque(MAT.concreto(), 0, -2.6, s * (53 + K), 124 + 2 * K, 2.55, 15); bloque(MAT.concreto(), s * (54 + K), -2.6, 0, 16, 2.55, 92 + 2 * K); }
  // Postes de luz en la barda, con foco prendido.
  if (!VALLE) for (const s of [1, -1]) for (const k of [-90, -60, -30, 0, 30, 60, 90]) for (const lado of [0, 1]) { const px = lado ? s * B : k, pz = lado ? k : s * B, ax = lado ? -s : 0, az = lado ? 0 : -s; palo(MAT.oscuro(), px, 2.9, pz, 0.13, 5.6, 0.09); bloque(MAT.oscuro(), px + ax * 0.8, 8.35, pz + az * 0.8, lado ? 1.8 : 0.12, 0.12, lado ? 0.12 : 1.8); bloque(MAT.oscuro(), px + ax * 1.7, 8.22, pz + az * 1.7, 0.6, 0.16, 0.6); bloque(MAT.foco(), px + ax * 1.7, 8.16, pz + az * 1.7, 0.42, 0.07, 0.42); tuercas.push([px + ax * 1.7, 8.38, pz + az * 1.7, "#2b3037", 0.6]); }

  // ---------- Adornos del patio: se repiten girados media vuelta ----------
  for (const e of EDIFICIOS) {
    const g = e.g, bl = MAT.blanco(), b = (m, x, y, z, w, h, d) => { const [px, pz] = girar(g, x, z); bloque(m, e.x + px, y, e.z + pz, g % 2 ? d : w, h, g % 2 ? w : d); };
    // Marcos de puertas y ventanas, cornisas y toldos del edificio.
    for (const [x0, x1, z, y0, y1] of [[0, 2, -5.02, 0, 3], [-1, 2, 5.02, 1.3, 3], [-1.5, 1.5, -5.02, 5.3, 7.6], [-1.5, 1.5, 5.02, 5.3, 7.6]]) { b(bl, x0, y0, z, 0.16, y1 - y0, 0.18); b(bl, x1, y0, z, 0.16, y1 - y0, 0.18); b(bl, (x0 + x1) / 2, y1 - 0.08, z, x1 - x0 + 0.3, 0.2, 0.24); if (y0) b(bl, (x0 + x1) / 2, y0 - 0.1, z, x1 - x0 + 0.4, 0.14, 0.34); }
    for (const [z0, z1, x, y0, y1] of [[0, 2, 4.02, 0, 3], [-1, 3, 4.02, 5.3, 7.6], [-2, 2, -4.02, 5.3, 7.6]]) { b(bl, x, y0, z0, 0.18, y1 - y0, 0.16); b(bl, x, y0, z1, 0.18, y1 - y0, 0.16); b(bl, x, y1 - 0.08, (z0 + z1) / 2, 0.24, 0.2, z1 - z0 + 0.3); if (y0) b(bl, x, y0 - 0.1, (z0 + z1) / 2, 0.34, 0.14, z1 - z0 + 0.4); }
    for (const z of [-5.08, 5.08]) { b(bl, 0, 3.72, z, 8.3, 0.18, 0.2); b(bl, 0, 7.72, z, 8.3, 0.18, 0.24); } b(bl, -4.08, 3.72, 0, 0.2, 0.18, 10.3); b(bl, -4.08, 7.72, 0, 0.24, 0.18, 10.3); b(bl, 4.08, 3.72, 1.7, 0.2, 0.18, 6.9);
    for (let i = 0; i < 6; i++) { const m = i % 2 ? bl : MAT.rojo(), ge = new T.BoxGeometry(0.42, 0.06, 1.3).rotateX(-0.35).translate(-0.05 + i * 0.42, 3.25, -5.6); ge.rotateY(g * Math.PI / 2).translate(e.x, 0, e.z); suma(m, ge); }
    b(MAT.concreto(), 2.6, 5.9, 5.45, 1.3, 0.9, 0.7);
  }
  for (const e of TECHOS) { const g = e.g, b = (m, x, y, z, w, h, d) => { const [px, pz] = girar(g, x, z); bloque(m, e.x + px, y, e.z + pz, g % 2 ? d : w, h, g % 2 ? w : d); }, bl = MAT.blanco(); for (const x of [-1, 1]) b(bl, x, 0, -4.02, 0.18, 3, 0.2); b(bl, 0, 2.94, -4.02, 2.3, 0.2, 0.26); b(bl, 0, 1.2, 4.04, 3.4, 0.14, 0.3); for (const x of [-5.04, 5.04]) b(bl, x, 1.2, 0, 0.3, 0.14, 2.8); b(bl, 0, 3.6, -4.1, 10.3, 0.18, 0.2); b(MAT.roca(), 0, 0, -4.8, 2.4, 0.16, 1.4); }
  const letras = []; const pega = (t, w, h, x, y, z, giro, brilla = 0) => letras.push([t, w, h, x, y, z, giro, brilla]);
  if (MAPA === "puerto") { // el puerto
  // Vías del tren y grúa de la obra.
  for (const z of [-70, -79]) for (const k of [-0.9, 0.9]) bloque(MAT.acero(), 0, 0, z + k, 84, 0.14, 0.16);
  { const am = MAT.amarillo(); for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) bloque(am, 103 + dx, 0, 86 + dz, 0.25, 30, 0.25); for (let y = 1; y < 30; y += 2) bloque(am, 103, y, 86, 1.6, 0.2, 1.6); bloque(am, 90, 30, 86, 38, 0.9, 1); bloque(MAT.concreto(), 107, 28.4, 86, 3, 1.8, 2); bloque(MAT.blanco(), 101.4, 27.6, 86, 1.8, 2.2, 1.8); palo(MAT.oscuro(), 80, 22, 86, 0.05, 8); bloque(MAT.rojo(), 80, 20.6, 86, 3, 1.4, 1.4); }
  for (const s of [1, -1]) {
    const b = (m, x, y, z, w, h, d) => bloque(m, s * x, y, s * z, w, h, d), g = a => a + (s < 0 ? Math.PI : 0), X = -16, Z = -3, bl = MAT.blanco();
    pega(letrero("ALV", { fondo: "#14162a", color: "#ffcf2e", borde: "#ffcf2e", w: 384 }), 3, 1.25, s * (X + 2.4), 4.62, s * (Z + 5.13), g(0), 1.3); pega(letrero("BODEGA 1", { fondo: "#c9352c", borde: "#f3f0e2" }), 5.6, 1.6, s * -31.5, 3.9, s * 15.44, g(Math.PI)); pega(letrero("BODEGA 1", { fondo: "#c9352c", borde: "#f3f0e2" }), 5, 1.5, s * -18.44, 3.7, s * 30.5, g(Math.PI / 2));
    pega(letrero("ALV", { color: "#f3f0e2" }), 5.6, 2.1, s * 14, 2.05, s * 32.02, g(0)); pega(letrero("CARGA 07", { color: "#f3f0e2" }), 5, 1.4, s * 14, 2.1, s * 23.78, g(Math.PI)); pega(letrero("ALV", { color: "#f3f0e2" }), 5.6, 2.1, s * 30.98, 2.05, s * 20, g(-Math.PI / 2)); pega(letrero("FRÁGIL", { color: "#f3f0e2" }), 4.6, 1.5, s * 30.98, 2.05, s * 8, g(-Math.PI / 2)); pega(letrero("PUERTO 27", { color: "#f3f0e2" }), 5.6, 1.6, s * -6, 2.1, s * 35.98, g(Math.PI)); pega(letrero("ALV", { color: "#f3f0e2" }), 5.6, 2.1, s * -33.98, 2.05, s * 6, g(Math.PI / 2));
    // Vigas de la bodega, focos colgados y tubería.
    for (const z of [20, 25, 30]) { b(MAT.oscuro(), -28, 4.85, z, 18.6, 0.24, 0.3); for (const x of [-33, -23]) { palo(MAT.oscuro(), s * x, 4.2, s * z, 0.02, 0.7); palo(MAT.oscuro(), s * x, 4.1, s * z, 0.34, 0.2, 0.12); palo(MAT.foco(), s * x, 4.05, s * z, 0.2, 0.06); } }
    for (const x of [-27, -26.7]) palo(MAT.acero(), s * x, 0, s * 33.35, 0.08, 5); b(MAT.acero(), -30.5, 4.3, 33.35, 7, 0.16, 0.16);
    // Fuera de la barda: árboles, contenedores apilados y grúa de muelle.
    for (let i = 0; i < 20; i++) { const x = -96 + i * 10 + azar(i, s) * 4, z = 50 + K + azar(i, s + 5) * 3; if (i % 3 === 1) continue; veg.pon(i % 2 ? "roble" : "pino", { id: "orilla:" + i + ":" + s, x: s * x, y: -0.05, z: s * z, giro: i }); }
    for (let i = 0; i < 17; i++) for (let k = 0; k < 1 + Math.floor(azar(i, 9 + s) * 3); k++) bloque(MAT.lamina(3 + Math.floor(azar(i * 7 + k, s) * 3)), s * (54 + K), k * 3.6 - 0.05, s * (-86 + i * 10.6), 4, 3.55, 9.6);
    const am = MAT.amarillo(), cz = s * 6, cx = s * (59 + K); for (const dz of [-6, 6]) { for (const dx of [-4, 4]) bloque(am, cx + dx, 0, cz + dz, 0.8, 24, 0.8); bloque(am, cx, 12, cz + dz, 8, 0.7, 0.7); bloque(am, cx, 23.6, cz + dz, 9, 0.8, 0.8); } bloque(am, cx + s * 12, 24.4, cz, 44, 1, 1.6); bloque(am, cx, 24.4, cz, 1.6, 9, 1.6); bloque(MAT.blanco(), cx + s * 6, 21.8, cz, 3, 2.4, 2.6); for (const k of [-1, 1]) palo(MAT.oscuro(), cx + s * 20 + k, 13, cz, 0.06, 11.4); bloque(MAT.lamina(4), cx + s * 20, 9.6, cz, 4, 3.5, 9.6);
  }
  // Barco de carga y ciudad al fondo.
  const cascos = [[-20, 92 + K * 1.15, 0], [30, -96 - K * 1.15, Math.PI]]; for (const [x, z, giro] of cascos) { const b = (m, dx, y, dz, w, h, d) => bloque(m, x + dx * (giro ? -1 : 1), y, z + dz, w, h, d); b(MAT.azul(), 0, -4, 0, 62, 7, 13); b(MAT.rojo(), 0, -4.1, 0, 62.3, 2.4, 13.2); b(MAT.blanco(), -25, 3, 0, 8, 11, 11); b(MAT.oscuro(), -21, 11, 0, 0.3, 1.6, 10); b(MAT.rojo(), -27, 14, 0, 2.6, 4, 2.6); for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < 1 + Math.floor(azar(i + x, k) * 3); j++) b(MAT.lamina(3 + Math.floor(azar(i * 3 + k, j + x) * 3)), -14 + i * 10, 3 + j * 3.6, -4 + k * 4, 9.4, 3.5, 3.8); }
  }
  const gente = MX ? vestirMexico({ scene, adornos: ADORNOS, pinta: liso.pinta, pega, letrero, dedo, mar }) : null; let lluvia = null; const focos = [];
  if (!VALLE && !MX) for (const s of [1, -1]) for (const k of [-90, -60, -30, 0, 30, 60, 90]) focos.push([k, 8.1, s * (B - 1.7), 9], [s * (B - 1.7), 8.1, k, 9]);
  const valle = VALLE ? vestirValle({ scene, veg, uE, uC, grano: TEX.concreto(), pinta: liso.pinta, cajas: CAJAS, adornos: ADORNOS, escondites: ESCONDITES, colores: COLORES, tuercas, dedo, U }) : null; if (valle) focos.push(...valle.focos.map(f => [f[0], f[1], f[2], (f[3] || 1) * 6]));
  if (MX) for (const s of [1, -1]) for (const k of [-90, -60, -30, 0, 30, 60, 90]) focos.push([k, 8.1, s * (B - 1.7), 9], [s * (B - 1.7), 8.1, k, 9]);
  const luces = crearFocos(scene, focos), grupos = liso.termina(); veg.termina();
  const ventanas = (() => { const c = document.createElement("canvas"), e = document.createElement("canvas"); c.width = e.width = 64; c.height = e.height = 128; const g = c.getContext("2d"), l = e.getContext("2d"); g.fillStyle = "#cfd6dc"; g.fillRect(0, 0, 64, 128); l.fillStyle = "#000"; l.fillRect(0, 0, 64, 128); for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) { g.fillStyle = "#40566e"; g.fillRect(3 + x * 10.3, 2 + y * 8, 7, 5); if (azar(x, y) > 0.66) { l.fillStyle = "#ffcf8a"; l.fillRect(3 + x * 10.3, 2 + y * 8, 7, 5); } } return [c, e].map(k => { const t = new T.CanvasTexture(k); t.encoding = T.sRGBEncoding; return t; }); })();
  // En México la ciudad solo se asoma donde no hay volcanes, cerros ni mar.
  const hayCerro = a => { const g = ((a * 57.3) % 360 + 360) % 360; return !(g > 72 && g < 98 || g > 338 || g < 22); };
  const torres = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: ventanas[0], emissiveMap: ventanas[1], emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.5 }), 90), m4 = new T.Matrix4(); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 + azar(i, 1) * 0.05, r = MEDIO * 1.42 + 20 + azar(i, 2) * 60, h = 20 + azar(i, 3) ** 2 * 105 * (0.4 + 0.6 * Math.abs(Math.sin(a * 1.5))), w = MX && hayCerro(a) ? 0.001 : 13 + azar(i, 4) * 15; m4.makeRotationY(-a).setPosition(Math.cos(a) * r, h / 2 - 3, Math.sin(a) * r).scale(V(w, h, w)); torres.setMatrixAt(i, m4); torres.setColorAt(i, lin(["#e6d3b8", "#b9c9d8", "#d8a583", "#9fb4c4", "#efe7d8"][i % 5])); } torres.frustumCulled = false; if (MX) scene.add(torres); else if (!VALLE) scene.add(crearFondo({ ventanas, azar, lin, medio: MEDIO }));

  for (const [m, l] of porMat) for (const o of l.values()) { const g = new T.BufferGeometry(); for (const k in o) g.setAttribute(k, new T.Float32BufferAttribute(o[k], { uv: 2, oc: 1, orilla: 4 }[k] || 3)); const x = new T.Mesh(g, m); x.castShadow = !m.isMeshBasicMaterial; x.receiveShadow = true; x.userData.mapa = true; g.computeBoundingSphere(); delMapa.push(x); scene.add(x); } porMat.clear();
  const calco = (t, brilla) => new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, ...(brilla ? { emissiveMap: t, emissive: 0xffffff, emissiveIntensity: brilla } : {}) });
  for (const [t, w, h, x, y, z, giro, brilla] of letras) { const p = new T.Mesh(new T.PlaneGeometry(w, h), calco(t, brilla)); p.position.set(x, y, z); p.rotation.y = giro; p.receiveShadow = true; scene.add(p); }

  // Botones de ladrillo, con su orilla redondeada.
  { const g = new T.LatheGeometry([[0, 0.18], [0.275, 0.18], [0.305, 0.15], [0.305, 0]].map(p => new T.Vector2(...p)).reverse(), dedo ? 8 : 12); const m = new T.MeshStandardMaterial({ roughness: 0.36, envMapIntensity: 0.75 }), por = new Map(), Q0 = new T.Quaternion(), p0 = V(0, 0, 0), e0 = V(1, 1, 1);
    for (const t of tuercas) { const id = zonaDe(t[0], t[2]); if (!por.has(id)) por.set(id, []); por.get(id).push(t); }
    // r128 mide la esfera de un lote por su pieza, no por el lote: se le da la de su zona. De lejos no se dibujan.
    for (const l of por.values()) { const caja = new T.Box3(), lote = new T.InstancedMesh(g.clone(), m, l.length); l.forEach(([x, y, z, c, k = 1], i) => { caja.expandByPoint(p0.set(x, y, z)); lote.setMatrixAt(i, m4.compose(p0, Q0, e0.setScalar(k))); lote.setColorAt(i, lin(c).multiplyScalar(0.93)); }); lote.geometry.boundingSphere = caja.getBoundingSphere(new T.Sphere()); lote.geometry.boundingSphere.radius += 1; lote.receiveShadow = true; lote.userData.en = l; scene.add(lote); lotes.push(lote); } }

  // ---------- Piso ----------
  /** `hueco`: medio lado del cuadro que no pinta, porque ahí va el piso del puerto. */
  const pisos = []; function ponPiso(L, seg, [plano, placas], hueco) {
    const g = new T.PlaneGeometry(L, L, seg, seg).rotateX(-Math.PI / 2), uv = g.attributes.uv; abertura(g, rayos); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * L);
    const t = TEX.asfalto(), m = new T.MeshStandardMaterial({ ...t, roughness: 1, envMapIntensity: 0.8 }); m.normalScale.set(0.55, 0.55);
    parche(m, "piso" + L + MAPA, { extra: s => {
      Object.assign(s.uniforms, uE, { uPlano: { value: plano }, uPlacas: { value: placas } });
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D uPlano,uPlacas,uEspejo;uniform mat4 uEM;uniform float uEK;float charco,placa;vec3 boton;`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          ${hueco ? `if(max(abs(vMundo.x),abs(vMundo.z))<${hueco.toFixed(2)})discard;` : ""}vec2 uP=vec2(vMundo.x/${L}.+.5,.5-vMundo.z/${L}.);vec2 uM=texture2D(uPlacas,uP).rg;placa=smoothstep(.35,.65,uM.r);diffuseColor.rgb*=pow(texture2D(uPlano,uP).rgb,vec3(2.2))*1.12;
          vec2 q=fract(vMundo.xz)-.5;float r=length(q),lejos=smoothstep(34.,12.,distance(cameraPosition,vMundo));boton=vec3(q/max(r,.001),smoothstep(.24,.28,r)*(1.-smoothstep(.31,.35,r)))*vec3(1.,1.,placa*lejos);diffuseColor.rgb*=1.-placa*lejos*.28*smoothstep(.3,.33,r)*(1.-smoothstep(.33,.42,r));
          charco=smoothstep(.68,.694,uM.g)*(1.-placa);diffuseColor.rgb*=1.-.45*charco;`)
        .replace("#include <tonemapping_fragment>", "if(uEK>0.){vec4 e=uEM*vec4(vMundo,1.);float fr=.06+.94*pow(1.-max(dot(normalize(cameraPosition-vMundo),vec3(0.,1.,0.)),0.),3.);gl_FragColor.rgb=mix(gl_FragColor.rgb,min(texture2D(uEspejo,e.xy/e.w).rgb,vec3(6.)),uEK*charco*clamp(fr+.3,0.,.88));}\n#include <tonemapping_fragment>")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.42,placa),.06,smoothstep(.45,.75,charco));")
        .replace("#include <normal_fragment_maps>", "vec3 plana=normalize(vNormal);\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,plana,max(charco,placa*.8)));normal=normalize(normal+(viewMatrix*vec4(boton.x,0.,boton.y,0.)).xyz*boton.z*.9);");
    } });
    const p = new T.Mesh(g, m); p.receiveShadow = true; scene.add(p); pisos.push(p);
  }
  if (MX) ponPiso(2 * MEDIO, dedo ? 80 : 150, planoMexico(dedo ? 2048 : 4096, { nubes }), 0); else if (!VALLE) { ponPiso(2 * MEDIO_PUERTO, dedo ? 60 : 110, planoPiso(dedo ? 1024 : 4096), 0); ponPiso(2 * MEDIO, dedo ? 80 : 140, planoMapa(dedo ? 2048 : 4096), MEDIO_PUERTO); }

  // ---------- Brillo y tono de cine ----------
  let RT = {}; const cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), lamina = new T.Mesh(new T.PlaneGeometry(2, 2)), esc2 = new T.Scene(), tam = new T.Vector2(); lamina.frustumCulled = false; esc2.add(lamina);
  const pase = (f, uniforms) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 u;" + f });
  const pBrillo = pase("uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-.5:.5,i<2?-.5:.5);vec3 c=min(texture2D(a,u+o*d).rgb,vec3(16.));if(!(c.r+c.g+c.b>=0.))c=vec3(0.);float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(1.1,2.6,l)/(1.+l*.1);}gl_FragColor=vec4(s*.25,1.);}", { a: { value: null }, d: { value: new T.Vector2() } });
  const pBorra = pase("uniform sampler2D a;uniform vec2 d;void main(){vec3 s=texture2D(a,u).rgb*.227;s+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316;s+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}", { a: { value: null }, d: { value: new T.Vector2() } });
  const pRayos = pase(RAYOS_SOL, { a: { value: null }, s: { value: new T.Vector2() }, asp: { value: 1 }, k: { value: 0 } });
  const pFinal = pase(`uniform sampler2D a,b1,b2,ry;uniform float ex,uT,prisa,kb,kc,kr;uniform vec2 giro;vec3 aces(vec3 c){c*=ex/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
    void main(){vec3 c=texture2D(a,u).rgb;if(prisa>.01||dot(giro,giro)>1e-6){vec2 o=(vec2(.5)-u)*prisa*.12*smoothstep(.12,.6,length(u-.5));for(int i=1;i<8;i++)c+=texture2D(a,u+o*float(i)/7.+giro*(float(i)/7.-.5)).rgb;c/=8.;}c+=(texture2D(b1,u).rgb*.22+texture2D(b2,u).rgb*.3)*kb+texture2D(ry,u).rgb*kr;vec2 q=u-.5;c*=1.-dot(q,q)*.5*kc;c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,mix(vec3(l),c,1.12)*mix(vec3(.95,1.,1.07),vec3(1.03,1.,.95),smoothstep(0.,.6,l)),kc);c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(.41667))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5)-.5)/220.;gl_FragColor=vec4(c,1.);}`, { a: { value: null }, b1: { value: null }, b2: { value: null }, ex: { value: 1 }, prisa: { value: 0 }, uT: U.uT, ry: { value: null }, kb: { value: 1 }, kc: { value: 1 }, kr: { value: 0 }, giro: { value: new T.Vector2() } });
  // Orillas suaves (FXAA) sobre la imagen ya terminada: cuesta la décima parte que suavizar en alta precisión.
  const pOrilla = pase(`uniform sampler2D a;uniform vec2 d;float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}void main(){vec3 m=texture2D(a,u).rgb;float n=lu(texture2D(a,u+vec2(-1.,-1.)*d).rgb),e=lu(texture2D(a,u+vec2(1.,-1.)*d).rgb),s=lu(texture2D(a,u+vec2(-1.,1.)*d).rgb),o=lu(texture2D(a,u+d).rgb),k=lu(m),mi=min(k,min(min(n,e),min(s,o))),ma=max(k,max(max(n,e),max(s,o)));
    if(ma-mi<max(.03,ma*.09)){gl_FragColor=vec4(m,1.);return;}vec2 g=vec2(-((n+e)-(s+o)),(n+s)-(e+o));float r=max((n+e+s+o)*.03125,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*d;vec3 x=.5*(texture2D(a,u+g*(1./3.-.5)).rgb+texture2D(a,u+g*(2./3.-.5)).rgb),y=x*.5+.25*(texture2D(a,u-g*.5).rgb+texture2D(a,u+g*.5).rgb);float l=lu(y);gl_FragColor=vec4(l<mi||l>ma?x:y,1.);}`, { a: { value: null }, d: { value: new T.Vector2() } });
  const pasar = (m, a) => { lamina.material = m; renderer.setRenderTarget(a); renderer.render(esc2, cam2); };
  function destinos() {
    renderer.getDrawingBufferSize(tam); const w = tam.x, h = tam.y, f = w + "x" + h + op.reflejos + op.rayos; if (RT.f === f) return; Object.values(RT).forEach(r => r?.dispose?.());
    const o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, hace = k => new T.WebGLRenderTarget(Math.max(2, w >> k), Math.max(2, h >> k), { ...o, depthBuffer: false });
    // `stencilBuffer` pide 24 bits de profundidad: con 16, lo que va pegado al piso parpadea.
    RT = { f, a: new T.WebGLRenderTarget(w, h, { ...o, stencilBuffer: true }), fin: new T.WebGLRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), b1: hace(2), c1: hace(2), b2: hace(4), c2: hace(4), ...(op.rayos ? { r: hace(2) } : {}), ...(op.reflejos ? { e: new T.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), o) } : {}) };
  }
  let vez = 0;
  // Reflejo de los charcos: la escena vista desde abajo del piso, a media resolución y sin botones ni lluvia.
  const espejo = new T.PerspectiveCamera(), sesgo = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), frente = V(0, 0, 0), arriba = V(0, 0, 0);
  function refleja() {
    const c = camera.position; if (!op.reflejos || c.y > 14 || c.y < 0.2) { uE.uEK.value = 0; return; }
    camera.getWorldDirection(frente).add(c); arriba.set(0, 1, 0).applyQuaternion(camera.quaternion); espejo.position.set(c.x, -c.y, c.z); espejo.up.set(arriba.x, -arriba.y, arriba.z); espejo.lookAt(frente.x, -frente.y, frente.z); espejo.projectionMatrix.copy(camera.projectionMatrix); espejo.projectionMatrixInverse.copy(camera.projectionMatrixInverse); espejo.updateMatrixWorld(); uE.uEM.value.copy(sesgo).multiply(espejo.projectionMatrix).multiply(espejo.matrixWorldInverse);
    const fuera = [...pisos, ...lotes, mar, ...(lluvia ? [lluvia.malla] : []), ...(valle ? [valle.agua] : [])].filter(o => o.visible); fuera.forEach(o => { o.visible = false; }); uE.uEspejo.value = null; renderer.setRenderTarget(RT.e); renderer.clear(); renderer.render(scene, espejo); fuera.forEach(o => { o.visible = true; }); uE.uEspejo.value = RT.e.texture; uE.uEK.value = 1;
  }
  let tAntes = 0, caida = 0, carrera = 0; const antes = V(0, 0, 0), mira = V(0, 0, 0), solP = V(0, 0, 0), giro = new T.Vector2(); let guino = 0, cabeceo = 0;
  /** Desenfoque de movimiento: al caer, al correr, al girar rápido y al manejar (`op.velocidad`). */
  function movimiento(t) {
    const dt = Math.max(0.001, (t - tAntes) / 1000), c = camera.position, cae = (antes.y - c.y) / dt, corre = Math.hypot(c.x - antes.x, c.z - antes.z) / dt; tAntes = t; antes.copy(c);
    camera.getWorldDirection(mira); const a = Math.atan2(mira.x, mira.z), b = Math.asin(Math.max(-1, Math.min(1, mira.y))), da = Math.atan2(Math.sin(a - guino), Math.cos(a - guino)) / dt, db = (b - cabeceo) / dt; guino = a; cabeceo = b;
    const si = op.desenfoque ? 1 : 0, k = Math.min(1, dt * 5), tope = v => Math.max(0, Math.min(1, v)), v = Math.max(corre < 60 ? corre : 0, op.velocidad), jala = w => Math.sign(w) * Math.min(0.03, Math.max(0, Math.abs(w) - 2.5) * 0.006) * si;
    caida += (si * (cae < 200 ? tope((cae - 14) / 30) : 0) - caida) * k; carrera += (si * tope((v - 5) / 10) * 0.45 - carrera) * k; giro.set(jala(da), jala(-db));
  }
  function dibujar(t) {
    const l2 = [0, 40, 65, 95][op.detalles]; for (const l of lotes) { const b = l.geometry.boundingSphere; l.visible = camera.position.distanceTo(b.center) - b.radius < l2; }
    for (const [g, l] of [["fino", [0, 18, 42, 70][op.detalles]], ["gente", op.ciudadanos ? [0, 45, 75, 115][op.detalles] : -1e3], ["pasto", [0, 60, 95, 140][op.detalles]]]) for (const m of grupos[g] || []) { const b = m.geometry.boundingSphere; m.visible = camera.position.distanceTo(b.center) - b.radius < l; }
    // Las construcciones que ya se pierde en la bruma no se dibujan; desde el cielo (nave y caída) se ve todo.
    const l3 = camera.position.y > 40 ? Infinity : [0, 190, 260, 380][op.detalles]; for (const x of delMapa) { const b = x.geometry.boundingSphere; x.visible = !b || Math.hypot(camera.position.x - b.center.x, camera.position.z - b.center.z) - b.radius < l3; }
    // Los cofres son muchos y cada uno son varias piezas: de lejos no se dibujan (los que caen del cielo, sí).
    const l4 = camera.position.y > 40 ? Infinity : [0, 55, 80, 130][op.detalles]; for (const o of scene.children) if (o.userData.lejos) o.visible = Math.hypot(camera.position.x - o.position.x, camera.position.z - o.position.z) < l4;
    U.uT.value = (t / 1000) % 3600; movimiento(t); veg.paso(camera.position, op.detalles); if (op.nubes) nv.paso(U.uT.value);
    if (lluvia) { lluvia.malla.visible = op.lluvia && llueve && camera.position.y < 60; lluvia.paso(U.uT.value, camera.position); } gente?.paso(U.uT.value, camera.position);
    renderer.info.reset(); if (!compone(op)) { uE.uEK.value = 0; renderer.shadowMap.autoUpdate = false; if (vez++ % 2 === 0 || movio) renderer.shadowMap.needsUpdate = true; movio = false; renderer.setRenderTarget(null); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = true; return; }
    destinos(); const sm = renderer.shadowMap; sm.autoUpdate = false; refleja(); if (vez++ % 2 === 0 || movio) sm.needsUpdate = true; movio = false; // la sombra grande se refresca un cuadro sí y uno no
    renderer.setRenderTarget(RT.a); renderer.clear(); renderer.render(scene, camera); sm.autoUpdate = true;
    const borra = (x, y) => { pBorra.uniforms.a.value = x.texture; pBorra.uniforms.d.value.set(1 / x.width, 0); pasar(pBorra, y); pBorra.uniforms.a.value = y.texture; pBorra.uniforms.d.value.set(0, 1 / x.height); pasar(pBorra, x); };
    const su = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; if (op.brillo) { pBrillo.uniforms.a.value = RT.a.texture; pBrillo.uniforms.d.value.set(2 / RT.a.width, 2 / RT.a.height); pasar(pBrillo, RT.b1); borra(RT.b1, RT.c1); pBorra.uniforms.a.value = RT.b1.texture; pBorra.uniforms.d.value.set(1 / RT.b1.width, 1 / RT.b1.height); pasar(pBorra, RT.b2); borra(RT.b2, RT.c2); borra(RT.b2, RT.c2); }
    let kr = 0; if (op.rayos) { camera.getWorldDirection(mira); const de = mira.dot(SOL); if (de > 0.15) { solP.copy(camera.position).addScaledVector(SOL, 300).project(camera); const r = pRayos.uniforms; r.a.value = RT.a.texture; r.s.value.set(solP.x * 0.5 + 0.5, solP.y * 0.5 + 0.5); r.asp.value = camera.aspect; r.k.value = Math.min(1, (de - 0.15) * 2.5); pasar(pRayos, RT.r); kr = 1; } }
    const u = pFinal.uniforms; u.a.value = RT.a.texture; u.b1.value = RT.b1.texture; u.b2.value = RT.b2.texture; u.prisa.value = Math.max(caida, carrera); u.giro.value.copy(giro); u.kb.value = op.brillo ? 1 : 0; u.kc.value = op.color ? 1 : 0; u.kr.value = kr; u.ry.value = kr ? RT.r.texture : null; u.ex.value = renderer.toneMappingExposure; pasar(pFinal, RT.fin); pOrilla.uniforms.a.value = RT.fin.texture; pOrilla.uniforms.d.value.set(1 / RT.fin.width, 1 / RT.fin.height); pasar(pOrilla, null); renderer.shadowMap.autoUpdate = su;
  }
  let clima = CLIMAS.dia, llueve = false;
  function niebla() { const [cerca, lejos] = clima.niebla ?? (MX ? [80, 520] : VALLE ? [130, 640] : [90, 430]); scene.fog.near = cerca * (op.niebla || clima.niebla ? 1 : 3); scene.fog.far = op.niebla || clima.niebla ? lejos : 1600; }
  /** Solo cambia lo que se ve: sol o luna, cielo, niebla, lluvia y faroles. */
  function ponClima(id) {
    clima = CLIMAS[id] || CLIMAS.dia; const c = clima; SOL.set(...c.sol).normalize(); sol.color.setHex(c.luz[0]); sol.intensity = c.luz[1]; cieloLuz.color.setHex(c.hemi[0]); cieloLuz.groundColor.setHex(c.hemi[1]); cieloLuz.intensity = c.hemi[2]; renderer.toneMappingExposure = c.exposicion * (VALLE && id === "dia" ? 0.86 : 1); // el pasto dorado encandila de día
    scene.fog.color.setRGB(...c.bruma);  uC.cF.value.set(...c.bruma); for (const [k, v] of Object.entries(c.cielo)) uC[k].value.set(...v); uC.cubre.value = c.cubre; uC.estrellas.value = c.estrellas || 0; horneaCielo(); nv.pon(op.nubes, U.uT.value);
    llueve = id === "lluvia" || (id === "dia" && MX); if (llueve && !lluvia) lluvia = crearLluvia(scene, CAJAS, dedo, MEDIO); if (lluvia) lluvia.malla.visible = llueve && op.lluvia;
    luces.pon(c.faroles); niebla(); puesto.set(1e9, 0, 0); movio = true;
  }
  /** Cambia los ajustes; los materiales solo se rehacen si cambió algo que les toca. */
  function pon(o) { const rehace = !listo || compone(op) !== compone(o) || !op.sombras !== !o.sombras, otrasNubes = listo && op.nubes !== o.nubes; op = { ...o, velocidad: op.velocidad || 0 }; listo = true; if (otrasNubes) { horneaCielo(); nv.pon(op.nubes, U.uT.value); } renderer.shadowMap.enabled = op.sombras > 0; sol.castShadow = op.sombras > 0; niebla(); gente?.ver(op.ciudadanos); movio = true; renderer.toneMapping = !compone(op) ? T.ACESFilmicToneMapping : T.NoToneMapping; sombra(); if (rehace) scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); }
  const ponCalidad = n => { nivel = n; pon(PRESETS[n]); }; ponCalidad(nivel); ponClima("dia");
  /** «Automática» apaga de una cosa por vez, primero lo que más cuesta. */
  const PASOS = [["reflejos", false], ["nubes", false], ["rayos", false], ["res", 1], ["sombras", 2], ["desenfoque", false], ["lluvia", false], ["sombras", 1], ["detalles", 2], ["res", 0.8], ["brillo", false], ["color", false], ["detalles", 1], ["res", 0.65], ["ciudadanos", false], ["res", 0.5]];
  /** Quita del dibujo esas cajas: aplasta sus triángulos dentro de la malla de su zona. */
  const deshacer = [], colores = new Map();
  /** `cuales`: lugares en CAJAS, nombres de planta o cajas sueltas. Guarda los colores de lo quitado y cómo regresarlo. */
  function quitar(cuales) {
    const l = cuales.map(i => (typeof i === "number" ? CAJAS[i] : typeof i === "object" ? i : null)).map((c, n) => c && ({ de: cuales[n], col: [], x0: c.x - c.w / 2 - 0.35, x1: c.x + c.w / 2 + 0.35, y0: c.y - 0.05, y1: c.y + c.h + 0.35, z0: c.z - c.d / 2 - 0.35, z1: c.z + c.d / 2 + 0.35 })), bola = new T.Sphere(), centro = new T.Vector3();
    for (const i of cuales) { const col = []; veg.quitar(i, col, deshacer); if (col.length) colores.set(i, col); }
    const cajas = l.filter(Boolean); l.length = 0; l.push(...cajas); for (const b of l) deshacer.push(...luces.apaga(b));
    const nada = new T.Matrix4().makeScale(0, 0, 0); for (const lote of lotes) lote.userData.en.forEach(([x, y, z], i) => { if (l.some(b => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1)) { const antes = new T.Matrix4(); lote.getMatrixAt(i, antes); if (!antes.elements[0] && !antes.elements[5]) return; deshacer.push(() => { lote.setMatrixAt(i, antes); lote.instanceMatrix.needsUpdate = true; }); lote.setMatrixAt(i, nada); lote.instanceMatrix.needsUpdate = true; } });
    scene.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.userData.mapa) return; const g = m.geometry, p = g.attributes.position; if (!g.boundingSphere) g.computeBoundingSphere(); bola.copy(g.boundingSphere);
      const suyas = l.filter(b => bola.distanceToPoint(centro.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2)) < 6); if (!suyas.length) return; const a = p.array; let toca = false;
      for (let i = 0; i < a.length; i += 9) for (const b of suyas) {
        let si = Math.max(a[i + 1], a[i + 4], a[i + 7]) > 0.05; for (let k = i; si && k < i + 9; k += 3) si = a[k] > b.x0 && a[k] < b.x1 && a[k + 1] > b.y0 && a[k + 1] < b.y1 && a[k + 2] > b.z0 && a[k + 2] < b.z1;
        if (si) { const antes = a.slice(i, i + 9), c = g.attributes.color; deshacer.push(() => { a.set(antes, i); p.needsUpdate = true; }); if (c && b.col.length < 40) b.col.push([c.getX(i / 3), c.getY(i / 3), c.getZ(i / 3)]); for (let k = 3; k < 9; k++) a[i + k] = a[i + k % 3]; toca = true; break; }
      }
      if (toca) p.needsUpdate = true;
    });
    for (const b of l) if (b.col.length) colores.set(b.de, [...(colores.get(b.de) || []), ...b.col]);
  }
  /** Para la revancha: regresa todo lo quitado. */
  function restaura() { while (deshacer.length) deshacer.pop()(); colores.clear(); }
  /** Un árbol o planta suelta (número de caja o nombre), o una caja del mapa: para romperlos. */
  const quitarPieza = id => { if (typeof id === "number" && CAJAS[id]) quitar([id]); else veg.quitar(id); };
  return { SOL, ponClima, dibujar, quitar, quitarPieza, restaura, coloresDe: i => colores.get(i), luzEn, mat, MAT, U, juntar, mapa: MAPA, PRESETS, pon, get op() { return op; }, get calidad() { return nivel; }, ponCalidad, /** Baja un escalón; regresa falso si ya no hay más. */ baja() { const paso = !calidad && PASOS.find(([k, v]) => op[k] > v); if (!paso) return false; pon({ ...op, [paso[0]]: paso[1] }); return true; } };
}
