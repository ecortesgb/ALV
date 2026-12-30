// Autos y ciudadanos de la Arena: formas redondeadas hechas con código, propias de ALV. Son adorno: el choque de los autos vive en arena-mapa.ts.
// Todo lo liso se junta por zona en una sola malla con el color en cada vértice: cien piezas cuestan un solo dibujo.
import { plastico } from "./arena-arboles.js";
import { persona, quien } from "./arena-gente.js";
const T = window.THREE, PI = Math.PI, lin = h => new T.Color(h).convertSRGBToLinear();
export const forma = pts => { const s = new T.Shape(); pts.forEach(([a, x, y, ...r], i) => (i ? (a === "l" ? s.lineTo(x, y) : a === "q" ? s.quadraticCurveTo(x, y, ...r) : s.absarc(x, y, ...r)) : s.moveTo(x, y))); return s; };
/** Contorno con grueso y orilla redonda, centrado en z. */
export const grueso = (s, d, r = 0.06, n = 2, curvas = 8) => new T.ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * r), bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: n, curveSegments: curvas }).translate(0, 0, -Math.max(0.01, d - 2 * r) / 2);
/** Bloque de orillas redondas, parado en y = 0. */
export const redondo = (w, h, d, r = 0.1) => { const a = w / 2, k = Math.min(r * 1.6, a, h / 2); return grueso(forma([["m", -a + k, 0], ["l", a - k, 0], ["q", a, 0, a, k], ["l", a, h - k], ["q", a, h, a - k, h], ["l", -a + k, h], ["q", -a, h, -a, h - k], ["l", -a, k], ["q", -a, 0, -a + k, 0]]), d, Math.min(r, d / 2 - 0.01), 2, 3); };

