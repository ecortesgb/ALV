// Cómo se ve «El valle»: piso pintado, cajas con aspecto de troncos, piedra, tejas y ladrillo, árboles, pasto alto, río,
// faroles y el paisaje de fondo. Lo que estorba vive en arena-mapa-valle.ts; aquí todo es dibujo.
// Cada pieza lleva su color en los vértices y se junta por zona (`pinta`): cien piezas cuestan un solo dibujo.
import { CAMINOS, distVia, MEDIO_VALLE as M, PUENTES_Z, RIO, rioX, VIA } from "/src/personajes/minijuegos/arena-mapa-valle.ts";
const T = window.THREE, PI = Math.PI, lin = h => new T.Color(h).convertSRGBToLinear(), azar = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
/** El mismo color más claro (k > 1) o más oscuro. */
const tono = (hex, k) => "#" + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, "0")).join("");

/** El piso visto desde arriba: lo usan el terreno y el mapa chico (que lo gira media vuelta). */
export function planoValle(lado) {
  const c = document.createElement("canvas"); c.width = c.height = lado; const g = c.getContext("2d"); g.scale(lado / (2 * M), lado / (2 * M)); g.translate(M, M);
  g.fillStyle = "#77962f"; g.fillRect(-M, -M, 2 * M, 2 * M);
  const mancha = (x, z, r, color) => { const d = g.createRadialGradient(x, z, 0, x, z, r); d.addColorStop(0, color); d.addColorStop(1, color.slice(0, 7) + "00"); g.fillStyle = d; g.fillRect(x - r, z - r, r * 2, r * 2); };
  for (let i = 0; i < 520; i++) mancha(azar(i, 1) * 2 * M - M, azar(i, 2) * 2 * M - M, 7 + azar(i, 3) * 22, ["#b3a638", "#8fa32f", "#56822a", "#c2a63a", "#47732b"][i % 5] + "b0");
  for (let i = 0; i < 26000; i++) { g.fillStyle = ["#6f8f2c", "#cfc75a", "#7ea434", "#e0c95c"][i % 4] + "55"; g.fillRect(azar(i, 4) * 2 * M - M, azar(i, 5) * 2 * M - M, 0.2, 0.5 + azar(i, 6) * 0.5); }
  for (let i = 0; i < 1800; i++) { g.fillStyle = ["#e8e0c0", "#e8c040", "#d0729a"][i % 3] + "aa"; g.beginPath(); g.arc(azar(i, 7) * 2 * M - M, azar(i, 8) * 2 * M - M, 0.17, 0, 7); g.fill(); }
  const linea = (color, ancho, pts, raya = []) => { g.strokeStyle = color; g.lineWidth = ancho; g.lineCap = g.lineJoin = "round"; g.setLineDash(raya); g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); g.setLineDash([]); };
  // Caminos de tierra, con la orilla deshecha.
  for (const l of CAMINOS) { linea("#a98a4466", 6.4, l); linea("#c49a5c", 4.4, l); linea("#d4ae70", 2.4, l); }
  for (const l of CAMINOS) l.forEach(([x, z], i) => { const s = l[i + 1]; if (!s) return; const n = Math.hypot(s[0] - x, s[1] - z); for (let k = 0; k < n * 2.4; k++) { const t = azar(k, i + x) , a = (azar(k, z) - 0.5) * 4.4; g.fillStyle = azar(k, 9) > 0.5 ? "#9b7a4a" : "#e2c58d"; g.fillRect(x + (s[0] - x) * t - (s[1] - z) / n * a, z + (s[1] - z) * t + (s[0] - x) / n * a, 0.35, 0.35); } });
  // Plaza de piedra, tierra de la granja y de la fogata.
  g.fillStyle = "#c9bd9c"; g.fillRect(-36, -40, 72, 66); g.strokeStyle = "#a89c7e"; g.lineWidth = 0.16; for (let x = -36; x <= 36; x += 3) linea("#a89c7e", 0.16, [[x, -40], [x, 26]]); for (let z = -40; z <= 26; z += 3) linea("#a89c7e", 0.16, [[-36, z], [36, z]]);
  g.strokeStyle = "#e9dfc3"; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.stroke();
  mancha(-104, -76, 17, "#a9824cff"); mancha(-104, -76, 9, "#8c6a3eff"); mancha(96, 92, 26, "#b08f52ee"); mancha(-100, 100, 27, "#a39a76ee"); mancha(10, 86, 16, "#c6a368cc");
  g.fillStyle = "#8a5f36"; g.fillRect(65, 87, 18, 14); for (let x = 66; x < 83; x += 1.8) linea("#6c4526", 0.7, [[x, 87.5], [x, 100.5]]);
  for (const x of [70, 88, 106]) { g.fillStyle = "#c9a23f"; g.fillRect(x - 7.4, 50.6, 14.8, 14.8); for (let z = 51.4; z < 65; z += 1.3) linea("#e6c45a", 0.5, [[x - 7, z], [x + 7, z]]); }
  // Carretera de dos carriles.
  const vuelta = () => { const m = VIA.medio, r = VIA.curva; g.beginPath(); g.moveTo(-m + r, -m); g.arcTo(m, -m, m, m, r); g.arcTo(m, m, -m, m, r); g.arcTo(-m, m, -m, -m, r); g.arcTo(-m, -m, m, -m, r); g.closePath(); };
  for (const [color, ancho, raya] of [["#b5a46e", VIA.ancho + 2.4, []], ["#e9e6da", VIA.ancho, []], ["#565b63", VIA.ancho - 0.9, []], ["#f4c53a", 0.35, [3.5, 2.6]]]) { g.strokeStyle = color; g.lineWidth = ancho; g.setLineDash(raya); vuelta(); g.stroke(); g.setLineDash([]); }
  // Río: arena en las orillas, agua y brillos. Va al final: la carretera lo cruza por los puentes.
  const rio = []; for (let z = -M; z <= M; z += 4) rio.push([rioX(z), z]);
  linea("#d8c181", RIO.ancho + 4, rio); linea("#3f9ec4", RIO.ancho + 0.6, rio); linea("#2b82b4", RIO.ancho - 3, rio); linea("#cfeef4aa", 0.25, rio.map(([x, z]) => [x - 2.4, z]), [5, 9]); linea("#cfeef4aa", 0.25, rio.map(([x, z]) => [x + 2, z]), [3, 11]);
  return c;
}

