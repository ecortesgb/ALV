// Árboles, plantas y rocas armados con piezas. Cada planta es un molde que se repite (instancias) por zona, con una
// versión sencilla para lo lejano. Cada una se puede quitar sola (`quitar`), para romperlas en la fase 2.
import { boton, LADRILLO, PLACA, PLASTICO } from "./arena-ladrillo.js";
const T = window.THREE, PI = Math.PI, lin = h => new T.Color(h).convertSRGBToLinear(), azar = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- Plástico: microrrayones muy leves y filo claro en las cajas ----------
/** Suma a un material estándar los rayones (aspereza) y, si la malla trae `orilla` [u, v, ancho, alto], el bisel. */
export function plastico(s, orilla = false) {
  s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vPz;${orilla ? "attribute vec4 orilla;varying vec4 vOr;" : ""}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\nvPz=(modelMatrix*vec4(position,1.)).xyz;${orilla ? "vOr=orilla;" : ""}`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vPz;${orilla ? "varying vec4 vOr;" : ""}`)
    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.09*(fract(sin(dot(floor(vec2(vPz.x+vPz.y*.3,vPz.z+vPz.y)*vec2(9.,70.)),vec2(12.9898,78.233)))*43758.5)-.6),.04,1.);");
  // Filo claro y junta oscura a la orilla de cada cara: se lee como pieza biselada sin un solo triángulo más.
  if (orilla) s.fragmentShader = s.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\nif(vOr.z>.12&&vOr.w>.12){float d=min(min(vOr.x,vOr.z-vOr.x),min(vOr.y,vOr.w-vOr.y));float cerca=1.-smoothstep(16.,40.,length(vViewPosition));gl_FragColor.rgb*=1.+cerca*(.2*(1.-smoothstep(.035,.07,d))*smoothstep(.014,.028,d)-.32*(1.-smoothstep(.008,.022,d)));}");
}

// ---------- Piezas sueltas ----------
/** Junta piezas [geometría, color] en una sola con el color en cada vértice. */
function junta(l) {
  const g = l.map(([x, c]) => [x.index ? x.toNonIndexed() : x, lin(c)]), n = g.reduce((s, x) => s + x[0].attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let i = 0;
  for (const [q, c] of g) { P.set(q.attributes.position.array, i); N.set(q.attributes.normal.array, i); for (let k = 0; k < q.attributes.position.count * 3; k += 3) C.set([c.r, c.g, c.b], i + k); i += q.attributes.position.count * 3; }
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.BufferAttribute(P, 3)); out.setAttribute("normal", new T.BufferAttribute(N, 3)); out.setAttribute("color", new T.BufferAttribute(C, 3)); return out;
}
// Botón de planta: seis lados y sin tapa de abajo, que nunca se ve (se repite cientos de miles de veces).
const boton8 = (() => { const t = boton(6), g = t.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, P = [], N = []; for (let i = 0; i < p.count; i += 3) if (n.getY(i) > -0.9) for (let k = 0; k < 3; k++) { P.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k)); N.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k)); } const b = new T.BufferGeometry(); b.setAttribute("position", new T.Float32BufferAttribute(P, 3)); b.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); return b; })();
/** Placa de contorno libre, acostada en XZ, de y = 0 a `alto`, con la orilla biselada. */
function placa(pts, alto, bisel = 0.035) {
  const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
  return new T.ExtrudeGeometry(s, { depth: Math.max(0.01, alto - 2 * bisel), bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 1 }).rotateX(-PI / 2).translate(0, bisel, 0);
}
/** Hoja de pieza: nace en el origen y apunta a +x. `n` botones por el nervio. */
function hoja(l, L, W, color, n, pon, alto = PLACA * 0.7) {
  l.push([pon(placa([[0, -0.08], [L * 0.22, -W * 0.4], [L * 0.5, -W / 2], [L * 0.76, -W * 0.33], [L, 0], [L * 0.76, W * 0.33], [L * 0.5, W / 2], [L * 0.22, W * 0.4], [0, 0.08]], alto, 0)), color]);
  for (let i = 0; i < n; i++) l.push([pon(boton8.clone().translate(L * (0.28 + 0.44 * (n > 1 ? i / (n - 1) : 0.5)), alto, 0)), color]);
}
/** Placa en estrella de `n` puntas: un piso de pino o una copa vista de lejos. */
const estrella = (R, n, alto, bisel = 0, dentro = 0.72) => placa(Array.from({ length: n * 2 }, (_, i) => { const a = i * PI / n, r = i % 2 ? R * dentro : R; return [Math.cos(a) * r, Math.sin(a) * r]; }), alto, bisel);
const cil = (r, h, y, x = 0, z = 0, n = 10, r2 = r) => new T.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z);
/** Tronco de ladrillos redondos, con su junta a la vista. */
const tronco = (l, pisos, r, color, lados = 10, dx = () => 0) => { for (let k = 0; k < pisos; k++) { l.push([cil(r * (1 - k * 0.02), LADRILLO - 0.06, k * LADRILLO, dx(k), 0, lados), k % 2 ? color[0] : color[1]]); l.push([cil(r * 0.8, 0.06, (k + 1) * LADRILLO - 0.06, dx(k), 0, lados), color[1]]); } };
const MADERA = ["#7b5030", "#8a5a34"];

