// Los autos en pantalla: tres vehículos de piezas, sus puertas, humo y fuego, quien maneja, la cámara, los pedales y la predicción del que conduces.
import { BOTON, boton, PASO, PLACA, PLASTICO } from "./arena-ladrillo.js";
import { redondo } from "./arena-extras.js";
import { crearPersona } from "./arena-gente.js";
import { crearRadio } from "./arena-radio.js";
import { ASIENTOS, autoCerca, autoDeVista, AUTOS, chocaAutos, enAuto, manejar, velAuto } from "/src/personajes/minijuegos/arena-autos.ts";

const T = window.THREE, PI = Math.PI;
const COLORES = ["#d3402f", "#2c6fb5", "#f0b52e", "#3f8f4b", "#7a4bb0", "#f2efe6", "#e8702a"];
const col = h => new T.Color(h).convertSRGBToLinear();
const vuelta = (a, b) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
const MAT = new T.MeshStandardMaterial({ vertexColors: true, ...PLASTICO }), VIDRIO = new T.MeshStandardMaterial({ color: col("#9fc4d8"), roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false }), LUZ = new T.MeshBasicMaterial({ vertexColors: true });

/** Junta piezas [geometría, color] en una sola malla: un auto entero cuesta un dibujo. */
function junta(l, mat = MAT) {
  const g = l.map(([q, c]) => [q.index ? q.toNonIndexed() : q, col(c)]), n = g.reduce((s, [q]) => s + q.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  let i = 0; for (const [q, c] of g) { P.set(q.attributes.position.array, i); N.set(q.attributes.normal.array, i); for (let k = 0; k < q.attributes.position.count * 3; k += 3) C.set([c.r, c.g, c.b], i + k); i += q.attributes.position.array.length; }
  const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(P, 3)); b.setAttribute("normal", new T.BufferAttribute(N, 3)); b.setAttribute("color", new T.BufferAttribute(C, 3));
  const m = new T.Mesh(b, mat); m.castShadow = mat === MAT; return m;
}
const caja = (w, h, d, x, y, z, r = 0.08) => redondo(w, h, d, r).translate(x, y, z);
/** Botones en la cara de arriba de una placa. */
function botones(l, color, w, d, x, y, z) { const nx = Math.max(1, Math.round(w / PASO)), nz = Math.max(1, Math.round(d / PASO)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) l.push([boton(8).translate(x + (i - (nx - 1) / 2) * PASO, y, z + (k - (nz - 1) / 2) * PASO), color]); }