export function crearLiso(scene, { zonaDe, opacos }) {
  const por = new Map(), MAT = { liso: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, envMapIntensity: 0.8 }), metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5, envMapIntensity: 1.25 }), vidrio: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 1.6 }), luz: new T.MeshBasicMaterial({ vertexColors: true, fog: false }) };
  for (const k of ["liso", "metal"]) { MAT[k].onBeforeCompile = s => plastico(s, true); MAT[k].customProgramCacheKey = () => "arena-liso"; }
  // El pasto pegado a la cámara se deshace en puntitos: escondido en él se debe poder ver.
  MAT.pasto = MAT.liso.clone(); MAT.pasto.customProgramCacheKey = () => "arena-liso-pasto"; MAT.pasto.onBeforeCompile = s => { plastico(s); s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(length(vViewPosition)<2.5+4.*fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;"); };
  /** Suma una pieza ya puesta en su lugar. `que`: liso, metal, vidrio o luz. `grupo`: para poder apagarla aparte. */
  function pinta(geo, color, que = "liso", grupo = "") {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position; g.computeBoundingBox(); const { min, max } = g.boundingBox; if (!grupo && que !== "luz" && Math.max(max.x - min.x, max.y - min.y, max.z - min.z) < 0.75) grupo = "fino"; /* lo chiquito solo se dibuja de cerca y no da sombra */ const id = que + "|" + grupo + "|" + zonaDe((min.x + max.x) / 2, (min.z + max.z) / 2); if (!por.has(id)) por.set(id, { que, grupo, l: [] }); // Las cajas rectas llevan la medida de cada cara para pintarles el bisel.
    let orilla = null; const m = geo.parameters; if (geo.type === "BoxGeometry" && p.count === 36) { const caras = [[m.depth, m.height], [m.depth, m.height], [m.width, m.depth], [m.width, m.depth], [m.width, m.height], [m.width, m.height]], uv = g.attributes.uv; orilla = new Float32Array(144); for (let i = 0; i < 36; i++) { const [a, b] = caras[Math.floor(i / 6)]; orilla.set([uv.getX(i) * a, uv.getY(i) * b, a, b], i * 4); } }
    por.get(id).l.push([p.array, g.attributes.normal.array, lin(color).multiplyScalar(que === "luz" ? 2.2 : 1), orilla]);
  }
  /** Junta todo en la escena. Regresa las mallas de cada grupo. */
  function termina() {
    const grupos = {}; for (const { que, grupo, l } of por.values()) { const n = l.reduce((s, x) => s + x[0].length, 0), pos = new Float32Array(n), nor = new Float32Array(n), col = new Float32Array(n), ori = new Float32Array(n / 3 * 4); let k = 0; for (const [p, q, c, o] of l) { pos.set(p, k); nor.set(q, k); if (o) ori.set(o, k / 3 * 4); for (let i = 0; i < p.length; i += 3) { col[k + i] = c.r; col[k + i + 1] = c.g; col[k + i + 2] = c.b; } k += p.length; } const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("orilla", new T.BufferAttribute(ori, 4)); const m = new T.Mesh(g, grupo === "pasto" && que === "liso" ? MAT.pasto : MAT[que]); m.receiveShadow = que === "liso" || que === "metal"; m.castShadow = m.receiveShadow && grupo !== "fino"; g.computeBoundingSphere(); m.userData.mapa = true; if (que === "vidrio") m.renderOrder = 21; scene.add(m); (grupos[grupo] ||= []).push(m); if (m.castShadow) opacos?.push(m); }
    por.clear(); return grupos;
  }
  return { pinta, termina, MAT };
}

// ---------- Ciudadanos ----------
export { persona, quien };
/** La pone en el escenario, quieta. */
export function ciudadano(pinta, x, y, z, giro, o = {}, k = 1) { for (const [, g, c] of persona({ ...quien(x * 3.7 + z * 1.3), ...o })) pinta(g.scale(k, k, k).rotateY(giro).translate(x, y, z), c, o.metal ? "metal" : "liso", o.grupo ?? "gente"); }

/** Quienes caminan: van y vienen por la banqueta. No estorban ni reciben daño, y se detienen a saludar de vez en cuando. */
export function paseantes(scene, rutas) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, envMapIntensity: 0.8 }), pivote = { piernaI: 0.94, piernaD: 0.94, brazoI: 1.78, brazoD: 1.78, cuerpo: 0 }, todos = rutas.map(([x0, z0, x1, z1], n) => {
    const g = new T.Group(), partes = {}; for (const [parte, geo, c] of persona({ ...quien(n * 5.3 + 2), falda: false })) (partes[parte] ||= []).push([geo.index ? geo.toNonIndexed() : geo, lin(c)]);
    for (const k in partes) { const l = partes[k], t = l.reduce((s, x) => s + x[0].attributes.position.count, 0), b = new T.BufferGeometry(), P = new Float32Array(t * 3), N = new Float32Array(t * 3), C = new Float32Array(t * 3); let i = 0; for (const [q, c] of l) { P.set(q.attributes.position.array, i); N.set(q.attributes.normal.array, i); for (let j = 0; j < q.attributes.position.array.length; j += 3) C.set([c.r, c.g, c.b], i + j); i += q.attributes.position.array.length; } b.setAttribute("position", new T.BufferAttribute(P, 3)); b.setAttribute("normal", new T.BufferAttribute(N, 3)); b.setAttribute("color", new T.BufferAttribute(C, 3)); b.translate(0, -pivote[k], 0); const m = new T.Mesh(b, mat); m.position.y = pivote[k]; m.castShadow = true; g.add(m); g[k] = m; }
    scene.add(g); return { g, x0, z0, x1, z1, l: Math.hypot(x1 - x0, z1 - z0), f: n * 7.7 };
  });
  let si = true;
  return { ver(v) { si = v; todos.forEach(p => { p.g.visible = v; }); }, paso(t, ojo) {
    if (!si) return; for (const p of todos) {
      const d = (t * 1.5 + p.f) % (2 * p.l + 6), va = d < p.l ? d : d < p.l + 3 ? p.l : d < 2 * p.l + 3 ? 2 * p.l + 3 - d : 0, k = va / p.l, anda = d < p.l || (d > p.l + 3 && d < 2 * p.l + 3), x = p.x0 + (p.x1 - p.x0) * k, z = p.z0 + (p.z1 - p.z0) * k; p.g.visible = Math.hypot(x - ojo.x, z - ojo.z) < 75 && ojo.y < 40; if (!p.g.visible) continue;
      p.g.position.set(x, 0, z); p.g.rotation.y = Math.atan2(p.x1 - p.x0, p.z1 - p.z0) + (d < p.l + 1.5 ? 0 : PI); const a = anda ? Math.sin(t * 7 + p.f) * 0.55 : 0; p.g.piernaI.rotation.x = a; p.g.piernaD.rotation.x = -a; p.g.brazoI.rotation.x = -a * 0.8; p.g.brazoD.rotation.x = anda ? a * 0.8 : -2.5 + Math.sin(t * 9) * 0.25; p.g.position.y = Math.abs(a) * 0.06;
    }
  } };
}

