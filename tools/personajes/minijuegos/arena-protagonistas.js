// Protagonistas de la Arena: lo que se ve y se oye de sus poderes, definitivas y rasgos. Las reglas están en
// src/personajes/minijuegos/arena.ts y los datos en arena-protagonistas.ts. Solo hay algo que dibujar con ?protagonistas=1.
import { TIPOS_AREA } from "/src/personajes/minijuegos/arena.ts";
import { AREA, CAJA, GUARDA_MAX, PROTA } from "/src/personajes/minijuegos/arena-protagonistas.ts";
import { FORMA } from "/src/personajes/minijuegos/arena-formas.ts";
import { PODER } from "/src/personajes/minijuegos/arena-poderes.ts";
const T = window.THREE, ARR = new T.Vector3(0, 1, 0), P = new T.Vector3(), Q = new T.Vector3(), Z = new T.Vector3(0, 0, 1);

/** Movimientos de cuerpo entero que usa cada quien, por su id en sets.ts. El primero es de todos: bailar con el gas.
 *  Los de Flash y Joker viven en `personajes-tanda-5`; al juntarla: flash → "velocista-descarga", joker → "carcajada-risa". */
export const GESTOS = { baila: "base-bailar2", arana: "aracnido-doble", strange: "hechicero-levitar", garras: "zarpa-sacar",
  murcielago: "murcielago-pose", engano: "engano-risa", iman: "iman-alto", sith: "mente-control", pantera: "garras-voltereta", simbionte: "simbionte-jalon", mercenario: "mercenario-pose" };