/** Cada vehículo: carrocería, faros, vidrios, dos puertas y dónde van las llantas. */
function piezas(tipo, color) {
  const t = AUTOS[tipo], a = t.ancho / 2, l = t.largo / 2, c = [], v = [], z = [], gris = "#c9ced3", negro = "#23262b", piso = tipo === 2 ? 0.9 : tipo === 1 ? 0.55 : 0.4, r = tipo === 0 ? 0.46 : tipo === 1 ? 0.56 : 0.62;
  c.push([caja(t.ancho - 0.5, PLACA * 1.6, t.largo - 0.2, 0, piso - 0.2, 0), negro]);
  for (const s of [-1, 1]) { // defensas y faros
    c.push([caja(t.ancho - 0.2, 0.26, 0.24, 0, piso - 0.1, s * (l - 0.08)), gris]);
    v.push([caja(0.34, 0.22, 0.1, s * (a - 0.4), piso + 0.3, l - 0.02), "#fff2cf"], [caja(0.3, 0.2, 0.08, s * (a - 0.4), piso + 0.35, -l + 0.02), "#ff3b2a"]);
  }
  const rin = l - (tipo === 2 ? 1.1 : 0.85);
  for (const s of [-1, 1]) for (const e of [-1, 1]) c.push([caja(0.34, 0.2, r * 2.3, s * (a - 0.12), r * 2 - 0.02, e * rin), color]); // salpicaderas
  const asientos = ASIENTOS[tipo];
  for (const [x, y, zz] of asientos) c.push([caja(0.66, 0.22, 0.6, x, y + 0.32, zz - 0.05), negro], [caja(0.66, 0.8, 0.18, x, y + 0.45, zz - 0.45), negro]);
  const [vx, vy, vz] = asientos[0]; // volante
  c.push([new T.TorusGeometry(0.26, 0.055, 8, 20).rotateX(-0.45).translate(vx, vy + 1.25, vz + 0.55), negro], [new T.CylinderGeometry(0.04, 0.04, 0.6, 8).rotateX(1.1).translate(vx, vy + 1.05, vz + 0.75), gris]);
  const alto = t.tapa - piso; // costados
  const frente = tipo === 2 ? 0.75 : tipo === 1 ? 1.35 : 1.2;
  c.push([caja(t.ancho, alto, frente, 0, piso, l - frente / 2 - 0.1), color]); botones(c, color, t.ancho - 0.5, frente - 0.4, 0, piso + alto, l - frente / 2 - 0.1);
  if (tipo === 2) { // cabina cerrada y caja de carga
    for (const s of [-1, 1]) { c.push([caja(0.18, alto * 0.55, 1.6, s * (a - 0.09), piso, l - 1.55), color], [caja(0.16, 1.6, 0.16, s * (a - 0.08), t.tapa, l - 0.85), color], [caja(0.16, 1.6, 0.16, s * (a - 0.08), t.tapa, l - 2.4), color]); }
    c.push([caja(t.ancho, 0.22, 1.9, 0, t.tapa + 1.6, l - 1.6), color], [caja(t.ancho, 2.2, 0.2, 0, piso, l - 2.55), color]); botones(c, color, t.ancho - 0.4, 1.5, 0, t.tapa + 1.82, l - 1.6);
    c.push([caja(t.ancho, 0.3, 3.6, 0, piso, -l + 1.9), "#8b8f96"], [caja(t.ancho, 1.1, 0.2, 0, piso, -l + 0.1), "#e2e4e6"]); for (const s of [-1, 1]) { c.push([caja(0.2, 1.1, 3.6, s * (a - 0.1), piso, -l + 1.9), "#e2e4e6"]); botones(c, "#e2e4e6", PASO, 3.4, s * (a - 0.15), piso + 1.1, -l + 1.9); }
    z.push([caja(t.ancho - 0.35, 1.2, 0.06, 0, t.tapa + 0.35, l - 0.8, 0.02), "#9fc4d8"]);
  } else {
    const cola = tipo === 1 ? 1.2 : 0.9;
    c.push([caja(t.ancho, alto, cola, 0, piso, -l + cola / 2 + 0.1), color]); botones(c, color, t.ancho - 0.5, cola - 0.35, 0, piso + alto, -l + cola / 2 + 0.1);
    for (const s of [-1, 1]) c.push([caja(0.18, alto * 0.7, t.largo - frente - cola, s * (a - 0.09), piso, (cola - frente) / 2), color]);
    for (const s of [-1, 1]) c.push([caja(0.1, 0.85, 0.1, s * (a - 0.22), t.tapa, l - frente - 0.15), gris]); // marco del parabrisas
    c.push([caja(t.ancho - 0.3, 0.08, 0.1, 0, t.tapa + 0.85, l - frente - 0.15), gris]);
    z.push([caja(t.ancho - 0.5, 0.78, 0.05, 0, t.tapa + 0.05, l - frente - 0.15, 0.02), "#9fc4d8"]);
    if (tipo === 1) { for (const s of [-1, 1]) c.push([caja(0.16, 1.5, 0.16, s * (a - 0.15), t.tapa, -l + 1.25), negro]); c.push([caja(t.ancho - 0.2, 0.16, 0.16, 0, t.tapa + 1.5, -l + 1.25), negro]); v.push([caja(0.5, 0.14, 0.14, 0, t.tapa + 1.66, -l + 1.25), "#ffd86b"]); }
  }
  const puertaZ = tipo === 2 ? l - 1.6 : tipo === 1 ? 0.55 : 0.05, puertas = [-1, 1].map(s => { const p = [[caja(0.1, alto * 0.95, 1.15, s * 0.06, 0, -0.6), color], [caja(0.08, 0.07, 0.22, s * 0.14, alto * 0.7, -1), gris]]; return { s, p, x: s * a, y: piso, z: puertaZ + 0.6 }; });
  return { c, v, z, puertas, r, rin, a };
}
function llanta(r) { return junta([[new T.CylinderGeometry(r, r, 0.42, 18).rotateZ(PI / 2), "#1b1d21"], [new T.CylinderGeometry(r * 0.55, r * 0.55, 0.46, 14).rotateZ(PI / 2), "#c9ced3"], [boton(8).rotateZ(-PI / 2).translate(0.23, 0, 0), "#8b8f96"], [boton(8).rotateZ(PI / 2).translate(-0.23, 0, 0), "#8b8f96"], [new T.BoxGeometry(0.47, r * 0.95, BOTON.r * 0.7), "#8b8f96"]]); }

