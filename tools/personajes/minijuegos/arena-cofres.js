// Los contenedores de la Arena: caja básica, cofre especial, caja de suministros y bóveda. Solo lo que se ve y se oye.
// La geometría se hace una vez por tipo y todas las cajas la comparten: cada una cuesta 3 mallas (cuerpo, tapa y luz).
import { luces, pila, plastico } from "./arena-nave.js";
import { BOTON, PASO, PLACA } from "./arena-ladrillo.js";
const T = window.THREE, V = (x, y, z) => new T.Vector3(x, y, z);
const MADERA = 0xa8672f, MADERA2 = 0x8b5024, OSCURA = 0x4a2a16, HONDO = 0x1d1410, ORO = 0xf6b91c, ORO2 = 0xc98a0e, ORO3 = 0xffd85a, TURQ = 0x2fc6e8, AZUL = 0x1f6fd6, AZUL2 = 0x1552a8, AMA = 0xffc61a, GRIS = 0x8b949e, GRIS2 = 0x555d68, ACERO = 0xaeb8c2, NEGRO = 0x1b1e24, BLANCO = 0xe9eef2, ROJO = 0xd8362c, MORADO = 0x5b2aa8, MORADO2 = 0x431d80;
const atras = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }; // llega, se pasa y regresa
const ABRE = -1.95;

/** Hueco con paredes de ladrillo trabado: hileras con las uniones corridas, esquinas y botones en la orilla. */
function tablones(p, w, h, d, colores, esquina, filas = 3) {
  const g = 2 * BOTON.r, alto = (h - 0.08) / filas;
  p.bloque(esquina, 0, 0.05, 0, w, 0.1, d); p.bloque(HONDO, 0, 0.14, 0, w - 2 * g, 0.1, d - 2 * g);
  /** Tramos de un muro de largo `l`, de a dos pasos, corridos medio ladrillo en hileras nones. */
  const tramos = (l, corre) => { const c = [-l / 2]; for (let x = -l / 2 + (corre ? PASO : 2 * PASO); x < l / 2 - 0.2; x += 2 * PASO) c.push(x); c.push(l / 2); return c.slice(1).map((b, i) => [(c[i] + b) / 2, b - c[i] - 0.016]); };
  for (let f = 0; f < filas; f++) {
    const y = 0.09 + alto * (f + 0.5), c = colores[f % colores.length];
    for (const s of [-1, 1]) {
      for (const [x, l] of tramos(w, f % 2)) p.bloque(c, x, y, s * (d - g) / 2, l, alto - 0.016, g, 0.025);
      for (const [z, l] of tramos(d - 2 * g, !(f % 2))) p.bloque(c, s * (w - g) / 2, y, z, g, alto - 0.016, l, 0.025);
    }
  }
  for (const sz of [-1, 1]) p.botones(esquina, -w / 2, w / 2, sz * (d - g) / 2, sz * (d - g) / 2, h, PASO, BOTON.r);
  for (const sx of [-1, 1]) p.botones(esquina, sx * (w - g) / 2, sx * (w - g) / 2, -d / 2 + g, d / 2 - g, h, PASO, BOTON.r);
}
/** Bisagra a la vista: clips alternados del cuerpo (atrás, a la altura `h`) y de la tapa. */
function bisagras(c, t, h, d, xs) { for (const x of xs) { c.cil(GRIS2, x - 0.13, h, -d / 2 - 0.07, 0.085, 0.11, "x", 10); c.cil(GRIS2, x + 0.13, h, -d / 2 - 0.07, 0.085, 0.11, "x", 10); c.bloque(GRIS2, x, h - 0.1, -d / 2 - 0.04, 0.38, 0.12, 0.08, 0.02); t.cil(ACERO, x, 0, -0.07, 0.085, 0.14, "x", 10); t.bloque(ACERO, x, 0.05, 0.02, 0.14, 0.08, 0.18, 0.02); } }
/** Lo que brilla adentro: monedas y gemas. */
function tesoro(p, w, d) { for (let i = 0; i < 9; i++) { const x = ((i * 37) % 11 / 10 - 0.5) * (w - 0.5), z = ((i * 53) % 7 / 6 - 0.5) * (d - 0.45), y = 0.2 + (i % 3) * 0.07; p.cil(i % 2 ? ORO : ORO3, x, y, z, 0.15, 0.07, "y", 7); if (i % 4 === 0) p.pon(TURQ, new T.OctahedronGeometry(0.14).translate(x, y + 0.14, z)); } }