// ---------- Moldes: [de cerca, de lejos] ----------
function pino() {
  const c = [], f = [], verde = ["#2f7340", "#3d8a45", "#4a9a47", "#57a84a", "#65b34e"]; tronco(c, 6, 0.36, MADERA);
  [[2.1, 2.1], [2.95, 1.75], [3.8, 1.42], [4.6, 1.1], [5.35, 0.78]].forEach(([y, R], i) => {
    const giro = g => g.rotateY(i * PI / 8).translate(0, y, 0);
    c.push([giro(estrella(R, 8, PLACA)), verde[i]]); c.push([giro(estrella(R * 0.74, 8, PLACA * 1.4).rotateY(PI / 8).translate(0, PLACA, 0)), verde[i]]);
    for (let k = 0; k < 8; k++) c.push([giro(boton8.clone().translate(R * 0.8, PLACA, 0).rotateY(k * PI / 4)), verde[i]]);
    if (i % 2 === 0) f.push([giro(estrella(R * 1.1, 5, PLACA * 3.5)), verde[i]]);
  });
  c.push([cil(0.3, LADRILLO, 5.6), "#57a84a"], [boton8.clone().translate(0, 5.6 + LADRILLO, 0), "#57a84a"]); f.push([cil(0.28, 4, 0, 0, 0, 5), MADERA[0]], [cil(0.3, 0.7, 5.5, 0, 0, 5), "#57a84a"]);
  return [junta(c), junta(f)];
}
/** Árbol de copa: tronco, tres ramas y hojas de pieza repartidas en bola. */
function frondoso(hojas, semilla) {
  const c = [], f = []; tronco(c, 5, 0.4, MADERA);
  for (let k = 0; k < 3; k++) c.push([new T.CylinderGeometry(0.11, 0.18, 1.7, 7).translate(0, 0.85, 0).rotateZ(0.7).rotateY(k * 2.1).translate(0, 2.6, 0), MADERA[0]]);
  for (let i = 0; i < 22; i++) {
    const h = 1 - 2 * (i + 0.5) / 22, a = i * 2.39996, r = Math.sqrt(1 - h * h), x = Math.cos(a) * r * 1.15, z = Math.sin(a) * r * 1.15, y = 4.2 + h * 1.35;
    hoja(c, 1.45 + azar(i, semilla) * 0.4, 1.2, hojas[i % hojas.length], 1, g => g.rotateZ(h * 0.75 - 0.1).rotateY(-a + (azar(semilla, i) - 0.5) * 0.7).translate(x * 0.55, y, z * 0.55));
  }
  [[3.3, 1.9], [4.3, 2.25], [5.3, 1.4]].forEach(([y, R], i) => f.push([estrella(R, 7, PLACA * 2.6).rotateY(i * 0.5).translate(0, y, 0), hojas[i % hojas.length]]));
  f.push([cil(0.36, 3.4, 0, 0, 0, 5), MADERA[0]]); return [junta(c), junta(f)];
}
function palma() {
  const c = [], f = [], dx = k => Math.sin(k * 0.22) * 0.55; tronco(c, 8, 0.27, ["#9a7146", "#8a6239"], 10, dx);
  const X = dx(8), Y = 8 * LADRILLO;
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4, col = k % 2 ? "#3f8f4b" : "#57a848", sube = 0.42 - (k % 2) * 0.14;
    hoja(c, 1.5, 0.75, col, 2, g => g.rotateZ(sube).rotateY(a).translate(X, Y, 0));
    hoja(c, 1.6, 0.6, col, 2, g => g.rotateZ(-0.38).translate(1.5 * Math.cos(sube) - 0.15, 1.5 * Math.sin(sube) - 0.02, 0).rotateY(a).translate(X, Y, 0));
    f.push([placa([[0, -0.1], [1.4, -0.4], [2.8, 0], [1.4, 0.4], [0, 0.1]], PLACA, 0).rotateZ(0.05).rotateY(a).translate(X, Y + 0.3, 0), col]);
  }
  for (let k = 0; k < 3; k++) c.push([new T.SphereGeometry(0.19, 10, 8).translate(X + Math.cos(k * 2.1) * 0.25, Y - 0.1, Math.sin(k * 2.1) * 0.25), "#6b4526"]);
  for (let k = 0; k < 4; k++) f.push([cil(0.27, Y / 4 + 0.05, k * Y / 4, dx(k * 2 + 1), 0, 5), "#8a6239"]);
  return [junta(c), junta(f)];
}
/** Mata de tres hojas. */
function mata(color) { const c = []; for (let k = 0; k < 3; k++) hoja(c, 0.62, 0.36, color, 1, g => g.rotateZ(0.6).rotateY(k * PI * 2 / 3).translate(0, 0.02, 0), 0.07); return [junta(c)]; }
/** Hierba alta para esconderse: tres hojas largas que se doblan. */
function alta() { const c = []; for (let k = 0; k < 3; k++) { const hoj = (L, g) => c.push([g(placa([[0, -0.11], [L * 0.7, -0.09], [L, 0], [L * 0.7, 0.09], [0, 0.11]], 0.06, 0)), k % 2 ? "#ffffff" : "#e8e8e8"]); hoj(1.35, g => g.rotateZ(1.38).rotateY(k * 2.1).translate(Math.cos(k * 2.1) * 0.1, 0, -Math.sin(k * 2.1) * 0.1)); hoj(0.65, g => g.rotateZ(0.75).translate(0.25, 1.32, 0).rotateY(k * 2.1)); } return [junta(c)]; }
/** Flor de cinco pétalos con botón, en su tallo. */
function flor(color) {
  const c = [[cil(0.04, 0.32, 0, 0, 0, 5), "#4f8a30"]];
  for (let k = 0; k < 5; k++) c.push([new T.CircleGeometry(0.11, 6).rotateX(-PI / 2).translate(0.14, 0.37, 0).rotateY(k * PI * 0.4), color]);
  c.push([boton8.clone().scale(0.7, 0.8, 0.7).translate(0, 0.37, 0), "#f2b921"]); return [junta(c)];
}
function trigo() {
  const c = [[new T.CylinderGeometry(0.05, 0.05, 1.45, 4, 1, true).translate(0, 0.72, 0), "#c9a23a"]];
  for (let k = 0; k < 2; k++) c.push([cil(0.15 - k * 0.04, 0.27, 1.45 + k * 0.29, 0, 0, 5), k % 2 ? "#e3b83f" : "#f3cf55"]);
  return [junta(c)];
}
function arbusto() {
  const c = [], f = [];
  for (let i = 0; i < 16; i++) { const h = (i + 0.5) / 16, a = i * 2.39996; hoja(c, 1.05 - h * 0.3, 0.78, ["#4f8a30", "#679f36", "#3f7a2e", "#7dad3a"][i % 4], 1, g => g.rotateZ(0.15 + h * 0.9).rotateY(-a).translate(0, 0.25 + h * 0.85, 0)); }
  f.push([estrella(1.3, 6, 0.6).translate(0, 0.3, 0), "#4f8a30"], [estrella(0.85, 6, 0.55).rotateY(0.5).translate(0, 0.9, 0), "#679f36"]); return [junta(c), junta(f)];
}
/** Pendiente: la pieza inclinada con la que se hacen las rocas. Mide `w` × `h` × `d` y baja hacia +x. */
export function pendiente(w, h, d, lomo = 0.4) {
  const s = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.22], [-w / 2 + w * lomo, h], [-w / 2, h]].map(q => new T.Vector2(...q))), b = Math.min(0.05, w * 0.08, h * 0.08, d * 0.08);
  return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, -(d - 2 * b) / 2);
}
function roca() {
  const c = []; [[0, "#9aa0a6"], [PI / 2, "#8d9298"], [PI, "#a5abb0"], [-PI / 2, "#949a9f"]].forEach(([a, col], k) => c.push([pendiente(0.7, 0.55 - (k % 2) * 0.14, 0.55).translate(0.25, 0, 0.05 * k).rotateY(a), col]));
  c.push([cil(0.2, 0.5, 0), "#9aa0a6"], [boton8.clone().translate(0, 0.5, 0), "#9aa0a6"]); return [junta(c)];
}