/** El auto completo en una sola malla, para verlo de lejos. */
const sencillo = p => junta([...p.c, ...p.v, ...p.z, ...p.puertas.flatMap(d => d.p.map(([q, c]) => [q.clone().translate(d.x, d.y, d.z), c])), ...[-1, 1].flatMap(s => [-1, 1].map(e => [new T.CylinderGeometry(p.r, p.r, 0.42, 12).rotateZ(PI / 2).translate(s * (p.a - 0.12), p.r, e * p.rin), "#1b1d21"]))]);
/** Desde aquí cerca se ve con puertas, llantas y vidrios aparte. */
const DETALLE = 38;

export function crearAutosVista({ scene, nube, saltan, truena, audio, quitarCajas }) {
  const autos = new Map(), huyen = [];
  const radio = crearRadio({ audio });
  function hacer(u) {
    const [id, tipo, color] = u, p = piezas(tipo, COLORES[color]), g = new T.Group(), cuerpo = new T.Group(); g.add(cuerpo);
    cuerpo.add(junta(p.c), junta(p.v, LUZ)); const vid = junta(p.z, VIDRIO); vid.renderOrder = 22; cuerpo.add(vid);
    const puertas = p.puertas.map(d => { const m = junta(d.p); m.position.set(d.x, d.y, d.z); m.castShadow = false; cuerpo.add(m); return { m, s: d.s, abre: 0 }; });
    const ruedas = []; for (const s of [-1, 1]) for (const e of [1, -1]) { const eje = new T.Group(), m = llanta(p.r); m.castShadow = false; eje.position.set(s * (p.a - 0.12), p.r, e * p.rin); eje.add(m); g.add(eje); ruedas.push({ eje, m, delante: e > 0 }); }
    const chofer = crearPersona(id * 3.1); chofer.pose("sentada"); chofer.children[0].castShadow = false; chofer.position.set(...ASIENTOS[tipo][0]); cuerpo.add(chofer);
    const lejano = sencillo(p); lejano.visible = false; g.add(lejano); scene.add(g);
    return { id, tipo, g, cuerpo, lejano, vid, color: COLORES[color], puertas, ruedas, chofer, x: u[3], y: u[4], z: u[5], yaw: u[6], giro: 0, humo: 0, quemado: false, radio: p.r };
  }
  const quita = o => { scene.remove(o.g); o.g.traverse(m => m.geometry?.dispose()); };
  /** Acomoda cada auto según lo que llegó. `propio`: el que se predice aquí. */
  function pon(au, propio, dt, t, ojo) {
    const vivos = new Set();
    for (const u of au || []) {
      vivos.add(u[0]); let o = autos.get(u[0]); if (!o) autos.set(u[0], o = hacer(u));
      const p = propio?.id === u[0] ? propio : null, x = p ? p.x : u[3], y = p ? p.y : u[4], z = p ? p.z : u[5], yaw = p ? p.yaw : u[6], vx = p ? p.vx : u[7], vz = p ? p.vz : u[8], v = vx * Math.sin(yaw) + vz * Math.cos(yaw), dyaw = vuelta(o.yaw, yaw);
      o.giro += ((Math.abs(v) > 1 && dt ? Math.max(-0.5, Math.min(0.5, dyaw / dt * 2.6 / Math.max(3, Math.abs(v)) * Math.sign(v))) : 0) - o.giro) * Math.min(1, dt * 8);
      Object.assign(o, { x, y, z, yaw, vx, vz, v, vida: u[9], arde: u[10], estacion: u[11], desde: u[12], civil: u[13], lugares: u.slice(14) });
      const lejos = Math.hypot(x - ojo.x, z - ojo.z); o.g.visible = lejos < 120; o.g.position.set(x, y, z); o.g.rotation.y = yaw;
      // La carrocería se ladea en la curva y cabecea al frenar.
      o.cuerpo.rotation.z += (-o.giro * Math.min(1, Math.abs(v) / 12) * 0.09 - o.cuerpo.rotation.z) * Math.min(1, dt * 6);
      for (const r of o.ruedas) { r.m.rotation.x += v * dt / o.radio; r.eje.rotation.y = r.delante ? o.giro : 0; }
      for (const d of o.puertas) { d.abre = Math.max(0, d.abre - dt); d.m.rotation.y = d.s * 1.15 * Math.min(1, d.abre * 3, (0.9 - d.abre) * 5); }
      o.chofer.visible = !!o.civil && lejos < 70; const cerca = lejos < DETALLE; o.cuerpo.visible = cerca; for (const r of o.ruedas) r.eje.visible = cerca; o.lejano.visible = !cerca; o.lejano.castShadow = lejos < 70;
      if (!o.g.visible || lejos > 80) continue;
      o.humo -= dt; if (o.vida < 0.5 && o.humo <= 0) { o.humo = o.vida < 0.25 ? 0.07 : 0.18; const q = enAuto(o, (Math.random() - 0.5) * 0.8, 1.6, AUTOS[o.tipo].largo / 2 - 0.6); nube(q, "humo", { v: { x: 0, y: 2, z: 0 }, a: 0.5, b: 2.2, dura: 1.1, op: 0.45, color: o.vida < 0.25 ? 0x33363a : 0xb8bcc2 }); if (o.vida < 0.25 || o.arde) nube(q, "fuego", { v: { x: 0, y: 1.6, z: 0 }, a: 0.4, b: 1.4, dura: 0.45, op: 0.9 }); }
    }
    for (const [id, o] of autos) if (!vivos.has(id)) { quita(o); autos.delete(id); }
    for (let i = huyen.length - 1; i >= 0; i--) { const h = huyen[i]; h.t -= dt; if (h.t <= 0) { quita(h); huyen.splice(i, 1); continue; } h.g.position.x += h.vx * dt; h.g.position.z += h.vz * dt; h.g.pose("corre", t / 1000); }
  }
  /** Puertas que se abren, quien sale corriendo y la explosión en piezas. */
  function suceso(ev, ojo) {
    const [x, y, z] = ev.a, p = { x, y, z }, lejos = Math.hypot(x - ojo.x, z - ojo.z);
    const cerca = [...autos.values()].find(o => Math.hypot(o.x - x, o.z - z) < 4);
    if ((ev.h === "sube" || ev.h === "roba" || ev.h === "baja") && cerca) { for (const d of cerca.puertas) if (ev.h !== "baja" || d.s > 0) d.abre = 0.9; truena(900, 0.09, 0.2, lejos); }
    if (ev.h === "roba" && cerca?.civil) { const g = crearPersona(cerca.id * 3.1), a = Math.atan2(x - cerca.x, z - cerca.z); g.position.set(x, y, z); g.rotation.y = a; scene.add(g); huyen.push({ g, y, t: 5, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6 }); }
    if (ev.h === "choque") { truena(500, 0.3, Math.min(0.7, ev.n / 25), lejos); saltan(p, Math.min(24, Math.round(ev.n)), "#c9ced3", ev.n / 3, 0.6); }
    if (ev.h === "explota") {
      const o = autos.get(ev.n), color = o?.color ?? "#23262b"; truena(180, 1.2, 0.9, lejos);
      for (const c of [color, "#23262b", "#c9ced3", "#ffb02e"]) saltan({ x, y: y + 1, z }, 24, c, 9, 1.2);
      for (let i = 0; i < 9; i++) nube({ x: x + (Math.random() - 0.5) * 3, y: y + 1 + Math.random() * 1.5, z: z + (Math.random() - 0.5) * 3 }, i < 5 ? "fuego" : "humo", { v: { x: 0, y: 2.5, z: 0 }, a: 1, b: 5, dura: 0.7 + i * 0.12, op: i < 5 ? 1 : 0.5, color: i < 5 ? 0xffffff : 0x2a2c30 });
    }
  }
  return { pon, suceso, radio, de: id => autos.get(id), get todos() { return autos; }, limpia() { for (const o of autos.values()) quita(o); autos.clear(); for (const h of huyen) quita(h); huyen.length = 0; radio.calla(); } };
}