/** De lejos basta la silueta: cuerpo, tapa y sus franjas, sin biseles ni tornillos. */
function ligera(w, h, d, cuerpo, franja, tapa, alto) {
  const p = pila(), t = pila(), caja = (q, color, x, y, z, a, b, f) => q.pon(color, new T.BoxGeometry(a, b, f).translate(x, y, z));
  caja(p, cuerpo, 0, h / 2, 0, w, h, d); caja(t, tapa, 0, alto / 2, d / 2, w, alto, d);
  for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) { caja(p, franja, x, h / 2, 0, 0.2, h + 0.03, d + 0.06); caja(t, franja, x, alto / 2, d / 2, 0.2, alto + 0.04, d + 0.06); }
  return { lc: p, lt: t };
}

// Cada modelo regresa: cuerpo, tapa (con su bisagra en `bisagra`) y, si lleva, `q`: piezas que brillan solas.
const MODELOS = {
  caja(madera = MADERA, orilla = OSCURA, madera2 = madera === MADERA ? MADERA2 : madera) {
    const c = pila(), t = pila(), w = 1.7, h = 0.86, d = 1.14;
    tablones(c, w, h, d, [madera, madera2], orilla); tesoro(c, w, d);
    for (const x of [-0.52, 0.52]) for (const s of [-1, 1]) { c.bloque(GRIS2, x, h / 2, s * d / 2, 0.15, h, 0.05, 0.015); for (const y of [0.16, 0.7]) c.cil(ACERO, x, y, s * (d / 2 + 0.035), 0.045, 0.03, "z", 8); }
    c.bloque(orilla, 0, h - 0.04, d / 2, w, 0.11, 0.07, 0.025); c.bloque(ORO, 0, 0.66, d / 2 + 0.04, 0.3, 0.3, 0.07, 0.04); c.cil(NEGRO, 0, 0.66, d / 2 + 0.085, 0.055, 0.03, "z", 8);
    // Tapa: dos placas con su unión, marco, botones a paso de ladrillo y bisagra. Origen en la bisagra.
    for (const [z, cl] of [[d / 4, madera], [3 * d / 4, madera2]]) t.bloque(cl, 0, PLACA / 2 + 0.01, z, w - 0.04, PLACA, d / 2 - 0.016, 0.03);
    for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) t.bloque(orilla, x, 0.12, d / 2, 0.16, 0.24, d + 0.05, 0.03);
    t.botones(madera, -0.54, 0.54, 0, d, PLACA + 0.01, PASO, BOTON.r); bisagras(c, t, h, d, [-0.5, 0.5]);
    t.bloque(ORO, 0, 0.03, d + 0.03, 0.22, 0.3, 0.06, 0.02);
    return { c, t, bisagra: [0, h, -d / 2], ...ligera(w, h, d, madera, orilla, madera2, 0.25) };
  },
  especial() {
    const c = pila(), t = pila(), q = pila(), w = 1.95, h = 0.92, d = 1.26, R = d / 2;
    tablones(c, w, h, d, [MORADO, MORADO2], ORO2); tesoro(c, w, d); c.bloque(ORO, 0, 0.07, 0, w + 0.14, 0.16, d + 0.14, 0.05);
    for (const x of [-w / 2 + 0.06, -0.55, 0.55, w / 2 - 0.06]) for (const s of [-1, 1]) { c.bloque(ORO, x, h / 2, s * d / 2, 0.19, h, 0.09, 0.03); for (const y of [0.24, 0.72]) c.cil(ORO3, x, y, s * (d / 2 + 0.06), 0.055, 0.04, "z", 8); }
    for (const s of [-1, 1]) { c.bloque(ORO, 0, h - 0.05, s * d / 2, w + 0.1, 0.13, 0.12, 0.04); c.bloque(ORO, s * w / 2, h - 0.05, 0, 0.12, 0.13, d, 0.04); c.pon(ORO2, new T.TorusGeometry(0.19, 0.045, 7, 16).rotateY(Math.PI / 2).translate(s * (w / 2 + 0.07), 0.48, 0)); }
    c.bloque(ORO3, 0, 0.66, d / 2 + 0.08, 0.46, 0.46, 0.09, 0.09); q.pon(0x7df0ff, new T.OctahedronGeometry(0.14).scale(1, 1.25, 0.6).translate(0, 0.68, d / 2 + 0.16));
    // Tapa combada de bloques.
    const N = 7, paso = Math.PI / N;
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) * paso, ancho = R * paso + 0.015, teja = (p, color, x, lx, r, g) => { const geo = p.bloque(color, 0, 0, 0, lx, g, ancho, 0.035); geo.rotateX(a - Math.PI / 2).translate(x, Math.sin(a) * r * 0.82, R - Math.cos(a) * r); };
      teja(t, i % 2 ? MORADO : MORADO2, 0, w - 0.08, R - 0.06, 0.13);
      for (const x of [-w / 2 + 0.06, -0.55, 0.55, w / 2 - 0.06]) teja(t, ORO, x, 0.19, R, 0.12);
      if (i % 2 === 1) for (const x of [-0.55, 0.55]) t.cil(ORO3, x, Math.sin(a) * (R + 0.08) * 0.82, R - Math.cos(a) * (R + 0.08), 0.07, 0.07, "y", 8);
    }
    for (const s of [-1, 1]) { const tapon = new T.CylinderGeometry(R - 0.08, R - 0.08, 0.1, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.82, 1).translate(s * (w / 2 - 0.1), 0, R); t.pon(MORADO2, tapon); t.cil(ORO, s * (w / 2 - 0.02), 0.2, R, 0.15, 0.08, "x", 12); }
    t.bloque(ORO, 0, 0.04, d + 0.02, w + 0.1, 0.11, 0.12, 0.04); t.bloque(ORO, 0, 0.04, 0, w + 0.1, 0.11, 0.12, 0.04); t.bloque(ORO3, 0, 0.02, d + 0.1, 0.3, 0.34, 0.08, 0.05);
    bisagras(c, t, h, d, [-0.55, 0.55]);
    return { c, t, q, bisagra: [0, h, -d / 2], ...ligera(w, h, d, MORADO, ORO, MORADO2, 0.46) };
  },
  suministros() {
    const c = pila(), t = pila(), q = pila(), w = 1.7, h = 1.25, d = 1.7;
    tablones(c, w, h, d, [AZUL, AZUL2], NEGRO, 4); tesoro(c, w, d);
    for (const s of [-1, 1]) { for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) { c.bloque(AMA, x, h / 2, s * (d / 2 + 0.04), 0.24, h + 0.04, 0.08, 0.025); for (const y of [0.18, h - 0.18]) c.cil(GRIS2, x, y, s * (d / 2 + 0.09), 0.06, 0.04, "z", 8); }
      c.bloque(AMA, s * w / 2, h / 2, 0, 0.08, 0.2, d, 0.025);
      for (const giro of [-0.62, 0.62]) { const g = c.bloque(AZUL2, 0, 0, 0, 0.16, 1.55, 0.05, 0.015); g.rotateZ(giro).translate(0, h / 2, s * (d / 2 + 0.025)); }
      c.cil(BLANCO, 0, 0.8, s * (d / 2 + 0.06), 0.3, 0.06, "z", 6); c.cil(AZUL, 0, 0.8, s * (d / 2 + 0.1), 0.22, 0.03, "z", 6); q.pon(0x7df0ff, new T.ConeGeometry(0.13, 0.22, 3).translate(0, 0.82, s * (d / 2 + 0.13))); }
    t.bloque(AZUL2, 0, 0.1, d / 2, w + 0.04, 0.2, d + 0.04, 0.06); for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) t.bloque(AMA, x, 0.13, d / 2, 0.24, 0.24, d + 0.09, 0.04);
    t.botones(AZUL, -0.54, 0.54, 0.31, d - 0.31, 0.2, PASO, BOTON.r); bisagras(c, t, h, d, [-0.45, 0.45]); t.bloque(GRIS, 0, 0.04, d + 0.05, 0.3, 0.24, 0.08, 0.02);
    return { c, t, q, bisagra: [0, h, -d / 2] };
  },
  boveda() {
    const c = pila(), t = pila(), w = 2.4, h = 2.3, d = 1.5;
    c.bloque(NEGRO, 0, 0.14, 0, w + 0.3, 0.28, d + 0.3, 0.07);
    c.bloque(GRIS2, 0, h / 2 + 0.2, -d / 2 + 0.15, w, h, 0.3, 0.08); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) c.bloque(i % 2 ? GRIS2 : GRIS, s * (w / 2 - 0.2), 0.2 + h / 8 + i * h / 4, 0.05, 0.4, h / 4 - 0.02, d - 0.1, 0.04);
    c.bloque(GRIS2, 0, h + 0.02, 0.05, w - 0.6, 0.36, d - 0.1, 0.08); c.bloque(GRIS2, 0, 0.42, 0.05, w - 0.6, 0.36, d - 0.1, 0.08); c.bloque(HONDO, 0, h / 2 + 0.2, -d / 2 + 0.34, w - 0.7, h - 0.6, 0.1);
    for (const y of [0.95, 1.5]) c.bloque(GRIS, 0, y, -0.15, w - 0.8, 0.07, 0.8, 0.02);
    for (let i = 0; i < 9; i++) c.bloque(i % 2 ? ORO : ORO3, (i % 3 - 1) * 0.45, 0.72 + Math.floor(i / 3) * 0.55 + 0.02, -0.15, 0.36, 0.2, 0.5, 0.04);
    for (const sx of [-1, 1]) for (const y of [0.5, 1.35, 2.2]) c.cil(ACERO, sx * (w / 2 - 0.16), y, d / 2 + 0.03, 0.08, 0.08, "z", 10);
    c.bloque(GRIS, 0, h + 0.3, 0.05, w + 0.1, 0.22, d + 0.05, 0.06); c.botones(GRIS, -w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.15, d / 2 - 0.05, h + 0.41, PASO, BOTON.r);
    c.bloque(AZUL2, 0, h + 0.02, d / 2 + 0.06, 1.2, 0.3, 0.06, 0.02);
    for (const y of [0.85, 1.85]) c.cil(ACERO, -0.86, y, d / 2 + 0.02, 0.1, 0.4, "y", 10);
    // Puerta: bisagra a la izquierda.
    const W = 1.72, H = 1.62;
    t.bloque(ACERO, W / 2, 0, 0.02, W, H, 0.26, 0.09); t.bloque(GRIS, W / 2, 0, 0.17, W - 0.3, H - 0.3, 0.1, 0.05);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; t.cil(GRIS2, W / 2 + Math.cos(a) * 0.63, Math.sin(a) * 0.63, 0.24, 0.05, 0.06, "z", 8); }
    for (const y of [-0.5, 0.5]) t.bloque(GRIS2, 0.12, y, 0.19, 0.3, 0.2, 0.08, 0.02);
    return { c, t, bisagra: [-0.86, 1.34, d / 2 - 0.02], eje: "y" };
  },
};

