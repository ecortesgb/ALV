// El Centinela de Defensa: cómo se ve, se mueve y suena. Las reglas están en src/personajes/minijuegos/arena-defensa.ts.
import { ESTADOS, GIGANTE_C as G, nucleoDe, ojosAmenaza, rayoAmenaza } from "../../../src/personajes/minijuegos/arena-defensa.ts";
const T = window.THREE, ROSA = 0xff5ad1, ROJO = 0xff2d20, A = new T.Vector3(), B = new T.Vector3(), Q = new T.Quaternion(), P = new T.Quaternion(), W = new T.Quaternion(), EJE = { x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1) };
export const LLEGA = G.llega;
const suave = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, medio = k => Math.sin(Math.PI * Math.max(0, Math.min(1, k)));
/** El renglón de la vista como el gigante de las reglas: para saber qué parte tiene la mira encima. */
export const gigante = a => ({ id: a[0], x: a[1], y: a[2], z: a[3], yaw: a[4], vida: a[5], vidaMax: a[6], pies: [a[7], a[8]], pieMax: 1, estado: ESTADOS[a[9]], lleva: a[10], falta: a[11], k: a[12], mira: { x: a[13], y: a[14], z: a[15] }, lado: a[16] });
/** ¿Ya está en la ciudad? */
export const presente = g => g.estado !== "llega" || g.falta > 0;
/** A dónde conviene apuntarle: el núcleo si está hincado; si no, las piernas. */
export function puntosGigante(g) {
  if (g.estado === "muerto" || g.estado === "llega") return []; if (g.estado === "rodillas" && g.k > 0.5) return [{ id: "amenaza-3", ...nucleoDe(g) }];
  return [0, 1].map(p => { const d = p ? G.lado : -G.lado; return { id: "amenaza-" + p, x: g.x - Math.cos(g.yaw) * d, y: g.y + 3.2, z: g.z + Math.sin(g.yaw) * d }; });
}
/** A qué distancia lo toca un rayo, o Infinity. */
export const tocaGigante = (o, d, am) => Math.min(Infinity, ...(am || []).map(a => rayoAmenaza(o, d, gigante(a)).t));

