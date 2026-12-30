// Sables de luz de la Arena: la hoja, su encendido, la estela, el zumbido y los choques. Todo hecho con código.
// La empuñadura está en arena-armas.js; las reglas, en src/personajes/minijuegos/arena.ts y los números en arena-sable.ts.
import { colorSable } from "/src/personajes/minijuegos/arena-sable.ts";
const T = window.THREE, A = new T.Vector3(), B = new T.Vector3();
const BASE = 0.34, LARGO = 1.75, COLA = 9;
const col = h => new T.Color(h).convertSRGBToLinear();
let nucleo = null, tubo = null, halo = null;
const mats = new Map();
const mat = color => { if (!mats.has(color)) mats.set(color, new T.MeshBasicMaterial({ color: col(color).multiplyScalar(2.2), transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); return mats.get(color); };

/** La hoja sola: núcleo blanco y brillo de su color. Nace en la boca de la empuñadura y crece hacia +y. */
export function hoja() {
  const forma = (r, mas) => new T.CylinderGeometry(r, r, LARGO + mas, 10).translate(0, (LARGO + mas) / 2, 0);
  nucleo ||= forma(0.065, 0); tubo ||= forma(0.12, 0.05); halo ||= new T.SphereGeometry(0.065, 10, 6).translate(0, LARGO, 0);
  const g = new T.Group(), blanco = mats.get("#fff") || (mats.set("#fff", new T.MeshBasicMaterial({ color: new T.Color(2.4, 2.4, 2.4), toneMapped: false })), mats.get("#fff"));
  g.add(new T.Mesh(nucleo, blanco), new T.Mesh(halo, blanco), new T.Mesh(tubo, mat("#3aa0ff"))); g.position.y = BASE - 0.02; return g;
}
/** Le pone a un sable el color de quien lo trae. */
export function viste(g, personaje) { const h = g.userData.hoja; if (h) h.children[2].material = mat(colorSable(personaje)); }

/** Estela, encendido y zumbido. `audio()`: el AudioContext del juego, o nada. */
export function crearSables({ scene, nube, saltan, truena, nota, audio }) {
  const estelas = new Map();
  let zum = null;
  const suena = (f0, f1, dura, vol) => { const a = audio(); if (!a || a.state !== "running") return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dura); o.connect(g).connect(a.destination); o.start(); o.stop(t + dura); };
  /** Dos dientes de sierra casi iguales: su batido es el zumbido. */
  function zumba(vol, tono) {
    const a = audio(); if (!a || a.state !== "running") return;
    if (!zum) { if (vol <= 0) return; const g = a.createGain(), f = a.createBiquadFilter(), o = [92, 95.5].map(h => { const x = a.createOscillator(); x.type = "sawtooth"; x.frequency.value = h; x.connect(f); x.start(); return x; }); f.type = "lowpass"; f.frequency.value = 520; g.gain.value = 0; f.connect(g).connect(a.destination); zum = { g, f, o }; }
    const t = a.currentTime; zum.g.gain.setTargetAtTime(vol, t, 0.05); zum.o.forEach((x, i) => x.frequency.setTargetAtTime([92, 95.5][i] * tono, t, 0.04)); zum.f.frequency.setTargetAtTime(520 * tono * tono, t, 0.04);
  }
  function estela(color) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(COLA * 6), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(COLA * 6), 3));
    const ix = []; for (let i = 0; i < COLA - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false })); m.frustumCulled = false; scene.add(m);
    return { m, p: [], color: col(color) };
  }
  const quita = (k, e) => { scene.remove(e.m); e.m.geometry.dispose(); e.m.material.dispose(); estelas.delete(k); };
  /** Cada cuadro. `figuras`: las de la partida; `yo`: mi id; `oido`: la cámara. */
  function paso(dt, figuras, yo, oido) {
    let vol = 0, tono = 1;
    for (const [id, f] of figuras) {
      const m = f.armaId === "sable" && f.arma?.visible && f.arma.parent ? f.arma : null, h = m?.userData.hoja;
      let e = estelas.get(id);
      if (!h) { if (e) { quita(id, e); suena(420, 60, 0.3, 0.05); } continue; }
      if (!e) { e = estela(colorSable(f.personaje)); estelas.set(id, e); h.scale.y = 0.02; suena(70, 420, 0.35, id === yo ? 0.09 : 0.04); }
      h.scale.y = Math.min(1, h.scale.y + dt * 4);
      m.updateMatrixWorld(true);
      const a = new T.Vector3(0, BASE, 0).applyMatrix4(m.matrixWorld), b = new T.Vector3(0, BASE + LARGO * h.scale.y, 0).applyMatrix4(m.matrixWorld);
      const rapido = e.p.length ? e.p[0][1].distanceTo(b) / Math.max(dt, 0.001) : 0;
      e.p.unshift([a, b]); if (e.p.length > COLA) e.p.pop();
      const pos = e.m.geometry.attributes.position, c = e.m.geometry.attributes.color, fuerza = Math.min(1, Math.max(0, rapido - 3) / 14);
      for (let i = 0; i < COLA; i++) { const [p, q] = e.p[Math.min(i, e.p.length - 1)], k = fuerza * (1 - i / (COLA - 1)) * 1.4; pos.setXYZ(i * 2, p.x, p.y, p.z); pos.setXYZ(i * 2 + 1, q.x, q.y, q.z); for (const n of [i * 2, i * 2 + 1]) c.setXYZ(n, e.color.r * k, e.color.g * k, e.color.b * k); }
      pos.needsUpdate = c.needsUpdate = true;
      const v = (id === yo ? 0.05 : 0.035 / (1 + a.distanceTo(oido) / 5)) * (1 + Math.min(1.2, rapido / 14));
      if (v > vol) { vol = v; tono = 1 + Math.min(0.55, rapido / 40); }
    }
    for (const [id, e] of estelas) if (!figuras.has(id)) quita(id, e);
    zumba(vol < 0.006 ? 0 : vol, tono);
  }
  /** Dos hojas que se encuentran, o una que frena un disparo, en `p`. */
  function choca(p, color, lejos) {
    nube(A.copy(p), "fuego", { a: 0.9, b: 2.1, dura: 0.14, op: 1, color: 0xffffff }); nube(B.copy(p), "fuego", { a: 0.4, b: 1.3, dura: 0.22, op: 0.8, color });
    saltan(p, 14, [0xffffff, col(color).getHex()], 6, 0.35); truena(5200, 0.22, 0.45, lejos); nota(880, 0.12, 0.1 / (1 + lejos / 9)); suena(900, 180, 0.2, 0.07 / (1 + lejos / 9));
  }
  const limpia = () => { for (const [k, e] of estelas) quita(k, e); zumba(0, 1); };
  return { paso, choca, limpia };
}