/** `grupo`: hasta dónde se ve. «arbol» cambia a la versión de lejos; «fino» y «pasto» dejan de dibujarse. */
const MOLDES = {
  pino: ["arbol", pino], roble: ["arbol", () => frondoso(["#4f9038", "#6da832", "#3d7f3c", "#7cb53c"], 3)], dorado: ["arbol", () => frondoso(["#d99a2b", "#eeb93a", "#c9741f"], 5)],
  jacaranda: ["arbol", () => frondoso(["#a884dd", "#b897e8", "#9672cf", "#c4a6ee"], 7)], palma: ["arbol", palma], arbusto: ["arbol", arbusto],
  mata: ["fino", () => mata("#5f9c34")], mataSeca: ["fino", () => mata("#b3a638")], verdura: ["pasto", () => mata("#4f9b48")], alta: ["pasto", alta], trigo: ["pasto", trigo],
  flor0: ["fino", () => flor("#f4efe0")], flor1: ["fino", () => flor("#ffd84a")], flor2: ["fino", () => flor("#ef8ab0")], flor3: ["fino", () => flor("#b49cf0")], flor4: ["fino", () => flor("#ff8a5c")], roca: ["fino", roca],
};
// Se mide desde la orilla de la zona; negativo: hay que estar bien adentro.
const ALCANCE = { arbol: [0, -25, 30, 55], fino: [0, -15, 30, 60], pasto: [0, 5, 65, 120] }, /** Más allá ya no se dibujan los árboles. */ TOPE = [0, 130, 300, 420];