export function vestirValle({ scene, pinta, cajas, adornos, escondites, colores, tuercas, dedo, U }) {
  const focos = [];
  const caja = (color, x, y, z, w, h, d, que, grupo) => pinta(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color, que, grupo);
  const cil = (color, x, y, z, r, h, r2 = r, n = 8, grupo) => pinta(new T.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z), color, "liso", grupo);
  const bola = (color, x, y, z, r, sy = 1, det = 1, que = "liso", grupo) => pinta(new T.IcosahedronGeometry(r, det).scale(1, sy, 1).translate(x, y, z), color, que, grupo);

  // ---------- Cajas del mapa ----------
  /** Parte la caja en tiras a lo largo (o alto) con dos tonos: así se ven tablas, tejas e hiladas. */
  const tiras = (color, c, eje, ancho, k = 0.9, junta = 0.03) => { const largo = c[eje], n = Math.max(1, Math.round(largo / ancho)), paso = largo / n; for (let i = 0; i < n; i++) { const o = -largo / 2 + (i + 0.5) * paso, col = tono(color, i % 2 ? k : 1 + (azar(i, c.x + c.z) - 0.5) * 0.1); if (eje === "h") caja(col, c.x, c.y + i * paso, c.z, c.w - (i % 2 ? junta : 0), paso, c.d - (i % 2 ? junta : 0)); else caja(col, c.x + (eje === "w" ? o : 0), c.y, c.z + (eje === "d" ? o : 0), eje === "w" ? paso - junta : c.w, c.h, eje === "d" ? paso - junta : c.d); } };
  const troncos = (color, c) => { const lx = c.w >= c.d, L = lx ? c.w : c.d, r = Math.min(0.3, (lx ? c.d : c.w) / 2 + 0.03), n = Math.max(1, Math.round(c.h / 0.48)), paso = c.h / n;
    if (L < 0.9) { cil(color, c.x, c.y, c.z, Math.max(c.w, c.d) / 2, c.h, Math.max(c.w, c.d) / 2, 9); return; }
    for (let i = 0; i < n; i++) { const g = new T.CylinderGeometry(paso * 0.56, paso * 0.56, L, 8).rotateZ(PI / 2); g.scale(1, 1, r / (paso * 0.56)); if (!lx) g.rotateY(PI / 2); pinta(g.translate(c.x, c.y + (i + 0.5) * paso, c.z), tono(color, i % 2 ? 0.86 : 1.06)); } };
  const sillares = (color, c) => { const n = Math.max(1, Math.round(c.h / 0.8)), paso = c.h / n, lx = c.w >= c.d, L = lx ? c.w : c.d, m = Math.max(1, Math.round(L / 1.4)), l = L / m;
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const o = -L / 2 + (k + 0.5) * l; caja(tono(color, 0.86 + azar(i * 7 + k, c.x + c.z) * 0.24), c.x + (lx ? o : 0), c.y + i * paso, c.z + (lx ? 0 : o), lx ? l - 0.05 : c.w - (k % 2) * 0.04, paso - 0.04, lx ? c.d - (k % 2) * 0.04 : l - 0.05); } };
  const techos = new Set([23, 24, 32]), botones = (c, color) => { const nx = Math.floor(c.w / 1.2), nz = Math.floor(c.d / 1.2); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { if (i > 0 && i < nx - 1 && k > 0 && k < nz - 1) continue; tuercas.push([c.x + ((i + 0.5) / nx - 0.5) * c.w, c.y + c.h, c.z + ((k + 0.5) / nz - 0.5) * c.d, color, 0.85]); } };
  for (const [i, c] of cajas.entries()) {
    const color = colores[c.color] ?? "#c9a06a";
    if (c.tipo === "oculta") continue;
    if (c.tipo === "arbol") { arbolDe(c, i); continue; }
    if (c.tipo === "loma") { caja(tono(color, 0.9 + (c.y % 1) * 0.16), c.x, c.y, c.z, c.w, c.h - 0.06, c.d); caja(tono(color, 1.07), c.x, c.y + c.h - 0.06, c.z, c.w - 0.5, 0.06, c.d - 0.5); if (!c.y) caja("#7a5c32", c.x, 0, c.z, c.w + 0.12, 0.12, c.d + 0.12); continue; }
    if (c.tipo === "roca") { const n = 1 + Math.floor(azar(i, 2) * 2); caja(tono(color, 0.9), c.x, c.y, c.z, c.w, c.h * 0.86, c.d); for (let k = 0; k <= n; k++) bola(tono(color, 0.95 + azar(i, k) * 0.15), c.x + (azar(i, k + 3) - 0.5) * c.w * 0.5, c.y + c.h * 0.72, c.z + (azar(k + 5, i) - 0.5) * c.d * 0.5, Math.min(c.w, c.d) * 0.36, c.h * 0.6 / Math.min(c.w, c.d), 0); continue; }
    if (c.tipo === "caja") { caja("#c08a4a", c.x, c.y, c.z, c.w - 0.12, c.h - 0.06, c.d - 0.12); for (const sx of [-1, 1]) for (const sz of [-1, 1]) caja("#7d5128", c.x + sx * (c.w / 2 - 0.09), c.y, c.z + sz * (c.d / 2 - 0.09), 0.18, c.h, 0.18); for (const y of [c.y, c.y + c.h - 0.17]) { for (const s of [-1, 1]) { caja("#7d5128", c.x, y, c.z + s * (c.d / 2 - 0.08), c.w, 0.17, 0.16); caja("#7d5128", c.x + s * (c.w / 2 - 0.08), y, c.z, 0.16, 0.17, c.d); } } continue; }
    if (c.color === 20 || c.color === 21) { troncos(color, c); continue; }
    if (c.color === 22 || c.color === 37) { sillares(color, c); if (c.h < 2) botones(c, color); continue; }
    if (techos.has(c.color)) { tiras(color, c, c.w >= c.d ? "w" : "d", 0.75, 0.8, 0.02); caja(tono(color, 0.6), c.x, c.y, c.z, c.w + 0.14, 0.1, c.d + 0.14); if (c.h > 0.45 && c.w < 20) botones(c, color); continue; }
    if (c.color === 25) { tiras(color, c, c.w >= c.d ? "d" : "w", 0.55, 0.86); continue; }
    if (c.h < 0.45) { caja(color, c.x, c.y, c.z, c.w, c.h, c.d); caja(tono(color, 1.22), c.x, c.y + 0.08, c.z, c.w + 0.1, c.h - 0.16, c.d + 0.1); continue; } // losas: llevan su cornisa
    tiras(color, c, "h", 0.62, 0.92, 0.05);
    if (c.h > 2.9 && Math.max(c.w, c.d) > 1) { const lx = c.w >= c.d; caja("#f3ead6", c.x, c.y + c.h - 0.12, c.z, lx ? c.w : c.w + 0.1, 0.12, lx ? c.d + 0.1 : c.d); } // remate claro
  }
  function arbolDe(c, i) {
    const e = 0.85 + azar(i, 3) * 0.5, y = c.y, x = c.x, z = c.z, clase = c.color === 11 ? 2 : i % 3 === 0 ? 1 : 0;
    cil("#7b5030", x, y, z, 0.45, 3.2 * e, 0.28);
    if (clase === 1) { for (const [dy, r, h] of [[2.2, 2.2, 1.7], [3.4, 1.75, 1.6], [4.6, 1.2, 1.7]]) cil(tono(["#3d7f3c", "#4c8f36"][i % 2], 0.92 + dy * 0.04), x, y + dy * e, z, r * e, h * e, r * 0.32 * e, 9); return; }
    const hoja = clase === 2 ? ["#d99a2b", "#eeb93a", "#c9741f"] : i % 2 ? ["#5f9c34", "#7cb53c", "#4a8530"] : ["#6da832", "#93bd3a", "#528c2e"];
    for (let k = 0; k < 5; k++) { const a = k * 1.55 + i, r = k ? 1.05 * e : 0; bola(hoja[k % 3], x + Math.cos(a) * r, y + (k ? 3.5 + (k % 2) * 0.55 : 4.3) * e, z + Math.sin(a) * r, (k ? 1.15 : 1.6) * e, 0.82, 0); }
  }

  // ---------- Pasto alto, trigo y arbustos ----------
  const brizna = (x, z, h, r, color, incl, giro) => pinta(new T.ConeGeometry(r, h, 3, 1, true).translate(0, h / 2, 0).rotateZ(incl).rotateY(giro).translate(x, 0, z), color, "liso", "pasto");
  for (const [n, a] of adornos.filter(a => a.que === "pasto").entries()) for (let k = 0; k < (dedo ? 22 : 42); k++) { const t = azar(n, k) * 6.28, r = 2.4 * Math.sqrt(azar(k, n + 7)); brizna(a.x + Math.cos(t) * r, a.z + Math.sin(t) * r, 1.3 + azar(n + k, 2) * 1.1, 0.1, ["#c9b23e", "#e2c552", "#9fae38", "#d6ac3c"][k % 4], (azar(k, n) - 0.5) * 0.5, t); }
  for (const a of adornos.filter(a => a.que === "trigo")) for (let x = -a.w / 2 + 0.5; x < a.w / 2; x += dedo ? 1.3 : 0.85) for (let z = -a.d / 2 + 0.5; z < a.d / 2; z += dedo ? 1.3 : 0.85) { const h = 1.7 + azar(x * 3, z) * 0.45, X = a.x + x + (azar(x, z) - 0.5) * 0.4, Z = a.z + z + (azar(z, x) - 0.5) * 0.4; brizna(X, Z, h, 0.13, "#d8a92f", 0, x); bola("#f3cf55", X, h, Z, 0.14, 2.1, 0, "liso", "pasto"); }
  for (const [n, a] of adornos.filter(a => a.que === "arbusto").entries()) { for (let k = 0; k < 4; k++) { const t = k * 1.7 + n, r = k ? 0.75 : 0; bola(["#4f8a30", "#679f36", "#3f7a2e", "#7dad3a"][(k + n) % 4], a.x + Math.cos(t) * r, k ? 0.75 : 1.2, a.z + Math.sin(t) * r, k ? 0.85 : 1.15, 0.85, 1); } if (n % 3 === 0) for (let k = 0; k < 9; k++) bola("#d8434a", a.x + Math.cos(k * 2.4) * 1.05, 0.9 + azar(n, k) * 1.1, a.z + Math.sin(k * 2.4) * 1.05, 0.1, 1, 0, "liso", "fino"); }

  // ---------- Adornos ----------
  for (const a of adornos) {
    const g = a.g * PI / 2, en = (geo, color, que, grupo) => pinta(geo.rotateY(g).translate(a.x, a.y || 0, a.z), color, que, grupo), b = (color, x, y, z, w, h, d, que, grupo) => en(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color, que, grupo);
    const rueda = (x, z) => { en(new T.TorusGeometry(0.62, 0.13, 6, 14).translate(x, 0.75, z), "#5a3a20"); for (let k = 0; k < 4; k++) en(new T.BoxGeometry(1.15, 0.09, 0.09).rotateZ(k * PI / 4).translate(x, 0.75, z), "#8a5a30"); };
    if (a.que === "farol") { cil("#4a3322", a.x, 0, a.z, 0.17, 3.1, 0.12); b("#3a2a1e", 0, 3.05, 0, 0.62, 0.1, 0.62); b("#ffd27a", 0, 3.15, 0, 0.44, 0.52, 0.44, "luz"); en(new T.ConeGeometry(0.5, 0.36, 4).rotateY(PI / 4).translate(0, 3.85, 0), "#2f4f63"); focos.push([a.x, 3.4, a.z]); }
    else if (a.que === "banca") { b("#a8743f", 0, 0.42, 0, 2.4, 0.14, 0.7); b("#a8743f", 0, 0.75, -0.3, 2.4, 0.5, 0.12); for (const s of [-1, 1]) b("#5a3a20", s, 0, 0, 0.16, 0.55, 0.6); }
    else if (a.que === "carreta") { b("#b9834a", 0, 0.7, 0, 3.2, 0.2, 1.6); for (const s of [-1, 1]) { b("#8a5a30", 0, 0.9, s * 0.8, 3.2, 0.7, 0.12); b("#8a5a30", s * 1.55, 0.9, 0, 0.12, 0.6, 1.6); } for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) rueda(x, z); b("#8a5a30", 2.2, 0.7, 0, 1.3, 0.12, 0.12); b("#e3bd4f", -0.3, 0.9, 0, 1.9, 0.55, 1.3); }
    else if (a.que === "paca") { en(new T.CylinderGeometry(0.72, 0.72, 2.1, 14).rotateZ(PI / 2).translate(0, 0.72, 0), "#e3bd4f"); for (const s of [-0.55, 0.55]) en(new T.TorusGeometry(0.73, 0.045, 6, 18).rotateY(PI / 2).translate(s, 0.72, 0), "#a8873a"); for (const s of [-1, 1]) en(new T.CircleGeometry(0.62, 14).rotateY(s * PI / 2).translate(s * 1.06, 0.72, 0), "#f0d16c"); }
    else if (a.que === "pozo") { en(new T.CylinderGeometry(1.3, 1.35, 1.1, 14, 1, true).translate(0, 0.55, 0), "#9aa0a6"); en(new T.TorusGeometry(1.3, 0.16, 6, 16).rotateX(PI / 2).translate(0, 1.1, 0), "#b9bfc4"); en(new T.CircleGeometry(1.2, 16).rotateX(-PI / 2).translate(0, 0.8, 0), "#2b82b4"); for (const s of [-1, 1]) b("#6e4526", s * 1.15, 0.6, 0, 0.2, 2.4, 0.2); en(new T.ConeGeometry(2, 1.1, 4).rotateY(PI / 4).translate(0, 3.5, 0), "#2fb7b0"); }
    else if (a.que === "fogata") { for (let k = 0; k < 10; k++) bola("#8d9298", a.x + Math.cos(k * 0.628) * 0.95, 0.18, a.z + Math.sin(k * 0.628) * 0.95, 0.28, 0.8, 0); for (let k = 0; k < 4; k++) en(new T.CylinderGeometry(0.13, 0.15, 1.5, 7).rotateZ(1.15).translate(0.4, 0.4, 0).rotateY(k * 1.57), "#5a3a20"); for (const [r, h, col, x] of [[0.45, 1.3, "#ff7a1a", 0], [0.3, 1.7, "#ffb02a", 0.1], [0.18, 1.1, "#ffe27a", -0.15]]) en(new T.ConeGeometry(r, h, 7).translate(x, 0.2 + h / 2, x), col, "luz"); focos.push([a.x, 1, a.z, 2.2]); }
    else if (a.que === "fuente") { en(new T.CircleGeometry(3.1, 20).rotateX(-PI / 2).translate(0, 0.45, 0), "#3f9ec4"); cil("#d9d0b8", a.x, 2.4, a.z, 1.5, 0.35, 1.7, 16); cil("#d9d0b8", a.x, 2.75, a.z, 0.3, 1.2, 0.2, 10); bola("#bfe8f2", a.x, 4.1, a.z, 0.55, 1.3, 1); for (let k = 0; k < 8; k++) bola("#cfeef4", a.x + Math.cos(k * 0.785) * 1.8, 1.7, a.z + Math.sin(k * 0.785) * 1.8, 0.14, 2.6, 0); }
    else if (a.que === "silo") { cil("#d8d3c6", a.x, 0, a.z, 2.6, 10, 2.6, 18); for (let y = 1.5; y < 10; y += 1.7) cil("#9aa0a6", a.x, y, a.z, 2.68, 0.14, 2.68, 18); en(new T.SphereGeometry(2.65, 18, 8, 0, PI * 2, 0, PI / 2).translate(0, 10, 0), "#c8452f"); }
    else if (a.que === "cultivo") for (let x = -a.w / 2 + 1; x < a.w / 2; x += 1.8) for (let z = -a.d / 2 + 0.8; z < a.d / 2; z += 1.5) { bola("#4f9b48", a.x + x, 0.22, a.z + z, 0.34, 0.8, 0, "liso", "pasto"); bola((x + z) % 2 > 0 ? "#e8702a" : "#c8452f", a.x + x + 0.2, 0.3, a.z + z, 0.16, 1, 0, "liso", "fino"); }
  }
  // Matitas regadas por todo el campo (fuera de caminos, carretera y río): solo se ven de cerca.
  const enCamino = (x, z) => CAMINOS.some(l => l.some(([ax, az], i) => { const s = l[i + 1]; if (!s) return false; const dx = s[0] - ax, dz = s[1] - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * k, z - az - dz * k) < 3.2; }));
  for (let i = 0; i < (dedo ? 900 : 3200); i++) { const x = azar(i, 51) * 390 - 195, z = azar(i, 52) * 390 - 195; if (distVia(x, z) < 6.5 || Math.abs(x - rioX(z)) < 7 || (Math.abs(x) < 37 && z > -41 && z < 27) || enCamino(x, z)) continue; for (let k = 0; k < 4; k++) pinta(new T.ConeGeometry(0.07, 0.45 + azar(i, k) * 0.35, 3, 1, true).translate(0, 0.25, 0).rotateZ((k - 1.5) * 0.3).rotateY(k * 1.7 + i).translate(x + (k - 1.5) * 0.14, 0, z + (azar(k, i) - 0.5) * 0.3), ["#8aa832", "#c4ae3e", "#6f9430"][i % 3], "liso", "fino"); }
  // Flores y piedritas regadas: solo se ven de cerca.
  for (let i = 0; i < (dedo ? 500 : 1500); i++) { const x = azar(i, 41) * 380 - 190, z = azar(i, 42) * 380 - 190; if (distVia(x, z) < 6 || Math.abs(x - rioX(z)) < 7) continue; cil("#5f8c34", x, 0, z, 0.03, 0.35, 0.03, 4, "fino"); bola(["#f4efe0", "#ffd84a", "#ef8ab0", "#b49cf0", "#ff8a5c"][i % 5], x, 0.4, z, 0.13, 0.6, 0, "liso", "fino"); }

  // ---------- Barandales de puente, juncos y orillas del río ----------
  for (const z of PUENTES_Z) for (const s of [-1, 1]) { const x = rioX(z), m = Math.abs(z) === 140 ? VIA.ancho / 2 + 0.2 : 3; for (let k = -8; k <= 8; k += 4) { cil("#5a3a20", x + k, 0, z + s * m, 0.24, 1.9, 0.2); bola("#e8c06a", x + k, 2.05, z + s * m, 0.26, 1, 0); } }
  for (let z = -M + 3; z < M - 3; z += 2.3) for (const s of [-1, 1]) { const x = rioX(z) + s * (RIO.ancho / 2 + 0.7 + azar(z, s) * 1.2); if (PUENTES_Z.some(p => Math.abs(p - z) < 7) || azar(s * 9, z) > 0.55) continue; if (azar(z, 3) > 0.6) bola("#9aa0a6", x, 0.15, z, 0.35 + azar(z, 4) * 0.4, 0.6, 0); else for (let k = 0; k < 5; k++) brizna(x + azar(k, z) - 0.5, z + azar(z, k) - 0.5, 1 + azar(k, s + z) * 0.8, 0.07, k % 2 ? "#5f8c34" : "#8aa838", (azar(k, 2) - 0.5) * 0.4, k); }

  // ---------- Cerca de la orilla ----------
  const B = M + 0.6; for (const s of [-1, 1]) for (let k = -M; k <= M; k += 5) for (const [x, z, lx] of [[k, s * B, true], [s * B, k, false]]) { cil("#6e4526", x, 0, z, 0.32, 2.7, 0.26, 7); if (k < M) for (const y of [1, 2]) caja("#8a5a30", x + (lx ? 2.5 : 0), y, z + (lx ? 0 : 2.5), lx ? 5 : 0.18, 0.28, lx ? 0.18 : 5); }

  // ---------- Paisaje de fondo (no se pisa) ----------
  const liso = new T.MeshStandardMaterial({ roughness: 1, flatShading: true }), m4 = new T.Matrix4(), q0 = new T.Quaternion(), p = new T.Vector3(), e = new T.Vector3();
  const lote = (geo, l) => { const m = new T.InstancedMesh(geo, liso, l.length); l.forEach(([x, y, z, sx, sy, sz, color], i) => { m.setMatrixAt(i, m4.compose(p.set(x, y, z), q0, e.set(sx, sy, sz))); m.setColorAt(i, lin(color)); }); m.frustumCulled = false; scene.add(m); return m; };
  const lomas = [], montes = [], arboles = [];
  for (let i = 0; i < 44; i++) { const a = i / 44 * PI * 2 + azar(i, 1) * 0.08, r = M * 1.3 + azar(i, 2) * 80, alto = 18 + azar(i, 3) * 30, ancho = 34 + azar(i, 4) * 32, x = Math.cos(a) * r, z = Math.sin(a) * r; lomas.push([x, -alto * 0.3, z, ancho, alto, ancho, ["#6f9a3a", "#88a83c", "#5d8a38", "#a3ad42"][i % 4]]); for (let k = 0; k < 10; k++) { const t = azar(i, k + 9) * 6.28, d = Math.sqrt(azar(k, i)) * 0.75, h = -alto * 0.3 + alto * Math.sqrt(1 - d * d); arboles.push([x + Math.cos(t) * d * ancho, h + 2, z + Math.sin(t) * d * ancho, 3.2, 5.5, 3.2, ["#3d7f3c", "#4f9038", "#35703a"][k % 3]]); } }
  for (let i = 0; i < 150; i++) { const s = i % 4, k = azar(i, 7) * 2 * (M + 34) - M - 34, o = M + 8 + azar(i, 8) * 30; arboles.push([s < 2 ? k : (s === 2 ? o : -o), 4, s < 2 ? (s ? o : -o) : k, 2.6 + azar(i, 9), 7 + azar(i, 10) * 5, 2.6 + azar(i, 9), ["#3d7f3c", "#4f9038", "#35703a", "#8aa838"][i % 4]]); }
  // Cada monte son tres picos encimados y con nieve: un cono solo se veía como pirámide.
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + 0.17, r = M * 2.05 + azar(i, 5) * 30; for (let k = 0; k < 3; k++) { const h = (60 + azar(i, 6 + k) * 80) * (k ? 0.68 : 1), R = (70 + azar(i, 7 + k) * 40) * (k ? 0.72 : 1), g = a + (k ? (k === 1 ? 0.13 : -0.13) : 0), x = Math.cos(g) * (r - k * 8), z = Math.sin(g) * (r - k * 8); montes.push([x, h / 2 - 6, z, R, h, R, i % 2 ? "#3f5a86" : "#54708f"]); montes.push([x, h * 0.87 - 6, z, R * 0.27, h * 0.265, R * 0.27, "#c9d4e2"]); } }
  lote(new T.IcosahedronGeometry(1, 2), lomas); lote(new T.ConeGeometry(1, 1, 9), montes); lote(new T.ConeGeometry(1, 1.6, 7), arboles);

  // ---------- Terreno y agua ----------
  const plano = new T.CanvasTexture(planoValle(dedo ? 2048 : 4096)); plano.encoding = T.sRGBEncoding; plano.anisotropy = 16;
  const piso = new T.Mesh(new T.PlaneGeometry(2 * M, 2 * M).rotateX(-PI / 2), new T.MeshStandardMaterial({ map: plano, roughness: 0.95, envMapIntensity: 0.55 })); piso.receiveShadow = true; scene.add(piso);
  const fuera = new T.Mesh(new T.RingGeometry(1, M * 2.6, 4, 1, PI / 4).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: lin("#69862c"), roughness: 1 })); fuera.position.y = -0.06; scene.add(fuera);
  // Agua: una cinta sobre el río con ondas que corren.
  { const n = 100, pos = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), idx = []; for (let i = 0; i <= n; i++) { const z = -M + i * 2 * M / n, x = rioX(z), a = RIO.ancho / 2; pos.set([x - a, 0.04, z, x + a, 0.04, z], i * 6); uv.set([0, z / 7, 1, z / 7], i * 4); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    const agua = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float uT;void main(){float o=sin(v.y*9.-uT*2.2+sin(v.x*8.)*1.6)*sin(v.x*11.+v.y*3.+uT);float b=smoothstep(.62,.95,o),o2=smoothstep(.36,.5,abs(v.x-.5));gl_FragColor=vec4(vec3(.55,.83,.92),b*.45+o2*.22*(.6+.4*sin(v.y*14.-uT*3.)));\n#include <encodings_fragment>\n}" })); agua.renderOrder = 18; scene.add(agua); }
  return { focos, piso };
}
