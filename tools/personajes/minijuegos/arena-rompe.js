// Lo que se ve de lo que se rompe: se quita del mapa, queda el tocón o la base y sus piezas caen. Las reglas viven en arena-rompe.ts.
import { claseDe, sueltos } from "/src/personajes/minijuegos/arena-rompe.ts";
import { LADRILLO, PASO, PLASTICO, boton } from "./arena-ladrillo.js";
const T = window.THREE, PI = Math.PI;
/** Cuántas piezas salta cada cosa y de qué color si su dibujo no trae (letreros con textura). */
const PIEZAS = { arbol: 26, arbusto: 12, farol: 10, letrero: 14, banca: 12, puesto: 20, paca: 16, carreta: 22, barda: 24, caja: 16 };
const hex = ([r, g, b]) => new T.Color(r, g, b).convertLinearToSRGB().getHex();

export function crearRompe({ scene, mundo, cajas, saltan, truena, quita }) {
  const mat = new T.MeshStandardMaterial(PLASTICO), hechas = new Set(), m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), e = new T.Vector3(), color = new T.Color();
  // El tocón es un ladrillo redondo y la base una placa: los dos con su botón.
  const lote = (geo, n) => { const l = new T.InstancedMesh(geo, mat, n); l.setColorAt(0, color); /* antes de vaciarlo: r128 mide los colores con count */ l.count = 0; l.frustumCulled = false; l.receiveShadow = l.castShadow = true; scene.add(l); return l; };
  const tocones = lote(new T.CylinderGeometry(PASO * 0.6, PASO * 0.7, LADRILLO * 1.4, 12).translate(0, LADRILLO * 0.7, 0), 1200), botones = lote(boton(10).translate(0, LADRILLO * 1.4, 0), 1200), bases = lote(new T.BoxGeometry(1, 0.2, 1).translate(0, 0.1, 0), 1500);
  const pon = (l, x, y, z, sx, sy, sz, c) => { if (l.count >= l.instanceMatrix.count) return; l.setMatrixAt(l.count, m.compose(v.set(x, y, z), q.identity(), e.set(sx, sy, sz))); l.setColorAt(l.count, color.setRGB(...c)); l.count++; l.instanceMatrix.needsUpdate = l.instanceColor.needsUpdate = true; };
  const lin = h => { const c = new T.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; }, CAFE = lin("#7a5230"), GRIS = lin("#8d9298");
  function base(clase, c) {
    // Lo que sobresale de su caja también se va: la punta del farol, las ruedas y el tiro de la carreta.
    if (clase === "farol") mundo.quitar([{ ...c, w: 1, d: 1, h: c.h + 1.1 }]); else if (clase === "carreta") mundo.quitar([c.w > c.d ? { ...c, w: c.w + 2.6, d: c.d + 0.8 } : { ...c, d: c.d + 2.6, w: c.w + 0.8 }]);
    if (clase === "arbol") { pon(tocones, c.x, c.y, c.z, 1, 1, 1, CAFE); pon(botones, c.x, c.y, c.z, 1.3, 1, 1.3, lin("#c99a5b")); }
    else if (clase === "farol") pon(tocones, c.x, c.y, c.z, 0.55, 0.6, 0.55, GRIS);
    else if (clase !== "arbusto") pon(bases, c.x, c.y, c.z, c.w * 0.92, 1, c.d * 0.92, clase === "barda" ? GRIS : CAFE);
  }
  /** Lo que ya está roto en la partida: también para quien se acaba de conectar. */
  function rotas(ro = [], po = []) {
    if (ro.length) quita(ro);
    for (const i of ro) if (!hechas.has(i)) { const c = cajas()[i], clase = c && claseDe(c); hechas.add(i); if (clase) base(clase, c); }
    for (const i of po) { const o = sueltos()[i]; if (!o || hechas.has("s" + i)) continue; hechas.add("s" + i); mundo.quitar(o.id ? [o.id, o.caja] : [o.caja]); base(o.clase, o.caja); }
  }
  // Árboles cayendo: sus piezas giran juntas sobre la base, hacia el lado contrario del golpe, y al llegar abajo se sueltan.
  const pieza = new T.BoxGeometry(PASO * 2, LADRILLO, PASO), cayendo = [];
  function tira(c, colores, o) {
    const g = new T.Group(), hojas = colores.filter(([r, gr]) => gr > r * 0.9), l = hojas.length ? hojas : [lin("#4f9038")];
    const mats = [CAFE, ...[0, 1, 2].map(k => l[(k * 7) % l.length])].map(rgb => new T.MeshStandardMaterial({ ...PLASTICO, color: new T.Color(...rgb) }));
    const mete = (x, y, z, k) => { const p = new T.Mesh(pieza, mats[k]); p.position.set(x, y, z); p.rotation.y = (x + z) * 2; p.castShadow = true; g.add(p); };
    for (let y = 0.5; y < 2.4; y += LADRILLO) mete(0, y, 0, 0);
    for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.35 + (i % 4) * 0.28; mete(Math.cos(a) * r, 2.3 + (i % 5) * 0.34, Math.sin(a) * r, 1 + (i % 3)); }
    const d = Math.atan2(c.x - o[0], c.z - o[1]); g.position.set(c.x, c.y, c.z); scene.add(g); cayendo.push({ g, mats, eje: new T.Vector3(Math.cos(d), 0, -Math.sin(d)), t: 0, colores: [0x7a5230, ...l.slice(0, 3).map(hex)] });
  }
  /** Suceso «derriba»: cae lo que se acaba de romper. `lejos`: distancia a quien mira, para el sonido. */
  function derriba(ev, lejos) {
    const cuales = [...ev.b, ...ev.s.map(i => sueltos()[i]?.caja).filter(Boolean)]; rotas([], ev.s); if (ev.b.length) quita(ev.b);
    let ruido = false;
    for (const de of cuales) {
      const c = typeof de === "number" ? cajas()[de] : de, clase = typeof de === "number" ? c && claseDe(c) : sueltos().find(o => o.caja === de)?.clase; if (!clase) continue;
      const id = typeof de === "number" ? de : sueltos().find(o => o.caja === de)?.id, col = [...(mundo.coloresDe(de) || []), ...(id !== de && mundo.coloresDe(id) || [])];
      if (lejos(c) > 70) continue; ruido = c;
      if (clase === "arbol") tira(c, col, ev.o);
      else { const n = Math.min(PIEZAS[clase], 26), paleta = col.length ? col.slice(0, 12).map(hex) : [0xa8743f, 0x8a5a2a, 0xc99a5b]; saltan(new T.Vector3(c.x, c.y + 0.2, c.z), n, paleta, 6, 1.6); }
    }
    if (ruido) truena(380, 0.7, 1, lejos(ruido));
  }
  function paso(dt) {
    for (let i = cayendo.length - 1; i >= 0; i--) {
      const a = cayendo[i]; a.t += dt; const k = Math.min(1, a.t / 0.7); a.g.quaternion.setFromAxisAngle(a.eje, k * k * PI / 2.1);
      if (k < 1) continue;
      a.g.updateMatrixWorld(true); a.g.children.forEach((p, n) => { if (n % 2 === 0) saltan(p.getWorldPosition(v).setY(Math.max(0.2, v.y - 0.8)), 1, [a.colores[n < 5 ? 0 : 1 + (n % (a.colores.length - 1))]], 3, 1.8); });
      scene.remove(a.g); a.mats.forEach(x => x.dispose()); cayendo.splice(i, 1);
    }
  }
  /** Partida nueva: todo vuelve a su lugar. */
  function limpia() { mundo.restaura(); hechas.clear(); tocones.count = botones.count = bases.count = 0; for (const a of cayendo.splice(0)) { scene.remove(a.g); a.mats.forEach(x => x.dispose()); } }
  return { rotas, derriba, paso, limpia };
}
