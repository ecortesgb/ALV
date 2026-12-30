// Armas de héroe de la Arena: lo que se ve y se oye. Las reglas están en src/personajes/minijuegos/arena.ts, los datos en
// arena-heroe.ts y los modelos en arena-armas.js. Cómo las sostiene cada figura está en Muneco.conHeroe (arena.js).
import { HEROE, TRUENA } from "/src/personajes/minijuegos/arena-heroe.ts";
import { viste } from "./arena-sable.js";
import { colorSable } from "/src/personajes/minijuegos/arena-sable.ts";
const T = window.THREE, ARR = new T.Vector3(0, 1, 0), P = new T.Vector3(), Q = new T.Vector3(), Z = new T.Vector3(0, 0, 1), QA = new T.Quaternion(), QB = new T.Quaternion();
const CAE = 1.3;

/** `hazCofre` da una caja con sus colores; `posDe(id)`: el pecho de alguien, o nada si ya no está. */
export function crearHeroe({ scene, nube, saltan, col, truena, nota, haz, aro, hacerArma, hazCofre, posDe }) {
  const vuelos = [], marcas = [], sueltas = new Map(), cerca = l => 1 / (1 + l / 9), discos = new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), orilla = new T.RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2);
  const metal = lejos => { nota(1480, 0.35, 0.13 * cerca(lejos)); nota(2217, 0.5, 0.07 * cerca(lejos)); };
  const choca = (p, id, lejos) => { nube(p, "fuego", { a: 0.6, b: 2, dura: 0.18, op: 1, color: HEROE[id].color }); saltan(p, 7, [0xffffff, 0xffd98a, col(HEROE[id].color).getHex()], 5, 0.4); metal(lejos); if (id === "martillo") { truena(900, 0.3, 0.5, lejos); haz(P.copy(p).add(Q.set(0.8, 2.4, 0.5)).clone(), p, HEROE.martillo.color, 0.05, 0.16); } };
  /** El arma sale de la mano, pasa por cada punto y regresa. */
  function lanza(ev, f, lejos) { const m = hacerArma(ev.arma, f.color); m.scale.setScalar(f.grupo.scale.x); if (ev.arma === "sable") viste(m, f.personaje); scene.add(m); vuelos.push({ m, color: ev.arma === "sable" ? colorSable(f.personaje) : HEROE[ev.arma].color, id: ev.arma, f, q: ev.q, pts: ev.a.map(a => new T.Vector3(...a)), i: 0, de: f.boca.clone(), p: f.boca.clone(), t: 0, tramo: 0, s: ev.s, lejos }); truena(1100, 0.3, 0.3, lejos); nota(280, 0.25, 0.09 * cerca(lejos)); }
  /** Dónde va a caer el rayo: el círculo se cierra en lo que falta. */
  function prepara(p, dura) { const g = new T.Group(), mat = o => new T.MeshBasicMaterial({ color: col(HEROE.hacha.color).multiplyScalar(1.6), transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), a = new T.Mesh(orilla, mat(0.95)), b = new T.Mesh(orilla, mat(0.95)), c = new T.Mesh(discos, mat(0.3)); g.add(a, b, c); g.scale.setScalar(TRUENA.radio); g.position.set(p[0], p[1] + 0.09, p[2]); scene.add(g); marcas.push({ g, b, t: 0, dura }); }
  function rayo(p, lejos) {
    const fin = new T.Vector3(...p), c = HEROE.hacha.color; let a = fin.clone().add(new T.Vector3((Math.random() - 0.5) * 10, 34, (Math.random() - 0.5) * 10));
    for (let i = 1; i <= 5; i++) { const b = i === 5 ? fin.clone() : a.clone().lerp(fin, 1 / (6 - i)).add(new T.Vector3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4)); haz(a, b, c, 0.34, 0.34); if (i === 3) haz(b, b.clone().add(new T.Vector3((Math.random() - 0.5) * 9, -8, (Math.random() - 0.5) * 9)), c, 0.09, 0.22); a = b; }
    const piso = fin.clone().addScaledVector(ARR, 0.12); aro(piso, ARR, 0.4, TRUENA.radio * 1.15, c, 0.5); aro(piso, ARR, 0.3, TRUENA.radio * 0.8, 0xffffff, 0.35, 0.07); nube(piso, "fuego", { a: 2, b: 7, dura: 0.3, op: 1, color: c });
    for (let i = 0; i < 10; i++) { const g = i * 0.63, v = new T.Vector3(Math.cos(g) * 6, 2 + (i % 3), Math.sin(g) * 6); nube(piso, i % 2 ? "brasa" : "humo", { v, a: 0.7, b: i % 2 ? 0.2 : 2.6, dura: 0.7, op: i % 2 ? 1 : 0.4, color: i % 2 ? c : 0x8d96a3 }); } saltan(fin, 14, [0x3a3f45, 0xffffff, 0x6fb4ff], 7, 0.6); truena(6500, 0.35, 0.8, lejos); setTimeout(() => truena(260, 1.3, 0.9, lejos), 60);
  }
  function frena(p, n, roto, lejos) { metal(lejos); saltan(p, roto ? 0 : Math.min(8, 2 + Math.round(n / 8)), [0xffffff, 0xffd98a], 4.5, 0.35); nube(p, "fuego", { a: 0.4, b: 1.3, dura: 0.13, op: 0.9, color: 0xfff1cf }); if (roto) { saltan(p, 22, [0xc3262c, 0xe9edf2, 0x2450b8], 6, 0.9); truena(700, 0.6, 0.8, lejos); [784, 523, 330].forEach((h, i) => setTimeout(() => nota(h, 0.3, 0.16 * cerca(lejos)), i * 90)); } }
  /** Cajas y armas tiradas que hay ahora. Avisa con `nueva` cuando cae una caja. */
  function pon(lista, armas, dt, t, camara, nueva) {
    for (const [id, s] of sueltas) if (!lista.some(l => l[0] === id)) { if (s.tapa && !s.fin) { s.fin = 1.6; s.tapa.rotation.x = -1.7; s.luz.visible = false; aro(P.copy(s.g.position).addScaledVector(ARR, 0.4), ARR, 0.4, 3.4, HEROE.martillo.color, 0.5); saltan(s.g.position, 10, [0xffc428, 0x8fd0ff], 5, 0.5); } else if (!s.fin) s.fin = 0.001; if ((s.fin -= dt) <= 0) { scene.remove(s.g); sueltas.delete(id); } }
    for (const [id, x, y, z, a, usos] of lista) {
      let s = sueltas.get(id); if (!s) {
        if (a < 0) { s = hazCofre(); s.g.scale.setScalar(1.2); s.cae = lista.primera ? 0 : CAE; if (s.cae) nueva?.(x, z); }
        else { const g = new T.Group(), m = hacerArma(armas[a]), h = new T.Mesh(new T.CylinderGeometry(0.1, 0.75, 7, 18, 1, true).translate(0, 3.5, 0), new T.MeshBasicMaterial({ color: col(HEROE[armas[a]]?.color ?? 0xffffff), transparent: true, opacity: 0.17, depthWrite: false, side: T.DoubleSide, toneMapped: false, blending: T.AdditiveBlending })); m.scale.setScalar(1.15); g.add(m, h); s = { g, m, cae: 0 }; }
        s.g.position.set(x, y, z); scene.add(s.g); sueltas.set(id, s);
      }
      if (s.m) { s.m.position.y = (armas[a] === "broquel" ? 1.35 : 0.8) + Math.sin(t / 420) * 0.12; s.m.rotation.y = t / 700; }
      if (s.cae > 0) { s.cae = Math.max(0, s.cae - dt); const k = s.cae / CAE; s.g.position.y = y + 46 * k; if (Math.random() < 0.5) nube(P.set(x, s.g.position.y + 1.5, z), "brasa", { a: 1, b: 0.2, dura: 0.5, op: 0.9, color: HEROE.martillo.color }); if (!s.cae) { const l = P.set(x, y, z).distanceTo(camara); aro(P.set(x, y + 0.12, z), ARR, 0.5, 6, 0x8fd0ff, 0.5); for (let i = 0; i < 10; i++) { const g = i * 0.63; nube(P.set(x + Math.cos(g), y + 0.2, z + Math.sin(g)), "humo", { v: new T.Vector3(Math.cos(g) * 6, 0.8, Math.sin(g) * 6), a: 0.6, b: 2.4, dura: 0.8, op: 0.4, color: 0xcfc6b4 }); } truena(300, 0.8, 0.9, l); } }
    }
  }
  function paso(dt) {
    for (let i = marcas.length - 1; i >= 0; i--) { const m = marcas[i]; m.t += dt; m.b.scale.setScalar(Math.max(0.02, 1 - m.t / m.dura)); if (m.t > m.dura + 0.12) { scene.remove(m.g); m.g.children.forEach(o => o.material.dispose()); marcas.splice(i, 1); } }
    for (let i = vuelos.length - 1; i >= 0; i--) {
      const v = vuelos[i], d = HEROE[v.id], vuelve = v.i >= v.pts.length, meta = vuelve ? v.f.boca : (v.q[v.i] && posDe(v.q[v.i])) || v.pts[v.i]; v.t += dt; v.tramo += dt;
      const largo = v.de.distanceTo(vuelve ? meta : v.pts[v.i]), dura = vuelve ? Math.max(0.12, v.s - v.sale) : Math.max(0.04, largo / d.vuela), k = Math.min(1, v.tramo / dura); Q.copy(meta).sub(v.de).normalize(); P.copy(v.p); v.p.copy(v.de).lerp(meta, k); if (vuelve) v.p.y += Math.sin(k * Math.PI) * 0.8; v.m.position.copy(v.p);
      if (v.id === "broquel") v.m.quaternion.setFromUnitVectors(Z, P.set(Math.sin(v.t * 3) * 0.25, 1, Math.cos(v.t * 3) * 0.25).normalize()).multiply(QA.setFromAxisAngle(Z, v.t * 26)); // plano, girando como disco
      else if (v.id === "sable") v.m.quaternion.setFromAxisAngle(ARR, v.t * 22).multiply(QB.setFromAxisAngle(P.set(1, 0, 0), Math.PI / 2)); // acostado, como hélice
      else v.m.quaternion.setFromAxisAngle(ARR, Math.atan2(Q.x, Q.z)).multiply(QB.setFromAxisAngle(P.set(1, 0, 0), v.t * 24));
      nube(v.p, "brasa", { a: 0.75, b: 0.15, dura: 0.26, op: 0.75, color: v.color });
      if (k >= 1) { if (!vuelve) { choca(v.p, v.id, v.lejos); v.de.copy(v.p); v.tramo = 0; v.i++; if (v.i >= v.pts.length) v.sale = v.t; } else { scene.remove(v.m); vuelos.splice(i, 1); nota(620, 0.12, 0.12 * cerca(v.lejos)); } }
      if (v.f.fuera) { scene.remove(v.m); vuelos.splice(vuelos.indexOf(v), 1); }
    }
  }
  function limpia() { vuelos.splice(0).forEach(v => scene.remove(v.m)); marcas.splice(0).forEach(m => scene.remove(m.g)); sueltas.forEach(s => scene.remove(s.g)); sueltas.clear(); }
  return { lanza, prepara, rayo, frena, pon, paso, limpia };
}
