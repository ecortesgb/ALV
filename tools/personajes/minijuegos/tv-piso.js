// TV de Piso falso (Elías, 24 dic 2026). Sale un color, todos corren a una losa de ese color y las demás se caen.
// Las reglas están en src/personajes/minijuegos/piso.ts y el cuerpo de cada quien lo mueve cuarto.ts, como en ALVacío.
// Cámara fija desde arriba: en este juego todos necesitan ver el piso entero.
import { crearDefensa } from "./defensa-tv.js";
import { colocar, crearCuarto, duraSalto, entrar, mandar, pasoCuarto, salir } from "/src/personajes/minijuegos/cuarto.ts";
import { alCaerPiso, avanzarPiso, casillaEn, centroCasilla, COLORES_PISO, CONFIG_PISO, crearPiso, hayPisoEn, LISA, salioDePiso } from "/src/personajes/minijuegos/piso.ts";
import { climaEnPista } from "/src/personajes/minijuegos/escenarios.ts";
import { pensarPiso } from "/src/personajes/minijuegos/rivales.ts";
import { crearTV, SOLO, voltereta } from "./tv-comun.js";

const q = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const col = h => new THREE.Color(h).convertSRGBToLinear();
const FIGURA = { equis: '<path d="M5 5l14 14M19 5L5 19"/>', circulo: '<circle cx="12" cy="12" r="8"/>', triangulo: '<path d="M12 4l9 16H3z"/>', cuadro: '<path d="M4 4h16v16H4z"/>' };
const escena = EscenaMJ.crear($("lienzo"), { fov: 34 });
EscenaMJ.lugar(escena.scene, { hondo: 14 });
Object.assign(escena.clave.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 }); escena.clave.shadow.camera.updateProjectionMatrix();

const MITAD = (CONFIG_PISO.lado * CONFIG_PISO.casilla) / 2;
const enPlano = (x, z) => casillaEn(CONFIG_PISO, x, z) >= 0;
const LIBRE = { reaparecer: true, golpesKo: 3, hayPiso: enPlano, agarre: true };
const cuarto = crearCuarto({ forma: "plataforma", radio: MITAD, sinVuelo: true, agil: true, empuje: 7, heridoMs: 520, resbala: climaEnPista(EscenaMJ.clima, 0).resbala, ...LIBRE });
const defensa = crearDefensa(escena, cuarto);
const visto = new Map();
let partida = null, pid = "", ranking = null, reloj = 0, numPartida = 0, rapido = 1;