// ---------- Autos ----------
/** Dibuja un auto en la caja `c` del mapa (4.6 × 2.2): cofre y techo curvos, salpicaderas, vidrios y a veces quien maneja. */
export function auto(pinta, c, i, color) {
  const lx = c.w > c.d, vuelta = i % 2 ? PI : 0, pon = (g, col, que, grupo) => pinta(g.rotateY((lx ? 0 : PI / 2) + vuelta).translate(c.x, c.y, c.z), col, que, grupo);
  const esf = (r, x, y, z, a = 1, b = 1, d = 1) => new T.SphereGeometry(r, 14, 10).scale(a, b, d).translate(x, y, z), rueda = (x, z, r) => { pon(new T.TorusGeometry(r - 0.1, 0.13, 10, 22).translate(x, r, z), "#1b1d21"); pon(new T.CylinderGeometry(r - 0.1, r - 0.1, 0.16, 18).rotateX(PI / 2).translate(x, r, z), "#2a2d33"); pon(new T.SphereGeometry(r * 0.52, 14, 8).scale(1, 1, 0.45).translate(x, r, z + Math.sign(z) * 0.09), "#c9ced3", "metal"); };
  if (c.h > 2) { // Pesero
    const L = c.w > c.d ? c.w : c.d, a = L / 2; pon(grueso(forma([["m", -a + 0.1, 0.4], ["l", -a * 0.62 - 0.6, 0.4], ["a", -a * 0.62, 0.42, 0.56, PI, 0, true], ["l", a * 0.62 - 0.6, 0.4], ["a", a * 0.62, 0.42, 0.56, PI, 0, true], ["l", a - 0.1, 0.4], ["q", a, 0.5, a, 0.8], ["l", a - 0.05, 1.5], ["l", -a, 1.5], ["l", -a, 0.6], ["q", -a, 0.4, -a + 0.1, 0.4]]), 2.3, 0.12, 3), color);
    pon(grueso(forma([["m", -a, 1.45], ["l", a - 0.05, 1.45], ["l", a - 0.35, 2.3], ["q", a - 0.45, 2.6, a - 0.9, 2.6], ["l", -a + 0.4, 2.6], ["q", -a, 2.6, -a, 2.2], ["l", -a, 1.45]]), 2.26, 0.2, 3), "#f2efe6"); for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) pon(redondo(1, 0.68, 0.06, 0.02).translate(-a + 0.85 + k * 1.22, 1.55, s * 1.13), "#22384c", "metal"); pon(redondo(0.6, 0.18, 0.1, 0.03).rotateY(PI / 2).translate(a - 0.02, 0.78, s * 0.72), "#fff2cf", "luz"); pon(redondo(0.3, 0.2, 0.08, 0.03).rotateY(PI / 2).translate(-a, 0.8, s * 0.8), "#ff3b2a", "luz"); for (const x of [-a * 0.62, a * 0.62]) rueda(x, s * 0.98, 0.46); }
    pon(redondo(1.9, 0.78, 0.06, 0.02).rotateZ(0).rotateY(PI / 2).rotateZ(0.32).translate(a - 0.02, 1.5, 0), "#22384c", "metal"); pon(redondo(2.1, 0.2, 0.22, 0.08).rotateY(PI / 2).translate(a, 0.42, 0), "#d9dcdc", "metal"); return;
  }
  const bocho = i % 3 === 1, taxi = c.color === 10, arcos = [["l", 1.92, 0.36], ["a", 1.4, 0.4, 0.52, 0, PI, false], ["l", -0.88, 0.36], ["a", -1.4, 0.4, 0.52, 0, PI, false], ["l", -2.1, 0.36]];
  const lado = bocho ? [["m", -2.1, 0.36], ["q", -2.32, 0.5, -2.2, 0.78], ["q", -1.95, 1.2, -1.2, 1.2], ["l", 0.9, 1.18], ["q", 1.95, 1.16, 2.2, 0.76], ["q", 2.3, 0.45, 2.1, 0.36], ...arcos] : [["m", -2.1, 0.36], ["q", -2.32, 0.42, -2.28, 0.72], ["q", -2.26, 1.12, -1.95, 1.14], ["l", 0.95, 1.14], ["q", 1.95, 1.06, 2.18, 0.9], ["q", 2.32, 0.75, 2.26, 0.5], ["q", 2.24, 0.36, 2.1, 0.36], ...arcos];
  pon(grueso(forma(lado), 2.1, 0.17, 4, 10), color); const techo = taxi ? "#f6f3ec" : color, cab = bocho ? [["m", -1.42, 1.1], ["q", -1.2, 1.94, -0.2, 1.96], ["q", 0.62, 1.96, 0.98, 1.1]] : [["m", -1.32, 1.1], ["q", -1.12, 1.86, -0.78, 1.9], ["l", 0.18, 1.92], ["q", 0.52, 1.88, 1.08, 1.1]];
  pon(grueso(forma([...cab, ["l", cab[0][1], 1.1]]), 1.66, 0.12, 3, 10), "#9fc4d8", "vidrio"); // cabina de vidrio
  pon(grueso(forma(bocho ? [["m", -0.95, 1.78], ["q", -0.7, 2, -0.2, 2], ["q", 0.35, 2, 0.6, 1.78], ["l", 0.5, 1.78], ["q", -0.2, 1.9, -0.85, 1.78]] : [["m", -1, 1.8], ["q", -0.95, 1.94, -0.75, 1.95], ["l", 0.2, 1.96], ["q", 0.42, 1.94, 0.52, 1.82], ["l", -1, 1.8]]), 1.72, 0.05, 2), techo);
  const poste = (x0, y0, x1, y1, z) => { const d = Math.hypot(x1 - x0, y1 - y0); pon(new T.CylinderGeometry(0.055, 0.075, d, 8).translate(0, d / 2, 0).rotateZ(-Math.atan2(x1 - x0, y1 - y0)).translate(x0, y0, z), techo); }; for (const s of [-1, 1]) { poste(1.02, 1.1, 0.5, 1.86, s * 0.78); poste(-0.2, 1.1, -0.2, 1.9, s * 0.8); poste(-1.34, 1.1, -0.95, 1.84, s * 0.78); }
  for (const s of [-1, 1]) { for (const x of [-1.4, 1.4]) { rueda(x, s * 0.9, 0.42); pon(new T.TorusGeometry(0.54, 0.075, 8, 18, PI).translate(x, 0.4, s * 0.98), color); } pon(esf(0.19, 2.12, 0.8, s * 0.66, 0.6, 1, 1.15), "#fff2cf", "luz"); pon(new T.TorusGeometry(0.2, 0.035, 8, 18).rotateY(PI / 2).translate(2.17, 0.8, s * 0.66), "#d9dcdc", "metal"); pon(esf(0.15, -2.2, 0.82, s * 0.72, 0.5, 1, 1), "#ff3b2a", "luz"); pon(esf(0.12, 0.92, 1.24, s * 1.12, 0.7, 0.8, 1.2), color); pon(redondo(0.3, 0.06, 0.06, 0.02).translate(-0.45, 0.98, s * 1.05), "#d9dcdc", "metal"); }
  for (const s of [-1, 1]) { pon(new T.CylinderGeometry(0.1, 0.1, 1.7, 12).rotateX(PI / 2).translate(s * 2.26, 0.47, 0), "#d9dcdc", "metal"); for (const z of [-0.85, 0.85]) pon(esf(0.1, s * 2.26, 0.47, z), "#d9dcdc", "metal"); } pon(redondo(0.6, 0.22, 0.05, 0.01).rotateY(PI / 2).translate(-2.33, 0.56, 0), "#f2efe6"); pon(redondo(0.9, 0.16, 0.05, 0.02).rotateY(PI / 2).translate(2.28, 0.66, 0), "#24272c");
  for (const [x, z] of [[-0.75, 0], [0.05, -0.4], [0.05, 0.4]]) pon(redondo(z ? 0.55 : 1.4, 0.62, 0.2, 0.08).rotateY(PI / 2).translate(x - 0.12, 0.95, z), "#3a3f47"); if (taxi) { pon(redondo(0.7, 0.24, 0.26, 0.08).rotateY(PI / 2).translate(-0.2, 1.97, 0), "#ffe9b0", "luz"); }
  if (i % 4 !== 2) for (const [, g, col] of persona({ ...quien(i * 2.9), sentada: true, brazos: 2, peinado: i % 3 })) pon(g.scale(0.46, 0.46, 0.46).translate(0, 0.5, 0).rotateY(PI / 2).translate(0.12, 0, 0.4), col, "liso", "gente");
}