export function crearCofres({ scene, mundo, saltan, nota, truena, nube, col, hacerArma, camara }) {
  const mat = plastico(), foco = luces(), moldes = new Map(), lista = [], vivos = new Set();
  const molde = (clave, hace) => { if (!moldes.has(clave)) { const m = hace(); moldes.set(clave, { c: m.c.geometria(), t: m.t.geometria(), q: m.q?.geometria(), lc: m.lc?.geometria(), lt: m.lt?.geometria(), bisagra: m.bisagra, eje: m.eje || "x" }); } return moldes.get(clave); };
  const malla = (geo, m = mat) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = m === mat; return o; };
  // La luz se apaga hacia arriba.
  const degradado = (() => { const c = document.createElement("canvas"); c.width = 4; c.height = 64; const g = c.getContext("2d"), l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, "#000"); l.addColorStop(1, "#fff"); g.fillStyle = l; g.fillRect(0, 0, 4, 64); return new T.CanvasTexture(c); })();
  const haces = new Map(), pie = (alto, abajo, arriba) => { const k = [alto, abajo, arriba].join(); if (!haces.has(k)) haces.set(k, new T.CylinderGeometry(arriba, abajo, alto, 18, 1, true).translate(0, alto / 2, 0)); return haces.get(k); };
  const matLuz = (color, op) => new T.MeshBasicMaterial({ color: col(color), alphaMap: degradado, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  const luzDe = new Map(), haz = (color, op, alto) => { const k = color + "," + op; if (!luzDe.has(k)) luzDe.set(k, matLuz(color, op)); const m = new T.Mesh(pie(alto, 0.5, 0.16), luzDe.get(k)); m.position.y = 0.8; return m; };

  function arma(clave, hace, color, alto, op) {
    const m = molde(clave, hace), g = new T.Group(), tapa = new T.Group(), luz = haz(color, op, alto);
    const cuerpo = malla(m.c), techo = malla(m.t); tapa.position.set(...m.bisagra); tapa.add(techo); g.add(cuerpo, tapa, luz); if (m.q) g.add(malla(m.q, foco));
    return { g, tapa, luz, eje: m.eje, color, piezas: m, cuerpo, techo }; // sin `.m`: para las cajas de héroe eso es un arma tirada
  }
  /** Caja con colores a la medida (las de héroe y las del Joker). `cuerpo` y `orilla` son T.Color. */
  const caja = (cuerpo, orilla, color, alto = 5, op = 0.3) => arma("caja" + cuerpo.getHexString() + orilla.getHexString(), () => MODELOS.caja(cuerpo, orilla), color, alto, op);

  // ---------- Extras de cada tipo ----------
  let globoGeo = null, placaGeo = null, placaMat = null, ruedaGeo = null, focoGeo = null; const apagado = new T.MeshStandardMaterial({ color: col(0x2b3038), roughness: 0.3 }), prendido = new T.MeshBasicMaterial({ color: col(0x5ff2ff).multiplyScalar(1.4), toneMapped: false });
  function placa(w, h, x, y, z) {
    if (!placaGeo) { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#0e2b57"; g.fillRect(0, 0, 256, 64); g.strokeStyle = "#57e0ff"; g.lineWidth = 5; g.strokeRect(4, 4, 248, 56); g.font = "italic 800 52px 'Barlow Condensed',Impact,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText("ALV", 126, 35); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; placaMat = new T.MeshStandardMaterial({ map: t, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }); placaGeo = new T.PlaneGeometry(1, 0.25); }
    const m = new T.Mesh(placaGeo, placaMat); m.scale.set(w, h * 4, 1); m.position.set(x, y, z); return m;
  }
  function globo() {
    if (!globoGeo) {
      const p = pila(), perfil = new T.SplineCurve([[0.35, 3], [0.9, 3.5], [1.6, 4.5], [1.75, 5.3], [1.35, 6.1], [0.6, 6.55], [0.02, 6.65]].map(([x, y]) => new T.Vector2(x, y))).getPoints(16);
      for (let i = 0; i < 8; i++) p.pon(i % 2 ? AMA : ORO2, new T.LatheGeometry(perfil, 4, i * Math.PI / 4, Math.PI / 4));
      p.cil(GRIS2, 0, 3.02, 0, 0.45, 0.22); p.cil(ORO2, 0, 6.72, 0, 0.4, 0.14); p.boton(AMA, 0, 6.78, 0, 0.22);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.barra(GRIS2, [sx * 0.72, 1.42, sz * 0.72], [sx * 0.33, 3, sz * 0.33], 0.035);
      globoGeo = p.geometria();
    }
    const m = malla(globoGeo); m.visible = false; return m;
  }
  function extras(o, tipo) {
    if (tipo === "suministros") { o.globo = globo(); o.g.add(o.globo); for (const s of [1, -1]) { const p = placa(0.9, 0.23, 0, 0.28, s * 0.93); p.rotation.y = s > 0 ? 0 : Math.PI; o.g.add(p); } }
    if (tipo === "boveda") {
      if (!ruedaGeo) { const p = pila(); p.pon(ORO, new T.TorusGeometry(0.4, 0.065, 9, 28)); p.cil(ORO3, 0, 0, 0.03, 0.14, 0.14, "z", 14); p.cil(GRIS2, 0, 0, -0.06, 0.09, 0.14, "z", 10); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; p.barra(ORO2, [0, 0, 0], [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0], 0.035); p.cil(ORO3, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0, 0.07, 0.1, "z", 8); } ruedaGeo = p.geometria(); focoGeo = new T.SphereGeometry(0.1, 10, 8); }
      o.rueda = malla(ruedaGeo); o.rueda.position.set(0.86, 0, 0.34); o.tapa.add(o.rueda);
      o.focos = Array.from({ length: 6 }, (_, i) => { const f = new T.Mesh(focoGeo, apagado); f.position.set(-0.75 + i * 0.3, 2.74, 0.68); o.g.add(f); return f; });
      o.g.add(placa(1.05, 0.24, 0, 2.32, 0.85)); o.luz.visible = false;
    }
  }

  function pon(nueva) {
    quita(); nueva.forEach(agrega);
  }
  /** Uno más a media partida (los suministros). */
  function agrega(c) {
      const tipo = c.tipo || "basico", o = tipo === "basico" ? arma("basico", () => MODELOS.caja(), 0xffd24a, 5, 0.34) : tipo === "especial" ? arma(tipo, MODELOS.especial, 0xc46bff, 9, 0.5) : tipo === "boveda" ? arma(tipo, MODELOS.boveda, 0x5ff2ff, 8, 0.4) : arma("suministros", MODELOS.suministros, 0x57c8ff, 12, 0.34);
      extras(o, tipo); Object.assign(o, { tipo, x: c.x, y: c.y, z: c.z, cosas: [], abierto: false }); o.g.position.set(c.x, c.y, c.z); o.g.rotation.y = c.giro || 0; o.g.userData.lejos = true; scene.add(o.g); lista.push(o);
  }
  function quita() { for (const o of lista) { scene.remove(o.g); o.brillo?.material.dispose(); } lista.length = 0; vivos.clear(); }

  // ---------- Lo que sale ----------
  const chicos = new Map();
  function cosa(id) {
    if (!["botiquin", "escudo", "batarang", "pym", "cartuchos"].includes(id)) { try { const g = hacerArma(id, "#2fc6e8"); g.scale.setScalar(0.85); return g; } catch { /* sin modelo: un bloque dorado */ } }
    if (!chicos.has(id)) {
      const p = pila();
      if (id === "botiquin") { p.bloque(BLANCO, 0, 0, 0, 0.7, 0.55, 0.32, 0.08); for (const z of [0.17, -0.17]) { p.bloque(ROJO, 0, 0, z, 0.36, 0.13, 0.04, 0.01); p.bloque(ROJO, 0, 0, z, 0.13, 0.36, 0.04, 0.01); } p.pon(GRIS2, new T.TorusGeometry(0.14, 0.04, 6, 14, Math.PI).translate(0, 0.27, 0)); }
      else if (id === "escudo") { p.pon(0x3fb8ff, new T.SphereGeometry(0.3, 16, 12)); p.cil(0xbfe9ff, 0, 0.33, 0, 0.11, 0.18); p.cil(ORO, 0, 0.47, 0, 0.14, 0.11); p.cil(BLANCO, 0, 0, 0, 0.305, 0.07, "y", 20); }
      else if (id === "batarang") { for (const s of [-1, 1]) { const g = p.bloque(NEGRO, 0, 0, 0, 0.45, 0.14, 0.08, 0.02); g.rotateZ(s * 0.35).translate(s * 0.2, 0.05, 0); p.pon(NEGRO, new T.ConeGeometry(0.09, 0.22, 4).rotateZ(-s * 2.2).translate(s * 0.45, 0.1, 0)); } p.cil(AMA, 0, 0, 0, 0.09, 0.11, "z", 8); }
      else if (id === "pym") { for (const [s, c] of [[-1, ROJO], [1, 0x2f86ff]]) { p.cil(c, s * 0.14, 0, 0, 0.1, 0.34); p.pon(c, new T.SphereGeometry(0.1, 10, 8).translate(s * 0.14, -0.17, 0)); p.cil(ACERO, s * 0.14, 0.23, 0, 0.11, 0.12); } }
      else if (id === "cartuchos") { p.bloque(0x4e6b3a, 0, -0.08, 0, 0.55, 0.3, 0.34); for (let i = 0; i < 4; i++) { p.cil(ORO, -0.18 + i * 0.12, 0.16, 0, 0.05, 0.22); p.pon(ORO2, new T.ConeGeometry(0.05, 0.1, 10).translate(-0.18 + i * 0.12, 0.32, 0)); } }
      else { p.bloque(ORO, 0, 0, 0, 0.6, 0.3, 0.36); p.botones(ORO3, -0.28, 0.28, -0.16, 0.16, 0.15, 0.28, 0.09); }
      chicos.set(id, p.geometria());
    }
    return malla(chicos.get(id));
  }

  const sueltas = new Map(), piecita = color => { if (!sueltas.has(color)) { const p = pila(); p.bloque(color, 0, 0, 0, PASO * 0.7, PLACA * 0.7, PASO * 0.7, 0.03); p.boton(color, 0, PLACA * 0.35, 0, BOTON.r * 0.7, BOTON.h * 0.7); sueltas.set(color, p.geometria()); } return malla(sueltas.get(color)); };
  const P = V(0, 0, 0), lejos = o => (camara ? camara.position.distanceTo(o.g.position) : 0);
  const gira = (o, k) => { if (o.eje === "y") o.tapa.rotation.y = -2.1 * k; else o.tapa.rotation.x = ABRE * k; };
  /** Con `cosas`, se abre a la vista; sin ellas (ya estaba abierto) queda abierto de una vez. */
  function abre(i, tipo, cosas) {
    const o = lista[i]; if (!o || (o.abierto && (!cosas || o.jugado))) return; o.abierto = true;
    if (!cosas) { o.luz.visible = false; gira(o, 1); if (o.rueda) o.rueda.rotation.z = -7; return; }
    o.jugado = true; o.t = 0; o.reventado = false; gira(o, 0);
    o.brincan?.forEach(x => o.g.remove(x.m)); o.brincan = Array.from({ length: 14 }, (_, i) => { const m = piecita([ORO, ORO3, TURQ, ROJO, BLANCO, AZUL][i % 6]), a = i * 2.4; m.visible = false; o.g.add(m); return { m, v: V(Math.cos(a) * (1 + (i % 3) * 0.7), 4.5 + (i % 4), Math.sin(a) * (1 + (i % 3) * 0.7)), g: 5 + (i % 5) }; });
    o.cosas = cosas.filter(Boolean).map(id => { const m = cosa(id), g = new T.Group(); g.add(m); g.visible = false; o.g.add(g); return g; }); vivos.add(o);
    truena(500, 0.18, 0.5, lejos(o));
  }
  /** La bóveda muestra cuánto falta. */
  function avance(i, k) { const o = lista[i]; if (!o?.focos) return; o.focos.forEach((f, n) => { f.material = k * 6 > n + 0.01 ? prendido : apagado; }); if (!o.abierto) o.rueda.rotation.z = -k * 5; }
  /** La caja de suministros baja del cielo colgada de su globo. */
  function cae(i, alturaInicial = 60) { const o = lista[i]; if (!o?.globo) return; o.baja = alturaInicial; o.humo = 0; o.globo.visible = true; o.globo.scale.setScalar(1); o.globo.position.set(0, 0, 0); o.g.position.y = o.y + alturaInicial; vivos.add(o); }

  let reloj = 0;
  const CERCA = 34 * 34;
  function paso(dt) {
    reloj += dt;
    if (camara) for (const o of lista) if (o.piezas.lc) { const lejano = camara.position.distanceToSquared(o.g.position) > CERCA; if (lejano !== o.lejano) { o.lejano = lejano; o.cuerpo.geometry = lejano ? o.piezas.lc : o.piezas.c; o.techo.geometry = lejano ? o.piezas.lt : o.piezas.t; } }
    for (const o of vivos) {
      let sigue = false; const l = lejos(o);
      if (o.baja !== undefined) { // bajando, y el humo de color un rato más
        sigue = true; o.humo += dt;
        if (o.baja > 0) {
          o.baja = Math.max(0, o.baja - dt * 7); o.g.position.y = o.y + o.baja; o.g.rotation.z = o.baja ? Math.sin(reloj * 1.4) * 0.07 : 0;
          if (!o.baja) { o.suelta = 0; truena(300, 0.5, 0.8, l); for (let n = 0; n < 12; n++) { const a = n / 12 * 6.283; nube(P.set(o.x + Math.cos(a), o.y + 0.2, o.z + Math.sin(a)), "humo", { v: V(Math.cos(a) * 6, 0.8, Math.sin(a) * 6), a: 0.6, b: 2.2, dura: 0.8, op: 0.45, color: 0xcfc6b4 }); } }
        }
        if (o.suelta !== undefined && o.globo.visible) { o.suelta += dt; o.globo.position.y += dt * (2 + o.suelta * 5); o.globo.position.x += dt * 1.5; o.globo.scale.setScalar(Math.max(0.01, 1 - o.suelta / 1.6)); if (o.suelta > 1.6) o.globo.visible = false; }
        o.tic = (o.tic || 0) + dt; if (o.tic > 0.09 && !o.abierto) { o.tic = 0; const n = Math.floor(o.humo * 11) % 2; nube(P.set(o.x + (n ? 0.9 : -0.9), o.g.position.y + 1.3, o.z), "humo", { v: V((n ? 0.7 : -0.7), 2.2, 0), a: 0.35, b: 1.9, dura: 1.6, op: 0.6, color: n ? 0xff4fa3 : 0x35d8ff }); }
        if (!o.baja && (o.abierto || (o.quieta = (o.quieta || 0) + dt) > 6)) { if (!o.globo.visible) { delete o.baja; delete o.suelta; o.quieta = 0; } }
      }
      if (o.t !== undefined) {
        sigue = true; o.t += dt; const t = o.t;
        o.g.rotation.z = t < 0.14 ? Math.sin(t * 95) * 0.075 : 0; o.g.position.y = o.y + (o.baja || 0) + (t < 0.14 ? Math.abs(Math.sin(t * 48)) * 0.09 : 0);
        if (t >= 0.14) {
          if (!o.reventado) {
            o.reventado = true; o.luz.visible = false; P.copy(o.g.position).y += 0.9;
            saltan(P, 16, o.tipo === "basico" ? [0xa8672f, 0x8b5024, 0xffc428] : o.tipo === "especial" ? [0xf6b91c, 0xc46bff, 0xffffff] : [0x1f6fd6, 0xffc61a, 0xffffff], 5, 0.55);
            truena(1400, 0.3, 0.5, l); [523, 784, 1047].forEach((h, n) => setTimeout(() => nota(h, 0.18, 0.1 / (1 + l / 9)), n * 70));
            const m = matLuz(o.color, 0.9); m.blending = T.AdditiveBlending; o.brillo = new T.Mesh(pie(2.6, 0.45, 1.05), m); o.brillo.position.set(0, 0.35, 0); o.g.add(o.brillo);
          }
          const k = Math.min(1, (t - 0.14) / 0.38); gira(o, atras(k)); if (o.rueda) o.rueda.rotation.z = -7 * Math.min(1, t * 2);
          if (o.brillo) { o.brillo.material.opacity = 0.9 * Math.max(0, 1 - (t - 0.14) / 1.4); o.brillo.scale.y = Math.min(1, (t - 0.14) * 6); }
        }
        o.brincan?.forEach(x => { const u = Math.max(0, t - 0.18), y = 0.8 + x.v.y * u - 7 * u * u; x.m.visible = u > 0 && t < 2.15; if (y > 0.1) { x.m.position.set(x.v.x * u, y, x.v.z * u); x.m.rotation.set(u * x.g, u * x.g * 0.6, 0); } else { x.m.position.y = 0.1; x.m.rotation.x = x.m.rotation.z = 0; } });
        const n = o.cosas.length;
        o.cosas.forEach((g, i) => {
          const u = (t - 0.24 - i * 0.16) / 0.34; if (u <= 0) return; const k = Math.min(1, u), fin = Math.max(0, 1 - Math.max(0, t - 1.9) / 0.25);
          g.visible = fin > 0; g.position.set((i - (n - 1) / 2) * 1.15 * k, 0.7 + (1.15 + (i % 2) * 0.6) * atras(k) + Math.sin(t * 4 + i * 2) * 0.06, (o.tipo === "boveda" ? 1.3 : 0.15) * k); g.rotation.y = Math.PI / 2 + Math.sin(t * 2.4 + i) * 0.5; g.scale.setScalar(Math.max(0.01, atras(k) * fin));
        });
        if (t > 2.2) { delete o.t; o.cosas.forEach(g => o.g.remove(g)); o.cosas = []; o.brincan?.forEach(x => o.g.remove(x.m)); o.brincan = null; if (o.brillo) { o.g.remove(o.brillo); o.brillo.material.dispose(); o.brillo = null; } }
      }
      if (!sigue || (o.t === undefined && o.baja === undefined)) vivos.delete(o);
    }
  }
  return { pon, agrega, abre, paso, quita, avance, cae, caja, lista };
}
