// Lo que se ve del disparo propio, de la espalda (armas guardadas y mochila) y de la rueda para elegir arma.
// Los datos están en src/personajes/minijuegos/arena-propio.ts y las reglas en arena.ts.
import { hacerArma } from "./arena-armas.js";
const T = window.THREE, A = new T.Vector3(), B = new T.Vector3(), Q = new T.Quaternion(), QA = new T.Quaternion(), E = new T.Euler(), Z = new T.Vector3(0, 0, 1), ARR = new T.Vector3(0, 1, 0);

/** Un tiro propio: rayo de palma u ojos, chispas, bola, telaraña o algo que viaja (batarang, flecha, carta). */
export function crearTiros({ scene, nube, saltan, col, truena, nota, haz, aro }) {
  const mat = (color, mas = {}) => new T.MeshStandardMaterial({ color: col(color), roughness: 0.4, ...mas });
  const hace = {
    bate: () => { const g = hacerArma("batarang", "#222"); g.scale.setScalar(0.62); return g; },
    flecha: () => { const g = new T.Group(), v = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1.1, 6).rotateX(Math.PI / 2), mat(0x3a2a4a)), p = new T.Mesh(new T.ConeGeometry(0.05, 0.16, 8).rotateX(Math.PI / 2).translate(0, 0, 0.6), mat(0xd9dee2, { metalness: 0.8 })), a = new T.Mesh(new T.BoxGeometry(0.16, 0.015, 0.2).translate(0, 0, -0.48), mat(0x8a3cff)); g.add(v, p, a); return g; },
    carta: () => new T.Mesh(new T.BoxGeometry(0.2, 0.02, 0.29), mat(0xffffff, { emissive: col(0xff3bc4), emissiveIntensity: 1.6 })),
  }, libres = { bate: [], flecha: [], carta: [] }, van = [], SUENA = { rayo: [5200, 640], chispa: [7000, 260], fuego: [900, 180], hielo: [7500, 1400], magia: [3000, 520], red: [4200, 880], bate: [2600, 1250], flecha: [2200, 330], carta: [3400, 740], laser: [4600, 480] };
  const zig = (a, b, color, ancho, dura) => { const l = a.distanceTo(b), n = Math.max(2, Math.min(5, Math.round(l / 4))); let p = a.clone(); for (let i = 1; i <= n; i++) { const q = i === n ? b.clone() : a.clone().lerp(b, i / n).add(A.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7)); haz(p, q, color, ancho, dura); p = q; } };
  function tira(p, de, a, rival, lejos, ancho = 1) {
    const [ruido, tono] = SUENA[p.tipo], c = p.color, l = 1 / (1 + lejos / 9); truena(ruido, 0.13, 0.22, lejos); nota(tono, 0.1, 0.07 * l); if (p.tipo === "rayo") nota(tono * 1.5, 0.07, 0.04 * l);
    if (libres[p.tipo]) { const m = libres[p.tipo].pop() || hace[p.tipo](); scene.add(m); m.visible = true; van.push({ m, tipo: p.tipo, a: de.clone(), b: a.clone(), t: 0, dura: Math.max(0.05, de.distanceTo(a) / 85), c, rival }); return; }
    if (p.tipo === "chispa") zig(de, a, c, 0.045, 0.13); else if (p.tipo === "red") { haz(de, a, c, 0.03, 0.2); } else if (p.tipo === "fuego") { for (let i = 0; i < 6; i++) nube(A.copy(de).lerp(a, Math.min(1, (i + 0.5) / 6)), "brasa", { a: 0.55, b: 0.1, dura: 0.12 + i * 0.03, op: 0.9, color: c }); haz(de, a, c, 0.05, 0.1); }
    else haz(de, a, c, (p.tipo === "laser" ? 0.04 : p.de === "ojos" ? 0.085 : 0.06) * ancho, 0.12);
    if (p.tipo === "magia") aro(de, B.copy(a).sub(de).normalize(), 0.1, 0.75, c, 0.22);
    nube(de, "fuego", { a: 0.7, b: 0.2, dura: 0.07, op: 0.9, color: c }); llega(a, c, rival, p.tipo);
  }
  function llega(p, c, rival, tipo) { nube(p, "fuego", { a: 0.35, b: rival ? 1.1 : 0.8, dura: 0.12, op: 0.85, color: c }); if (!rival) saltan(p, 2, tipo === "red" ? 0xffffff : c, 2.6, 0.26); }
  function paso(dt) { for (let i = van.length - 1; i >= 0; i--) { const v = van[i]; v.t += dt; const k = Math.min(1, v.t / v.dura); v.m.position.copy(v.a).lerp(v.b, k); v.m.quaternion.setFromUnitVectors(Z, A.copy(v.b).sub(v.a).normalize()); if (v.tipo !== "flecha") v.m.quaternion.multiply(QA.setFromAxisAngle(ARR, v.t * 34)); if (k >= 1) { llega(v.b, v.tipo === "carta" ? v.c : 0xffe2b0, v.rival, v.tipo); v.m.visible = false; libres[v.tipo].push(v.m); van.splice(i, 1); } } }
  return { tira, paso };
}