const tv = crearTV({
  juego: "piso", escena, topeEtiquetas: 96,
  alUnirse: j => {
    // Un gigante taparía media docena de losas: aquí ninguno pasa de 3 de alto (una minifigura mide 2.7).
    if (j.figura && j.figura.alto() > 3 && !j.figura.encogida) { j.figura.encogida = true; j.figura.obj.scale.multiplyScalar(3 / j.figura.alto()); j.alto = 3; }
    if (!cuarto.cuerpos.has(j.id) && !partida && j.figura) {
      entrar(cuarto, j.id, Math.min(1.1, j.figura.alto() / 2.7)).estilo = j.estilo || "salto";
      tv.pop(j, "¡Llegó!", j.color.claro); j.figura.anim("saludo");
    }
    visto.delete(j.id); boton();
  },
  alTransformar: j => {
    const c = cuarto.cuerpos.get(j.id); visto.delete(j.id);
    if (j.figura.alto() > 3 && !j.figura.encogida) { j.figura.encogida = true; j.figura.obj.scale.multiplyScalar(3 / j.figura.alto()); }
    if (c) c.estilo = j.estilo || "salto"; // aquí todos ocupan casi lo mismo
  },
  alSalir: j => { salir(cuarto, j.id); defensa.quitar(j.id); visto.delete(j.id); boton(); },
  alDesconectar: j => { if (partida) { eventos(salioDePiso(partida, j.id, reloj)); if (partida.fase !== "fin") salir(cuarto, j.id); if (j.figura) j.figura.obj.visible = false; } },
  alMensaje: (j, m) => {
    if (m.tipo === "empezar" && tv.esAnfitrion(j)) return iniciar();
    const c = cuarto.cuerpos.get(j.id); if (!c || tv.fase === "fin") return;
    if (m.tipo === "mando") mandar(cuarto, j.id, { x: m.d.x, z: m.d.z, cubre: m.d.c === 1 });
    else if (m.tipo === "boton") {
      if (defensa.boton(j.id, m.d)) return tv.difundir();
      if (m.d.b === "agarrar") mandar(cuarto, j.id, { x: 0, z: 0, agarrar: true, agarrarX: m.d.x, agarrarZ: m.d.z });
      else mandar(cuarto, j.id, { x: c.mando.x, z: c.mando.z, cubre: c.mando.cubre, saltar: m.d.b === "saltar", golpe: m.d.b === "golpe", patada: m.d.b === "patada", festejo: m.d.b === "festejo" });
    }
    else if (m.tipo === "gesto") mandar(cuarto, j.id, { x: c.mando.x, z: c.mando.z, gesto: m.d.g });
  },
});
tv.extra = () => ({
  ...defensa.extra(),
  ...(partida ? { pid, ronda: partida.ronda, vivos: [...partida.vivos], color: partida.buena === null || partida.fase === "vuelve" ? null : COLORES_PISO[partida.buena].nombre, ranking } : { puedeEmpezar: puede() }),
});