export function crearProtas({ scene, nube, saltan, col, truena, nota, haz, aro, hazCaja }) {
  const luz = (color, op, mas = {}) => new T.MeshBasicMaterial({ color: col(color).multiplyScalar(1.4), transparent: true, opacity: op, depthWrite: false, toneMapped: false, side: T.DoubleSide, ...mas }), cerca = l => 1 / (1 + l / 9);
  const disco = new T.CircleGeometry(1, 56).rotateX(-Math.PI / 2), orilla = new T.RingGeometry(0.955, 1, 72).rotateX(-Math.PI / 2), esfera = new T.SphereGeometry(1, 32, 20), bolita = new T.SphereGeometry(0.22, 10, 8), anillo = new T.TorusGeometry(1.35, 0.07, 8, 48), cara = new T.CircleGeometry(1.32, 40);
  /** Telaraña pintada (las líneas de WebGL miden un punto y no se ven): sirve plana en el piso o como domo. */
  const lona = document.createElement("canvas"), c2 = lona.getContext("2d"); lona.width = lona.height = 512; c2.translate(256, 256); c2.strokeStyle = "#fff"; c2.lineWidth = 7; c2.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6; c2.beginPath(); c2.moveTo(0, 0); c2.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); c2.stroke(); for (const r of [50, 100, 150, 200, 246]) { c2.beginPath(); c2.moveTo(Math.cos(a) * r, Math.sin(a) * r); c2.quadraticCurveTo(Math.cos((a + b) / 2) * r * 0.84, Math.sin((a + b) / 2) * r * 0.84, Math.cos(b) * r, Math.sin(b) * r); c2.stroke(); } }
  const hilo = new T.MeshBasicMaterial({ map: new T.CanvasTexture(lona), transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }), plana = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), domo = new T.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0, u = domo.attributes.uv, q = domo.attributes.position; i < u.count; i++) u.setXY(i, q.getX(i) / 2 + 0.5, q.getZ(i) / 2 + 0.5); domo.scale(1, 0.6, 1);
  /** Tres garras de metal: salen del puño hacia +z. */
  const hoja = new T.ConeGeometry(0.035, 0.95, 4).rotateX(Math.PI / 2).translate(0, 0, 0.55), metal = new T.MeshStandardMaterial({ color: 0xe6ecf5, metalness: 0.9, roughness: 0.2, emissive: 0x6d7686, emissiveIntensity: 0.35 });
  const garras = () => { const g = new T.Group(); for (const x of [-0.11, 0, 0.11]) { const m = new T.Mesh(hoja, metal); m.position.x = x; m.castShadow = true; g.add(m); } scene.add(g); return g; };
  const areas = new Map(), cajas = new Map(), telas = new Map(), portales = new Map(), sobran = [], redes = [];
  /** Segunda tanda: humo que tapa, contenedor, tentáculos (oscuros: los rayos de luz no sirven) y silueta que se ve tras las paredes. */
  const oscuro = (color, op, mas = {}) => new T.MeshBasicMaterial({ color: col(color), transparent: true, opacity: op, depthWrite: false, ...mas }), pedazo = new T.BoxGeometry(0.16, 0.1, 0.26), tubo = new T.CylinderGeometry(0.09, 0.05, 1, 8).rotateX(Math.PI / 2), cuerpo = new T.CylinderGeometry(0.5, 0.5, 2.4, 14).translate(0, 1.25, 0), rombo = new T.OctahedronGeometry(0.32).translate(0, 3.5, 0);
  const lamina = new T.MeshStandardMaterial({ color: col(0xb5452c), roughness: 0.55, metalness: 0.35 }), viga = new T.MeshStandardMaterial({ color: col(0x7a2c1c), roughness: 0.6, metalness: 0.4 });
  function contenedor() { const g = new T.Group(), pon = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d).translate(x, y, z), m); b.castShadow = true; g.add(b); }; pon(2.4, 2.4, 4.6, 0, 1.2, 0, lamina); for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) pon(0.1, 2.1, 0.22, s * 1.23, 1.2, i * 0.5, viga); for (const s of [-1, 1]) for (const v of [-1, 1]) pon(0.22, 2.5, 0.22, s * 1.16, 1.22, v * 2.25, viga); return g; }
  const quitaDe = (m, viva) => { for (const [id, x] of m) if (!viva.has(id)) { scene.remove(x.g); m.delete(id); } };
  const azar = r => (Math.random() - 0.5) * 2 * r;

  /** Lo que dejaron en el mapa en este momento. */
  function pon(v, dt, t, ojo) {
    const l = v || { a: [], c: [], t: [], p: [], s: [] };
    quitaDe(areas, new Set(l.a.map(x => x[0]))); quitaDe(cajas, new Set(l.c.map(x => x[0]))); quitaDe(telas, new Set(l.t.map(x => x[0]))); quitaDe(portales, new Set(l.p.map(x => x[0])));
    for (const [id, cual, x, y, z, falta, queda] of l.a) {
      const k = TIPOS_AREA[cual], d = AREA[k]; let a = areas.get(id);
      if (k === "humo") {
        if (!a) { a = { g: new T.Group(), t: 0, bola: new T.Mesh(esfera, oscuro(0x232838, 0.9, { side: T.DoubleSide })) }; a.bola.renderOrder = 5; a.g.add(a.bola); a.g.position.set(x, y + 0.6, z); scene.add(a.g); areas.set(id, a); } a.t += dt;
        const crece = Math.min(1, a.t / 0.35) * Math.min(1, queda / 0.6), dentro = !!ojo && a.g.position.distanceTo(ojo) < d.r; a.bola.scale.setScalar(Math.max(0.01, d.r * crece)); a.bola.material.opacity = dentro ? 0.35 : 0.9; // quien está adentro alcanza a ver
        if ((a.suelta = (a.suelta || 0) + dt) > 0.06) { a.suelta = 0; const g = Math.random() * 6.28, r = d.r * crece * (0.85 + Math.random() * 0.2); nube(P.set(x + Math.cos(g) * r, y + 0.5 + Math.random() * 2.6, z + Math.sin(g) * r), "humo", { v: new T.Vector3(Math.cos(g) * 0.5, 0.5, Math.sin(g) * 0.5), a: 1.6, b: 3.4, dura: 1.2, op: dentro ? 0.2 : 0.6, color: Math.random() < 0.5 ? 0x3a4056 : 0x5a6280 }); } continue;
      }
      const c = FORMA[k].color;
      if (!a) { const g = new T.Group(); a = { g, orilla: new T.Mesh(orilla, luz(c, 0.95)), llena: new T.Mesh(disco, luz(c, 0.24)) }; g.add(a.orilla, a.llena); if (k === "lento" || k === "silencio") { a.bola = new T.Mesh(esfera, luz(c, 0.09, { side: T.BackSide })); g.add(a.bola); } if (k === "abismo") { a.hoyo = new T.Mesh(disco, new T.MeshBasicMaterial({ color: 0x05030a, polygonOffset: true, polygonOffsetFactor: -4 })); a.hoyo.position.y = 0.03; g.add(a.hoyo); } g.scale.setScalar(d.r); scene.add(g); areas.set(id, a); if (k === "chatarra") { a.caja = contenedor(); a.caja.rotation.y = id; scene.add(a.caja); sobran.push({ g: a.caja, t: d.aviso + 0.9 }); } }
      if (a.caja) { const f = Math.max(0, Math.min(1, falta / d.aviso)); a.caja.position.set(x, y + 24 * f * f, z); a.caja.rotation.z = 0.35 * f; a.caja.rotation.x = 0.2 * f; }
      a.g.position.set(x, y + 0.08, z); const va = falta > 0 ? 1 - falta / d.aviso : 1; a.llena.scale.setScalar(Math.max(0.02, va)); a.orilla.material.opacity = falta > 0 ? 0.6 + 0.4 * Math.sin(t / 60) : 0.9; // el relleno llega a la orilla justo cuando pega
      if (a.bola) { a.bola.scale.setScalar(Math.max(0.02, va)); a.bola.material.opacity = queda < 0.8 ? 0.05 + 0.05 * Math.sin(t / 50) : 0.1; }
      if (a.hoyo) { a.hoyo.scale.setScalar(Math.max(0.02, va * va)); for (let i = 0; i < 2; i++) { const g = Math.random() * 6.28; nube(P.set(x + Math.cos(g) * d.r, y + 0.15, z + Math.sin(g) * d.r), "brasa", { v: new T.Vector3(-Math.sin(g) * 4, 1.4, Math.cos(g) * 4), a: 0.45, b: 0.1, dura: 0.35, op: 1, color: c }); } }
      if (k === "gas" && (a.suelta = (a.suelta || 0) + dt) > 0.045) { a.suelta = 0; const g = Math.random() * 6.28, r = Math.sqrt(Math.random()) * d.r * (falta > 0 ? 0.25 : 0.9); nube(P.set(x + Math.cos(g) * r, y + 0.4 + Math.random() * 1.2, z + Math.sin(g) * r), "humo", { v: new T.Vector3(azar(1), 0.9, azar(1)), a: 1.2, b: falta > 0 ? 1.8 : 4.4, dura: 1.1, op: 0.5, color: Math.random() < 0.7 ? 0x7be04a : 0x9a4fd0 }); }
    }
    for (const [id, x, y, z, activa] of l.c) {
      let c = cajas.get(id); if (!c) { c = hazCaja(); c.g.scale.setScalar(1.2); c.g.position.set(x, y, z); scene.add(c.g); cajas.set(id, c); }
      // Se delata: luz verde en vez de azul y, cada par de segundos, algo se mueve adentro.
      const m = activa ? 1 : Math.max(0, Math.sin(t / 330 + id) - 0.86) * 5; c.g.rotation.z = Math.sin(t / 26) * 0.09 * m; c.g.position.y = y + Math.abs(Math.sin(t / 40)) * 0.07 * m; c.tapa.rotation.x = -(activa ? 0.6 : 0.14 * m);
      if (activa) nube(P.set(x, y + 1.2, z), "brasa", { v: new T.Vector3(azar(1.5), 2.4, azar(1.5)), a: 0.55, b: 0.1, dura: 0.35, op: 1, color: Math.random() < 0.5 ? 0x7be04a : 0xb05cf0 });
    }
    for (const [id, x, y, z] of l.t) { let w = telas.get(id); if (!w) { w = { g: new T.Group() }; w.g.add(new T.Mesh(bolita, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0x8892a8, emissiveIntensity: 0.4 })), new T.Mesh(plana, hilo)); w.g.children[1].scale.setScalar(0.55); scene.add(w.g); telas.set(id, w); } w.g.position.set(x, y, z); w.g.rotation.set(t / 90, t / 130, 0); nube(w.g.position, "humo", { a: 0.28, b: 0.08, dura: 0.3, op: 0.7, color: 0xffffff }); }
    for (const [id, ax, ay, az, bx, by, bz, queda] of l.p) {
      let p = portales.get(id); if (!p) { const g = new T.Group(); p = { g, l: [[ax, ay, az], [bx, by, bz]].map(([x, y, z]) => { const u = new T.Group(), f = new T.Mesh(cara, luz(0x5a2408, 0.62, { toneMapped: true })), a = new T.Mesh(anillo, luz(PROTA.strange.color, 1)); u.add(f, a); u.position.set(x, y + 1.45, z); u.rotation.y = Math.atan2(bx - ax, bz - az); g.add(u); return u; }), t: 0 }; scene.add(g); portales.set(id, p); }
      p.t += dt; const k = Math.min(1, p.t / 0.35) * (queda < 0.4 ? queda / 0.4 : 1) || 0.01; for (const u of p.l) { u.scale.setScalar(Math.max(0.01, k)); const g = t / 90 + Math.random() * 0.5; for (const s of [0, 3.14]) { P.set(Math.cos(g + s) * 1.35, Math.sin(g + s) * 1.35, 0).applyQuaternion(u.quaternion).add(u.position); Q.set(-Math.sin(g + s) * 5, Math.cos(g + s) * 5, azar(1)).applyQuaternion(u.quaternion); nube(P, "brasa", { v: Q.clone(), a: 0.42, b: 0.06, dura: 0.35, op: 1, color: Math.random() < 0.5 ? 0xff9a2e : 0xffd98a }); } }
    }
  }

  const tentaculos = [];
  function tentaculo(a, b) { for (let i = -1; i <= 1; i++) { const m = new T.Mesh(tubo, oscuro(i ? 0x0c0e16 : 0x2a3148, 1, { depthWrite: true })); m.position.copy(a).lerp(b, 0.5).add(Q.set(i * 0.14, i ? 0.1 : -0.06, i * 0.12)); m.lookAt(b); m.scale.set(1.6, 1.6, Math.max(0.1, a.distanceTo(b))); scene.add(m); tentaculos.push({ m, t: 0.4 }); } }
  /** En el momento en que usa su poder. */
  function lanza(clase, f, lejos, ev, de) {
    const g = f.grupo.position, k = cerca(lejos);
    if (clase === "pegajosa") { truena(3800, 0.18, 0.32, lejos); nota(880, 0.12, 0.08 * k); }
    else if (clase === "portal") { truena(2600, 0.7, 0.3, lejos); [330, 415, 494].forEach((h, i) => setTimeout(() => nota(h, 0.3, 0.1 * k), i * 80)); }
    else if (clase === "caja") { nota(523, 0.08, 0.1 * k); setTimeout(() => nota(392, 0.14, 0.1 * k), 90); nube(P.copy(g).addScaledVector(ARR, 0.6), "humo", { a: 0.6, b: 2, dura: 0.5, op: 0.5, color: 0xb05cf0 }); }
    else if (clase === "humo") { truena(500, 0.7, 0.5, lejos); for (let i = 0; i < 10; i++) { const a = i * 0.63; nube(P.copy(g).addScaledVector(ARR, 0.5), "humo", { v: new T.Vector3(Math.cos(a) * 6, 1.2, Math.sin(a) * 6), a: 0.8, b: 3, dura: 0.7, op: 0.7, color: 0x3a4056 }); } }
    else if (clase === "copia") { [988, 740].forEach((h, i) => setTimeout(() => nota(h, 0.16, 0.08 * k), i * 70)); aro(P.copy(g).addScaledVector(ARR, 0.15), ARR, 0.3, 1.8, PROTA.engano.color, 0.35); }
    else if (clase === "imanta") { truena(380, 0.8, 0.5, lejos); [147, 220].forEach((h, i) => setTimeout(() => nota(h, 0.5, 0.14 * k), i * 90)); aro(P.copy(g).addScaledVector(ARR, 1.4), ARR, 3.4, 0.6, PROTA.iman.color, 0.4); }
    else if (clase === "asfixia") { truena(240, 0.9, 0.5, lejos); nota(110, 0.8, 0.16 * k); const v = de(ev.q[0]); if (v) for (let i = 0; i < 3; i++) aro(P.copy(v.grupo.position).addScaledVector(ARR, 0.6 + i * 0.9), ARR, 1.6, 0.5, PROTA.sith.color, 0.4, i * 0.06); }
    else if (clase === "cinetica") { nota(330, 0.3, 0.1 * k); nota(495, 0.4, 0.08 * k); aro(P.copy(g).addScaledVector(ARR, 0.15), ARR, 2.4, 0.5, PROTA.pantera.color, 0.4); }
    else if (clase === "tentaculo") { truena(700, 0.35, 0.5, lejos); nota(98, 0.25, 0.14 * k); if (ev.a) tentaculo(f.boca, new T.Vector3(...ev.a)); }
    else if (clase === "zarpazo") { truena(900, 0.3, 0.4, lejos); nota(1900, 0.25, 0.07 * k); aro(P.copy(g).addScaledVector(ARR, 0.12), ARR, 0.3, 2.2, PROTA.garras.color, 0.35); }
  }
  /** Empieza su definitiva. */
  function empieza(k, f, lejos) {
    const c = FORMA[k].color, g = f.grupo.position, v = cerca(lejos); aro(P.copy(g).addScaledVector(ARR, 0.15), ARR, 0.4, 3.2, c, 0.45); nube(P.copy(g).addScaledVector(ARR, 1.4), "fuego", { a: 1, b: 3, dura: 0.3, op: 0.7, color: c });
    ({ redada: [392, 523, 659], abismo: [330, 247, 165], lento: [880, 587, 392, 262], gas: [659, 622, 587, 554], inmortal: [196, 294, 392], noche: [196, 175, 147, 131], copias: [784, 988, 1175], chatarra: [131, 98, 73], silencio: [147, 139, 98], caceria: [220, 330, 440], devora: [110, 104, 82], balacera: [523, 523, 784] }[k] || []).forEach((h, i) => setTimeout(() => nota(h, 0.25, 0.14 * v), i * 100)); if (k === "inmortal") truena(420, 0.8, 0.7, lejos);
  }
  function risa(v) { [740, 698, 740, 698, 587].forEach((h, i) => setTimeout(() => nota(h, 0.09, 0.13 * v), i * 105)); }
  /** Lo demás que avisa la partida. `de(id)`: su figura. Regresa cuánto tiembla la cámara. */
  function suceso(ev, de, lejosDe) {
    const p = ev.a ? new T.Vector3(...ev.a) : null, l = p ? lejosDe(p) : 0, v = cerca(l);
    if (ev.k === "cruza") {
      const a = new T.Vector3(...ev.de).addScaledVector(ARR, 1.3), b = p.clone().addScaledVector(ARR, 1.3), c = PROTA[{ regreso: "flash", puf: "mercenario", copia: "engano" }[ev.como] || "strange"].color;
      for (const x of [a, b]) { nube(x, "fuego", { a: 0.8, b: 2.6, dura: 0.25, op: 0.9, color: c }); saltan(x, 6, [c, 0xffffff], 4, 0.4); } if (ev.como === "regreso") { haz(a, b, c, 0.12, 0.35); truena(5200, 0.35, 0.4, l); [523, 784, 1175].forEach((h, i) => setTimeout(() => nota(h, 0.12, 0.12 * v), i * 50)); } else { truena(1600, 0.35, 0.4, l); nota(ev.como === "piso" ? 220 : 494, 0.3, 0.12 * v); }
      if (ev.como === "piso") { const u = new T.Group(), m = new T.Mesh(anillo, luz(c, 1)); m.rotation.x = Math.PI / 2; m.scale.setScalar(1.5); u.add(m); u.position.copy(p).setY(p.y + 3); scene.add(u); sobran.push({ g: u, t: 0.7 }); } // el hoyo de arriba, por donde cae
    } else if (ev.k === "caja") {
      if (ev.h === "activa") { risa(v); return 0; } p.y += 0.7; truena(650, 0.6, 0.8, l); aro(p, ARR, 0.4, CAJA.radio, PROTA.joker.color, 0.4); saltan(p, 22, [0x7be04a, 0xb05cf0, 0xffcf2e, 0xe8343a], 7, 0.9);
      for (let i = 0; i < 9; i++) { const a = i * 0.7; nube(p, i % 2 ? "fuego" : "humo", { v: new T.Vector3(Math.cos(a) * 4, 1.5 + (i % 3), Math.sin(a) * 4), a: 1, b: 2.8, dura: 0.5 + (i % 3) * 0.1, op: 0.8, color: i % 3 ? 0x7be04a : 0xb05cf0 }); } return 0.5 * v;
    } else if (ev.k === "area") {
      if (ev.c === "redada") { const m = new T.Mesh(domo, hilo.clone()); m.position.copy(p); m.scale.setScalar(0.5); scene.add(m); redes.push({ m, t: 0 }); truena(3000, 0.45, 0.6, l); aro(p.setY(p.y + 0.15), ARR, 0.5, AREA.redada.r, 0xffffff, 0.4); }
      else if (ev.c === "gas") { for (let i = 0; i < 30; i++) { const a = i * 2.4, r = Math.sqrt(i / 30) * AREA.gas.r; nube(P.set(p.x + Math.cos(a) * r, p.y + 0.5 + (i % 3) * 0.6, p.z + Math.sin(a) * r), "humo", { v: new T.Vector3(azar(0.8), 0.5, azar(0.8)), a: 2.2, b: 4.6, dura: 1.6 + (i % 4) * 0.35, op: 0.55, color: i % 4 ? 0x7be04a : 0x9a4fd0 }); } risa(v); truena(1800, 1.1, 0.4, l); } else if (ev.c === "lento") { truena(260, 1.1, 0.6, l); nota(98, 0.9, 0.2 * v); aro(p.setY(p.y + 0.15), ARR, 0.5, AREA.lento.r, PROTA.flash.color, 0.5); }
      else if (ev.c === "chatarra") { truena(260, 1, 1, l); nota(73, 0.6, 0.2 * v); aro(p.setY(p.y + 0.15), ARR, 0.5, 5.5, 0xd8c7a8, 0.45); for (let i = 0; i < 10; i++) { const a = i * 0.63; nube(p, "humo", { v: new T.Vector3(Math.cos(a) * 6, 1, Math.sin(a) * 6), a: 0.7, b: 2.6, dura: 0.8, op: 0.45, color: 0xcfc6b4 }); } saltan(p, 12, [0xb5452c, 0x7a2c1c, 0xffcf6a], 6, 0.8); return 0.6 * v; }
      else if (ev.c === "silencio") { truena(180, 1.3, 0.7, l); nota(65, 1.1, 0.22 * v); aro(p.setY(p.y + 0.15), ARR, 0.5, AREA.silencio.r, PROTA.sith.color, 0.6); aro(P.copy(p).addScaledVector(ARR, 1.2), ARR, AREA.silencio.r, 1, 0xffffff, 0.4); }
      else if (ev.c === "devora") { truena(160, 0.9, 0.8, l); nota(82, 0.6, 0.2 * v); p.y += 1.4; for (const id of ev.q) { const o = de(id); if (o) tentaculo(p, o.grupo.position.clone().addScaledVector(ARR, 1.4)); } for (let i = 0; i < 9; i++) { const a = i * 0.7; tentaculo(p, P.set(p.x + Math.cos(a) * AREA.devora.r, p.y - 1.2, p.z + Math.sin(a) * AREA.devora.r).clone()); } }
      else truena(300, 0.6, 0.5, l); return 0.25 * v;
    } else if (ev.k === "copia") { p.y += 1.3; for (let i = 0; i < 7; i++) nube(P.copy(p).add(Q.set(azar(0.5), azar(1.1), azar(0.5))), "brasa", { v: new T.Vector3(azar(2), 1.4, azar(2)), a: 0.8, b: 0.15, dura: 0.5, op: 0.9, color: PROTA.engano.color }); nota(880, 0.12, 0.08 * v); nota(660, 0.2, 0.06 * v); }
    else if (["devuelve", "suelta", "revive", "bala"].includes(ev.k)) {
      const f = de(ev.j); if (!f) return 0; const g = f.grupo.position.clone().addScaledVector(ARR, 1.4), d = lejosDe(g), v = cerca(d), medio = id => de(id)?.grupo.position.clone().addScaledVector(ARR, 1.4);
      if (ev.k === "devuelve") { for (const id of ev.q) { const o = medio(id); if (o) { haz(g, o, PROTA.iman.color, 0.05, 0.18); saltan(o, 4, [0xffffff, PROTA.iman.color], 3, 0.3); } } nube(g, "fuego", { a: 0.6, b: 1.8, dura: 0.15, op: 0.9, color: PROTA.iman.color }); nota(1320, 0.1, 0.1 * v); }
      else if (ev.k === "suelta") { const c = PROTA.pantera.color, R = PODER.cinetica.alcance; for (let i = 0; i < 3; i++) aro(P.copy(g).setY(g.y - 1.2 + i * 0.5), ARR, 0.4, R * (1 - i * 0.15), c, 0.4, i * 0.05); nube(g, "fuego", { a: 1, b: 3.5, dura: 0.25, op: 1, color: c }); saltan(g, 10, [c, 0xffffff], 6, 0.5); truena(420, 0.7, 0.5 + ev.n / 140, d); return Math.min(0.5, ev.n / 100) * v; }
      else if (ev.k === "revive") { aro(P.copy(g).setY(g.y - 1.25), ARR, 0.3, 3, PROTA.mercenario.color, 0.5); for (let i = 0; i < 10; i++) nube(P.copy(g).add(Q.set(azar(0.6), azar(1.2), azar(0.6))), "brasa", { v: new T.Vector3(0, 2.4, 0), a: 0.7, b: 0.1, dura: 0.7, op: 1, color: i % 2 ? PROTA.mercenario.color : 0xffd98a }); [392, 494, 587, 784].forEach((h, i) => setTimeout(() => nota(h, 0.16, 0.12 * v), i * 80)); }
      else { truena(3000, 0.12, 0.32, d); const a0 = Math.random() * 6.28; for (let i = 0; i < 5; i++) { const a = a0 + i * 1.257; haz(P.copy(g).add(Q.set(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8)).clone(), g.clone().add(Q.set(Math.cos(a) * 9, azar(0.6), Math.sin(a) * 9)), 0xffcf6a, 0.07, 0.14); } for (const id of ev.q) { const o = medio(id); if (o) { haz(g, o, 0xffcf6a, 0.09, 0.16); saltan(o, 2, 0xffd98a, 3, 0.25); } } return 0.06 * v; }
    } else if (ev.k === "tela") { nube(p, "humo", { a: 0.4, b: 1.6, dura: 0.35, op: 0.8, color: 0xffffff }); saltan(p, 5, 0xffffff, 3, 0.35); truena(2200, 0.2, 0.4, l); }
    else if (ev.k === "azota") { const f = de(ev.j); if (f) { const g = f.grupo.position; f.golpe = 1; aro(P.copy(g).addScaledVector(ARR, 0.12), ARR, 0.4, 3.4, 0xcfc6b4, 0.4); truena(300, 0.7, 0.8, lejosDe(g)); return 0.4 * cerca(lejosDe(g)); } }
    else if (ev.k === "garra") {
      const f = de(ev.j); if (!f) return 0; const g = f.grupo.position, y = f.grupo.rotation.y, d = lejosDe(g); f.puno = 1 - f.puno; f.pega = 0.42; truena(ev.q.length ? 700 : 2600, 0.18, ev.q.length ? 0.55 : 0.2, d); nota(ev.q.length ? 1500 : 2100, 0.12, 0.08 * cerca(d));
      const s = f.puno ? 1 : -1, ad = new T.Vector3(Math.sin(y), 0, Math.cos(y)), lado = new T.Vector3(-ad.z, 0, ad.x); for (let i = -1; i <= 1; i++) { const m = g.clone().addScaledVector(ad, 1.5).addScaledVector(ARR, 1.5 + i * 0.2); haz(m.clone().addScaledVector(lado, s * 0.8).addScaledVector(ARR, 0.55), m.clone().addScaledVector(lado, -s * 0.8).addScaledVector(ARR, -0.55), i ? 0xffffff : PROTA.garras.color, 0.035, 0.18); }
      for (const id of ev.q) { const o = de(id)?.grupo.position; if (o) { saltan(P.copy(o).addScaledVector(ARR, 1.5), 7, [0xffffff, 0xffd98a], 5, 0.4); nube(P, "fuego", { a: 0.5, b: 1.6, dura: 0.15, op: 0.9, color: PROTA.garras.color }); } } return ev.q.length ? 0.2 * cerca(d) : 0;
    }
    return 0;
  }

  /** Cada cuadro y por jugador, ya con su postura. */
  function puesto(f, e, dt, t, seVe) {
    const [racha = 0, lento = 0, pegado = 0, baila = 0, , alzado = 0, mudo = 0] = e.pt || [], va = e.vivo && f.grupo.visible, g = f.grupo.position; f.tProta = (f.tProta || 0) + dt; const toca = f.tProta > 0.04; if (toca) f.tProta = 0;
    if (pegado > 0 && !f.telas) { f.telas = new T.Group(); const a = new T.Mesh(plana, hilo), b = new T.Mesh(domo, hilo); a.scale.setScalar(1.7); a.position.y = 0.06; b.scale.set(0.85, 2.2, 0.85); f.telas.add(a, b); scene.add(f.telas); } if (f.telas) { f.telas.visible = pegado > 0 && va; f.telas.position.copy(g); if (pegado > 0 && pegado < 0.4) f.telas.rotation.y = Math.sin(t / 20) * 0.1; }
    // Flash: a dónde regresaría. Lo ven todos, así que un rival lo puede esperar ahí.
    if (e.re && !f.vuelve) { f.vuelve = new T.Mesh(orilla, luz(PROTA.flash.color, 0.8)); scene.add(f.vuelve); } if (f.vuelve) { f.vuelve.visible = !!e.re && e.vivo && e.pc >= 1; if (f.vuelve.visible) { f.vuelve.position.set(e.re[0], e.re[1] + 0.1, e.re[2]); f.vuelve.scale.setScalar(0.8 + 0.12 * Math.sin(t / 130)); } }
    if (f.prota === "garras" && f.hu.D) { f.garras ??= [garras(), garras()]; f.garras.forEach((m, i) => { const b = i ? f.hu.I : f.hu.D; m.visible = va; if (!va) return; b.mano.getWorldPosition(P); b.bajo.getWorldPosition(Q); m.position.copy(P); m.up.set(0, 1, 0.01); m.lookAt(P.clone().add(P.clone().sub(Q))); m.scale.setScalar(f.grupo.scale.x); }); }
    // Batman de noche y Pantera de cacería: el rival se ve tras las paredes.
    if (seVe && !f.rastro) { f.rastro = new T.Group(); for (const [q, o] of [[cuerpo, 0.4], [rombo, 0.95]]) { const m = new T.Mesh(q, oscuro(0xff5a4a, o, { depthTest: false, toneMapped: false })); m.renderOrder = 20; f.rastro.add(m); } scene.add(f.rastro); } if (f.rastro) { f.rastro.visible = !!seVe; f.rastro.position.set(e.x, e.y, e.z); f.rastro.children[1].rotation.y = t / 400; }
    // Magneto: metal girando a sus pies y, mientras regresa balas, alrededor de todo el cuerpo. Pantera: brilla más entre más guarda.
    if (f.prota === "iman") { if (!f.metal) { f.metal = new T.Group(); for (let i = 0; i < 9; i++) f.metal.add(new T.Mesh(pedazo, metal)); f.halo = new T.Mesh(esfera, luz(PROTA.iman.color, 0.13)); scene.add(f.metal, f.halo); } const si = e.ac > 0; f.metal.visible = va && !e.ca; f.halo.visible = va && si; f.metal.position.copy(g); f.halo.position.copy(g).addScaledVector(ARR, 1.4); f.halo.scale.setScalar(2 + Math.sin(t / 90) * 0.05); f.metal.children.forEach((m, i) => { const a = i * 0.698 + t / (si ? 160 : 700), r = si ? 1.9 : 0.75; m.position.set(Math.cos(a) * r, si ? 0.3 + (i % 3) * 1 : -0.12, Math.sin(a) * r); m.rotation.set(t / 300 + i, -a, 0); m.scale.setScalar(si ? 1.5 : 0.7); }); }
    if (f.prota === "pantera") { if (!f.halo) { f.halo = new T.Mesh(esfera, luz(PROTA.pantera.color, 0.1)); scene.add(f.halo); } f.halo.visible = va && e.ac > 0; f.halo.position.copy(g).addScaledVector(ARR, 1.4); f.halo.scale.setScalar(1.7); f.halo.material.opacity = 0.05 + 0.17 * (e.gu || 0) / GUARDA_MAX; }
    if (f.prota === "mercenario" && e.tf > 0) { f.grupo.rotation.y = t / 55; if (f.arma) f.arma.visible = false; }
    if (!va || !toca) return;
    if (alzado > 0) { aro(P.copy(g).addScaledVector(ARR, 2.1), ARR, 0.9, 0.45, PROTA.sith.color, 0.25); nube(P.set(g.x + azar(0.6), g.y - 0.2, g.z + azar(0.6)), "brasa", { v: new T.Vector3(0, 1.8, 0), a: 0.35, b: 0.08, dura: 0.6, op: 0.8, color: PROTA.sith.color }); }
    if (mudo > 0 && Math.random() < 0.6) nube(P.set(g.x + azar(0.5), g.y + 2.7, g.z + azar(0.5)), "humo", { v: new T.Vector3(0, -0.8, 0), a: 0.3, b: 0.7, dura: 0.7, op: 0.6, color: 0x5a1018 });
    if (f.prota === "pantera" && e.ac > 0) nube(P.set(g.x + azar(0.6), g.y + Math.random() * 2.5, g.z + azar(0.6)), "brasa", { a: 0.3 + (e.gu || 0) / 70, b: 0.08, dura: 0.35, op: 0.9, color: PROTA.pantera.color });
    if (racha > 0.25) { for (const h of [0.5, 1.4, 2.2]) nube(P.set(g.x, g.y + h, g.z), "brasa", { a: 0.4 + racha * 0.7, b: 0.12, dura: 0.15 + racha * 0.35, op: 0.7 * racha, color: PROTA.flash.color }); if (Math.random() < racha * 0.5) haz(P.set(g.x + azar(0.4), g.y + 0.4 + Math.random() * 2, g.z + azar(0.4)).clone(), Q.set(g.x - e.vx * 0.1 + azar(0.5), g.y + 0.4 + Math.random() * 2, g.z - e.vz * 0.1 + azar(0.5)), 0xfff0a0, 0.025, 0.1); }
    if (lento > 0) nube(P.set(g.x + azar(0.7), g.y + Math.random() * 2.6, g.z + azar(0.7)), "brasa", { a: 0.35, b: 0.1, dura: 0.8, op: 0.6, color: PROTA.flash.color });
    if (baila > 0 && Math.random() < 0.5) nube(P.set(g.x + azar(0.6), g.y + 2 + Math.random(), g.z + azar(0.6)), "humo", { v: new T.Vector3(0, 1, 0), a: 0.25, b: 0.8, dura: 0.6, op: 0.6, color: Math.random() < 0.6 ? 0x7be04a : 0xb05cf0 });
    if (e.av !== undefined) { const a = t / 40; haz(P.set(g.x + Math.cos(a) * 0.5, g.y + 2.7, g.z + Math.sin(a) * 0.5).clone(), Q.set(g.x + Math.cos(a) * 0.95, g.y + 3.15, g.z + Math.sin(a) * 0.95), 0xffffff, 0.03, 0.1); }
    if (f.prota === "garras" && e.tf > 0) nube(P.set(g.x + azar(0.6), g.y + Math.random() * 2.4, g.z + azar(0.6)), "brasa", { v: new T.Vector3(0, 2.2, 0), a: 0.7, b: 0.12, dura: 0.4, op: 0.8, color: PROTA.garras.color });
    if (f.prota === "garras" && e.vida > (f.vidaP ?? e.vida)) { f.sana = 0.3; } f.vidaP = e.vida; if ((f.sana = Math.max(0, (f.sana || 0) - 0.04)) > 0) nube(P.set(g.x + azar(0.5), g.y + 0.4 + Math.random() * 2, g.z + azar(0.5)), "brasa", { v: new T.Vector3(0, 1.4, 0), a: 0.3, b: 0.08, dura: 0.5, op: 0.8, color: 0x7df0a0 });
  }
  function quita(f) { for (const m of [f.telas, f.vuelve, f.rastro, f.metal, f.halo, ...(f.garras || [])]) if (m) scene.remove(m); }
  function paso(dt) { for (let i = tentaculos.length - 1; i >= 0; i--) { const x = tentaculos[i]; x.t -= dt; x.m.material.opacity = Math.min(1, x.t / 0.2); if (x.t <= 0) { scene.remove(x.m); x.m.material.dispose(); tentaculos.splice(i, 1); } } for (let i = redes.length - 1; i >= 0; i--) { const r = redes[i]; r.t += dt; r.m.scale.setScalar(AREA.redada.r * Math.min(1, 0.05 + r.t / 0.22)); r.m.material.opacity = Math.max(0, 1 - r.t / 1.1); if (r.t > 1.1) { scene.remove(r.m); r.m.material.dispose(); redes.splice(i, 1); } } for (let i = sobran.length - 1; i >= 0; i--) if ((sobran[i].t -= dt) <= 0) scene.remove(sobran.splice(i, 1)[0].g); }
  function limpia() { pon(null, 0, 0); tentaculos.splice(0).forEach(x => scene.remove(x.m)); redes.splice(0).forEach(r => scene.remove(r.m)); sobran.splice(0).forEach(s => scene.remove(s.g)); }
  return { pon, lanza, empieza, suceso, puesto, quita, paso, limpia };
}