// ---------- Espalda ----------
// Dónde va cada cosa, en el torso: [x, y, z, giro del arma, tamaño]. +z es el pecho y -x su derecha.
const LARGA = (x, giro, z) => (m, s) => { m.position.set(x, 0.02, z); m.quaternion.setFromEuler(E.set(0, 0, giro)).multiply(QA.setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))).multiply(new T.Quaternion().setFromAxisAngle(Z, Math.PI / 2)); m.scale.setScalar(s); m.translateZ(-0.3 * s); };
const SITIO = {
  escopeta: [0.72, LARGA(0.02, 0.55, -0.1)], fusil: [0.72, LARGA(0.02, -0.55, -0.2)], precision: [0.72, LARGA(0.3, -0.12, -0.12)],
  hacha: [0.85, (m, s) => { m.position.set(-0.08, -0.12, -0.16); m.quaternion.setFromEuler(E.set(0, Math.PI / 2, -0.5, "ZYX")); m.scale.setScalar(s); }],
  martillo: [0.75, (m, s) => { m.position.set(-0.62, -0.28, 0); m.quaternion.setFromEuler(E.set(Math.PI, 0, 0.12)); m.scale.setScalar(s); }],
  broquel: [1, (m, s) => { m.position.set(0, 0.02, -0.12); m.quaternion.setFromEuler(E.set(0, Math.PI, 0)); m.scale.setScalar(s); }],
  pistola: [0.7, (m, s) => { m.position.set(-0.62, -0.5, 0.02); m.quaternion.setFromEuler(E.set(Math.PI / 2 - 0.15, 0, 0)); m.scale.setScalar(s); }],
  batarang: [0.6, (m, s) => { m.position.set(0.6, -0.5, 0.02); m.quaternion.setFromEuler(E.set(0, 0, Math.PI / 2 - 0.2)); m.scale.setScalar(s); }],
  telarana: [0.8, (m, s) => { m.position.set(0.3, -0.58, -0.08); m.quaternion.setFromEuler(E.set(Math.PI / 2, 0, 0)); m.scale.setScalar(s); }],
  repulsor: [0.8, (m, s) => { m.position.set(-0.3, -0.58, -0.08); m.quaternion.setFromEuler(E.set(Math.PI / 2, 0, 0)); m.scale.setScalar(s); }],
  sable: [0.85, (m, s) => { m.position.set(-0.6, -0.42, 0.06); m.quaternion.setFromEuler(E.set(Math.PI - 0.25, 0, -0.1)); m.scale.setScalar(s); if (m.userData.hoja) m.userData.hoja.visible = false; }], // apagado, colgando del cinto
  pym: [0.75, (m, s) => { m.position.set(0.61, -0.62, 0.12); m.quaternion.setFromEuler(E.set(0, Math.PI / 2, 0)); m.scale.setScalar(s); }],
};
/** Lo que trae guardado `f`, pegado al torso. `trae`: ids que no están en la mano; `atras`: qué tan gruesa es su espalda. */
export function ponEspalda(scene, f, trae, { mochila, ver, talla, lejos = 0, atras = 0.36, ancho = 1 }) {
  const h = f.hu, si = ver && f.fig && f.completo && f.grupo.visible, s = f.espalda ||= { g: new T.Group(), m: {}, clave: null }; if (!s.g.parent) scene.add(s.g); s.g.visible = !!si; if (!si) return;
  const clave = trae.join() + mochila; if (clave !== s.clave) {
    s.clave = clave; for (const k in s.m) s.m[k].visible = false; const largas = trae.some(a => a === "escopeta" || a === "fusil" || a === "precision" || a === "hacha");
    if (trae.includes("broquel") && !largas) mochila = false; // solo con el escudo, va pegado a la espalda
    if (mochila) { const m = s.m.mochila ||= hacerArma("mochila", f.color); m.scale.setScalar(0.92); m.position.set(0, 0.02, 0); m.visible = true; if (!m.parent) s.g.add(m); }
    for (const a of trae) { const m = s.m[a] ||= hacerArma(a, f.color), [t, pon] = SITIO[a]; if (!m.parent) s.g.add(m); m.visible = true; pon(m, t); if (m.position.z < -0.05) m.position.z -= (mochila ? (a === "precision" ? 0.12 : 0.36) : 0) + (a === "broquel" && largas ? 0.24 : 0); else m.position.x *= ancho; }
    s.g.traverse(o => { o.castShadow = false; }); // la sombra del cuerpo ya las cubre
  }
  s.g.visible = lejos < 45; if (lejos >= 45) return; // de lejos no se distingue y son muchas piezas
  // El hueso del torso y el del pecho quedan derechos con el cuerpo: su giro es el de la espalda.
  h.esp.getWorldQuaternion(Q); (h.esp2 || h.esp1 || h.esp).getWorldPosition(A); s.g.quaternion.copy(Q); s.g.scale.setScalar(talla); s.g.position.copy(A).add(B.set(0, 0, -atras * talla).applyQuaternion(Q));
}
export const quitaEspalda = (scene, f) => { if (f.espalda) { scene.remove(f.espalda.g); f.espalda = null; } };