// ---------- El piso ----------
/** Losa con tacos en las esquinas en una sola pieza: grupo 0 = lados y tacos, grupo 1 = la cara con su figura. */
function geometriaLosa() {
  const w = CONFIG_PISO.casilla - 0.1, caja = new THREE.BoxGeometry(w, 0.6, w).toNonIndexed().translate(0, -0.3, 0), partes = [];
  const trozo = (g, a, b) => ["position", "normal", "uv"].map(n => { const k = g.attributes[n].itemSize; return g.attributes[n].array.slice(a * k, b * k); });
  partes.push(trozo(caja, 0, 12), trozo(caja, 18, 36)); // la cara de arriba es la tercera (12 a 18)
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const t = new THREE.CylinderGeometry(0.17, 0.17, 0.09, 12).toNonIndexed().translate(x * (w / 2 - 0.27), 0.045, z * (w / 2 - 0.27)); partes.push(trozo(t, 0, t.attributes.position.count)); }
  const lados = partes.reduce((s, p) => s + p[0].length / 3, 0); partes.push(trozo(caja, 12, 18));
  const g = new THREE.BufferGeometry();
  ["position", "normal", "uv"].forEach((n, i) => {
    const a = new Float32Array(partes.reduce((s, p) => s + p[i].length, 0)); let k = 0;
    partes.forEach(p => { a.set(p[i], k); k += p[i].length; }); g.setAttribute(n, new THREE.BufferAttribute(a, i === 2 ? 2 : 3));
  });
  g.addGroup(0, lados, 0); g.addGroup(lados, 6, 1);
  return g;
}
function cara(color, id) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#ffffff30"; g.lineWidth = 10; g.strokeRect(9, 9, 238, 238);
  if (id) { g.translate(52, 52); g.scale(152 / 24, 152 / 24); g.lineWidth = 3.4; g.lineCap = g.lineJoin = "round"; g.strokeStyle = id === "cuadro" ? "#4a3200" : "#ffffff"; const p = new Path2D({ equis: "M5 5l14 14M19 5L5 19", circulo: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0", triangulo: "M12 4l9 16H3z", cuadro: "M4 4h16v16H4z" }[id]); g.stroke(p); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
const COLOR_LISA = "#8a90ad";
const materiales = [...COLORES_PISO, { id: "", color: COLOR_LISA }].map(c => [
  EscenaMJ.conRelieve(new THREE.MeshStandardMaterial({ color: col(c.color).multiplyScalar(0.42), roughness: 0.55 }), "concreto"),
  EscenaMJ.conRelieve(new THREE.MeshStandardMaterial({ map: cara(c.color, c.id), color: 0x8f8f8f, roughness: 0.6 }), "concreto")]);
const pintura = i => materiales[i === LISA ? COLORES_PISO.length : i];
const geo = geometriaLosa();
const losas = Array.from({ length: CONFIG_PISO.lado ** 2 }, (_, i) => {
  const m = new THREE.Mesh(geo, pintura(i % 5 === 4 ? LISA : i % 5)), c = centroCasilla(CONFIG_PISO, i);
  m.position.set(c.x, 0, c.z); m.castShadow = m.receiveShadow = true; escena.scene.add(m);
  return { m, x: c.x, z: c.z, y: 0, vy: 0, cae: 0, sube: 0, voltea: 0, lejos: Math.hypot(c.x, c.z), fase: Math.random() * 6 };
});
{ // Marco: la orilla del piso se ve aunque falten losas.
  const mat = new THREE.MeshStandardMaterial({ color: col("#ffcf2e"), roughness: 0.6 }), largo = MITAD * 2 + 0.7;
  for (const [x, z, w, d] of [[0, -1, largo, 0.3], [0, 1, largo, 0.3], [-1, 0, 0.3, largo], [1, 0, 0.3, largo]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), mat); b.position.set(x * (MITAD + 0.2), -0.42, z * (MITAD + 0.2)); b.castShadow = b.receiveShadow = true; escena.scene.add(b);
  }
  // El hueco de la azotea: oscuro y hondo, para que se note a dónde caen.
  const hondo = new THREE.Mesh(new THREE.BoxGeometry(MITAD * 2 + 0.6, 26, MITAD * 2 + 0.6), new THREE.MeshBasicMaterial({ color: col("#0b0f2a"), side: THREE.BackSide }));
  hondo.position.y = -13.7; escena.scene.add(hondo);
  const muro = new THREE.Mesh(new THREE.BoxGeometry(MITAD * 2 + 0.7, 26, MITAD * 2 + 0.7), Array.from({ length: 6 }, (_, i) => new THREE.MeshStandardMaterial({ color: col("#2a3170"), roughness: 0.9, visible: i !== 2 }))); // sin tapa
  muro.position.y = -13.7; escena.scene.add(muro);
}
function pintarPiso() { losas.forEach((l, i) => { l.nueva = pintura(partida.losas[i]); l.voltea = 0.001; }); }
function derrumbar() {
  losas.forEach((l, i) => {
    if (partida.losas[i] === partida.buena) return;
    l.cae = 1; l.vy = -1 - Math.random() * 2; l.wx = (Math.random() - 0.5) * 5; l.wz = (Math.random() - 0.5) * 5;
    const c = partida.losas[i] === LISA ? COLOR_LISA : COLORES_PISO[partida.losas[i]].color;
    if (i % 2) tv.fx.romper(l.x, 0, l.z, { n: 5, colores: [c], fuerza: 0.45, tam: 0.3 });
  });
  tv.sacudir(0.55);
}
function levantarPiso() { losas.forEach(l => { if (!l.cae) return; l.cae = 0; l.sube = 1; l.m.rotation.set(0, 0, 0); l.m.material = pintura(LISA); }); }
function moverPiso(dt) {
  // Tiemblan todas las que se van a caer, cada vez más fuerte.
  const falta = partida && partida.fase === "corre" ? (partida.hasta - reloj) / (partida.hasta - partida.desde) : 1, tiembla = falta < 0.4 ? (0.4 - falta) / 0.4 : 0;
  losas.forEach((l, i) => {
    const m = l.m;
    if (l.cae) { l.vy -= 24 * dt; l.y += l.vy * dt; m.rotation.x += l.wx * dt; m.rotation.z += l.wz * dt; m.visible = l.y > -24; }
    else if (l.sube) { l.sube = Math.max(0, l.sube - dt / 0.5); m.visible = true; l.y = -7 * l.sube ** 2; }
    else l.y = 0;
    let y = l.y, giro = 0;
    if (l.voltea) {
      l.voltea = Math.min(1, l.voltea + dt / 0.38); const u = Math.max(0, Math.min(1, l.voltea * 1.7 - (l.lejos / 10) * 0.7));
      if (l.nueva && (u >= 0.5 || quieto)) { m.material = l.nueva; l.nueva = null; }
      giro = quieto ? 0 : (u < 0.5 ? u : u - 1) * Math.PI; y += Math.sin(u * Math.PI) * 0.5;
      if (l.voltea >= 1) { if (l.nueva) { m.material = l.nueva; l.nueva = null; } l.voltea = 0; giro = 0; }
    }
    if (!l.cae) m.rotation.set(giro, 0, 0);
    const t = !quieto && tiembla && partida.losas[i] !== partida.buena ? tiembla * 0.07 : 0;
    m.position.set(l.x + Math.sin(reloj / 17 + l.fase) * t, y - t * 0.6, l.z + Math.cos(reloj / 15 + l.fase * 2) * t);
  });
}

// ---------- Cámara ----------
const c = escena.camera, v = new THREE.Vector3();
/** Encuadre más cercano en el que cabe el piso entero entre el letrero de arriba y los botones de abajo. */
function encuadrar(sube, arriba, abajo, medio, alto = 2.6) {
  const s = Math.sin(sube), k = Math.cos(sube), yde = (x, y, z) => { v.set(x, y, z).project(c); return v; };
  for (let d = 12; d < 90; d *= 1.03) {
    let lo = -30, hi = 30;
    for (let i = 0; i < 22; i++) { // correr la cámara hasta que la orilla de adelante quede en «abajo»
      const z = (lo + hi) / 2; c.position.set(0, s * d, k * d + z); c.lookAt(0, 0, z); c.updateMatrixWorld(true);
      if (yde(0, 0, medio).y > abajo) hi = z; else lo = z;
    }
    if (yde(0, alto, -medio).y < arriba && Math.abs(yde(MITAD + 0.4, 0, medio).x) < 0.97) { escena.alcance = d; return; }
  }
}
const parado = () => innerHeight > innerWidth;
const conDedos = () => (SOLO || q.get("tactil") === "1") && !matchMedia("(hover:hover) and (pointer:fine)").matches;
function camara() {
  if (tv.fase === "fin") return encuadrar(0.3, parado() ? 0.7 : 0.62, parado() ? -0.3 : -0.42, 1.2, 5.4);
  const letrero = $("dice").offsetHeight || Math.min(120, innerHeight * 0.18);
  encuadrar(parado() ? 1.0 : 0.94, 1 - (2 * (letrero + (parado() ? 124 : 8))) / innerHeight, conDedos() && parado() ? -0.2 : -0.9, MITAD + 0.4);
}
addEventListener("resize", camara);

// ---------- Partida ----------
const enPie = () => [...tv.jugadores.values()].filter(j => j.figura && !j.desconectado && cuarto.cuerpos.has(j.id));
const puede = () => tv.todosListos() && tv.jugadores.size >= 2;
function boton() { if (partida) return; const b = $("empezar"); b.disabled = !puede(); b.textContent = tv.jugadores.size < 2 ? "Faltan jugadores" : puede() ? "¡Empezar!" : "Cargando personajes…"; }
function letrero(texto, chico = false) {
  const e = $("centro"); e.textContent = texto; e.classList.remove("oculto"); e.classList.toggle("chico", chico);
  clearTimeout(letrero.t); letrero.t = setTimeout(() => e.classList.add("oculto"), chico ? 3200 : 1300);
}
function iniciar() {
  if (partida || !puede()) return;
  tv.transformar(true);
  const ids = enPie().map(j => j.id), p = crearPiso(ids, reloj); if (!p) return;
  p.hasta = reloj + 1500; // un momento para acomodarse
  partida = p; ranking = null; rapido = 1; pid = `piso-${++numPartida}-${Math.random().toString(36).slice(2, 8)}`;
  Object.assign(cuarto.cfg, { reaparecer: false, golpesKo: 99, hayPiso: (x, z) => hayPisoEn(partida, x, z) });
  tv.fx.piso = (x, z) => (hayPisoEn(p, x, z) ? 0 : null);
  colocar(cuarto, ids, 3.4); visto.clear();
  ["sala", "empezar", "podio"].forEach(id => $(id).classList.add("oculto")); $("marcador").classList.remove("oculto");
  tv.fase = "juego"; camara(); letrero("¡Prepárate!"); marcador();
}
function aLobby() {
  partida = null; ranking = null; pid = "";
  Object.assign(cuarto.cfg, LIBRE); tv.fx.piso = (x, z) => (enPlano(x, z) ? 0 : null);
  losas.forEach(l => { l.sube = l.cae ? 1 : 0; l.cae = 0; });
  ["marcador", "podio", "centro", "dice"].forEach(id => $(id).classList.add("oculto"));
  ["sala", "empezar"].forEach(id => $(id).classList.remove("oculto"));
  tv.limpiarDesconectados(); tv.fase = "lobby";
  tv.jugadores.forEach(j => { if (!j.figura) return; j.figura.obj.visible = true; if (!cuarto.cuerpos.has(j.id)) entrar(cuarto, j.id, Math.min(1.1, j.figura.alto() / 2.7)).estilo = j.estilo || "salto"; });
  colocar(cuarto, [...cuarto.cuerpos.keys()], 3.4); visto.clear(); camara(); boton();
}
function marcador() { if (partida) $("marcador").innerHTML = `Ronda ${Math.max(1, partida.ronda)} · <span>${partida.vivos.size}</span> en pie${rapido > 1 ? ` · ×${rapido}` : ""}`; }
function decir(i) {
  const d = $("dice"), x = COLORES_PISO[i];
  d.classList.add("oculto"); void d.offsetWidth; // para que la entrada se repita
  d.style.setProperty("--c", x.color); d.classList.toggle("claro", x.id === "cuadro");
  $("dice-fig").innerHTML = FIGURA[x.id]; $("dice-txt").textContent = x.nombre; d.classList.remove("oculto");
}
/** Final: todos en fila sobre el piso completo, con su torre. */
function formar(orden) {
  const lista = orden.map(l => tv.jugadores.get(l.id)).filter(j => j && j.figura);
  const fila = []; lista.forEach((j, i) => (i % 2 ? fila.push(j) : fila.unshift(j)));
  const anchos = fila.map(j => Math.max(1.6, j.figura.ancho()) + 0.15), total = anchos.reduce((a, b) => a + b, 0), cabe = Math.min(1, (MITAD * 2 - 0.4) / total);
  cuarto.cfg.hayPiso = () => true; losas.forEach(l => { if (l.cae) { l.cae = 0; l.sube = 1; l.m.rotation.set(0, 0, 0); } }); tv.fx.piso = (x, z) => (enPlano(x, z) ? 0 : null);
  fila.forEach(j => { if (!cuarto.cuerpos.has(j.id)) entrar(cuarto, j.id, 1).estilo = j.estilo || "salto"; });
  colocar(cuarto, lista.map(j => j.id), 0);
  let x = -(total * cabe) / 2;
  fila.forEach((j, i) => {
    const b = cuarto.cuerpos.get(j.id); b.x = x + (anchos[i] * cabe) / 2; b.z = 0; b.rot = 0; x += anchos[i] * cabe;
    j.figura.obj.visible = true; j.figura.obj.position.set(b.x, 0, 0); j.figura.obj.rotation.y = 0; visto.set(j.id, { anim: b.anim, desde: b.animDesde });
    const gana = orden.find(l => l.id === j.id).lugar === 1, repite = () => { if (tv.fase === "fin") j.figura.anim("festejo", { luego: repite }); };
    if (gana) repite(); else j.figura.anim("derrota");
  });
}
function eventos(evs) {
  if (!evs.length) return;
  for (const ev of evs) {
    if (ev.tipo === "ronda") pintarPiso();
    else if (ev.tipo === "color") decir(ev.color);
    else if (ev.tipo === "cae") derrumbar();
    else if (ev.tipo === "vuelve") { levantarPiso(); $("dice").classList.add("oculto"); }
    else if (ev.tipo === "fuera") {
      tv.pop(tv.jugadores.get(ev.id), "¡Aaah!", "#7cc0ff");
      // Ya nada más quedan rivales del juego: cámara rápida (corre todo igual, reglas y cuerpos).
      if (![...partida.vivos].some(id => !tv.jugadores.get(id)?.bot)) rapido = 3;
    } else if (ev.tipo === "fin") {
      ranking = ev.ranking; $("dice").classList.add("oculto"); $("marcador").classList.add("oculto");
      tv.fase = "fin"; formar(ranking); camara(); tv.celebrar(ranking);
      tv.tabla(ranking);
      const g = ranking.filter(l => l.lugar === 1);
      letrero(g.length === 1 ? `¡Gana ${tv.jugadores.get(g[0].id)?.nombre || "Jugador"}!` : "¡Empate!", true);
      const b = $("empezar"); b.classList.remove("oculto"); b.disabled = false; b.textContent = "Revancha";
    }
  }
  marcador(); tv.difundir();
}
$("empezar").addEventListener("click", () => { if (tv.fase === "fin") aLobby(); else iniciar(); });

function moverRivales() {
  tv.jugadores.forEach(j => {
    if (!j.bot || !cuarto.cuerpos.has(j.id) || reloj < (j.piensaEn || 0) || tv.fase === "fin") return;
    if (partida) {
      if (!partida.vivos.has(j.id)) return;
      const d = pensarPiso(j.rival, j.id, cuarto, partida, reloj), yo = cuarto.cuerpos.get(j.id);
      const objetivo = yo && [...cuarto.cuerpos.values()].find(o => o.id !== j.id && partida.vivos.has(o.id) && !o.cayendo
        && Math.hypot(o.x - yo.x, o.z - yo.z) <= cuarto.cfg.patadaAlcance + o.radio
        && Math.abs(Math.atan2(Math.sin(Math.atan2(o.x - yo.x, o.z - yo.z) - yo.rot), Math.cos(Math.atan2(o.x - yo.x, o.z - yo.z) - yo.rot))) < cuarto.cfg.cono);
      const mando = objetivo && !yo?.de && !yo?.agarra && Math.random() < 0.16
        ? { x: 0, z: 0, patada: true }
        : d.mando;
      mandar(cuarto, j.id, mando); j.piensaEn = reloj + d.esperaMs; return;
    }
    const b = cuarto.cuerpos.get(j.id), lejos = Math.hypot(b.x, b.z) > 4, a = lejos ? Math.atan2(-b.z, -b.x) : Math.random() * Math.PI * 2, f = Math.random() < 0.5 ? 0 : 0.5;
    mandar(cuarto, j.id, { x: Math.cos(a) * f, z: Math.sin(a) * f }); j.piensaEn = reloj + 700;
  });
}

// ---------- Simulación: pasos fijos de 1/60 s con su propio reloj (igual que ALVacío) ----------
let resto = 0, antes = performance.now();
setInterval(() => {
  const ya = performance.now();
  if (tv.pausada) { antes = ya; return; }
  resto = Math.min(250, resto + (ya - antes) * (partida && tv.fase === "juego" ? rapido : 1)); antes = ya;
  while (resto >= 1000 / 60) {
    resto -= 1000 / 60; reloj += 1000 / 60;
    moverRivales();
    if (partida) eventos(avanzarPiso(partida, reloj));
    for (const ev of pasoCuarto(cuarto, 1000 / 60)) {
      if (ev.tipo === "golpe") { tv.pop(tv.jugadores.get(ev.a), "¡Pum!", "#ff8a1f"); tv.impacto(tv.jugadores.get(ev.a), 0.25, 0.6); }
      if (ev.tipo === "bloquea") { tv.pop(tv.jugadores.get(ev.a), "¡Se cubrió!", "#8cf09a"); defensa.pega(ev.a); }
      if (ev.tipo === "cae" && partida) { tv.quejarse(tv.jugadores.get(ev.id), "cae"); eventos(alCaerPiso(partida, ev.id, reloj)); }
    }
  }
}, 8);

function animar(j, cu) {
  const f = j.figura, a = visto.get(j.id);
  if (a && a.anim === cu.anim && a.desde === cu.animDesde) return;
  visto.set(j.id, { anim: cu.anim, desde: cu.animDesde });
  switch (cu.anim) {
    case "saltar": j.brinco = cu.animDesde; f.anim("saltar", { dura: duraSalto(cuarto.cfg) + 0.25, mezcla: 0.06 }); tv.polvo(j, { n: 6, tam: 0.42 }); break;
    case "caer": if (!a || a.anim !== "saltar") f.anim("caer"); break;
    case "aterrizar": tv.polvo(j, { n: 7, tam: 0.45 }); break;
    case "golpe": f.anim("golpe", { mezcla: 0.06 }); break;
    case "patada": f.anim("patada", { mezcla: 0.06 }); break;
    case "cubre": f.anim("nervios", { mezcla: 0.06 }); break;
    case "herido": case "ko": f.anim(cu.anim, { mezcla: 0.04 }); break;
    default: f.anim(cu.anim);
  }
}
escena.alCuadro(dt => {
  tv.jugadores.forEach(j => {
    const cu = cuarto.cuerpos.get(j.id); if (!j.figura || !cu) return;
    const alto = j.figura.obj.position.y;
    animar(j, cu); j.figura.update(dt);
    j.figura.obj.position.set(cu.x, tv.fase === "fin" ? alto : cu.y, cu.z); j.figura.obj.rotation.y = cu.rot; j.figura.obj.rotation.x = 0;
    if (j.estilo === "pirueta" && !cu.enPiso && !cu.cayendo && (cu.anim === "saltar" || cu.anim === "caer")) voltereta(j.figura, Math.min(1, (cuarto.t - (j.brinco ?? 0)) / (duraSalto(cuarto.cfg) * 850))); // en el final la altura la pone su torre
    if (j.aro) j.aro.visible = cu.enPiso && !cu.cayendo && tv.fase !== "fin";
    if (partida && tv.fase !== "fin") j.figura.obj.visible = cu.y > -16;
  });
  defensa.cuadro(dt, tv.jugadores, tv.fase !== "fin");
  moverPiso(dt);
  if (partida && partida.fase === "corre") $("dice-tiempo").style.transform = `scaleX(${Math.max(0, (partida.hasta - reloj) / (partida.hasta - partida.desde))})`;
});
escena.alFinal(() => {
  tv.etiquetas();
  tv.jugadores.forEach(j => { if (j.aro) j.aro.scale.setScalar(Math.min(1.05, j.aro.scale.x)); }); // el aro cabe en su losa
});

camara(); boton(); setInterval(boton, 500);
tv.fx.piso = (x, z) => (enPlano(x, z) ? 0 : null);
tv.ponerRivales();
window.__piso = { tv, escena, cuarto, losas, camara, get partida() { return partida; } };