/** Predicción del auto que manejas: la misma `manejar` de las reglas, corregida poco a poco. */
export function crearPiloto() {
  let auto = null, rastro = [];
  return {
    get auto() { return auto; },
    suelta() { auto = null; rastro = []; },
    /** Llegó un estado: `u` es la fila del auto y `t` su hora. */
    llega(u, t) {
      if (!auto || auto.id !== u[0]) { auto = autoDeVista(u); rastro = []; return; }
      Object.assign(auto, { vida: autoDeVista(u).vida, arde: u[10], estacion: u[11], desde: u[12] });
      const p = rastro.find(r => r.t >= t) || rastro[rastro.length - 1]; if (!p) return;
      const dx = u[3] - p.x, dz = u[5] - p.z, dg = vuelta(p.yaw, u[6]), l = Math.hypot(dx, dz), k = l > 5 ? 1 : l > 0.08 ? 0.15 : 0.02;
      auto.x += dx * k; auto.z += dz * k; auto.yaw += dg * k; if (l > 1.5) { auto.vx += (u[7] - auto.vx) * 0.4; auto.vz += (u[8] - auto.vz) * 0.4; }
      for (const r of rastro) { r.x += dx * k; r.z += dz * k; r.yaw += dg * k; }
    },
    paso(mando, dt, hora) {
      if (!auto) return;
      for (let r = Math.min(0.1, dt); r > 1e-4; r -= 1 / 60) manejar(auto, auto.arde ? 0 : mando.mz, mando.mx, mando.freno, Math.min(1 / 60, r));
      rastro.push({ t: hora, x: auto.x, z: auto.z, yaw: auto.yaw }); if (rastro.length > 90) rastro.shift();
    },
  };
}
/** Choca al que va a pie contra los autos tal como se ven aquí. */
export const chocaVistos = (c, au) => chocaAutos(c, (au || []).map(autoDeVista));
export const autoJunto = (au, y) => autoCerca((au || []).map(autoDeVista), y);
export const lugarEn = (o, i) => enAuto(o, ...ASIENTOS[o.tipo][i]);
export { velAuto };