// ---------- Fotos de las armas para la rueda y el marcador ----------
const fotos = new Map();
/** Foto de un arma sobre fondo transparente; del disparo propio, una bola de su color. */
export function fotoArma(renderer, id, color) {
  const k = id + color; if (fotos.has(k)) return fotos.get(k); const W = 192, H = 112, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  if (id === "propio") { const d = g.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, 46); d.addColorStop(0, "#fff"); d.addColorStop(0.3, "#fff"); d.addColorStop(0.5, color); d.addColorStop(1, color + "00"); g.fillStyle = d; g.fillRect(0, 0, W, H); }
  else {
    const esc = new T.Scene(), m = hacerArma(id, "#888"), caja = (m.userData.manos?.parent?.remove(m.userData.manos), 0) || new T.Box3().setFromObject(m), cen = caja.getCenter(new T.Vector3()), t = caja.getSize(new T.Vector3()), frente = id === "broquel" || id === "pym", alto = id === "martillo" || id === "hacha" || id === "sable", an = frente ? t.x : alto ? t.y : id === "batarang" ? t.x : t.z, al = frente ? t.y : alto ? t.z : id === "batarang" ? t.z : t.y, r = Math.max(an / W, al / H) * 1.12;
    const cam = new T.OrthographicCamera(-r * W / 2, r * W / 2, r * H / 2, -r * H / 2, 0.1, 20), d = frente ? new T.Vector3(0, 0, 6) : id === "batarang" ? new T.Vector3(0, 6, 0.01) : new T.Vector3(-6, 0, 0); cam.up.set(0, alto ? 0 : 1, alto ? 1 : 0); cam.position.copy(cen).add(d); cam.lookAt(cen);
    const luz = new T.DirectionalLight(0xffffff, 2.6); luz.position.copy(d).add(new T.Vector3(2, 5, 3)); esc.add(m, new T.HemisphereLight(0xffffff, 0x8892aa, 1.6), luz, luz.target); luz.target.position.copy(cen);
    const rt = new T.WebGLRenderTarget(W, H), antes = renderer.getRenderTarget(), x = renderer.getClearAlpha(), cc = renderer.getClearColor(new T.Color()).clone(), sombra = renderer.shadowMap.autoUpdate; rt.texture.encoding = T.sRGBEncoding; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(esc, cam);
    const px = new Uint8Array(W * H * 4), im = g.createImageData(W, H); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); g.putImageData(im, 0, 0); renderer.setRenderTarget(antes); renderer.setClearColor(cc, x); renderer.shadowMap.autoUpdate = sombra; rt.dispose();
  }
  const u = c.toDataURL(); fotos.set(k, u); return u;
}
