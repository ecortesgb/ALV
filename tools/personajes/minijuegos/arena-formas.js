// Transformaciones de la Arena: lo que se ve y se oye. Las reglas están en src/personajes/minijuegos/arena.ts y los datos en
// arena-formas.ts. El cambio de figura (Banner y Hulk) y los golpes con los brazos los hace Muneco, en arena.js.
import { FORMA } from "/src/personajes/minijuegos/arena-formas.ts";
const T = window.THREE, ARR = new T.Vector3(0, 1, 0), P = new T.Vector3(), Q = new T.Vector3(), QA = new T.Quaternion();

const TINTES = { fuego: m => { m.color.setRGB(1, 0.36, 0.08); m.emissive.setRGB(0.95, 0.2, 0.01); m.emissiveIntensity = 0.55; m.emissiveMap = null; }, odin: m => { m.emissive.setRGB(0.1, 0.38, 1); m.emissiveIntensity = 0.13; m.emissiveMap = null; } };
/** Pinta el cuerpo de una forma o, con nulo, lo deja como era. Los materiales se copian una vez para no pintar a otro con la misma figura. */
export function tine(f, estilo) {
  if (!f.fig || (f.tinte ?? null) === estilo) return; f.tinte = estilo;
  f.fig.obj.traverse(o => { if (!o.isMesh) return; o.userData.suyo ??= o.material; const s = o.userData.suyo; if (Array.isArray(s) || !s.emissive) return; if (!estilo) { o.material = s; return; }
    o.material = (o.userData.tintes ??= {})[estilo] ??= (() => { const m = s.clone(); m.onBeforeCompile = s.onBeforeCompile; m.customProgramCacheKey = s.customProgramCacheKey; TINTES[estilo](m); return m; })(); });
}

