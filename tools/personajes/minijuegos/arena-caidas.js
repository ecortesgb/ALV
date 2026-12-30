// La nave, las caídas y los vuelos de la Arena: lo que se ve y se oye. Las reglas están en src/personajes/minijuegos/arena.ts
// y qué le toca a cada personaje en arena-caidas.ts. La postura del cuerpo la pone Muneco.aire(), en arena.js.
import { ALTO, naveEn, rayoMapa } from "/src/personajes/minijuegos/arena.ts";
import { BAJADA, VUELO } from "/src/personajes/minijuegos/arena-caidas.ts";
import { juntar } from "./arena-armas.js";
import { tine } from "./arena-formas.js";
const T = window.THREE, ARR = new T.Vector3(0, 1, 0), P = new T.Vector3(), Q = new T.Vector3(), Z = new T.Vector3(0, 0, 1), QA = new T.Quaternion(), M = new T.Matrix4();

export function crearCaidas({ scene, nube, saltan, col, truena, nota, haz, aro, dibujo }) {
  const brilla = o => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide, ...o });
  const pinta = (c, o = {}) => new T.MeshStandardMaterial({ color: col(c), roughness: 0.38, metalness: 0.1, ...o });

  // ---------- Nave de carga ----------
  const nave = new T.Group(), motores = []; nave.visible = false; scene.add(nave);
  {
    const gris = pinta(0x59636f), claro = pinta(0xc9d0d6), osc = pinta(0x23272e, { metalness: 0.4 }), amar = pinta(0xffc428), rojo = pinta(0xc9352c), vid = pinta(0x1c3550, { roughness: 0.08, metalness: 0.5 }), l = [];
    const b = (m, x, y, z, w, h, d, gy = 0) => l.push([m, new T.BoxGeometry(w, h, d).rotateY(gy).translate(x, y, z)]), bot = (m, x, y, z, r = 0.36) => l.push([m, new T.CylinderGeometry(r, r, 0.26, 14).translate(x, y + 0.13, z)]);
    b(gris, 0, 0, 1, 7, 5.4, 22); b(claro, 0, 0, 13, 6.4, 4.8, 3); b(claro, 0, -0.5, 15.3, 5, 3.4, 2); b(vid, 0, 1.2, 14.3, 5.4, 1.5, 1.9); b(rojo, 0, -1.2, 2, 7.1, 0.6, 21); b(osc, 0, -0.2, -10.1, 5.8, 4.6, 0.4);
    b(gris, 0, 2.3, 2, 38, 0.7, 6.4); b(claro, 0, 2.32, 5.3, 38, 0.5, 0.7); b(amar, 18.4, 2.35, 2, 1.6, 0.75, 6.5); b(amar, -18.4, 2.35, 2, 1.6, 0.75, 6.5);
    b(gris, 0, 5.4, -10.4, 0.8, 6.6, 4.4); b(rojo, 0, 8.3, -10.6, 0.86, 1.6, 4.5); b(gris, 0, 7.8, -11, 15, 0.6, 3.4); l.push([claro, new T.BoxGeometry(5.4, 0.35, 6).rotateX(-0.42).translate(0, -3.8, -12.4)]);
    for (const x of [-12.5, -7.5, 7.5, 12.5]) { l.push([osc, new T.CylinderGeometry(1.15, 0.95, 4.6, 18).rotateX(Math.PI / 2).translate(x, 1.3, 3)], [amar, new T.CylinderGeometry(1.24, 1.24, 0.4, 18).rotateX(Math.PI / 2).translate(x, 1.3, 5.2)]); const f = new T.Mesh(new T.ConeGeometry(0.8, 5, 14, 1, true).translate(0, 2.5, 0).rotateX(-Math.PI / 2), brilla({ color: 0x58b8ff, opacity: 0.7 })); f.position.set(x, 1.3, 0.8); nave.add(f); motores.push(f); }
    for (let x = -3; x <= 3; x++) for (let z = -8; z <= 11; z++) if (z < -1.4 || z > 5.6) bot(gris, x, 2.7, z); for (let x = -18; x <= 18; x++) for (const z of [0, 1.5, 3]) bot(Math.abs(x) > 17 ? amar : gris, x, 2.65, z);
    nave.add(...juntar(l)); const lt = dibujo(256, (g, w) => { g.font = "italic 800 150px 'Barlow Condensed',Impact,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffcf2e"; g.fillText("ALV", w / 2, w / 2 + 6); });
    for (const s of [1, -1]) { const p = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshStandardMaterial({ map: lt, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); p.position.set(s * 3.53, 0.8, 4); p.rotation.y = s * Math.PI / 2; nave.add(p); }
    nave.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  }
  function ponNave(ruta, t, ms) { const v = ruta && naveEn(ruta, t); nave.visible = !!v && v.k < 1.55; if (!nave.visible) return null; nave.position.set(v.x, v.y + Math.sin(ms / 700) * 0.25, v.z); nave.rotation.set(0, v.yaw, Math.sin(ms / 1100) * 0.03); motores.forEach((m, i) => m.scale.set(1, 1, 0.8 + 0.25 * Math.sin(ms / 23 + i * 2))); return v; }

  // ---------- Lo que cada quien usa al bajar ----------
  const franjas = (a, b) => dibujo(256, (g, w) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / 12, 0, w / 12 + 1, w); } });
  const tela = dibujo(512, (g, w) => { g.fillStyle = "#f7f9ff"; g.fillRect(0, 0, w, w); g.strokeStyle = "#8f9bb8"; g.lineWidth = 5; for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(i * w / 12, 0); g.lineTo(i * w / 12, w); g.stroke(); } for (let k = 1; k < 7; k++) for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * w / 12, k * w / 7); g.quadraticCurveTo((i + 0.5) * w / 12, k * w / 7 - 24, (i + 1) * w / 12, k * w / 7); g.stroke(); } });
  const domo = new T.SphereGeometry(2.7, 24, 8, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1, 0.72, 1);
  function paraca(color, red) {
    const g = new T.Group(), m = new T.Mesh(domo, new T.MeshStandardMaterial({ map: red ? tela : franjas(color, "#ffffff"), side: T.DoubleSide, roughness: 0.6 })); m.castShadow = true; m.position.y = 0.6; g.add(m);
    const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pts.push(Math.cos(a) * 2.6, 1.15, Math.sin(a) * 2.6, i % 2 ? 0.35 : -0.35, -3.1, 0); } g.add(new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(pts, 3)), new T.LineBasicMaterial({ color: red ? 0xffffff : 0x20242c })));
    if (!red) for (const [x, z] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { const b = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.16, 12), pinta(color)); b.position.set(x, 2.58 - Math.hypot(x, z) * 0.12, z); g.add(b); } scene.add(g); return g;
  }
  const alaCapa = (() => { const s = new T.Shape(); s.moveTo(0, 0.55); s.lineTo(1.0, 0.8); s.lineTo(2.7, 0.25); s.quadraticCurveTo(2.2, -0.5, 2.3, -1.2); s.quadraticCurveTo(1.7, -0.9, 1.45, -1.9); s.quadraticCurveTo(0.9, -1.4, 0.65, -2.3); s.quadraticCurveTo(0.3, -1.9, 0, -2.45); for (const [x, y, a, b] of [[-0.65, -2.3, -0.3, -1.9], [-1.45, -1.9, -0.9, -1.4], [-2.3, -1.2, -1.7, -0.9], [-2.7, 0.25, -2.2, -0.5]]) s.quadraticCurveTo(a, b, x, y); s.lineTo(-1.0, 0.8); s.lineTo(0, 0.55); return new T.ShapeGeometry(s, 6); })();
  const discoCap = dibujo(256, (g, w) => { [["#c9242c", 1], ["#e8ebef", 0.78], ["#c9242c", 0.57], ["#1d4fa3", 0.36]].forEach(([c, k]) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, w / 2, w / 2 * k, 0, 7); g.fill(); }); g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 10; i++) { const r = w * (i % 2 ? 0.068 : 0.17), a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } g.fill(); });
  const conoJet = new T.ConeGeometry(0.17, 1, 12, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2); // la base en el origen y la punta hacia +z
  function chorro(color) { const g = new T.Group(), h = new T.Mesh(conoJet, new T.MeshBasicMaterial({ color: col(color), transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, side: T.DoubleSide })), c = new T.Mesh(conoJet, brilla({ color: 0xffffff, opacity: 0.95 })); c.scale.set(0.5, 0.5, 0.6); g.add(h, c); scene.add(g); return g; }
  // Llamas de la Antorcha: van con mezcla normal para que se vean también contra el cielo claro.
  const T_LLAMA = dibujo(128, (g, w) => { const d = g.createRadialGradient(w / 2, w * 0.66, 0, w / 2, w * 0.6, w * 0.5); d.addColorStop(0, "#fff6b8"); d.addColorStop(0.3, "#ffc02e"); d.addColorStop(0.65, "rgba(255,98,12,.9)"); d.addColorStop(1, "rgba(220,30,0,0)"); g.fillStyle = d; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w * 0.62, w * 0.3, w * 0.95, w * 0.45, w * 0.86, w * 0.74); g.bezierCurveTo(w * 0.78, w, w * 0.22, w, w * 0.14, w * 0.74); g.bezierCurveTo(w * 0.05, w * 0.45, w * 0.38, w * 0.3, w / 2, 0); g.fill(); });
  const llamas = Array.from({ length: 90 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: T_LLAMA, transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; scene.add(m); return { m, v: new T.Vector3(), vida: 0, a: 1 }; }); let sigL = 0;
  const llama = (p, v, a, dura) => { const l = llamas[sigL++ % llamas.length]; l.m.position.copy(p); l.v.copy(v); l.a = a; l.vida = l.dura = dura; l.m.material.rotation = Math.random() * 0.8 - 0.4; l.m.visible = true; };
  const visor = () => { const g = new T.Group(), h = new T.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, -0.5, 0); const a = new T.Mesh(h, new T.MeshBasicMaterial({ color: col(0xff1208), transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })), b = new T.Mesh(h, new T.MeshBasicMaterial({ color: col(0xffc4b0), toneMapped: false })); a.scale.set(0.13, 1, 0.13); b.scale.set(0.05, 1, 0.05); g.add(a, b); scene.add(g); return g; };
  const T_GRIETA = dibujo(512, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); d.addColorStop(0, "rgba(14,13,12,.55)"); d.addColorStop(0.35, "rgba(20,18,16,.3)"); d.addColorStop(1, "rgba(20,18,16,0)"); g.fillStyle = d; g.fillRect(0, 0, w, w); g.strokeStyle = "#0b0a09"; g.lineCap = "round"; for (let i = 0; i < 13; i++) { let a = i / 13 * 6.283, x = w / 2, y = w / 2; for (let k = 0; k < 7; k++) { a += Math.sin(i * 7.3 + k * 3.1) * 0.45; const n = w * 0.066; g.lineWidth = 11 - k * 1.5; g.beginPath(); g.moveTo(x, y); x += Math.cos(a) * n; y += Math.sin(a) * n; g.lineTo(x, y); g.stroke(); } } });
  const grietas = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: T_GRIETA, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })); m.visible = false; scene.add(m); return { m, vida: 0 }; }); let sigG = 0;
  const marcaPiso = (p, r, dura) => { const g = grietas[sigG++ % grietas.length]; g.m.position.copy(p).addScaledVector(ARR, 0.03); g.m.rotation.y = Math.random() * 6; g.m.scale.setScalar(r); g.vida = dura; g.m.visible = true; };

  /** Dónde está una mano o un pie de la figura. */
  const hueso = (b, en) => (b ? b.getWorldPosition(en) : null);
  /** Cada cuadro y por jugador, ya con la postura puesta. `info`: { bajada, vuelo, color }. */
  function puesto(f, e, info, suyo, dt, ms) {
    const va = e.vivo && e.ca !== 1, visible = va && f.grupo.visible, k = info?.bajada, g = f.grupo.position, frena = va && e.ca === 3, h = f.hu, up = f.arribaDe, x = f.aereo ||= { abre: 0, jets: [], t: 0 }; x.t += dt;
    // Paracaídas, de tela o de telaraña. Al llegar se desinfla.
    if (k === "paracaidas" || k === "red") {
      if (frena && !x.para) { x.para = paraca(f.color, k === "red"); truena(900, 0.35, suyo ? 0.4 : 0.15); } x.abre = Math.max(0, Math.min(1, x.abre + (frena ? dt / 0.45 : -dt / 0.7)));
      if (x.para) { const s = x.abre * (2 - x.abre), b = frena ? 1 + Math.sin(ms / 260) * 0.02 : 1; x.para.visible = x.abre > 0.01 && va && (visible || suyo); if (frena) x.para.position.set(g.x, g.y + 5.1, g.z).addScaledVector(Q.set(e.vx, 0, e.vz), 0.03); else x.para.position.y -= dt * 3; x.para.scale.set(Math.max(0.05, s) * b, Math.max(0.05, frena ? s : x.abre), Math.max(0.05, s) * b); x.para.rotation.z = Math.sin(ms / 640) * 0.06; }
    }
    if (k === "capa") { const si = visible && e.ca >= 2; if (si && !x.capa) { x.capa = new T.Mesh(alaCapa, new T.MeshStandardMaterial({ color: 0x0c0e14, roughness: 0.85, side: T.DoubleSide })); x.capa.castShadow = true; scene.add(x.capa); } if (x.capa) { x.capa.visible = si; if (si) { x.abre += ((frena ? 1 : 0.45) - x.abre) * Math.min(1, dt * 6); hueso(h.esp2 || h.esp, x.capa.position); x.capa.position.addScaledVector(f.pechoDe, -0.3).addScaledVector(up, 0.25); M.makeBasis(Q.crossVectors(up, P.copy(f.pechoDe).negate()), up, P); x.capa.quaternion.setFromRotationMatrix(M); x.capa.scale.set(x.abre * (1 + Math.sin(ms / 90) * 0.02), 0.6 + 0.4 * x.abre, 1); } } }
    if (k === "escudo") { const si = visible && e.ca === 2; if (si && !x.disco) { const m = new T.MeshStandardMaterial({ map: discoCap, roughness: 0.25, metalness: 0.5 }); x.disco = new T.Mesh(new T.CylinderGeometry(0.72, 0.72, 0.12, 32), [pinta(0xb9c0c8, { metalness: 0.7 }), m, m]); x.disco.castShadow = true; scene.add(x.disco); } if (x.disco) { x.disco.visible = si; x.disco.position.set(g.x, g.y - 0.1, g.z); x.disco.rotation.set(Math.PI + Math.sin(ms / 120) * 0.05, ms / 300, 0); } }
    // Cíclope: dos rayos de los ojos contra el piso, que lo frenan.
    if (((k === "rayos" && frena) || (va && (f.mega > 0 || e.fn))) && h.cabeza) { // también al lanzarse al cielo y al frenar cualquier caída
      hueso(h.cabeza, P); P.addScaledVector(ARR, -0.1); const l = rayoMapa(P, { x: 0, y: -1, z: 0 }, 40), lado = Q.set(-Math.cos(f.grupo.rotation.y), 0, Math.sin(f.grupo.rotation.y)).multiplyScalar(0.16).clone(), piso = P.clone().addScaledVector(ARR, -l + 0.05);
      x.ojos ||= [visor(), visor()]; x.ojos.forEach((o, i) => { o.visible = visible || suyo; o.position.copy(P).addScaledVector(lado, i ? 1 : -1); o.scale.set(1 + Math.random() * 0.25, l, 1 + Math.random() * 0.25); });
      x.r = (x.r || 0) + dt; if (x.r > 0.03) { x.r = 0; nube(piso, "fuego", { a: 1.2, b: 2.6, dura: 0.16, op: 0.9, color: 0xff3a20 }); saltan(piso, 2, [0xff7a3a, 0x3a3d44], 6, 0.4); nube(piso, "humo", { v: new T.Vector3((Math.random() - 0.5) * 9, 1.2, (Math.random() - 0.5) * 9), a: 0.5, b: 2.4, dura: 0.7, op: 0.4, color: 0x6a625a }); }
      if (!x.suena || ms - x.suena > 160) { x.suena = ms; truena(5200, 0.2, suyo ? 0.22 : 0.08); nota(190, 0.18, suyo ? 0.06 : 0.02); }
    } else if (x.ojos) for (const o of x.ojos) o.visible = false;
    // Volando, o aterrizando con su propio vuelo.
    const modo = info?.vuelo, vuela = visible && !!modo && (!!e.vo || (e.ca >= 2 && k === "vuelo")), c = info?.color || "#9fd8ff", vel = Math.hypot(e.vx, e.vy || 0, e.vz);
    const sale = modo === "propulsores" ? [h.D?.mano, h.I?.mano, h.PD?.mano, h.PI?.mano] : modo === "mochila" ? [h.esp2 || h.esp, h.esp2 || h.esp] : [];
    if (vuela && sale.length && !x.jets.length && up) x.jets = sale.map(() => chorro(modo === "mochila" ? "#ff8a2a" : c)); if (!vuela) for (const j of x.jets) j.visible = false;
    const prende = modo === "fuego" && visible && (vuela || e.tf > 0); if (modo === "fuego") tine(f, prende ? "fuego" : null); // también a pie, transformado
    if ((vuela || prende) && up) {
      sale.forEach((b, i) => { const j = x.jets[i]; if (!j || !b) return; hueso(b, j.position); const mano = modo === "propulsores" && i < 2; if (modo === "mochila") j.position.addScaledVector(f.pechoDe, -0.45).addScaledVector(Q.crossVectors(up, f.pechoDe), i ? 0.28 : -0.28).addScaledVector(up, -0.3); else j.position.addScaledVector(up, mano ? -0.14 : -0.2); Q.copy(up).negate(); if (mano && vel < 6) Q.lerp(P.set(0, -1, 0), 0.6).normalize(); j.quaternion.copy(QA.setFromUnitVectors(Z, Q)); const l = (mano ? 0.75 : 1.25) * (0.75 + vel * 0.07) * (0.85 + Math.random() * 0.3); j.scale.set(mano ? 0.8 : 1.15, mano ? 0.8 : 1.15, l); j.visible = true; });
      x.e = (x.e || 0) + dt; if (x.e > 0.035) { x.e = 0; const pie = hueso(h.PD?.mano, P) || P.copy(g);
        if (modo === "fuego") { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, s = Math.random() * 2.6; Q.copy(g).addScaledVector(ARR, 1.35).addScaledVector(up, s - 1.5); Q.x += Math.cos(a) * 0.38; Q.z += Math.sin(a) * 0.38; Q.y += 0.1; llama(Q, P.set(e.vx * 0.55, 2.2, e.vz * 0.55), suyo ? 0.7 : 0.95, 0.26 + Math.random() * 0.22); } }
        else if (modo === "propulsores" || modo === "mochila") { if (vel > 5) nube(pie, "humo", { v: new T.Vector3(-e.vx * 0.1, -0.6, -e.vz * 0.1), a: 0.25, b: 1, dura: 0.7, op: 0.24, color: 0xe8edf2 }); }
        else if (modo === "martillo") { nube(pie, "brasa", { a: 0.7, b: 0.1, dura: 0.35, op: 0.7, color: c }); if (Math.random() < 0.3) { Q.copy(g).add(new T.Vector3((Math.random() - 0.5) * 2.4, Math.random() * 2.8, (Math.random() - 0.5) * 2.4)); haz(P.copy(g).addScaledVector(ARR, 1.5), Q, c, 0.035, 0.09); } }
        else if (vel > 4 || modo === "flota") nube(pie, "brasa", { v: new T.Vector3(0, modo === "flota" ? -1 : 0, 0), a: modo === "alas" ? 0.35 : 0.75, b: 0.1, dura: modo === "alas" ? 0.3 : 0.45, op: 0.55, color: c });
      }
      if (e.vo && !x.volaba) { aro(P.copy(g).addScaledVector(ARR, 0.2), ARR, 0.3, 2.6, c, 0.4); truena(modo === "fuego" ? 700 : 1500, 0.5, suyo ? 0.4 : 0.12); }
      if (suyo && (!x.suena || ms - x.suena > 230)) { x.suena = ms; truena(modo === "propulsores" || modo === "mochila" ? 1300 : 520, 0.32, 0.07 + vel * 0.005); }
    } x.volaba = vuela && !!e.vo;
    // Viento al caer.
    if (suyo && e.ca === 2 && (x.v = (x.v || 0) + dt) > 0.05) { x.v = 0; nube(P.set(g.x + (Math.random() - 0.5) * 7, g.y - 5, g.z + (Math.random() - 0.5) * 7), "humo", { v: new T.Vector3(0, 6, 0), a: 0.15, b: 0.7, dura: 0.6, op: 0.35 }); if (!x.suena || ms - x.suena > 260) { x.suena = ms; truena(900, 0.4, 0.09); } }
  }
  /** Tocó tierra. Regresa cuánto tiembla la cámara de quien está ahí. */
  function cayo(ev, f, lejos) {
    const p = f.grupo.position.clone(); p.y -= Math.min(0.5, rayoMapa({ x: p.x, y: p.y + 0.3, z: p.z }, { x: 0, y: -1, z: 0 }, 3)) - 0.3; const g = BAJADA[ev.b].golpe, polvo = (n, v, a) => { for (let i = 0; i < n; i++) { const r = i / n * 6.283; nube(P.set(p.x + Math.cos(r), p.y + 0.25, p.z + Math.sin(r)), "humo", { v: new T.Vector3(Math.cos(r) * v, 1.2, Math.sin(r) * v), a: a * 0.4, b: a * 1.5, dura: 0.9, op: 0.5, color: 0xc9bda6 }); } };
    if (ev.b === "directo") { marcaPiso(p, 5.4, 14); aro(p.clone().addScaledVector(ARR, 0.15), ARR, 0.5, g.radio, 0xffd9a0, 0.55); aro(p.clone().addScaledVector(ARR, 0.15), ARR, 0.3, g.radio * 0.7, 0xffffff, 0.45, 0.08); polvo(20, 13, 2); saltan(p, 34, [0x5b6167, 0x8d949a, 0x3a3f45], 9, 1.2); truena(260, 0.9, 0.9, lejos); nota(55, 0.6, 0.25 / (1 + lejos / 9)); return 0.8; }
    if (ev.b === "escudo") { marcaPiso(p, 2.8, 10); aro(p.clone().addScaledVector(ARR, 0.15), ARR, 0.4, g.radio, 0x6fb4ff, 0.45); polvo(12, 8, 1.3); saltan(p, 12, [0x5b6167, 0x8d949a], 6, 0.9); truena(600, 0.5, 0.6, lejos); nota(1320, 0.5, 0.12 / (1 + lejos / 9)); return 0.4; }
    if (ev.b === "rayos") { marcaPiso(p, 3, 10); aro(p.clone().addScaledVector(ARR, 0.15), ARR, 0.4, g.radio, 0xff3a20, 0.4); polvo(8, 5, 1); return 0.2; }
    polvo(7, 3.5, 0.8); truena(700, 0.2, 0.25, lejos); return 0.08;
  }
  function paso(dt) { for (const l of llamas) if (l.vida > 0) { l.vida -= dt; const k = Math.max(0, l.vida / l.dura); l.m.position.addScaledVector(l.v, dt); l.m.scale.setScalar(l.a * (0.35 + 0.65 * k)); l.m.material.opacity = Math.min(1, k * 1.6) * 0.85; if (l.vida <= 0) l.m.visible = false; }
    for (const g of grietas) if (g.vida > 0) { g.vida -= dt; g.m.material.opacity = Math.min(1, g.vida / 2); if (g.vida <= 0) g.m.visible = false; } }
  function quita(f) { const x = f.aereo; if (!x) return; for (const m of [x.para, x.capa, x.disco, ...(x.ojos || []), ...x.jets]) if (m) scene.remove(m); f.aereo = null; }
  return { ponNave, puesto, cayo, paso, quita, nave };
}
/** Texto corto para el menú: cómo baja y cuánto vuela. */
export const comoBaja = (b, v) => (v ? `Vuela ${VUELO[v].seg / 60} min y baja volando` : BAJADA[b].nombre);
export { ALTO };