export function crearVegetacion(scene, { dedo = false } = {}) {
  const ZONA = 80, pedidas = new Map(), lotes = [], porId = new Map(), moldes = {};
  const mat = new T.MeshStandardMaterial({ vertexColors: true, ...PLASTICO, roughness: 0.42 }); mat.onBeforeCompile = s => plastico(s); mat.customProgramCacheKey = () => "arena-veg";
  // La hierba pegada a la cámara se deshace en puntitos: escondido en ella se debe poder ver.
  const matPasto = mat.clone(); matPasto.onBeforeCompile = s => { plastico(s); s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(length(vViewPosition)<2.5+4.*fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;"); }; matPasto.customProgramCacheKey = () => "arena-veg-pasto";
  /** Pide una planta. `lejos`: solo la versión sencilla (paisaje de fondo). `color`: tinte que multiplica al molde. */
  function pon(tipo, { id, x, y = 0, z, k = 1, ky = k, giro = 0, color = "#ffffff", lejos = false }) {
    const clave = tipo + "|" + (lejos ? "fondo" : Math.floor(x / ZONA) + "," + Math.floor(z / ZONA));
    if (!pedidas.has(clave)) pedidas.set(clave, { tipo, lejos, l: [] });
    pedidas.get(clave).l.push({ id, x, y, z, k, ky, giro, color });
  }
  function termina() {
    const m4 = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), e = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    for (const { tipo, lejos, l } of pedidas.values()) {
      const [grupo, haz] = MOLDES[tipo]; const geos = (moldes[tipo] ||= haz()), caja = new T.Box3(); for (const o of l) caja.expandByPoint(p.set(o.x, o.y + 3, o.z));
      const esfera = caja.getBoundingSphere(new T.Sphere()); esfera.radius += grupo === "arbol" ? 6 : 3;
      const mallas = (lejos ? [geos[1] || geos[0]] : geos).map((g, nivel) => {
        // r128 recorta un lote por la esfera de su pieza: se comparten los vértices y cada zona lleva la suya.
        const suya = new T.BufferGeometry(); suya.attributes = g.attributes; suya.boundingSphere = esfera;
        const m = new T.InstancedMesh(suya, grupo === "pasto" ? matPasto : mat, l.length);
        l.forEach((o, i) => { m.setMatrixAt(i, m4.compose(p.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.giro), e.set(o.k, o.ky, o.k))); m.setColorAt(i, lin(o.color)); if (o.id !== undefined) { if (!porId.has(o.id)) porId.set(o.id, []); porId.get(o.id).push([m, i]); } });
        m.receiveShadow = !lejos; m.castShadow = grupo === "arbol" && !lejos && !(dedo && !nivel); m.frustumCulled = !lejos; scene.add(m); return m;
      });
      lotes.push({ grupo, lejos, esfera, mallas });
    }
    pedidas.clear();
  }
  /** Según la distancia y «Detalles»: versión de cerca, de lejos o nada. */
  function paso(ojo, detalles) {
    for (const { grupo, lejos, esfera, mallas } of lotes) {
      if (lejos) continue; const d = ojo.distanceTo(esfera.center) - esfera.radius, cerca = d < ALCANCE[grupo][detalles];
      mallas[0].visible = cerca; if (mallas[1]) mallas[1].visible = !cerca && d < TOPE[detalles];
    }
  }
  const nada = new T.Matrix4().makeScale(0, 0, 0);
  /** Quita del dibujo una planta; regresa si existía. */
  function quitar(id, colores, deshacer) { const l = porId.get(id); if (!l) return false; for (const [m, i] of l) { const antes = new T.Matrix4(); m.getMatrixAt(i, antes); deshacer?.push(() => { m.setMatrixAt(i, antes); m.instanceMatrix.needsUpdate = true; porId.set(id, l); }); const c = m.geometry.attributes.color; if (c) for (let k = 0; k < 6; k++) colores?.push([c.getX((k * 97) % c.count), c.getY((k * 97) % c.count), c.getZ((k * 97) % c.count)]); m.setMatrixAt(i, nada); m.instanceMatrix.needsUpdate = true; } porId.delete(id); return true; }
  return { pon, termina, paso, quitar, get ids() { return [...porId.keys()]; } };
}