export function crearFormas({ scene, nube, saltan, col, truena, nota, haz, aro }) {
  const brilla = c => new T.MeshBasicMaterial({ color: c, toneMapped: false }), ojo = new T.SphereGeometry(0.05, 10, 8).scale(1.25, 1, 0.5), bolas = [];
  const alrededor = (g, r, alto) => { const a = Math.random() * 6.283; return P.set(g.x + Math.cos(a) * r, g.y + Math.random() * alto, g.z + Math.sin(a) * r); };
  /** El momento en que se transforma (`si`) o se le acaba. Regresa cuánto tiembla la cámara de quien está ahí. */
  function cambia(forma, si, f, lejos) {
    const g = f.grupo.position, c = FORMA[forma].color, pecho = Q.copy(g).addScaledVector(ARR, 1.5).clone(), piso = g.clone().addScaledVector(ARR, 0.12);
    if (!si) { for (let i = 0; i < 9; i++) nube(alrededor(g, 0.5, 2.4), "humo", { v: new T.Vector3((Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2), a: 0.5, b: 1.7, dura: 0.8, op: 0.45, color: forma === "fuego" ? 0x4a4644 : 0xdfe6ee }); nota(330, 0.18, 0.12 / (1 + lejos / 9)); setTimeout(() => nota(196, 0.4, 0.12 / (1 + lejos / 9)), 130); return 0; }
    aro(piso, ARR, 0.4, 5, c, 0.5); aro(piso, ARR, 0.3, 3.4, 0xffffff, 0.4, 0.08); nube(pecho, "fuego", { a: 1.4, b: 4.6, dura: 0.35, op: 1, color: c });
    for (let i = 0; i < 12; i++) nube(alrededor(g, 0.8, 2.6), "brasa", { v: new T.Vector3((Math.random() - 0.5) * 7, 2 + Math.random() * 3, (Math.random() - 0.5) * 7), a: 1.2, b: 0.2, dura: 0.6, op: 0.9, color: c });
    if (forma === "hulk") { saltan(g, 16, [0x5fd13a, 0x6a3fa0, 0x3a3f45], 6, 0.8); truena(240, 1, 0.9, lejos); [98, 82, 65].forEach((h, i) => setTimeout(() => nota(h, 0.5, 0.3 / (1 + lejos / 9)), i * 110)); return 0.6; }
    if (forma === "odin") { for (let i = 0; i < 3; i++) setTimeout(() => { if (f.fuera) return; Q.copy(f.grupo.position).addScaledVector(ARR, 1.6); P.copy(Q).add(new T.Vector3((Math.random() - 0.5) * 8, 30, (Math.random() - 0.5) * 8)); haz(P, Q, c, 0.3 - i * 0.07, 0.28); truena(6000 - i * 1400, 0.7, 0.7, lejos); }, i * 130); return 0.45; }
    saltan(g, 12, [0xff7a1a, 0xffd23a], 6, 0.6); truena(800, 0.9, 0.7, lejos); return 0.3;
  }
  /** Bola de fuego de la mano a donde pegó. */
  function lanzaFuego(de, a, lejos) { bolas.push({ a: de.clone(), b: a.clone(), t: 0, dura: Math.max(0.05, Math.min(0.5, de.distanceTo(a) / 75)) }); truena(1500, 0.22, 0.3, lejos); nube(de, "fuego", { a: 0.9, b: 0.3, dura: 0.1, op: 1, color: FORMA.fuego.color }); }
  /** Rayos de uno a otro rival. */
  function cadena(l, lejos) { l.slice(1).forEach((p, i) => setTimeout(() => { haz(l[i], p, FORMA.odin.color, 0.16, 0.32); saltan(p, 5, FORMA.odin.color, 4, 0.4); truena(6500, 0.3, 0.35, lejos); }, 90 * (i + 1))); if (l[0]) haz(P.copy(l[0]).addScaledVector(ARR, 26), l[0], FORMA.odin.color, 0.22, 0.25); }
  /** Cada cuadro y por jugador, ya con su postura. */
  function puesto(f, e, forma, dt) {
    if (!forma) return; const va = e.vivo && f.grupo.visible, si = e.tf > 0 && e.vivo, g = f.grupo.position; f.tForma = (f.tForma || 0) + dt;
    if (forma === "odin") {
      tine(f, si ? "odin" : null); if (si && !f.ojosOdin && f.hu.cabeza) f.ojosOdin = [1, -1].map(() => { const m = new T.Mesh(ojo, brilla(0xffffff)); scene.add(m); return m; });
      f.ojosOdin?.forEach((m, i) => { m.visible = si && va && !e.gesto; if (!m.visible) return; f.hu.cabeza.getWorldPosition(m.position); f.hu.cabeza.getWorldQuaternion(QA); m.position.add(P.set(i ? -0.13 : 0.13, OJOS.y, OJOS.z).applyQuaternion(QA)); m.quaternion.copy(QA); });
      if (si && va && f.tForma > 0.05) { f.tForma = 0; nube(alrededor(g, 0.75, 2.6), "brasa", { v: Q.set(0, 1.6, 0), a: 0.75, b: 0.15, dura: 0.45, op: 0.6, color: FORMA.odin.color }); if (Math.random() < 0.3) haz(alrededor(g, 0.7, 2.7).clone(), alrededor(g, 1.1, 2.7), FORMA.odin.color, 0.028, 0.09); }
    }
    if (e.fa > 0 && va && f.tForma > 0.22) { f.tForma = 0; nube(P.set(g.x, g.y + 2.6, g.z), "humo", { v: Q.set((Math.random() - 0.5) * 1.6, 1.2, (Math.random() - 0.5) * 1.6), a: 0.15, b: 0.6, dura: 0.6, op: 0.4, color: 0xe8edf2 }); }
  }
  function quita(f) { f.ojosOdin?.forEach(m => scene.remove(m)); }
  function paso(dt) { for (let i = bolas.length - 1; i >= 0; i--) { const v = bolas[i]; v.t += dt; const k = Math.min(1, v.t / v.dura); P.copy(v.a).lerp(v.b, k); nube(P, "fuego", { a: 0.75, b: 0.25, dura: 0.2, op: 1, color: 0xffa040 }); if (k >= 1) { bolas.splice(i, 1); nube(v.b, "fuego", { a: 0.5, b: 1.7, dura: 0.22, op: 1, color: FORMA.fuego.color }); saltan(v.b, 4, [0xff7a1a, 0xffd23a], 3.5, 0.35); } } }
  return { cambia, lanzaFuego, cadena, puesto, quita, paso };
}
/** Dónde quedan los ojos desde el hueso de la cabeza. */
const OJOS = { y: 0.3, z: 0.34 };