/** Cámara detrás del auto: mira a donde apunta `yaw`, que sigue al auto. */
export function camaraAuto(camera, o, yaw, pitch, dt, rayo) {
  const v = Math.abs(o.v || 0), lejos = 9 + AUTOS[o.tipo].largo * 0.3 + v * 0.14, p = Math.max(-0.5, Math.min(0.9, 0.28 - pitch)), mira = new T.Vector3(o.x, o.y + 2.2, o.z), d = { x: -Math.sin(yaw) * Math.cos(p), y: Math.sin(p), z: -Math.cos(yaw) * Math.cos(p) };
  const l = Math.max(2.5, Math.min(lejos, rayo(mira, d, lejos + 0.5) - 0.4)), meta = new T.Vector3(mira.x + d.x * l, Math.max(0.8, mira.y + d.y * l), mira.z + d.z * l);
  if (camera.position.distanceTo(meta) > 14) camera.position.copy(meta); else camera.position.lerp(meta, 1 - Math.exp(-dt * 14));
  camera.lookAt(mira);
}

/** Pedales, botón de estación y el rótulo de la radio. Para bajar está el botón de usar de siempre. */
export function crearTablero({ alEstacion }) {
  const estilo = document.createElement("style");
  estilo.textContent = `#pedales,#rotulo{position:fixed;z-index:6;display:none}
#pedales{right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));grid-template-columns:repeat(2,auto);justify-items:end;gap:10px;align-items:end}
body.dedo.auto #pedales{display:grid}body.dedo.auto #pedales.pasajero [data-p]{display:none}#pedales.pasajero{right:auto;left:50%;bottom:8px}
#pedales button{min-width:56px;min-height:56px;border:0;border-radius:14px;font:800 italic 15px "Barlow Condensed",sans-serif;text-transform:uppercase;color:#fff;background:#3a3f47;box-shadow:inset 0 3px 0 #ffffff40,inset 0 -5px 0 #0006;touch-action:none}
#pedales [data-p=acelera]{min-width:78px;min-height:104px;background:#2f8f4b}#pedales [data-p=reversa]{min-width:68px;min-height:80px;background:#c0392b}#pedales [data-p=mano]{background:#d99a1e}
#pedales button.on{filter:brightness(1.35)}
body.dedo.conduce #tactil [data-t]:not([data-t=usa]){visibility:hidden}body.dedo.conduce #tactil [data-t=usa]{right:268px;bottom:24px}body.dedo.conduce #armas{visibility:hidden}
#rotulo{left:50%;bottom:max(96px,calc(env(safe-area-inset-bottom) + 96px));transform:translateX(-50%);padding:5px 14px;border-radius:10px;background:#11141cd9;color:#fff;font:700 15px "Barlow Condensed",sans-serif;text-align:center;white-space:nowrap;pointer-events:none}
body.auto #rotulo:not(:empty){display:block}body.dedo #rotulo{bottom:auto;top:4px;font-size:13px}`;
  document.head.append(estilo);
  const caja = document.createElement("div"); caja.id = "pedales";
  const pisa = {};
  for (const [id, texto] of [["radio", "Radio"], ["mano", "Freno"], ["reversa", "Reversa"], ["acelera", "Acelera"]]) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = texto; if (id !== "radio") b.dataset.p = id;
    const suelta = () => { delete pisa[id]; b.classList.remove("on"); };
    b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); document.body.classList.add("dedo"); if (id === "radio") return alEstacion(); pisa[id] = true; b.classList.add("on"); try { b.setPointerCapture(e.pointerId); } catch { /* el dedo ya se levantó */ } });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, suelta);
    caja.append(b);
  }
  const rotulo = document.createElement("div"); rotulo.id = "rotulo"; document.body.append(caja, rotulo);
  return {
    pisa,
    pinta(en, maneja, texto) {
      document.body.classList.toggle("auto", en); document.body.classList.toggle("conduce", en && maneja); caja.classList.toggle("pasajero", !maneja);
      if (!en) for (const k in pisa) delete pisa[k];
      if (rotulo.textContent !== texto) rotulo.textContent = texto;
    },
  };
}