export function crearGigantes({ scene, nube, saltan, col, truena, nota, haz, aro, figura, tiemble }) {
  const brilla = (color, op = 1) => new T.MeshBasicMaterial({ color: col(color).clone(), transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide });
  const piso = new T.Group(), borde = new T.Mesh(new T.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col(ROJO).clone(), transparent: true, depthWrite: false, toneMapped: false })), relleno = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col(ROJO).clone(), transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }));
  piso.add(borde, relleno); piso.visible = false; borde.renderOrder = relleno.renderOrder = 2; scene.add(piso);
  // La mirada: un haz por ojo, con centro blanco y halo.
  const tubo = new T.CylinderGeometry(1, 1, 1, 12, 1, true).rotateX(Math.PI / 2), rayos = [-1, 1].map(s => { const g = new T.Group(), c = new T.Mesh(tubo, brilla(0xffffff)), h = new T.Mesh(tubo, brilla(ROSA, 0.6)); c.scale.set(0.4, 0.4, 1); g.add(c, h); g.visible = false; g.frustumCulled = c.frustumCulled = h.frustumCulled = false; scene.add(g); return { g, s }; });
  const destello = [-1, 1].map(s => { const m = new T.Mesh(new T.SphereGeometry(0.26, 12, 10), brilla(ROSA)); m.visible = false; scene.add(m); return { m, s }; });
  const nucleo = new T.Group(), bola = new T.Mesh(new T.IcosahedronGeometry(0.9, 2), new T.MeshBasicMaterial({ color: col(0xfff2b0).clone(), toneMapped: false })), halo = new T.Mesh(new T.SphereGeometry(1.5, 20, 14), brilla(0xffb020, 0.45)), anillo = new T.Mesh(new T.RingGeometry(1.7, 1.95, 40), brilla(0xffe36b)); nucleo.add(bola, halo, anillo); nucleo.visible = false; scene.add(nucleo);
  // Al caer se deshace en ladrillos grandes.
  const N = 90, trozos = new T.InstancedMesh(new T.BoxGeometry(1, 0.7, 1), new T.MeshStandardMaterial({ roughness: 0.35 }), N), trozo = Array.from({ length: N }, () => ({ p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), s: 1, vida: 0 })), M = new T.Matrix4(); trozos.visible = false; trozos.castShadow = true; trozos.frustumCulled = false; scene.add(trozos);
  const COLORES = [0x6b3fa0, 0x8a4fc4, 0x4a2a78, 0xd23f9a, 0x8e93a6]; for (let i = 0; i < N; i++) trozos.setColorAt(i, col(COLORES[i % COLORES.length]));
  let c = null, antes = null, anda = 0, lado = 0, recorre = 0, tic = 0, zumba = 0, golpe = [0, 0, 0, 0, 0], deshecho = false, turno = 0, chispa = 0;

  /** Cuerpo de ladrillos con las mismas articulaciones: se ve mientras baja la figura, o si falla. */
  function ladrillos(grupo) {
    const mat = h => new T.MeshStandardMaterial({ color: new T.Color(h).convertSRGBToLinear(), roughness: 0.35 }), m = mat(0x6b3fa0), r = mat(0xd23f9a), o = new T.Group(), pon = (en, x, y, z, w, h, d, k = m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), k); b.position.set(x, y, z); b.castShadow = true; en.add(b); return b; }, nudo = (en, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); en.add(g); return g; };
    const cadera = nudo(o, 0, 7, 0), esp = nudo(cadera, 0, 0.4, 0), cabeza = nudo(esp, 0, 5.8, 0); pon(cadera, 0, 0, 0, 5.6, 1.2, 2.6, r); pon(esp, 0, 2.9, 0, 5.4, 5.6, 2.8); pon(esp, 0, 3.6, 1.45, 2.6, 2.6, 0.3, r); pon(cabeza, 0, 1.3, 0, 2.5, 2.5, 2.5); pon(cabeza, 0, 1.6, 1.28, 1.9, 0.4, 0.1, mat(0xffffff));
    const pierna = s => { const alto = nudo(cadera, s * G.lado, -0.4, 0), bajo = nudo(alto, 0, -3.3, 0); pon(alto, 0, -1.6, 0, 2.3, 3.4, 2.4); pon(bajo, 0, -1.6, 0, 2.3, 3.4, 2.4, r); return { alto, bajo }; }, brazo = s => { const alto = nudo(esp, s * 3.4, 5, 0), bajo = nudo(alto, 0, -2.6, 0); pon(alto, 0, -1.2, 0, 1.5, 2.8, 1.7); pon(bajo, 0, -1.3, 0, 1.4, 2.6, 1.6, r); return { alto, bajo }; };
    grupo.add(o); return { o, hu: { esp, cabeza, PI: pierna(1), PD: pierna(-1), I: brazo(1), D: brazo(-1) } };
  }
  function nace() {
    const grupo = new T.Group(); scene.add(grupo); const l = ladrillos(grupo), este = c = { grupo, cuerpo: l.o, hu: l.hu, fig: null, base: null, y0: 0, fuera: false }; enlista(este);
    void figura("centinela").then(f => {
      if (!f) return; if (este.fuera) { f.quitar(); return; } const h = n => { let r = null; f.obj.traverse(o => { if (!r && o.isBone && o.name === n) r = o; }); return r; }, par = (p, a, b) => ({ alto: h(p + a), bajo: h(p + b) });
      const hu = { esp: h("Spine1") || h("Spine"), cabeza: h("Head"), PI: par("Left", "UpLeg", "Leg"), PD: par("Right", "UpLeg", "Leg"), I: par("Left", "Arm", "ForeArm"), D: par("Right", "Arm", "ForeArm") }; f.obj.scale.multiplyScalar(G.alto / f.alto()); f.obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      f.anim("reposo", { mezcla: 0, bucle: true }); f.update(0); grupo.remove(este.cuerpo); grupo.add(f.obj); Object.assign(este, { fig: f, cuerpo: f.obj, hu, y0: f.obj.position.y }); enlista(este);
    }).catch(err => console.warn("defensa: figura", err));
  }
  const enlista = x => { x.base = [x.hu.esp, x.hu.cabeza, ...["PI", "PD", "I", "D"].flatMap(k => [x.hu[k].alto, x.hu[k].bajo])].filter(Boolean).map(b => ({ b, q: b.quaternion.clone() })); };
  /** Gira una articulación alrededor de un eje del gigante (no del hueso), sobre la pose que ya traía. */
  function gira(b, eje, ang) { if (!b || !ang) return; c.grupo.getWorldQuaternion(W); b.parent.getWorldQuaternion(P); Q.setFromAxisAngle(eje, ang); const r = W.clone().multiply(Q).multiply(W.invert()); b.quaternion.premultiply(P.clone().invert().multiply(r).multiply(P)); b.updateMatrixWorld(true); }
  /** Muslo hacia el frente y rodilla doblada, en radianes. */
  const pierna = (p, frente, dobla) => { gira(p.alto, EJE.x, -frente); gira(p.bajo, EJE.x, dobla); };
  const oreja = (o, oido) => A.set(o[0], o[1], o[2]).distanceTo(oido);

  function pose(g, dt, t) {
    for (const x of c.base) x.b.quaternion.copy(x.q); if (c.fig) { c.fig.update(dt); for (const x of c.base) x.q.copy(x.b.quaternion); }
    const mueve = antes ? Math.hypot(g.x - antes.x, g.z - antes.z) : 0; antes = { x: g.x, z: g.z }; if (g.lado !== lado) { lado = g.lado; recorre = 0; } recorre = Math.min(1, recorre + mueve / (G.vel * G.zancada)); const camina = g.estado === "anda" && mueve > dt * 0.8; anda += ((camina ? 1 : 0) - anda) * (1 - Math.exp(-dt * 6));
    const k = suave(0, 1, g.k), hu = c.hu, planta = lado ? hu.PD : hu.PI, vuela = lado ? hu.PI : hu.PD, a = 0.34 * (1 - 2 * recorre) * anda, L = G.cadera; let baja = L * (1 - Math.cos(a)) + G.baja * k, inclina = 0, ladea = (lado ? -1 : 1) * 0.05 * anda * medio(recorre), brazos = -a * 0.9, abre = 0;
    pierna(planta, a * (1 - k), 0); pierna(vuela, (-a + 0.45 * medio(recorre) * anda) * (1 - k), 0.7 * medio(recorre) * anda * (1 - k));
    if (k > 0) { pierna(hu.PI, 1.75 * k, 1.75 * k); pierna(hu.PD, -0.95 * k, 0.75 * k); inclina += 0.3 * k; abre = 0.25 * k; if (g.estado === "rodillas") inclina += Math.sin(t / 420) * 0.025; }
    if (g.estado === "pisa") { const p = 1 - g.falta / G.pisa.aviso, sube = suave(0, 0.45, p) * (1 - suave(0.86, 1, p)), pi = g.lado ? hu.PD : hu.PI; pierna(pi, 1.25 * sube, 1.05 * sube); inclina -= 0.16 * sube; ladea += (g.lado ? 1 : -1) * 0.1 * sube; abre = 0.5 * sube; }
    if (g.estado === "llega") { const p = suave(0.75, 1, 1 - g.falta / G.entra); pierna(hu.PI, 0.35 * (1 - p), 0.6 * (1 - p)); pierna(hu.PD, 0.1 * (1 - p), 0.5 * (1 - p)); abre = 1.1 * (1 - p); }
    if (g.estado === "muerto") { inclina += 0.35 * suave(0, 1.4, g.lleva) + Math.sin(t / 25) * 0.04; abre = 0.5; }
    gira(hu.esp, EJE.x, inclina); gira(hu.esp, EJE.z, ladea); gira(hu.I.alto, EJE.x, brazos); gira(hu.D.alto, EJE.x, -brazos); gira(hu.I.alto, EJE.z, abre); gira(hu.D.alto, EJE.z, -abre);
    if (g.estado === "apunta" || g.estado === "ojos") { const o = ojosAmenaza(g), x = g.mira.x - o.x, z = g.mira.z - o.z, baj = Math.atan2(o.y - g.mira.y - 1, Math.hypot(x, z)), de = Math.atan2(Math.sin(Math.atan2(x, z) - g.yaw), Math.cos(Math.atan2(x, z) - g.yaw)); gira(hu.esp, EJE.x, Math.min(0.26, baj * 0.3)); gira(hu.cabeza, EJE.x, Math.min(0.3, baj * 0.35)); gira(hu.cabeza, EJE.y, Math.max(-0.8, Math.min(0.8, de))); }
    c.cuerpo.position.y = c.y0 - baja + (camina ? medio(recorre) * 0.12 : 0);
  }
  function estalla(g, oido) {
    deshecho = true; c.grupo.visible = false; trozos.visible = true; trozo.forEach((p, i) => { const h = 1 + Math.random() * (G.alto - 7); p.p.set(g.x + (Math.random() - 0.5) * 4, g.y + h, g.z + (Math.random() - 0.5) * 4); const a = Math.random() * 6.28, f = 4 + Math.random() * 13; p.v.set(Math.cos(a) * f, 4 + Math.random() * 13, Math.sin(a) * f); p.r.set(Math.random() * 6, Math.random() * 6, 0); p.s = 0.6 + Math.random() * 1.5; p.vida = 9; });
    for (let i = 0; i < 12; i++) nube(new T.Vector3(g.x + (Math.random() - 0.5) * 6, g.y + 2 + Math.random() * 9, g.z + (Math.random() - 0.5) * 6), i % 3 ? "fuego" : "humo", { a: 2, b: 9, dura: 1.1 + Math.random(), op: 0.9 }); const c0 = new T.Vector3(g.x, g.y + 0.3, g.z); aro(c0, EJE.y, 1, 26, 0xffb020, 1); aro(c0, EJE.y, 1, 18, ROSA, 0.8, 0.12);
    const l = oreja([g.x, 6, g.z], oido); truena(700, 2.2, 1, l / 3); truena(160, 2.8, 1, l / 3); tiemble(1.6, l, 500);
  }

  return {
    /** Empieza a bajar la figura desde la cuenta, para que llegue completa. */
    prepara() { if (!c) nace(); },
    pon(am, dt, t, oido) {
      const fila = am?.[0]; for (const r of rayos) r.g.visible = false; for (const d of destello) d.m.visible = false; piso.visible = nucleo.visible = false; if (!fila) { if (c) c.grupo.visible = false; return; }
      if (!c) nace(); const g = gigante(fila), ve = presente(g) && !deshecho; c.grupo.visible = ve; golpe = golpe.map(v => Math.max(0, v - dt * 4));
      if (ve) {
        const cae = g.estado === "llega" ? 110 * (g.falta / G.entra) ** 1.4 : 0; c.grupo.position.set(g.x, g.y + cae, g.z); c.grupo.rotation.y = g.yaw; c.grupo.updateMatrixWorld(true); pose(g, dt, t); if (golpe[2]) c.grupo.position.x += Math.sin(t / 18) * 0.05 * golpe[2];
        if (cae > 1) { if ((turno += dt) > 0.04) { turno = 0; for (const s of [-1, 1]) nube(new T.Vector3(g.x + s * 1.8, g.y + cae, g.z), "fuego", { v: new T.Vector3(0, -8, 0), a: 1, b: 2.6, dura: 0.5, op: 0.9 }); } }
      }
      // Círculo rojo: dónde va a caer el golpe.
      const avisoDe = g.estado === "pisa" ? [g.mira, G.pisa.radio, 1 - g.falta / G.pisa.aviso] : g.estado === "levanta" ? [g, G.onda.radio, 1 - g.falta / G.sube] : g.estado === "llega" && g.falta > 0 ? [g, 7, 1 - g.falta / G.entra] : g.estado === "apunta" ? [g.mira, G.ojos.radio, 1 - g.falta / G.ojos.aviso] : null;
      if (avisoDe) { const [o, r, p] = avisoDe; piso.visible = true; piso.position.set(o.x, o.y + 0.09, o.z); borde.scale.setScalar(r); relleno.scale.setScalar(Math.max(0.01, r * p)); borde.material.opacity = 0.65 + 0.35 * Math.sin(t / 45); }
      if (ve && (g.estado === "apunta" || g.estado === "ojos")) {
        const o = ojosAmenaza(g), dispara = g.estado === "ojos", fija = !dispara && g.falta < G.ojos.fija, r = dispara ? 0.34 + Math.sin(t / 22) * 0.05 : fija ? 0.06 : 0.025; B.set(g.mira.x, g.mira.y + (dispara ? 0 : 0.3), g.mira.z); const cx = Math.cos(g.yaw), sx = Math.sin(g.yaw);
        for (const ra of rayos) { A.set(o.x + cx * ra.s * 0.5, o.y, o.z - sx * ra.s * 0.5); ra.g.visible = true; ra.g.position.copy(A).lerp(B, 0.5); ra.g.lookAt(B); ra.g.scale.set(r, r, A.distanceTo(B)); ra.g.children[1].material.opacity = dispara ? 0.65 : 0.4 + 0.3 * Math.sin(t / 30); const d = destello[ra.s > 0 ? 1 : 0].m; d.visible = true; d.position.copy(A); d.scale.setScalar(dispara ? 2.6 : 1 + 1.3 * (1 - g.falta / G.ojos.aviso)); }
        if (dispara && (tic += dt) > 0.05) { tic = 0; nube(B.clone(), "fuego", { v: new T.Vector3((Math.random() - 0.5) * 3, 3, (Math.random() - 0.5) * 3), a: 0.7, b: 2.4, dura: 0.45, op: 0.9, color: ROSA }); saltan(B, 2, [ROSA, 0xffffff, 0xffb020], 5, 0.6); if (Math.random() < 0.3) nube(B.clone(), "humo", { v: new T.Vector3(0, 2.5, 0), a: 0.8, b: 3, dura: 1.3, op: 0.45, color: 0x555560 }); }
        if ((zumba += dt) > 0.12) { zumba = 0; const l = oreja([B.x, B.y, B.z], oido); if (dispara) { truena(1500, 0.22, 0.3, l); nota(150 + Math.random() * 30, 0.16, 0.12 / (1 + l / 25)); if (l < 14) tiemble(0.3, l, 80); } else nota(320 + 620 * (1 - g.falta / G.ojos.aviso), 0.09, 0.09 / (1 + l / 40)); }
      }
      if (ve && g.estado === "rodillas" && g.k > 0.5) { const n = nucleoDe(g); nucleo.visible = true; nucleo.position.set(n.x + Math.sin(g.yaw) * 0.3, n.y, n.z + Math.cos(g.yaw) * 0.3); const p = 1 + Math.sin(t / 110) * 0.12 + golpe[3] * 0.25; bola.scale.setScalar(p); halo.scale.setScalar(p * 1.15); anillo.lookAt(oido); anillo.scale.setScalar(1 + (t / 500 % 1) * 0.9); anillo.material.opacity = 1 - t / 500 % 1; }
      // Las piernas lastimadas echan humo; hincado, chispea.
      if (ve && g.estado !== "llega" && g.estado !== "muerto" && (chispa += dt) > 0.14) { chispa = 0; for (const p of [0, 1]) if (g.pies[p] < 0.55 || g.k > 0.5) { const d = p ? G.lado : -G.lado, o = new T.Vector3(g.x - Math.cos(g.yaw) * d, g.y + (g.k > 0.5 ? 1.6 : 3.8), g.z + Math.sin(g.yaw) * d); if (Math.random() < 0.7) nube(o, "humo", { v: new T.Vector3(0, 2.2, 0), a: 0.5, b: 1.9, dura: 1.1, op: 0.4, color: 0x44424c }); if (g.pies[p] < 0.3 || g.k > 0.5) saltan(o, 2, [0xffe36b, 0xff9a30], 3.5, 0.45); } }
      if (ve && g.estado === "muerto") { if ((turno += dt) > 0.16) { turno = 0; const o = new T.Vector3(g.x + (Math.random() - 0.5) * 5, g.y + 1 + Math.random() * 10, g.z + (Math.random() - 0.5) * 5); nube(o, "fuego", { a: 0.9, b: 3.6, dura: 0.5, op: 1 }); saltan(o, 5, [0xffe36b, ROSA, 0x8a4fc4], 6, 0.7); const l = oreja([o.x, o.y, o.z], oido); truena(900, 0.5, 0.6, l / 2); tiemble(0.5, l, 120); } if (g.lleva > 1.4) estalla(g, oido); }
      if (trozos.visible) { let vivos = 0; trozo.forEach((p, i) => { p.vida -= dt; if (p.vida > 0) vivos++; p.v.y -= 22 * dt; p.p.addScaledVector(p.v, dt); const s = p.s * 0.35; if (p.p.y < s) { p.p.y = s; p.v.y = Math.abs(p.v.y) * 0.32; p.v.x *= 0.7; p.v.z *= 0.7; if (p.v.y < 1) p.v.y = 0; p.r.x = p.r.z = 0; } else { p.r.x += p.v.z * dt * 0.35; p.r.z -= p.v.x * dt * 0.35; } const v = p.s * Math.max(0, Math.min(1, p.vida)); trozos.setMatrixAt(i, M.compose(p.p, Q.setFromEuler(p.r), A.set(v, v, v))); }); trozos.instanceMatrix.needsUpdate = true; if (!vivos) trozos.visible = false; }
    },
    /** Dónde poner el número de daño de una parte. */
    parte(fila, p, v) { const g = gigante(fila), b = G.baja * g.k; if (p === 3) { const n = nucleoDe(g); return v.set(n.x, n.y + 1.6, n.z); } if (p < 2) { const d = p ? G.lado : -G.lado; return v.set(g.x - Math.cos(g.yaw) * d, g.y + (G.cadera - b) * 0.75, g.z + Math.sin(g.yaw) * d); } return v.set(g.x, g.y + (p === 4 ? G.alto : 11) - b, g.z); },
    suceso(ev, am, oido) {
      const a = ev.a, fila = am?.[0], l = a ? oreja(a, oido) : 0;
      if (ev.h === "dano") { golpe[ev.p] = 1; if (fila) { const o = this.parte(fila, ev.p, new T.Vector3()); o.x += (Math.random() - 0.5) * 1.6; o.y -= Math.random() * 1.5; o.z += (Math.random() - 0.5) * 1.6; saltan(o, ev.p === 3 ? 6 : 3, ev.p === 3 ? [0xffe36b, 0xffffff] : [0x8a4fc4, 0xffe36b], 4, 0.55); } return; }
      const c0 = a && new T.Vector3(a[0], a[1] + 0.2, a[2]), polvo = (n, r, b) => { for (let i = 0; i < n; i++) { const q = i / n * 6.28; nube(new T.Vector3(a[0] + Math.cos(q) * r * 0.4, a[1] + 0.5, a[2] + Math.sin(q) * r * 0.4), "humo", { v: new T.Vector3(Math.cos(q) * r, 1, Math.sin(q) * r), a: 0.9, b, dura: 1.1, op: 0.5, color: 0xb9ad9a }); } };
      if (ev.h === "llega") { truena(300, 2, 0.8, l / 4); [110, 104, 98].forEach((h, i) => setTimeout(() => nota(h, 0.5, 0.25), i * 320)); setTimeout(() => { aro(c0, EJE.y, 1, 20, ROSA, 0.9); polvo(12, 9, 4.5); saltan(c0, 20, [0x8b8f99, 0x5d6068], 9, 0.9); truena(260, 1.4, 1, l / 4); tiemble(1.6, l, 450); }, G.entra * 1000); }
      else if (ev.h === "paso") { polvo(5, 3, 1.9); truena(190, 0.5, 0.75, l / 1.5); tiemble(0.35, l, 90); }
      else if (ev.h === "pisa" || ev.h === "onda") { const r = ev.h === "onda" ? G.onda.radio : G.pisa.radio; aro(c0, EJE.y, 1, r, 0xffb020, 0.55); aro(c0, EJE.y, 0.5, r * 0.8, 0xffffff, 0.4, 0.06); polvo(12, r, 3.6); saltan(c0, 16, [0x8b8f99, 0x5d6068, 0x3c4350], 8, 0.9); truena(240, 1, 1, l / 2); nota(55, 0.5, 0.3 / (1 + l / 30)); tiemble(1.1, l, 260); }
      else if (ev.h === "ojos") { truena(2600, 0.5, 0.5, l / 2); nota(880, 0.25, 0.12 / (1 + l / 40)); }
      else if (ev.h === "cae") { polvo(12, 7, 4); aro(c0, EJE.y, 1, 10, 0xffe36b, 0.6); truena(170, 1.3, 1, l / 2); [523, 659, 784, 1047].forEach((h, i) => setTimeout(() => nota(h, 0.18, 0.14), i * 80)); tiemble(0.9, l, 240); }
      else if (ev.h === "muere") { truena(420, 1, 1, l / 3); nota(70, 1.2, 0.3); }
    },
    limpia() { if (c) { c.fuera = true; scene.remove(c.grupo); c.fig?.quitar(); c = null; } antes = null; anda = recorre = 0; lado = 0; deshecho = false; trozos.visible = piso.visible = nucleo.visible = false; for (const r of rayos) r.g.visible = false; for (const d of destello) d.m.visible = false; },
  };
}
