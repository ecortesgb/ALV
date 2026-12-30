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

// ---------- Autos ----------
/** Los autos ya no son parte del escenario: son vehículos de verdad (arena-autos.js). */
export function auto() {}
