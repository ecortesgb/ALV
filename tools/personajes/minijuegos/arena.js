// ALV Arena (prototipo): pantalla, cámara, controles y red. Las reglas viven en src/personajes/minijuegos/arena.ts.
// Quien crea la partida corre las reglas; los demás mandan su mando 30 veces por segundo y reciben el estado 20 veces (12 y 10 por internet).
import { crearVocero, ponNombres } from "/src/content/arenaVocero.ts";
import { crearAltavoz } from "./arena-vocero.js";
import { crearTutorial } from "./arena-carga.js";
import { romper, duraDe, ALTO, andar, ARMAS, CAJAS, camaraDe, cofreCerca, AUTO_ABRE, crearArena, cuerpoEn, duraNoqueo, empujar, enPrimera, ESCALERAS, LISTA_ARMAS, leerEntrada, leerHola, junto, lugarDe, MAX_ARENA, MEDIO, NAVE, NOQUEO, ojosDe, paredCerca, pasoArena, PASO, PITCH_MAX, ponMuros, poseDe, puedeForma, puedePoder, QUIETO, rayoCuerpo, rayoMapa, RUEDA, rumbo, sueltaCerca, tallaBase, teletransporta, tumbar, vistaDe } from "/src/personajes/minijuegos/arena.ts";
import { salirDelMarco, enMarco } from "/src/app/marco.ts";
import { cliente } from "/src/servicios/cliente.ts";
import { fuentePrivada } from "/src/servicios/personajesPrivados.ts";
import { abrirCanal, abrirCanalNube, abrirCanalWs, conDirecto, idDeLlave, redDeUrl, salaNueva, SERVIDOR, TV, urlSala } from "/src/personajes/minijuegos/canal.ts";
import { colorJugador } from "/src/app/colorJugador.ts";
import { enOrden } from "/src/app/controlFisico.ts";
import { ajustesMando } from "/src/app/mandoAjustes.ts";
import { alCambiarEstilo } from "/src/app/estiloBotones.ts";
import { crearMundo } from "./arena-mundo.js";
import { crearGraficos } from "./arena-graficos.js";
import { conVolumen, crearHud } from "./arena-hud.js";
import { crearPanel } from "./arena-panel.js";
import { crearBotin, gasta } from "./arena-botin.js";
import { CON_CARTUCHO } from "/src/personajes/minijuegos/arena-botin.ts";
import { crearFinal } from "./arena-final.js";
import { BURLAS, crearBurlas, SEGUNDOS } from "./arena-burlas.js";
import { crearRadar } from "./arena-radar.js";
import { autoJunto, camaraAuto, chocaVistos, crearAutosVista, crearPiloto, crearTablero, lugarEn } from "./arena-autos.js";
import { escribeReglas, leerReglas, resumenArena } from "/src/content/arenaReglas.ts";
import { dibujoMapa } from "/src/content/arenaDibujos.ts";
import { MAPAS } from "/src/content/arenaMapas.ts";
import { elegirMapa, MAPA } from "/src/personajes/minijuegos/arena-mapa.ts";
import { anima, hacerArma, juntar, PIEZAS, rareza } from "./arena-armas.js";
import { crearSables, viste as visteSable } from "./arena-sable.js";
import { colorSable } from "/src/personajes/minijuegos/arena-sable.ts";
import { RAREZAS } from "/src/personajes/minijuegos/arena-botin.ts";
import { crearPoderes } from "./arena-poderes.js";
import { comoBaja, crearCaidas } from "./arena-caidas.js";
import { crearCofres } from "./arena-cofres.js";
import { crearFormas } from "./arena-formas.js";
import { crearHeroe } from "./arena-heroe.js";
import { crearTiros, fotoArma, ponEspalda, quitaEspalda } from "./arena-propio.js";
import { cableDe, CUPO, llevaMochila, propioDe } from "/src/personajes/minijuegos/arena-propio.ts";
import { esHeroe, HEROE } from "/src/personajes/minijuegos/arena-heroe.ts";
import { FORMA, formaDe } from "/src/personajes/minijuegos/arena-formas.ts";
import { BAJADA, bajadaDe, VUELO, vueloDe } from "/src/personajes/minijuegos/arena-caidas.ts";
import { APUNTA, LASER, PODER, poderDe } from "/src/personajes/minijuegos/arena-poderes.ts";
import { movimientosDeFicha, poderesDeFicha } from "/src/personajes/plano.ts";
import { CANSA_VUELO, COPIA, HIERRO, PROTA, protaDe, RAYOS_X, VISOR } from "/src/personajes/minijuegos/arena-protagonistas.ts";
import { GOLPE } from "/src/personajes/minijuegos/arena-estilos.ts";
import { selloDe } from "/src/personajes/estilos.ts";
import { crearProtas, GESTOS } from "./arena-protagonistas.js";
import { crearRompe } from "./arena-rompe.js";
import { crearPaseantes } from "./arena-gente.js";
import { crearGigantes, gigante, LLEGA, presente, puntosGigante, tocaGigante } from "./arena-defensa.js";
import { PRINCIPALES } from "/src/personajes/principales.ts";
import { delMenu, enElJuego } from "/src/personajes/minijuegos/controlJuego.ts";

const T = window.THREE, q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const FUENTE = (q.get("fuente") || `http://${location.hostname}:4193/`).replace(/\/?$/, "/"), CANAL = q.get("canal") || (import.meta.env.DEV ? "" : "nube"), PESTANAS = CANAL === "pestanas", NUBE = CANAL === "nube";
// Dentro de ALV (?alv=1) la partida ya viene armada: sin menú, empieza al juntar a los ?jugadores=. ?solo=1 contra el CPU; ?transmite=1 lleva las reglas y solo enseña.
const ALV = q.get("alv") === "1", SOLO = ALV && q.get("solo") === "1", TRANSMITE = ALV && q.get("transmite") === "1", ESPERA = Number(q.get("jugadores")) || 1, FONDO = TRANSMITE && q.get("fondo") === "1"; // ?fondo=1: partida del CPU detrás de la sección, sin letreros ni sonido
const PROTAS = q.get("protagonistas") !== "0"; // 31 personajes con reglas propias; con ?protagonistas=0, la Arena de antes
if (ALV) document.body.classList.add("alv"); if (TRANSMITE) document.body.classList.add("transmite"); if (FONDO) document.body.classList.add("fondo");
const DEDO = matchMedia("(pointer:coarse)").matches, CUANTOS = Math.max(2, Math.min(MAX_ARENA, Number(q.get("gente")) || (matchMedia("(pointer:coarse)").matches ? 8 : MAX_ARENA))); if (DEDO) document.body.classList.add("dedo");
const guardado = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const vuelta = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const v3 = p => new T.Vector3(p.x, p.y, p.z), col = h => new T.Color(h).convertSRGBToLinear();

// ================= Escena =================
elegirMapa(q.get("mapa")); // antes que nada: reglas, dibujo y mapa chico leen el elegido
const renderer = new T.WebGLRenderer({ canvas: $("lienzo"), antialias: true, powerPreference: "high-performance" });
const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, 0.08, 760);
let RES = 1; let nitidez = Math.min(devicePixelRatio || 1, DEDO ? 1.25 : 1.5);
// En pantallas muy grandes se dibuja con menos puntos: arriba de 3.2 millones ya no se nota y sí cuesta.
function medir() { renderer.setPixelRatio(Math.min(nitidez * RES, Math.sqrt(3.2e6 * Math.max(1, RES * RES) / Math.max(1, innerWidth * innerHeight)))); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / Math.max(1, innerHeight); camera.updateProjectionMatrix(); }
addEventListener("resize", medir); medir();
const mundo = crearMundo({ renderer, scene, camera, dedo: DEDO, calidad: q.get("calidad") }), luzEn = mundo.luzEn, graficos = crearGraficos({ mundo, dedo: DEDO, guardado: q.get("calidad") || FONDO ? () => null : guardado, alCambiar: r => { RES = r; medir(); }, foco: el => ponFoco(el) });

// Zona: una pared de luz; se ve por los dos lados.
const pared = new T.Mesh(new T.CylinderGeometry(1, 1, 40, 72, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 } },
  vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec2 u;uniform float t;float hex(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
    void main(){float h=u.y*40.,l=smoothstep(.1,.02,hex(vec2(u.x*170.,h*.55))),o=pow(max(0.,sin(h*.32-t*2.2+sin(u.x*44.)*.8)),6.),b=exp(-h*.9);float a=(.07+l*(.2+.55*o)+b*.6)*pow(max(0.,1.-u.y),1.2);gl_FragColor=vec4(vec3(.42,.12,1.)*(1.+l*1.3*o+b*2.2),a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}` }));
pared.position.y = 20; pared.frustumCulled = false; scene.add(pared);

// Cofres
const cajitas = crearCofres({ scene, mundo, saltan, nota, truena, nube, col, hacerArma, camara: camera });
/** Una caja de héroe o del Joker: sus dos materiales y el color, alto y fuerza de su luz. */
function hazCofre(madera, orilla, color, alto = 5, op = 0.3) { return cajitas.caja(madera.color, orilla.color, color, alto, op); }
function ponCofres(cofres) { cajitas.pon(cofres.map((c, i) => ({ ...c, tipo: c.tipo || "basico", giro: Math.atan2(-c.x, -c.z || 1) }))); }
const azulHeroe = new T.MeshStandardMaterial({ color: col(0x1f56c9), roughness: 0.28, metalness: 0.7 }), plata = new T.MeshStandardMaterial({ color: col(0xe8edf2), roughness: 0.35, metalness: 0.35 });

// Efectos: trazos, chispas y piezas que saltan. Todo de listas fijas, sin crear nada durante la pelea.
const trazos = Array.from({ length: 40 }, () => { const m = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1, 5).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.visible = false; scene.add(m); return { m, vida: 0 }; });
const lote = new T.InstancedMesh(new T.BoxGeometry(0.24, 0.16, 0.24), new T.MeshStandardMaterial({ roughness: 0.4 }), 600); lote.frustumCulled = false; lote.castShadow = true; scene.add(lote);
const piezas = Array.from({ length: 600 }, () => ({ vida: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, g: 0, esc: 1 })), mtz = new T.Matrix4(), giro = new T.Quaternion(), eul = new T.Euler(), pos = new T.Vector3(), esc = new T.Vector3();
piezas.forEach((_, i) => { lote.setMatrixAt(i, mtz.makeTranslation(0, -9, 0)); lote.setColorAt(i, col(0xffffff)); });
let sigTrazo = 0, sigPieza = 0;
// Fogonazo, humo, polvo y chispas: láminas que ven a la cámara. Marcas de bala y casquillos, también de listas fijas.
const dibujo = (l, f) => { const c = document.createElement("canvas"); c.width = c.height = l; f(c.getContext("2d"), l); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }, bola = (g, l, ...p) => { const d = g.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2); p.forEach(([k, c]) => d.addColorStop(k, c)); g.fillStyle = d; };
const T_FUEGO = dibujo(128, (g, l) => { bola(g, l, [0, "#fff"], [0.18, "#ffe9a8"], [0.42, "rgba(255,150,40,.75)"], [1, "rgba(255,80,0,0)"]); g.translate(l / 2, l / 2); g.beginPath(); for (let i = 0; i < 14; i++) { const r = i % 2 ? l * 0.13 : l * (0.3 + 0.2 * ((i * 7) % 5) / 5), a = i / 14 * 6.283; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.translate(-l / 2, -l / 2); g.fill(); });
const T_HUMO = dibujo(128, (g, l) => { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = l * 0.2 * Math.sqrt(i / 16), x = l / 2 + Math.cos(a) * r, y = l / 2 + Math.sin(a) * r, R = l * 0.26, d = g.createRadialGradient(x, y, 0, x, y, R); d.addColorStop(0, "rgba(255,255,255,.2)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(0, 0, l, l); } });
const T_HOYO = dibujo(64, (g, l) => { bola(g, l, [0, "#0b0b0d"], [0.22, "rgba(20,20,24,.95)"], [0.34, "rgba(60,56,50,.55)"], [1, "rgba(60,56,50,0)"]); g.fillRect(0, 0, l, l); });
const nubesFx = Array.from({ length: 130 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: T_HUMO, transparent: true, depthWrite: false })); m.visible = false; scene.add(m); return { m, vida: 0, dura: 1, v: new T.Vector3(), a: 1, b: 1, op: 1 }; }); let sigNube = 0, sigHoyo = 0, sigCasq = 0;
function nube(p, tipo, { v = null, a = 0.3, b = 1, dura = 0.6, op = 0.4, color = 0xffffff } = {}) { const n = nubesFx[sigNube++ % nubesFx.length], m = n.m.material, fuego = tipo !== "humo"; m.map = tipo === "fuego" ? T_FUEGO : T_HUMO; /* "brasa": luz suave, para llamas y estelas */ m.blending = fuego ? T.AdditiveBlending : T.NormalBlending; m.color.copy(col(color)).multiplyScalar(fuego ? 3 : 1); m.rotation = Math.random() * 6.28; n.m.position.copy(p); n.v.set(0, 0, 0); if (v) n.v.copy(v); Object.assign(n, { vida: dura, dura, a, b, op }); n.m.visible = true; n.m.scale.setScalar(a); m.opacity = op; }
const hoyos = Array.from({ length: 60 }, () => { const m = new T.Mesh(new T.PlaneGeometry(0.3, 0.3), new T.MeshBasicMaterial({ map: T_HOYO, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; scene.add(m); return m; });
/** Cara de la caja (o piso) donde pegó la bala; nulo si no pegó en el mapa. */
function caraDe(p) { if (p.y < 0.06) return [0, 1, 0]; for (const c of CAJAS) { const x = (p.x - c.x) / (c.w / 2), y = (p.y - c.y - c.h / 2) / (c.h / 2), z = (p.z - c.z) / (c.d / 2), e = [c.w / 2, c.h / 2, c.d / 2], d = [x, y, z].map((k, i) => (1 - Math.abs(k)) * e[i]), m = Math.min(...d.map(Math.abs)); if (m > 0.06 || d.some(k => k < -0.06)) continue; const i = d.findIndex(k => Math.abs(k) === m); return [0, 1, 2].map(k => (k === i ? Math.sign([x, y, z][k]) : 0)); } return null; }
function pega(p, recio) { const n = caraDe(p); if (!n) return; const h = hoyos[sigHoyo++ % hoyos.length], N = new T.Vector3(...n); h.position.copy(p).addScaledVector(N, 0.012); h.lookAt(p.x + n[0], p.y + n[1], p.z + n[2]); h.rotateZ(Math.random() * 6); h.scale.setScalar(recio ? 1.5 : 0.8 + Math.random() * 0.4); h.visible = true; nube(p, "humo", { v: N.clone().multiplyScalar(1.4), a: 0.18, b: recio ? 1.5 : 0.85, dura: 0.55, op: 0.5, color: 0xd9d2c4 }); if (recio || Math.random() < 0.6) nube(p, "fuego", { a: 0.34, b: 0.1, dura: 0.07, op: 0.9 }); }
// El casquillo es un ladrillo redondo de 1×1 en chiquito, con su botón.
const casqs = new T.InstancedMesh(juntar([[0, new T.CylinderGeometry(0.038, 0.038, 0.09, 8)], [0, new T.CylinderGeometry(0.022, 0.022, 0.03, 8).translate(0, 0.06, 0)]])[0].geometry, new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.9 }), 40), casq = Array.from({ length: 40 }, () => ({ vida: 0, p: new T.Vector3(0, -9, 0), v: new T.Vector3(), g: 0 })); casqs.frustumCulled = false; casqs.castShadow = true; scene.add(casqs); casq.forEach((_, i) => { casqs.setColorAt(i, col(0xe0a53a)); casqs.setMatrixAt(i, mtz.makeTranslation(0, -9, 0)); });
function casquillo(f, id) { if (!f.arma?.visible) return; const i = sigCasq++ % 40, c = casq[i], q0 = f.arma.quaternion, s = f.arma.scale.x; c.vida = 1.6; c.p.set(-0.1, 0.2, PIEZAS[id].casquillo).multiplyScalar(s).applyQuaternion(q0).add(f.arma.position); c.v.set(-2.2 - Math.random(), 2.6 + Math.random(), -0.4).applyQuaternion(q0); casqs.setColorAt(i, col(id === "escopeta" ? 0xd8302c : 0xe0a53a)); casqs.instanceColor.needsUpdate = true; }
function trazo(a, b, dura = 0.07) { const t = trazos[sigTrazo++ % trazos.length], l = a.distanceTo(b); if (l < 0.3) return; t.m.position.copy(a).lerp(b, 0.5); t.m.lookAt(b); t.m.scale.set(1, 1, l); t.m.visible = true; t.vida = t.dura = dura; }
function saltan(p, n, color, fuerza, tam) { for (let i = 0; i < n; i++) { const k = sigPieza++ % piezas.length, a = Math.random() * 6.28, f = fuerza * (0.4 + Math.random()); Object.assign(piezas[k], { vida: tam > 0.8 ? 3.5 : 0.45, x: p.x + Math.cos(a) * 0.2, y: p.y + (tam > 0.8 ? Math.random() * 2.2 : 0), z: p.z + Math.sin(a) * 0.2, vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: 1 + Math.random() * fuerza, g: Math.random() * 6, esc: tam * (0.7 + Math.random() * 0.7) }); lote.setColorAt(k, col(Array.isArray(color) ? color[i % color.length] : color)); } lote.instanceColor.needsUpdate = true; }
const rompe = crearRompe({ scene, mundo, cajas: () => CAJAS, saltan, truena: (...a) => truena(...a), quita: l => quitaRotas(l) }), paseantes = crearPaseantes(scene);
const fogon = new T.PointLight(0xffc36b, 0, 9); scene.add(fogon);
function pasoEfectos(dt) {
  for (const t of trazos) if (t.vida > 0) { t.vida -= dt; t.m.material.opacity = Math.max(0, t.vida / t.dura); if (t.vida <= 0) t.m.visible = false; }
  fogon.intensity = Math.max(0, fogon.intensity - dt * 45);
  for (const n of nubesFx) if (n.vida > 0) { n.vida -= dt; const k = Math.max(0, n.vida / n.dura); n.m.position.addScaledVector(n.v, dt); n.v.multiplyScalar(Math.exp(-dt * 3)); n.m.scale.setScalar(n.b + (n.a - n.b) * k * k); n.m.material.opacity = n.op * k; if (n.vida <= 0) n.m.visible = false; }
  casq.forEach((c, i) => { if (c.vida <= 0) return; c.vida -= dt; c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < 0.03 && c.v.y < 0) { c.p.y = 0.03; c.v.multiplyScalar(0.45); c.v.y *= -0.8; } c.g += dt * c.v.length() * 5; const s = c.vida <= 0 ? 0 : 1; casqs.setMatrixAt(i, mtz.compose(c.p, giro.setFromEuler(eul.set(c.g, c.g * 0.6, 1.2)), esc.set(s, s, s))); }); casqs.instanceMatrix.needsUpdate = true;
  piezas.forEach((p, i) => { if (p.vida <= 0) return; p.vida -= dt; p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.08 && p.vy < 0) { p.y = 0.08; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; } p.g += dt * Math.hypot(p.vx, p.vz) * 2;
    const s = p.vida <= 0 ? 0 : p.esc * Math.min(1, p.vida * 3); mtz.compose(pos.set(p.x, p.y, p.z), giro.setFromEuler(eul.set(p.g, p.g * 0.7, 0)), esc.set(s, s, s)); lote.setMatrixAt(i, mtz); });
  lote.instanceMatrix.needsUpdate = true;
}

// Sonido: ruido corto hecho aquí mismo.
let audio = null, ruido = null;
// Don ALVur por los altavoces: quien lleva la partida decide qué se dice y todos lo leen igual.
const altavoz = crearAltavoz({ audio: () => audio, foto: () => bajando.then(m => { const n = m.narrador; return n ? new URL("don-alvur-busto.webp", n.base).href : null; }).catch(() => null) }); let vocero = null;
function despertarAudio() { if (FONDO) return; try { if (!audio) conVolumen(audio = new AudioContext()); void audio.resume(); if (!ruido) { ruido = audio.createBuffer(1, audio.sampleRate * 0.5, audio.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } catch { audio = null; } }
/** En cámara lenta todo suena grave y largo. */ let lentoSon = 1;
function truena(tono, dura, vol, lejos = 0) { if (!audio || audio.state !== "running") return; tono *= lentoSon; dura /= Math.sqrt(lentoSon); const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime; s.buffer = ruido; f.type = "lowpass"; f.frequency.setValueAtTime(tono / (1 + lejos / 18), t); f.frequency.exponentialRampToValueAtTime(130, t + dura); g.gain.setValueAtTime(vol / (1 + lejos / 9), t); g.gain.exponentialRampToValueAtTime(0.001, t + dura); s.connect(f).connect(g).connect(audio.destination); s.start(); s.stop(t + dura); }
function nota(hz, dura, vol = 0.12) { if (!audio || audio.state !== "running") return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = "triangle"; o.frequency.value = hz * lentoSon; dura /= Math.sqrt(lentoSon); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dura); o.connect(g).connect(audio.destination); o.start(); o.stop(t + dura); }
const TRUENO = { pistola: [2600, 0.16, 0.3], escopeta: [1500, 0.34, 0.5], fusil: [3200, 0.1, 0.24], precision: [1900, 0.5, 0.6] };

// ================= Figuras =================
const efectos = crearPoderes({ scene, nube, saltan, col, truena, nota }), caidas = crearCaidas({ scene, nube, saltan, col, truena, nota, haz: efectos.haz, aro: efectos.aro, dibujo }), formas = crearFormas({ scene, nube, saltan, col, truena, nota, haz: efectos.haz, aro: efectos.aro }), heroe = crearHeroe({ scene, nube, saltan, col, truena, nota, haz: efectos.haz, aro: efectos.aro, hacerArma, hazCofre: () => hazCofre(azulHeroe, plata, 0x8fd0ff, 42, 0.42), posDe: id => { const f = figuras.get(id); return f?.grupo.visible ? f.grupo.position.clone().add(new T.Vector3(0, 1.5, 0)) : null; } });
const sables = crearSables({ scene, nube, saltan, truena, nota, audio: () => audio });
const protas = crearProtas({ scene, nube, saltan, col, truena, nota, haz: efectos.haz, aro: efectos.aro, hazEscudo: c => hacerArma("broquel", c), hazCaja: () => hazCofre(azulHeroe, plata, PROTA.joker.color, 42, 0.42) });
const tiros = crearTiros({ scene, nube, saltan, col, truena, nota, haz: efectos.haz, aro: efectos.aro }), BATE = { tipo: "bate", de: "mano", nombre: "Batarang", color: "#ffe2b0" };
/** El poder de un personaje, con su nombre y color; sale de su ficha. */
const deLaFicha = id => { const p = fichas?.get(id); try { return p && poderesDeFicha(p.ficha, p.base, fichas); } catch { return undefined; /* ficha vieja: usa el de respaldo */ } }, grande = id => fichas?.get(id)?.ficha.familia === "bigfig";
// Volar ya es de quien vuela: como poder se le deja el siguiente que tenga.
const poderDeQuien = de => { const id = formaDe(de) === "hulk" ? "bruce-banner" : de, l = deLaFicha(id), otros = vueloDe(id, l) ? l.filter(p => p.id !== "volar" && p.id !== "levitar") : l; return poderDe(id, otros?.length ? otros : l, grande(id)); };
/** Con qué dispara, si lleva mochila y de qué se cuelga. */
const cargaDeQuien = id => { const propio = propioDe(id, deLaFicha(id)); return { propio, mochila: llevaMochila(propio), cable: aireDeQuien(id).vuelo ? null : cableDe(id) }; };
/** Cómo baja de la nave y cómo vuela. */
const aireDeQuien = id => { const l = deLaFicha(id), ve = vueloDe(id, l), p = ve && l.find(x => x.id === "volar" || x.id === "levitar"), forma = formaDe(id); /* la Antorcha baja en llamas, pero en tierra solo vuela transformada; Banner cae ya como Hulk */ return { forma, ve, vuelo: forma === "fuego" ? null : ve, bajada: forma === "hulk" ? "directo" : bajadaDe(id, !!ve, grande(id)), color: p?.efectos?.find(e => e.tipo === "volar")?.color }; };
let fichas = null; const bajando = (NUBE && !q.get("fuente") ? Promise.resolve(cliente && fuentePrivada({ cliente, base: new URL("../../../", location.href).href })).then(f => { if (!f) throw new Error("sin fuente privada"); return f; }) : Promise.resolve(FUENTE)).then(f => FigurasMJ.indice(f)).then(m => (fichas = m));
class Muneco {
  constructor(j) {
    this.id = j.id; this.color = j.color; this.forma = j.forma; this.personaje = j.personaje; this.propio = j.propio; this.mochila = j.mochila; this.cable = j.cable; this.prota = j.prota || null; this.estilo = j.estilo || null; this.golpea = 0; this.gesto = null; this.gestoSeg = 0; this.tiro = 0; this.suyo = null; this.cuerpos = []; this.pega = 0; this.puno = 0; this.aplaude = 0; this.info = { bajada: j.bajada, vuelo: j.vueloVe, color: j.vueloColor }; this.fig = null; this.grupo = new T.Group(); scene.add(this.grupo); this.piernas = 0; this.quieto = 1; this.baja = 0; this.atras = false; this.clip = null; this.hu = {}; this.mios = []; this.completo = false; this.arma = null; this.armaId = null; this.boca = new T.Vector3(); this.alza = 0; this.ab = 2.2; this.aw = 0.4; this.patea = 0; this.desvia = 0; this.cambio = 0; this.modo = ""; this.golpe = 0; this.vy = 0; this.ladea = 0; this.paso0 = 0; this.saca = 0; this.lanza = 0; this.duele = 0; this.voltea = 0; this.peso = new T.Vector2(); this.inc = 0; this.rueda0 = 0; this.arribaDe = new T.Vector3(0, 1, 0); this.pechoDe = new T.Vector3(0, 0, 1);
    // Mientras baja la figura (o si falla) se ve un cuerpo de su color: el juego no la espera.
    this.bulto = new T.Mesh(new T.CylinderGeometry(0.5, 0.6, 2.5, 12), new T.MeshStandardMaterial({ color: new T.Color(j.color).convertSRGBToLinear(), roughness: 0.4 })); this.bulto.position.y = 1.25; this.bulto.castShadow = true; this.grupo.add(this.bulto);
    this.lista = Promise.all(j.forma === "hulk" ? [this.bajar("bruce-banner", 0), this.bajar("hulk", 1)] : j.forma === "hulkbuster" ? [this.bajar(j.personaje, 0), this.bajar("hulkbuster", 1)] : [this.bajar(j.personaje, 0)]);
  }
  /** Baja una figura. Quien se transforma en otra trae dos: 0 la normal y 1 la transformada. */
  async bajar(personaje, cual) {
    try {
      const p = (await bajando).get(personaje); if (!p) throw new Error("sin personaje " + personaje);
      const f = await FigurasMJ.crear(p.ficha, { base: p.base, idFigura: "arena-" + this.id + (cual ? "-b" : ""), poderes: this.gestos(p.ficha) });
      if (this.fuera) { f.quitar(); return; }
      f.topar(3); f.obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      
      const h = n => { let r = null; f.obj.traverse(o => { if (!r && o.isBone && o.name === n) r = o; }); return r; };
      const brazo = L => ({ alto: h(L + "Arm"), bajo: h(L + "ForeArm"), mano: h(L + "Weapon") || h(L + "Hand") });
      const m = { cadera: h("Hips"), esp: h("Spine"), esp1: h("Spine1"), esp2: h("Spine2"), cabeza: h("Head"), D: brazo("Right"), I: brazo("Left"), pie: h("LeftFoot"), PD: { alto: h("RightUpLeg"), bajo: h("RightLeg"), mano: h("RightFoot") }, PI: { alto: h("LeftUpLeg"), bajo: h("LeftLeg"), mano: h("LeftFoot") } };
      // Los huesos que aquí se acomodan. El mezclador solo reescribe un hueso si su pose cambió: hay que devolverle la suya antes de cada cuadro o el giro se suma y el torso da vueltas.
      const mios = [m.cadera, m.esp, m.esp1, m.esp2, m.cabeza, m.D.alto, m.D.bajo, m.I.alto, m.I.bajo, m.PD.alto, m.PD.bajo, m.PD.mano, m.PI.alto, m.PI.bajo, m.PI.mano].filter(Boolean).map(b => ({ b, q: b.quaternion.clone(), base: b.quaternion.clone() }));
      this.cuerpos[cual] = { fig: f, y0: f.obj.position.y, hu: m, mios, completo: mios.length === 15 && !!m.D.mano && !!m.I.mano, paso: { caminar: this.zancada(f, m.pie, "caminar"), correr: this.zancada(f, m.pie, "correr") }, kPaso: 0 }; f.anim("reposo", { mezcla: 0, bucle: true });
    } catch (err) { console.warn("arena: figura", personaje, err); }
  }
  /** Con protagonistas en la partida: bailar (el gas) y el movimiento de su definitiva. */
  gestos(ficha) { try { const l = movimientosDeFicha(ficha, fichas); return this.misGestos = [GESTOS.baila, GESTOS[this.prota], ...BURLAS].map(id => l.find(m => m.id === id)).filter(Boolean); } catch { return []; } }
  /** Un movimiento de cuerpo entero, solo si no va caminando: si no, patina. */
  actua(e, id, dt) {
    const f = this.fig; if (this.modo !== "gesto") { this.modo = "gesto"; this.cambio = 1; for (const x of this.mios) (x.de ??= new T.Quaternion()).copy(x.fin || x.base); } this.cambio = Math.max(0, this.cambio - dt / 0.2);
    for (const x of this.mios) x.b.quaternion.copy(x.q); if (this.clip !== id) { this.clip = id; void f.poder(this.misGestos.findIndex(m => m.id === id), { bucle: id === GESTOS.baila || id === this.burla }); } f.update(dt); for (const x of this.mios) x.q.copy(x.b.quaternion);
    this.grupo.rotation.y = e.yaw; f.obj.rotation.set(0, 0, 0); f.obj.position.set(0, this.y0, 0); this.arma.visible = false; this.grupo.updateMatrixWorld(true); this.hu.D.mano.getWorldPosition(this.boca);
  }
  /** A qué velocidad avanza el clip sin que patinen los pies: cuánto recorre un pie, ida y vuelta, en lo que dura. */
  zancada(f, pie, n) {
    let planta = Infinity; const seg = f.duracion(n), N = 32, z = [], muslos = ["RightUpLeg", "LeftUpLeg"].map(m => { let r = null; f.obj.traverse(o => { if (!r && o.isBone && o.name === m) r = o; }); return r; }), suma = muslos.map(() => new T.Vector4()); if (!pie || !seg) return { vel: 5, ciclo: 0.7, medio: null, planta: 0 }; f.anim(n, { mezcla: 0, bucle: true });
    for (let i = 0; i < N; i++) { f.update(seg / N); f.obj.updateMatrixWorld(true); pie.getWorldPosition(A); planta = Math.min(planta, A.y - f.obj.getWorldPosition(B).y); z.push(f.obj.worldToLocal(A).z); muslos.forEach((m, k) => { if (m) { const q = m.quaternion, s = suma[k].x * q.x + suma[k].y * q.y + suma[k].z * q.z + suma[k].w * q.w < 0 ? -1 : 1; suma[k].x += q.x * s; suma[k].y += q.y * s; suma[k].z += q.z * s; suma[k].w += q.w * s; } }); }
    // Algunos clips traen varios pasos seguidos: se cuentan las veces que el pie cruza la mitad.
    const a = Math.min(...z), b = Math.max(...z), c = (a + b) / 2, veces = Math.max(1, Math.round(z.filter((v, i) => (v > c) !== (z[(i + 1) % N] > c)).length / 2));
    return { vel: Math.max(0.8, 2 * (b - a) * veces * f.obj.scale.x / seg), ciclo: seg / veces, planta, medio: suma.map(v => new T.Quaternion(v.x, v.y, v.z, v.w).normalize()) };
  }
  /** Se pone una de sus figuras; mientras no haya bajado, sigue la que tenga. */
  viste(cual) { const c = this.cuerpos[cual]; if (!c || c.fig === this.fig) return; this.grupo.remove(this.bulto); if (this.fig) { this.grupo.remove(this.fig.obj); for (let i = 0; i < 6; i++) nube(P.copy(this.grupo.position).add(C.set((Math.random() - 0.5) * 1.4, Math.random() * 2.6, (Math.random() - 0.5) * 1.4)), "humo", { a: 0.6, b: 1.9, dura: 0.6, op: 0.5, color: 0xcfe8c4 }); } this.grupo.add(c.fig.obj); Object.assign(this, c, { clip: null, modo: "", cambio: 0 }); }
  /** Le da a un hueso una orientación del mundo. */
  orienta(b, q) { b.parent.getWorldQuaternion(Q2); b.quaternion.copy(Q2.invert().multiply(q)); b.updateMatrixWorld(true); }
  /** Gira un hueso para que lo que va de `b` a `hijo` apunte hacia `d`. */
  apunta(b, hijo, d) { b.getWorldPosition(A); hijo.getWorldPosition(B); Q.setFromUnitVectors(B.sub(A).normalize(), d); b.getWorldQuaternion(Q3); this.orienta(b, Q.multiply(Q3)); }
  /** En el auto: la cadera sobre el asiento y las piernas al frente del auto, aunque el cuerpo mire a otro lado. */
  sienta(e, talla) {
    const h = this.hu, r = e.rumboAuto ?? e.yaw, al = new T.Vector3(Math.sin(r), 0, Math.cos(r)), lado = new T.Vector3(-Math.cos(r), 0, Math.sin(r));
    this.fig.obj.position.y -= (h.cadera.getWorldPosition(A).y - e.y - 0.8) / this.grupo.scale.y; this.grupo.updateMatrixWorld(true);
    [h.PD, h.PI].forEach((p, i) => this.alcanza(p, new T.Vector3(e.x, e.y + 0.55, e.z).addScaledVector(al, 1.1 * talla).addScaledVector(lado, i ? -0.2 : 0.2), al.clone().addScaledVector(ARR, 1.2)));
  }
  /** Lleva la mano a `meta` doblando el codo hacia `codo`. */
  alcanza(br, meta, codo) {
    const hombro = br.alto.getWorldPosition(new T.Vector3()), c = br.bajo.getWorldPosition(new T.Vector3()), m = br.mano.getWorldPosition(new T.Vector3()), a = hombro.distanceTo(c), b = c.distanceTo(m);
    const u = meta.clone().sub(hombro), l = Math.max(Math.abs(a - b) + 0.02, Math.min((a + b) * 0.985, u.length())); u.normalize();
    const lado = codo.clone().addScaledVector(u, -codo.dot(u)).normalize(), cos = Math.max(-1, Math.min(1, (a * a + l * l - b * b) / (2 * a * l)));
    const dobla = hombro.clone().addScaledVector(u, a * cos).addScaledVector(lado, a * Math.sqrt(1 - cos * cos)), fin = hombro.clone().addScaledVector(u, l);
    this.apunta(br.alto, br.bajo, dobla.clone().sub(hombro).normalize()); br.bajo.getWorldPosition(c); this.apunta(br.bajo, br.mano, fin.sub(c).normalize());
  }
  poner(e, dt, fase) {
    this.acomoda(e, dt, fase); if (!e.vivo || !this.fig || !this.completo || fase === "fin") return;
    if (this.cambio > 0) { const k = this.cambio * this.cambio * (3 - 2 * this.cambio); for (const x of this.mios) if (x.de) x.b.quaternion.slerp(x.de, k); this.grupo.updateMatrixWorld(true); (this.armaId === "broquel" ? this.hu.I : this.hu.D).mano.getWorldPosition(P); if (this.arma?.visible) { this.boca.add(P).sub(this.arma.position); this.arma.position.copy(P); } }
    // Las rodillas de algunos pasos brincan casi 90° de un cuadro a otro: las piernas giran con tope.
    const piernas = [this.hu.PD, this.hu.PI].flatMap(p => [p.alto, p.bajo, p.mano]);
    for (const x of this.mios) { if (x.fin && piernas.includes(x.b)) x.b.quaternion.copy(x.fin.rotateTowards(x.b.quaternion, dt * 24)); (x.fin ??= new T.Quaternion()).copy(x.b.quaternion); }
  }
  acomoda(e, dt, fase) {
    if (!e.vivo) { if (this.vivia && this.fig && this.completo) this.desarmar(); this.vivia = false; if (this.roto) this.pasoRoto(dt); else { this.grupo.visible = false; if (this.arma) this.arma.visible = false; } return; }
    if (e.ca === 1) { this.vivia = true; this.grupo.visible = false; this.grupo.position.set(e.x, e.y, e.z); if (this.arma) this.arma.visible = false; return; }
    if (this.roto) this.armar(); this.viste(this.forma === "hulk" && (e.tf > 0 || e.ca || (e.gesto && this.personaje === "hulk")) || (this.forma === "hulkbuster" && e.tf > 0) ? 1 : 0); this.pega = Math.max(0, this.pega - dt); this.aplaude = Math.max(0, this.aplaude - dt); this.tiro = Math.max(0, this.tiro - dt); this.mega = Math.max(0, (this.mega || 0) - dt); this.golpea = Math.max(0, this.golpea - dt); const sinArma = this.golpea > 0 || this.prota === "garras" || (e.tf > 0 && !!FORMA[this.forma]?.ataque); this.vivia = true; this.grupo.visible = true; if (this.arma) this.arma.visible = true;
    // Daño: se dobla con cada golpe, el escudo truena al acabarse y con poca vida saca humo y chispas.
    this.lento = e.pt?.[1] > 0; this.duele *= Math.exp(-dt * 8); if (this.escudo > 0 && e.escudo <= 0 && fase === "juego") { saltan({ x: e.x, y: e.y + 1.5, z: e.z }, 14, [0x4bb4ff, 0xbfe6ff], 4.5, 0.7); nota(1500, 0.18, 0.1); } this.escudo = e.escudo;
    if (e.vida < 35 && fase === "juego" && !oculto(e) && (this.humea = (this.humea || 0) + dt) > 0.16) { this.humea = 0; P.set(e.x + (Math.random() - 0.5) * 0.6, e.y + 1.2 + Math.random(), e.z + (Math.random() - 0.5) * 0.6); nube(P, "humo", { v: new T.Vector3(0, 1.3, 0), a: 0.2, b: 0.8, dura: 0.8, op: 0.35, color: 0x3a3d44 }); if (Math.random() < 0.4) nube(P, "brasa", { v: new T.Vector3(0, -1, 0), a: 0.22, b: 0.05, dura: 0.25, op: 1, color: 0xffa03a }); }
    if (e.sa === 2 && this.sa !== 2) { this.mega = 0.6; this.volo = true; const l = this.grupo.position.distanceTo(camera.position), s = P.set(e.x, e.y + 0.15, e.z).clone(); efectos.aro(s, ARR, 0.4, 6, "#ff3a20", 0.45); efectos.aro(s, ARR, 0.3, 4, "#ffffff", 0.35, 0.06); truena(620, 0.7, 0.75, l); nota(150, 0.5, 0.16 / (1 + l / 9)); if (this.id === yo) { vibra(0.9, 260); tiembla = Math.max(tiembla, 0.25); } }
    else if (e.sa && (!this.sa || (e.sa === 3 && this.sa !== 3))) { this.voltea = 0.42; nota(420, 0.12, 0.08); if (this.cable) { efectos.haz(this.boca, C.set(e.x + Math.sin(e.yaw) * 11, e.y + 5, e.z + Math.cos(e.yaw) * 11), COLOR_CABLE[this.cable], 0.03, 0.22); truena(3800, 0.14, 0.2, this.grupo.position.distanceTo(camera.position)); } for (let i = 0; i < 8; i++) { const a = i * 0.785; nube(P.set(e.x + Math.cos(a) * 0.3, e.y + 0.05, e.z + Math.sin(a) * 0.3), "humo", { v: new T.Vector3(Math.cos(a) * 3, -0.6, Math.sin(a) * 3), a: 0.25, b: 0.9, dura: 0.4, op: 0.5 }); } } this.sa = e.sa; this.voltea = e.piso || e.mira || this.patea > 0.1 || e.tr ? 0 : Math.max(0, this.voltea - dt);
    if (e.ru > 0 && !this.ru) { truena(700, 0.18, 0.18, this.grupo.position.distanceTo(camera.position)); for (let i = 0; i < 4; i++) nube(P.set(e.x, e.y + 0.15, e.z), "humo", { v: new T.Vector3((Math.random() - 0.5) * 3, 0.5, (Math.random() - 0.5) * 3), a: 0.3, b: 1.2, dura: 0.5, op: 0.35, color: 0xcfc6b4 }); } this.ru = e.ru;
    this.grupo.position.set(e.x, e.y + (this.prota === "iman" && e.piso && !e.no ? 0.3 : 0), e.z); /* Magneto flota */ const talla = e.ta || 1; this.grupo.scale.setScalar(talla); this.lanza = Math.max(0, this.lanza - dt); this.gestoSeg = Math.max(0, this.gestoSeg - dt);
    if (this.burla && (!e.vivo || !e.piso || e.tr || e.no || Math.hypot(e.vx, e.vz) > 0.8 || (this.burlaSeg -= dt) <= 0)) this.burla = null; // moverse la corta
    const gesto = fase === "fin" || !this.fig || !this.completo || !this.arma ? null : this.burla ? this.burla : e.pt?.[3] > 0 ? GESTOS.baila : this.gestoSeg > 0 && e.piso && !e.tr && Math.hypot(e.vx, e.vz) < 1 ? this.gesto : null; if (gesto && this.misGestos?.some(m => m.id === gesto)) { if (this.burla) this.arma.visible = false; this.actua(e, gesto, dt); return; }
    // Alto: 0 a 1 agachado y 0 a 1 acostado. Trepando, en la escalera o cubierto, el cuerpo ve a donde manda la pared y no la mira.
    const f = this.fig, gana = fase === "fin", suelta = !gana && (e.no ? 2 : e.ay ? 1 : 0), al = this.prota === "capitan" && e.ru > 0 && e.pt?.[7] ? ALTO : suelta === 1 ? 1.9 : (e.al ?? ALTO) / talla, agacha = Math.max(0, Math.min(1, (ALTO - al) / 0.8)), echa = Math.max(0, Math.min(1, (1.9 - al) / 0.85)), sube = !gana && e.tr, cubierto = !gana && !sube && e.cu !== null && !e.mira && !e.as;
    this.desvia += (vuelta(0, sube || cubierto ? vuelta(e.yaw, e.cu) : 0) - this.desvia) * (1 - Math.exp(-dt * 14)); const frente = e.yaw + this.desvia;
    // Al caer se amortigua con las rodillas y levanta polvo.
    if (e.piso && this.vy < -5) { this.golpe = Math.min(1, -this.vy / 16); for (let i = 0; i < 5; i++) { const a = i * 1.26; nube(P.set(e.x + Math.cos(a) * 0.3, e.y + 0.12, e.z + Math.sin(a) * 0.3), "humo", { v: new T.Vector3(Math.cos(a) * 1.8, 0.3, Math.sin(a) * 1.8), a: 0.25, b: 1.1, dura: 0.5, op: 0.3, color: 0xcfc6b4 }); } } this.vy = e.piso ? 0 : dt > 0 && this.y1 !== undefined ? (e.y - this.y1) / dt : 0; this.y1 = e.y; this.golpe *= Math.exp(-dt * 9); this.amort = (this.amort || 0) + (this.golpe - (this.amort || 0)) * (1 - Math.exp(-dt * 22));
    const vel = gana || sube ? 0 : Math.hypot(e.vx, e.vz), rel = vuelta(frente, Math.atan2(e.vx, e.vz)), anda = vel > 0.6 && e.piso;
    // Las piernas van hacia donde camina (hasta 50°; de espaldas, el paso corre al revés) y el cuerpo siempre ve a donde apunta.
    if (Math.abs(rel) > 1.9) this.atras = true; else if (Math.abs(rel) < 1.7 || !anda) this.atras = false;
    const tope = vel > 4.6 ? 1.25 : 0.87, /* corriendo de lado las piernas giran más */ quiere = anda ? Math.max(-tope, Math.min(tope, this.atras ? vuelta(Math.PI, rel) : rel)) : 0; const gira = (quiere - this.piernas) * (1 - Math.exp(-dt * 9)); this.piernas += Math.max(-7 * dt, Math.min(7 * dt, gira)); this.grupo.rotation.y = frente + this.piernas;
    const avance = e.piso && !gana ? (e.vx * Math.sin(frente) + e.vz * Math.cos(frente)) : 0, empuja = dt > 0 ? (avance - (this.avance || 0)) / dt : 0; this.avance = avance; this.brio = (this.brio || 0) + (Math.max(-0.2, Math.min(0.2, empuja * 0.014)) - (this.brio || 0)) * (1 - Math.exp(-dt * 7)); this.salto = (this.salto || 0) + ((!e.piso && !e.tr && this.vy > 0 ? Math.min(1, this.vy / 7) : 0) - (this.salto || 0)) * (1 - Math.exp(-dt * 10));
    this.quieto += ((anda ? 0 : 1) - this.quieto) * (1 - Math.exp(-dt * 8)); this.ladea += ((anda ? Math.sin(rel) * Math.min(1, vel / 6) * 0.1 : 0) - this.ladea) * (1 - Math.exp(-dt * 7));
    const sprint = anda && vel > 4.6 && agacha < 0.4 && !e.mira && this.tiro <= 0 && this.patea < 0.05 && !e.recargando && !e.curando && !suelta; this.corre = (this.corre || 0) + ((sprint ? 1 : 0) - (this.corre || 0)) * (1 - Math.exp(-dt * 8));
    if (sprint && (this.paso0 += dt) > 0.2) { this.paso0 = 0; const l = this.grupo.position.distanceTo(camera.position); for (let i = 0; i < 2; i++) nube(P.set(e.x + (Math.random() - 0.5) * 0.5, e.y + 0.12, e.z + (Math.random() - 0.5) * 0.5), "humo", { v: new T.Vector3(-e.vx * 0.12, 0.5, -e.vz * 0.12), a: 0.25, b: 1.15, dura: 0.55, op: 0.3, color: 0xcfc6b4 }); if (this.prota !== "pantera") truena(380, 0.07, 0.12, l); }
    // Cuando cambia de postura (recarga, se cubre, trepa) la figura pasa de una a otra en un quinto de segundo, sin brincar.
    if (e.piso || e.tr) this.volo = false; else if (e.vo) this.volo = true;
    const calmo = !e.mira && this.patea < 0.05 && this.tiro <= 0 && this.lanza <= 0 && !e.recargando, sube8 = this.mega > 0 || (e.sa === 2 && this.vy > 0 && calmo), baja7 = this.volo && !e.piso && !e.vo && !e.ca && calmo && this.vy < 0;
    const enAire = !gana && f && this.completo && (sube8 || e.fn || baja7 || e.ca >= 2 || e.cq || (e.vo && !e.mira && this.patea < 0.05 && this.lanza <= 0 && !e.recargando)) ? (e.cq ? 6 : sube8 || e.fn ? 8 : baja7 ? 7 : e.ca === 3 ? 3 : e.vo ? (Math.hypot(vel, e.vy || 0) > 4 ? 4 : 5) : 2) : 0;
    const modo = `${e.vh ? "v" : sube || 0}${cubierto ? 1 : 0}${suelta ? suelta + 1 : e.curando ? 1 : 0}${e.recargando ? 1 : 0}${enAire || (e.ru > 0 || this.voltea > 0 ? 1 : sprint ? "c" : !e.li ? "n" : e.mira || this.tiro > 0 ? "a" : 0)}${e.arma}`; const reves = anda && this.atras; if (modo !== this.modo || reves !== this.reves) { this.reves = reves; if (this.modo) { this.cambio = 1; if (this.modo.slice(5) !== modo.slice(5)) this.saca = 1; for (const x of this.mios) (x.de ??= new T.Quaternion()).copy(x.fin || x.base); } this.modo = modo; } this.cambio = Math.max(0, this.cambio - dt / 0.2); this.saca *= Math.exp(-dt * 9);
    if (f) {
      for (const x of this.mios) x.b.quaternion.copy(x.q);
      if (gana && f.enHombro) f.final(true);
      if (gana) { const n = e.gesto || "festejo"; if (this.clip !== n) { this.clip = n; f.anim(n, { bucle: true }); } f.update(dt); }
      else {
        // El tiempo del mezclador nunca corre al revés (las transiciones no acabarían): se voltea el clip.
        const n = sube ? "reposo" : !e.piso ? "caer" : !anda ? "reposo" : agacha < 0.4 && vel > (this.clip?.startsWith("correr") ? 4.4 : 4.9) ? "correr" : "caminar", clave = n + (anda && this.atras ? "-atras" : "");
        if (this.clip !== clave) { const mismo = this.clip?.split("-")[0] === n; if (mismo) f.anim("reposo", { mezcla: 0, bucle: true }); f.anim(n, { mezcla: mismo ? 0 : 0.24, bucle: true, vel: clave.endsWith("-atras") ? -1 : 1 }); this.clip = clave; }
        // El paso no se acelera sin límite: se abre la zancada y el ciclo nunca baja de lo que se ve natural.
        const pa = anda && this.paso[n], abre = n === "correr" ? 1.5 : 1.4; f.update(dt * (this.lento ? 0.15 : 1) * (pa ? Math.max(0.5, Math.min(pa.ciclo / ((n === "correr" ? 0.46 : 0.66) * Math.sqrt(talla)), vel / (pa.vel * abre * talla))) : 1));
        this.kPaso += ((pa ? abre - 1 : 0) - this.kPaso) * (1 - Math.exp(-dt * 8)); this.medio = pa ? pa.medio : this.medio;
      }
      for (const x of this.mios) x.q.copy(x.b.quaternion);
      if (!gana && this.completo && this.medio && this.kPaso > 0.02) [this.hu.PD.alto, this.hu.PI.alto].forEach((b, i) => b.quaternion.copy(QR.copy(this.medio[i]).slerp(b.quaternion, 1 + this.kPaso)));
      // Esquivando de lado se inclina hacia donde va, estira una pierna y recoge la otra: sigue viendo a donde apunta.
      const lado = Math.sign(e.eq || 0), esq = lado ? Math.sin(Math.PI * (0.15 + 0.7 * Math.max(0, 1 - Math.abs(e.eq) / 0.35))) : 0;
      f.obj.rotation.set(echa * Math.PI / 2, 0, lado * 0.42 * esq); f.obj.position.set(lado * 0.5 * esq, this.y0 + 0.42 * echa, -1.2 * echa);
      this.grupo.updateMatrixWorld(true);
      if (esq && this.completo) { const d = DER.set(-Math.cos(frente), 0, Math.sin(frente)), ad = C2.set(Math.sin(frente), 0.2, Math.cos(frente)).clone(); [this.hu.PD, this.hu.PI].forEach((pi, i) => { const v = pi.mano.getWorldPosition(new T.Vector3()), estira = (i ? -1 : 1) === lado; v.addScaledVector(d, lado * (estira ? 0.55 : 0.05) * esq * talla).addScaledVector(ARR, (estira ? 0.1 : 0.55) * esq * talla); this.alcanza(pi, v, ad); }); }
      // Con la zancada abierta las piernas alcanzan menos: el cuerpo baja para que un pie pise. Corriendo conserva parte del brinco.
      const pisa = anda && !gana && this.completo && echa < 0.1 && this.paso[this.clip?.split("-")[0]]; if (pisa) { const alza = Math.min(this.hu.PD.mano.getWorldPosition(A).y, this.hu.PI.mano.getWorldPosition(B).y) - f.obj.getWorldPosition(C).y - pisa.planta * talla; f.obj.position.y -= Math.max(0, Math.min(0.5, alza / talla)) * this.kPaso * (this.clip.startsWith("correr") ? 1.4 : 2.5); this.grupo.updateMatrixWorld(true); }
    }
    const real = LISTA_ARMAS[e.arma], suyo = this.suyo = real === "pistola" && this.propio?.de !== "arma" ? this.propio : null, id = !suyo ? real : suyo.de === "martillo" ? (e.armas.includes(HACHA) ? "hacha" : "martillo") : suyo.tipo === "bate" ? "batarang" : "mano"; if (this.armaId !== id) { if (this.arma) scene.remove(this.arma); this.armaId = id; this.arma = hacerArma(id, this.color); if (id === "sable") visteSable(this.arma, this.personaje); scene.add(this.arma); }
    gasta(this.arma, id, e.balas); anima(this.arma, this.patea, this.baja || 0); rareza(this.arma, e.ra ? RAREZAS[e.ra].color : null); this.arma.visible = !gana && !e.curando && !sube && !suelta && !sinArma && e.li && !(e.hf > 0); this.arma.scale.setScalar(talla); this.arma.userData.manos.visible = false; this.patea = Math.max(0, this.patea - dt * 7); if (gana) return;
    const embiste = this.prota === "capitan" && e.ru > 0 && e.pt?.[7]; if (embiste) this.arma.visible = false; // corre detrás de su escudo
    if (f && this.completo && !embiste && e.ru > 0 && e.pt?.[7]) { this.arma.visible = false; if (this.prota === "erizo") this.bola(1 - (e.ru * 3) % 1, e.rd, true); else this.aire(e, 4, dt, frente); return; }
    if (f && this.completo && !embiste && (e.ru > 0 || this.voltea > 0)) { this.arma.visible = false; this.bola(e.ru > 0 ? 1 - e.ru / RUEDA.dura : 1 - this.voltea / 0.42, e.ru > 0 ? e.rd : vel > 1 ? Math.atan2(e.vx, e.vz) : e.yaw); return; }
    if (enAire) { this.arma.visible = false; this.aire(e, enAire, dt, frente); return; } this.inc = 0; this.arribaDe.set(0, 1, 0); this.pechoDe.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
    const pz = PIEZAS[id]; this.baja += ((e.recargando ? 0.75 : 0) - this.baja) * (1 - Math.exp(-dt * 12)); const dir = rumbo(e.yaw, e.pitch - this.baja + this.patea * 0.1); D.set(dir.x, dir.y, dir.z); if (cubierto) D.set(Math.sin(frente) * 0.35, 1, Math.cos(frente) * 0.35).normalize();
    const der = DER.set(-Math.cos(frente), 0, Math.sin(frente)), h = this.hu, miraY = cubierto ? frente + Math.max(-1.1, Math.min(1.1, vuelta(frente, e.yaw))) : sube ? frente : e.yaw;
    if (f && this.completo) {
      // El reposo es una guardia de pelea, de lado: parado se endereza la cadera casi toda.
      C.set(0, 0, 1).applyQuaternion(h.cadera.quaternion); h.cadera.quaternion.premultiply(Q.setFromAxisAngle(ARR, -Math.atan2(C.x, C.z) * 0.75 * this.quieto)); this.grupo.updateMatrixWorld(true);
      // Agachado: baja la cadera y las rodillas se doblan para que los pies sigan en su lugar. En la escalera, un pie por peldaño.
      const baja = (0.34 * agacha + 0.22 * this.amort) * (1 - echa), ad = C2.set(Math.sin(this.grupo.rotation.y), 0, Math.cos(this.grupo.rotation.y));
      const recoge = !sube && !e.ca ? this.salto * 0.5 : 0;
      if (e.vh) this.sienta(e, talla);
      else if (baja > 0.01 || sube === 2 || recoge > 0.02) {
        const pies = [h.PD, h.PI].map((pi, i) => { const v = pi.mano.getWorldPosition(new T.Vector3()), q = pi.mano.getWorldQuaternion(new T.Quaternion()); if (sube === 2) v.set(e.x, e.y + 0.3 + 0.2 * Math.sin(e.y * 3 + i * Math.PI), e.z).addScaledVector(ad, 0.3).addScaledVector(der, i ? -0.24 : 0.24); if (recoge) v.addScaledVector(ARR, recoge * talla * (i ? 0.6 : 1)).addScaledVector(ad, -recoge * talla * 0.3); return [pi, v, q]; });
        f.obj.position.y -= baja / this.grupo.scale.y; this.grupo.updateMatrixWorld(true); const rodilla = ad.clone().addScaledVector(ARR, 0.3); for (const [pi, v, q] of pies) { this.alcanza(pi, v, rodilla); this.orienta(pi.mano, q); }
      }
      // Pecho y cabeza a donde apunta; con arma larga el pecho va un poco de lado.
      const recto = (y, p, z = 0) => QR.setFromEuler(EU.set(-p, y, z, "YXZ")), aire = this.quieto * Math.sin(performance.now() / 620) * 0.014;
      this.fija(h.esp1, 0.75); this.fija(h.esp2, 0.75); const inclina = sube ? 0.1 : cubierto ? -0.05 : e.pitch * 0.3 - (0.03 + (this.atras ? -0.14 : 0.36) * this.corre) - 0.42 * agacha - this.brio;
      this.orienta(h.esp, recto(cubierto || sube ? frente : e.yaw - (pz.apoyo ? 0.28 : 0.1), inclina + aire - this.amort * 0.2 + this.patea * 0.05 + this.duele * 0.4 + (-1.15 - inclina) * echa, this.ladea * (1 - echa))); this.orienta(h.cabeza, recto(miraY, sube ? 0.3 : Math.max(-0.6, Math.min(0.6, e.pitch * 0.75))));
      if (suelta) { // noqueado se arrastra con los brazos; quien levanta trae las manos sobre su compañero
        const t = performance.now(), paso = suelta === 2 ? (vel > 0.3 ? t / 190 : 0) : t / 130;
        [h.D, h.I].forEach((br, i) => { this.fija(br.alto, 1); this.fija(br.bajo, 1); const s = Math.sin(paso + i * Math.PI), lado = C.copy(der).multiplyScalar(i ? -1 : 1).clone(); br.alto.getWorldPosition(P); this.alcanza(br, P.clone().addScaledVector(ad, suelta === 2 ? 0.75 + 0.3 * s : 0.75).addScaledVector(ARR, suelta === 2 ? -0.2 : -0.7 + 0.12 * s).addScaledVector(lado, suelta === 2 ? 0.25 : -0.12), lado.addScaledVector(ARR, 0.2)); });
        return;
      }
      if (e.vh && !e.vh[1]) { // las dos manos en el volante
        this.arma.visible = false; [h.D, h.I].forEach((br, i) => { this.fija(br.alto, 1); this.fija(br.bajo, 1); this.alcanza(br, new T.Vector3(e.x, e.y + 1.42, e.z).addScaledVector(ad, 0.55).addScaledVector(der, i ? -0.24 : 0.24), C.copy(der).multiplyScalar(i ? -1 : 1).addScaledVector(ARR, -0.6).clone()); });
        return;
      }
      if (sube) { // manos a la orilla o a los peldaños
        [h.D, h.I].forEach((br, i) => { this.fija(br.alto, 1); this.fija(br.bajo, 1); const l = 1.05, s = sube === 2 ? 0.45 + 0.28 * Math.sin(e.y * 3 + (i ? 0 : Math.PI)) : 0.8; br.alto.getWorldPosition(P); this.alcanza(br, P.clone().addScaledVector(ARR, l * s).addScaledVector(ad, l * 0.62), C.copy(der).multiplyScalar(i ? -1 : 1).addScaledVector(ARR, -0.6).clone()); });
        return;
      }
      if (sinArma) { // transformado: puñetazos, el aplauso o la mano que lanza fuego; si no, los brazos siguen su paso
        const brazo = (i, lado, alto, ad2, codo = 0.6) => { const br = i ? h.I : h.D; this.fija(br.alto, 1); this.fija(br.bajo, 1); const s = br.alto.getWorldPosition(new T.Vector3()), l = C.copy(der).multiplyScalar(i ? -1 : 1).clone(); this.alcanza(br, s.addScaledVector(l, lado * talla).addScaledVector(ARR, alto * talla).addScaledVector(D, ad2 * talla), l.multiplyScalar(codo).addScaledVector(ARR, -0.5)); };
        if (this.golpea > 0) { // su estilo: derechazo, los dos puños al piso o la mano al frente sin tocar
          const k = 1 - this.golpea / 0.5, sale = k < 0.3 ? -k / 0.3 * 0.6 : k < 0.5 ? -0.6 + (k - 0.3) * 10 : 1.4 - (k - 0.5) * 1.4;
          if (this.estilo === "coloso") { const y = k < 0.35 ? 1.5 * k / 0.35 : Math.max(-0.9, 1.5 - (k - 0.35) * 15); brazo(0, 0, y, 0.55, 0.3); brazo(1, 0, y, 0.55, 0.3); }
          else if (this.estilo === "mente") { const s = Math.min(1, k * 4) * (k > 0.8 ? (1 - k) * 5 : 1); brazo(0, -0.05, 0.15 * s, 0.25 + 1.05 * s, 0.3); brazo(1, 0.35, -0.6, 0.1); }
          else if (this.estilo === "aracnido") { const y = k < 0.35 ? k / 0.35 : Math.max(-0.2, 1 - (k - 0.35) * 5); brazo(0, 0, 0.1 + 0.2 * y, 0.3 + y, 0.3); brazo(1, 0.15, 0, 0.35 + 0.75 * y, 0.3); } // lanza y jala con las dos
          else if (this.estilo === "arcano") { const s = Math.min(1, k * 4), a = k * 9; brazo(0, 0.25 * Math.cos(a), 0.2 + 0.3 * Math.sin(a), 0.4 + 0.7 * s, 0.4); brazo(1, 0.25 * Math.cos(a), 0.2 - 0.3 * Math.sin(a), 0.4 + 0.7 * s, 0.4); }
          else if (this.estilo === "velocista") { const s = Math.sin(k * 25); brazo(0, -0.1, 0.1, 0.6 + 0.7 * s, 0.4); brazo(1, -0.1, 0.1, 0.6 - 0.7 * s, 0.4); }
          else if (this.estilo === "descarga") { const s = k < 0.3 ? -k : Math.min(1, (k - 0.3) * 8); brazo(0, 0.3 + 0.9 * s, 0.1 + 0.3 * s, 0.35, 0.8); brazo(1, 0.3 + 0.9 * s, 0.1 + 0.3 * s, 0.35, 0.8); }
          else if (this.estilo === "fiera") { const y = k < 0.3 ? k / 0.3 : Math.max(-0.7, 1 - (k - 0.3) * 8); brazo(0, 0.2 + 0.4 * y, 0.9 * y, 0.7, 0.5); brazo(1, 0.2 + 0.4 * y, 0.9 * y, 0.7, 0.5); }
          else if (this.estilo === "arsenal") { const y = k < 0.25 ? 1.3 : 1.3 - Math.sin((k - 0.25) * 4.2) * 0.6; brazo(0, -0.1, 0.15 + (1.3 - y) * 0.6, y, 0.3); brazo(1, 0.3, -0.5, 0.3); }
          else if (this.estilo === "tactico") { const y = k < 0.3 ? -0.8 : Math.min(1, -0.8 + (k - 0.3) * 10); brazo(0, -0.05, y, 0.7, 0.4); brazo(1, -0.15, 0.1, 0.45, 0.6); } // gancho de abajo hacia arriba
          else if (this.estilo === "caos") { const x = k < 0.3 ? 1 : Math.max(-0.8, 1 - (k - 0.3) * 7); brazo(0, x, 0.1, 0.8, 0.4); brazo(1, -x, 0.1, 0.8, 0.4); } // las dos manos de lado a lado
          else { brazo(this.puno, 0.05 - 0.25 * Math.max(0, sale), 0.3 - 0.2 * Math.max(0, sale), sale); brazo(1 - this.puno, 0.2, -0.55, 0.45); }
        } else if (this.aplaude > 0) { const k = Math.min(1, (0.5 - this.aplaude) / 0.2), a = 0.9 - 1.25 * k * k; brazo(0, a, 0.1, 0.35 + 0.75 * k); brazo(1, a, 0.1, 0.35 + 0.75 * k); }
        else if (this.pega > 0) { const k = 1 - this.pega / 0.42, va = k < 0.25 ? -k * 2.4 : k < 0.5 ? -0.6 + (k - 0.25) * 8 : 1.4 - (k - 0.5) * 1.6; brazo(this.puno, 0.05 - 0.25 * Math.max(0, va), 0.25 - 0.2 * Math.max(0, va), va); brazo(1 - this.puno, 0.2, -0.55, 0.45); }
        else if (this.forma === "fuego") { if (this.lanza > 0) brazo(this.puno, 0, 0.05, 1.3); }
        (this.puno ? h.I : h.D).mano.getWorldPosition(this.boca); return;
      }
      if (!e.li) { h.D.mano.getWorldPosition(this.boca); return; } // todavía sin arma: brazos libres
      if (esHeroe(id) && !PIEZAS[id].tira) { this.conHeroe(e, id, der, ad, talla, dt); return; }
      // Sin arma, los brazos siguen su paso hasta que apunta o dispara: palma al frente, dedos a la sien o pecho por delante.
      if (suyo && !(e.mira || this.tiro > 0) && !e.recargando) { this.bocaPropia(suyo, h, talla); return; }
      if (suyo && suyo.de !== "mano") {
        this.bocaPropia(suyo, h, talla); const brazo = suyo.de === "ojos" ? [h.D] : [h.D, h.I]; brazo.forEach((br, i) => { this.fija(br.alto, 1); this.fija(br.bajo, 1); const l = C.copy(der).multiplyScalar(i ? -1 : 1).clone(), m = suyo.de === "ojos" ? h.cabeza.getWorldPosition(new T.Vector3()).addScaledVector(l, 0.5 * talla).addScaledVector(ARR, 0.36 * talla).addScaledVector(ad, 0.1 * talla) : br.alto.getWorldPosition(new T.Vector3()).addScaledVector(l, 0.45 * talla).addScaledVector(ARR, -0.75 * talla).addScaledVector(ad, -0.45 * talla); this.alcanza(br, m, l.addScaledVector(ARR, -0.2)); }); return;
      }
      // Corriendo baja el arma: la larga cruzada al pecho, la corta en la mano que va con el paso.
      if (sprint) {
        if (pz.apoyo) { const s = Math.sin(performance.now() / 95) * 0.12; D.copy(der).multiplyScalar(-0.8).addScaledVector(ARR, 0.5).addScaledVector(ad, 0.4).normalize(); this.fija(h.D.alto, 1); this.fija(h.D.bajo, 1); h.D.alto.getWorldPosition(P).addScaledVector(ad, 0.5 * talla).addScaledVector(ARR, (-0.72 + s) * talla).addScaledVector(der, -0.05 * talla); this.alcanza(h.D, P, C.copy(der).multiplyScalar(0.8).addScaledVector(ARR, -0.8).clone()); h.D.mano.getWorldPosition(P); }
        else { D.copy(ad).multiplyScalar(0.7).addScaledVector(ARR, -0.7).normalize(); h.D.mano.getWorldPosition(P); }
        this.arma.position.copy(P); this.arma.lookAt(C.copy(P).add(D)); this.boca.copy(P).addScaledVector(D, pz.boca * talla); if (pz.apoyo) { this.fija(h.I.alto, 1); this.fija(h.I.bajo, 1); this.alcanza(h.I, P.addScaledVector(D, pz.apoyo * talla).clone(), C.copy(der).multiplyScalar(-0.8).addScaledVector(ARR, -1).clone()); } return;
      }
      // El brazo derecho siempre sale de la misma postura: así no tiembla con el paso.
      this.fija(h.D.alto, 1); this.fija(h.D.bajo, 1); h.D.alto.getWorldPosition(P);
      const largo = h.D.alto.getWorldPosition(A).distanceTo(h.D.bajo.getWorldPosition(B)) + h.D.bajo.getWorldPosition(A).distanceTo(h.D.mano.getWorldPosition(B));
      P.addScaledVector(D, largo * (pz.apoyo ? 0.62 : 0.93) - this.patea * 0.12).addScaledVector(ARR, pz.apoyo ? -0.14 : 0.02).addScaledVector(der, pz.apoyo ? -0.12 : -0.05);
      if (this.saca > 0.04) P.lerp(h.D.alto.getWorldPosition(A).addScaledVector(ARR, 0.75 * talla).addScaledVector(ad, -0.45 * talla), Math.min(1, this.saca * 1.3)); // la toma de la espalda
      if (!e.curando) this.alcanza(h.D, P, C.copy(der).multiplyScalar(0.7).addScaledVector(ARR, -1).clone());
      h.D.mano.getWorldPosition(P);
    } else P.set(e.x, e.y + 1.6, e.z).addScaledVector(der, 0.6).addScaledVector(D, 0.5);
    this.arma.position.copy(P); this.arma.lookAt(C.copy(P).add(D)); this.boca.copy(P).addScaledVector(D, pz.boca * talla).addScaledVector(ARR, 0.15 * talla);
    // Al usar su poder (o colgado del gancho) extiende la otra mano hacia donde apunta.
    if ((this.lanza > 0 || e.ga) && f && this.completo) { this.fija(h.I.alto, 1); this.fija(h.I.bajo, 1); h.I.alto.getWorldPosition(A); const m = A.clone().addScaledVector(D, 1.4 * talla); if (e.ga) m.addScaledVector(ARR, 0.5); this.alcanza(h.I, m, C.copy(der).multiplyScalar(-1).addScaledVector(ARR, -0.4).clone()); return; }
    if (pz.apoyo && f && this.completo && !cubierto && !e.recargando && !e.curando) { this.fija(h.I.alto, 1); this.fija(h.I.bajo, 1); this.alcanza(h.I, P.addScaledVector(D, pz.apoyo * talla).addScaledVector(ARR, -0.06).clone(), C.copy(der).multiplyScalar(-0.8).addScaledVector(ARR, -1).clone()); }
  }
  /** De dónde sale su disparo cuando no trae arma. */
  bocaPropia(p, h, talla) { if (p.de === "ojos") h.cabeza.getWorldPosition(this.boca).addScaledVector(ARR, 0.34 * talla).addScaledVector(D, 0.4 * talla); else if (p.de === "pecho") (h.esp2 || h.esp).getWorldPosition(this.boca).addScaledVector(D, 0.45 * talla); else h.D.mano.getWorldPosition(this.boca).addScaledVector(D, 0.2 * talla); }
  /** Mjolnir y Rompetormentas suben y bajan con el brazo derecho; el escudo va en el izquierdo y se pone al frente al apuntar. Los ángulos van de arriba (0) hacia enfrente. */
  conHeroe(e, id, der, ad, talla, dt) {
    const h = this.hu, va = (a, b, v) => a + (b - a) * (1 - Math.exp(-dt * v)), m = this.arma, hacia = a => new T.Vector3().copy(ARR).multiplyScalar(Math.cos(a)).addScaledVector(ad, Math.sin(a));
    if (id === "sable") return this.conSable(e, der, ad, talla, dt);
    if (id === "broquel") {
      this.alza = va(this.alza, e.mira ? 1 : 0, 15); const k = this.alza, tira = this.lanza > 0; this.fija(h.I.alto, 1); this.fija(h.I.bajo, 1); h.I.alto.getWorldPosition(P); P.addScaledVector(D, (tira ? 1.3 : 0.4 + 0.45 * k) * talla).addScaledVector(der, (tira ? 0 : 0.35 * k - 0.12) * talla).addScaledVector(ARR, (tira ? 0 : -0.7 + 0.45 * k) * talla);
      this.alcanza(h.I, P, C.copy(der).multiplyScalar(-0.9).addScaledVector(ARR, -0.7).clone()); h.I.mano.getWorldPosition(P); const n = C.copy(der).multiplyScalar(-(1 - k)).addScaledVector(D, 0.25 + 0.75 * k).normalize().clone(); // bajado ve hacia afuera
      m.position.copy(P).addScaledVector(n, 0.1 * talla); m.lookAt(C.copy(m.position).add(n)); this.boca.copy(m.position); return;
    }
    let a = id === "hacha" ? 2.35 : 2.25, w = id === "hacha" ? 0.75 : 0.45; const alzada = e.pr > 0;
    if (this.pega > 0) { const k = 1 - this.pega / 0.42, s = k < 0.25 ? k * 1.2 : k < 0.55 ? 0.3 + (k - 0.25) * 2.34 : 1; a = this.ab = -0.7 + 2.75 * s; w = this.aw = -1.1 + 3.2 * s; }
    else { if (this.suyo) { if (e.mira || this.tiro > 0) { a = 1.45 - e.pitch; w = 1.5 - e.pitch; } } else if (alzada) { a = 0.08; w = 0; } else if (this.lanza > 0) { a = 1.5; w = 1.4; } else if (e.mira) { a = id === "hacha" ? 0.35 : -0.45; w = id === "hacha" ? -0.2 : -1; } this.ab = va(this.ab, a, 14); this.aw = va(this.aw, w, 14); }
    this.fija(h.D.alto, 1); this.fija(h.D.bajo, 1); h.D.alto.getWorldPosition(P); const largo = 1.12 * talla, y = hacia(this.aw); P.addScaledVector(hacia(this.ab), largo).addScaledVector(der, 0.12 * talla);
    this.alcanza(h.D, P, C.copy(der).multiplyScalar(0.8).addScaledVector(ARR, -0.5).clone()); h.D.mano.getWorldPosition(P); const z = hacia(this.aw + Math.PI / 2); m.position.copy(P); m.quaternion.setFromRotationMatrix(mtz.makeBasis(C.crossVectors(y, z), y, z)); this.boca.copy(P).addScaledVector(y, 0.8 * talla);
    if (id === "hacha" && (alzada || this.pega > 0)) { this.fija(h.I.alto, 1); this.fija(h.I.bajo, 1); this.alcanza(h.I, P.addScaledVector(y, -0.3 * talla).clone(), C.copy(der).multiplyScalar(-0.8).addScaledVector(ARR, -0.4).clone()); }
    if (alzada) { if ((this.chispa = (this.chispa || 0) + dt) > 0.05) { this.chispa = 0; nube(this.boca, "brasa", { a: 1.5, b: 0.4, dura: 0.2, op: 0.9, color: HEROE.hacha.color }); efectos.haz(this.boca, C.copy(this.boca).add(C2.set((Math.random() - 0.5) * 1.6, 0.4 + Math.random(), (Math.random() - 0.5) * 1.6)), HEROE.hacha.color, 0.03, 0.08); } }
    else if (Math.random() < dt * 2.2) efectos.haz(C2.copy(this.boca).add(C.set((Math.random() - 0.5) * 0.7, 0.3, (Math.random() - 0.5) * 0.7)), this.boca, HEROE[id].color, 0.018, 0.08);
  }
  /** El sable se toma a dos manos: en guardia, cruzado para bloquear y en los tres cortes del combo (derecha, izquierda y de arriba). */
  conSable(e, der, ad, talla, dt) {
    const h = this.hu, m = this.arma, y = new T.Vector3(), mano = new T.Vector3(), cortando = this.pega > 0 && !e.mira;
    this.fija(h.D.alto, 1); this.fija(h.D.bajo, 1); h.D.alto.getWorldPosition(mano); mano.addScaledVector(der, -0.3 * talla);
    let adelante = 0.75, lado = 0, alto = -0.45;
    if (cortando) {
      const k = Math.min(1, (1 - this.pega / 0.42) * 1.6), s = k * k * (3 - 2 * k);
      if (this.tajo === 2) { const a = -0.7 + 2.9 * s; y.copy(ARR).multiplyScalar(Math.cos(a)).addScaledVector(ad, Math.sin(a)); alto = 0.25 - 0.9 * s; }
      else { const a = (this.tajo ? -1 : 1) * (1.9 - 3.8 * s); y.copy(ad).multiplyScalar(Math.cos(a)).addScaledVector(der, Math.sin(a)).addScaledVector(ARR, 0.12); lado = Math.sin(a) * 0.45; alto = -0.35; }
    } else if (e.mira) { y.copy(ARR).multiplyScalar(0.62).addScaledVector(der, -0.8).addScaledVector(ad, 0.08); lado = 0.3; adelante = 0.85; alto = -0.25; }
    else y.copy(ARR).multiplyScalar(0.75).addScaledVector(ad, 0.55).addScaledVector(der, 0.25);
    y.normalize(); this.sy ||= y.clone(); if (cortando) this.sy.copy(y); else this.sy.lerp(y, 1 - Math.exp(-dt * 16)).normalize();
    mano.addScaledVector(ad, adelante * talla).addScaledVector(der, lado * talla).addScaledVector(ARR, alto * talla);
    this.alcanza(h.D, mano, C.copy(der).multiplyScalar(0.8).addScaledVector(ARR, -0.6).clone()); h.D.mano.getWorldPosition(P);
    m.position.copy(P); m.quaternion.setFromUnitVectors(ARR, this.sy); this.boca.copy(P).addScaledVector(this.sy, 1.2 * talla);
    this.fija(h.I.alto, 1); this.fija(h.I.bajo, 1); this.alcanza(h.I, P.addScaledVector(this.sy, -0.2 * talla).clone(), C.copy(der).multiplyScalar(-0.8).addScaledVector(ARR, -0.6).clone());
  }
  /** Una pieza que cuelga de varias partes (el torso, de la cadera y la espalda) se estiraría al separarlas: se pega entera a la que más la mueve. */
  pegar(partes) {
    const de = b => { while (b && !partes.has(b)) b = b.parent; return b; }, cambios = [];
    this.fig.obj.traverse(m => {
      if (!m.isSkinnedMesh) return; const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, ejes = ["getX", "getY", "getZ", "getW"], hu = m.skeleton.bones, parte = hu.map(de), suya = new Array(n), cuenta = new Map();
      for (let i = 0; i < n; i++) { let k = 0; for (let e = 1; e < 4; e++) if (sw[ejes[e]](i) > sw[ejes[k]](i)) k = e; const h = si[ejes[k]](i); suya[i] = parte[h]; cuenta.set(h, (cuenta.get(h) || 0) + 1); }
      const ve = g.index ? i => g.index.getX(i) : i => i, l = g.index ? g.index.count : n; let junta = false; for (let i = 0; i < l && !junta; i += 3) { const a = suya[ve(i)]; junta = a !== suya[ve(i + 1)] || a !== suya[ve(i + 2)]; }
      // También si un mismo punto se reparte entre dos partes.
      for (let i = 0; i < n && !junta; i++) for (const e of ejes) if (sw[e](i) > 0 && parte[si[e](i)] !== suya[i]) { junta = true; break; }
      if (!junta) return; const total = new Map(); cuenta.forEach((c, h) => total.set(parte[h], (total.get(parte[h]) || 0) + c)); const mayor = [...total].sort((a, b) => b[1] - a[1])[0][0], hueso = [...cuenta].filter(([h]) => parte[h] === mayor).sort((a, b) => b[1] - a[1])[0][0];
      const nueva = new T.BufferGeometry(), ix = new Uint16Array(n * 4), pe = new Float32Array(n * 4); nueva.setIndex(g.index); for (const k in g.attributes) nueva.setAttribute(k, g.attributes[k]); nueva.morphAttributes = g.morphAttributes; nueva.morphTargetsRelative = g.morphTargetsRelative; g.groups.forEach(x => nueva.addGroup(x.start, x.count, x.materialIndex)); for (let i = 0; i < n; i++) { ix[i * 4] = hueso; pe[i * 4] = 1; }
      nueva.setAttribute("skinIndex", new T.BufferAttribute(ix, 4)); nueva.setAttribute("skinWeight", new T.BufferAttribute(pe, 4)); cambios.push([m, g]); m.geometry = nueva;
    });
    return cambios;
  }
  /** Se desarma: cada parte de la figura (y su arma) sale volando por su lado. Se mueven los huesos; la malla los sigue. */
  desarmar() {
    this.grupo.visible = true; this.grupo.updateMatrixWorld(true); const h = this.hu, dir = this.empuje || new T.Vector3(), mano = l => { let r = null; this.fig.obj.traverse(o => { if (!r && o.isBone && o.name === l + "Hand") r = o; }); return r; };
    if (this.arma) this.arma.userData.manos.visible = false; if (esHeroe(this.armaId || "")) { scene.remove(this.arma); this.arma = this.armaId = null; } // esa queda en el piso, para quien la tome
    // En este orden: primero el hueso de arriba, porque mover uno arrastra a los que cuelgan de él.
    this.roto = { t: 0, l: [h.cadera, h.PD.alto, h.PI.alto, h.esp, h.D.alto, h.I.alto, mano("Right"), mano("Left"), h.cabeza, this.arma].filter(Boolean).map(b => {
      const x = { b, base: [b.position.clone(), b.quaternion.clone(), b.scale.clone()], p: new T.Vector3(), q: new T.Quaternion(), s: new T.Vector3(), w: new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), g: 5 + Math.random() * 9 }; b.updateWorldMatrix(true, false); b.matrixWorld.decompose(x.p, x.q, x.s);
      const a = Math.random() * 6.28, f = 1.2 + Math.random() * 2.2; x.v = new T.Vector3(Math.cos(a) * f, 3 + Math.random() * 3.5 + (b === h.cabeza ? 2 : 0), Math.sin(a) * f).addScaledVector(dir, 2.6); return x; }) };
    this.roto.geos = this.pegar(new Set(this.roto.l.map(x => x.b)));
  }
  pasoRoto(dt) {
    const o = this.roto; o.t += dt; const k = Math.max(0.001, Math.min(1, (4.2 - o.t) / 0.6)); this.grupo.visible = o.t < 4.2; if (this.arma) this.arma.visible = o.t < 4.2; if (o.t >= 4.2) return;
    for (const x of o.l) {
      x.v.y -= 20 * dt; const suelo = x.p.y - rayoMapa(x.p, { x: 0, y: -1, z: 0 }, 30) + 0.24; x.p.addScaledVector(x.v, dt); x.p.x = Math.max(-MEDIO, Math.min(MEDIO, x.p.x)); x.p.z = Math.max(-MEDIO, Math.min(MEDIO, x.p.z));
      if (x.p.y < suelo && x.v.y < 0) { x.p.y = suelo; x.v.multiplyScalar(0.55); x.v.y *= -0.7; x.g *= 0.5; if (x.v.lengthSq() < 0.5) { x.v.set(0, 0, 0); x.g = 0; } }
      if (x.g) x.q.premultiply(Q.setFromAxisAngle(x.w, x.g * dt));
      mtz.compose(x.p, x.q, esc.copy(x.s).multiplyScalar(k)); if (x.b.parent) mtz.premultiply(MI.copy(x.b.parent.matrixWorld).invert()); mtz.decompose(x.b.position, x.b.quaternion, x.b.scale); x.b.updateMatrixWorld(true);
    }
  }
  armar() { for (const [m, g] of this.roto.geos) { m.geometry.dispose(); m.geometry = g; } for (const x of this.roto.l) { x.b.position.copy(x.base[0]); x.b.quaternion.copy(x.base[1]); x.b.scale.copy(x.base[2]); } this.roto = null; }
  /** Voltereta: hecho bola, da una vuelta completa hacia donde va. `k` de 0 a 1. */
  bola(k, haciaY, cerrada = false) {
    const f = this.fig, h = this.hu; this.grupo.rotation.y = haciaY; f.obj.rotation.x = 0; f.obj.position.set(0, this.y0, 0); this.grupo.updateMatrixWorld(true); const t = this.grupo.scale.y, ad = new T.Vector3(Math.sin(haciaY), 0, Math.cos(haciaY)), lado = new T.Vector3(-ad.z, 0, ad.x), dobla = cerrada ? 1 : Math.min(1, Math.min(k, 1 - k) * 6);
    this.orienta(h.esp, QR.setFromEuler(EU.set(1.05 * dobla, haciaY, 0, "YXZ"))); this.orienta(h.cabeza, QR.setFromEuler(EU.set(1.35 * dobla, haciaY, 0, "YXZ")));
    for (const pi of [h.PD, h.PI]) { const v = pi.mano.getWorldPosition(new T.Vector3()); this.alcanza(pi, v.addScaledVector(ARR, 0.45 * t * dobla).addScaledVector(ad, 0.4 * t * dobla), ad.clone().addScaledVector(ARR, 0.6)); }
    [h.D, h.I].forEach((br, i) => { this.fija(br.alto, 1); this.fija(br.bajo, 1); const m = br.alto.getWorldPosition(new T.Vector3()).addScaledVector(ad, 0.75 * t).addScaledVector(ARR, -0.75 * t); this.alcanza(br, m, lado.clone().multiplyScalar(i ? -1 : 1).addScaledVector(ARR, -0.4)); });
    const g = k * k * (3 - 2 * k) * Math.PI * 2, eje = 1.05, sube = 0.3 * Math.sin(k * Math.PI); f.obj.rotation.x = g; f.obj.position.set(0, eje - 0.25 * dobla + sube + (this.y0 - eje) * Math.cos(g), (this.y0 - eje) * Math.sin(g)); this.grupo.updateMatrixWorld(true);
  }
  /** Postura en el aire. `como`: 2 cayendo, 3 frenando, 4 volando rápido, 5 flotando, 6 colgado, 7 cayendo después de volar, 8 subiendo con el rayo. */
  aire(e, como, dt, frente) {
    const f = this.fig, h = this.hu, info = this.info || {}, sube8 = como === 8, k = sube8 ? "rayos" : como === 7 ? "caida" : info.bajada; if (sube8) como = 3; else if (como === 7) como = 2; else if (como === 2 && k === "vuelo") como = 4; // quien vuela baja volando, de cabeza
    const vu = info.vuelo, talla = this.grupo.scale.y, t = performance.now(), hv = Math.hypot(e.vx, e.vz), vy = e.vy ?? this.vy, s = Math.sin(t / 210);
    const recto = k === "directo" || k === "escudo", rumboV = hv > 2 && (como === 4 || como === 6) ? Math.atan2(e.vx, e.vz) : frente; this.cy2 = (this.cy2 ?? rumboV) + vuelta(this.cy2 ?? rumboV, rumboV) * (1 - Math.exp(-dt * 9)); const Y = this.cy2;
    const meta = como === 4 ? Math.max(0.35, Math.min(2.5, Math.PI / 2 - Math.atan2(vy, hv) * 0.9)) : como === 5 ? 0.06 + s * 0.03 : como === 6 ? Math.max(-1, Math.min(1.1, Math.atan2((e.cq[0] - e.x) * Math.sin(Y) + (e.cq[2] - e.z) * Math.cos(Y), Math.max(0.5, e.cq[1] - e.y - 2)) * 0.8)) : como === 3 ? (sube8 ? 0.2 : k === "capa" ? 1.2 : k === "rayos" ? 1.3 : k === "vuelo" ? 0.55 : 0.06 + s * 0.05) : recto ? 0.12 : k === "caida" ? 0.95 + s * 0.05 : 1.35 + s * 0.05;
    this.inc += (meta - this.inc) * (1 - Math.exp(-dt * 7)); const giraV = como === 4 ? Math.max(-0.7, Math.min(0.7, -vuelta(Y, e.yaw) * 1.4)) : 0; this.rueda0 += (giraV - this.rueda0) * (1 - Math.exp(-dt * 6));
    const a = this.inc, eje = 1.35; this.grupo.rotation.y = Y; f.obj.rotation.set(a, 0, 0); f.obj.position.set(0, eje + (this.y0 - eje) * Math.cos(a), (this.y0 - eje) * Math.sin(a));
    for (const x of this.mios) x.b.quaternion.copy(x.base); C.set(0, 0, 1).applyQuaternion(h.cadera.quaternion); h.cadera.quaternion.premultiply(Q.setFromAxisAngle(ARR, -Math.atan2(C.x, C.z))); this.grupo.updateMatrixWorld(true);
    const up = this.arribaDe.set(Math.sin(Y) * Math.sin(a), Math.cos(a), Math.cos(Y) * Math.sin(a)), pe = this.pechoDe.set(Math.sin(Y) * Math.cos(a), -Math.sin(a), Math.cos(Y) * Math.cos(a)), der = new T.Vector3(-Math.cos(Y), 0, Math.sin(Y));
    this.orienta(h.esp, QR.setFromEuler(EU.set(a, Y, this.rueda0 * 0.5, "YXZ"))); this.orienta(h.cabeza, QR.setFromEuler(EU.set(k === "rayos" && como === 3 ? a + (sube8 ? 0.95 : 0.25) : como === 4 ? a - Math.min(0.95, a) : a > 1 ? a - 0.75 : Math.max(-0.4, Math.min(0.5, -e.pitch * 0.6)), Y, 0, "YXZ")));
    /** Brazo hacia una mezcla de lado, arriba y pecho. */
    const brazo = (i, l, u, p, largo = 1.02) => { const br = i ? h.I : h.D, m = br.alto.getWorldPosition(new T.Vector3()).addScaledVector(C.set(0, 0, 0).addScaledVector(der, i ? -l : l).addScaledVector(up, u).addScaledVector(pe, p).normalize(), largo * talla); this.alcanza(br, m, der.clone().multiplyScalar(i ? -1 : 1).addScaledVector(pe, -0.5)); };
    const pierna = (i, sube, atras, abre) => { const pi = i ? h.PI : h.PD, m = pi.mano.getWorldPosition(new T.Vector3()).addScaledVector(up, sube * talla).addScaledVector(pe, -atras * talla).addScaledVector(der, (i ? -abre : abre) * talla); this.alcanza(pi, m, pe.clone().addScaledVector(up, 0.3)); };
    if (como === 6) { brazo(0, 0.05, 1, 0.12, 1.08); brazo(1, 0.75, -0.35 + s * 0.05, 0.2); pierna(0, 0.42, 0.12, 0.05); pierna(1, 0.08, 0.34, 0.05); } // colgado de una mano, una rodilla arriba
    else if (recto && como === 2) { for (const i of [0, 1]) { brazo(i, 0.55, k === "escudo" ? -0.7 : 0.75 + s * 0.05, 0.35); pierna(i, 0.42, i ? 0.1 : -0.35, 0.08); } }
    else if (como === 3 && (k === "paracaidas" || k === "red")) { for (const i of [0, 1]) { brazo(i, 0.22, 1, 0.12); pierna(i, 0.1 + (i ? 0.1 : 0), 0.14 + s * 0.06 * (i ? -1 : 1), 0.05); } }
    else if (como === 3 && k === "rayos") { for (const i of [0, 1]) { brazo(i, 0.8, -0.5, -0.5); pierna(i, 0.12, 0.35, 0.12); } }
    else if (como === 3 && k === "capa") { for (const i of [0, 1]) { brazo(i, 1, 0.25, 0); pierna(i, 0.02, 0.05, 0.02); } }
    else if (como === 2) { for (const i of [0, 1]) { brazo(i, 0.9, 0.5 + s * 0.08 * (i ? -1 : 1), -0.25); pierna(i, 0.16, 0.34, 0.14); } }
    else if (como === 4) { const frenteBrazo = vu === "poder" || vu === "martillo"; brazo(0, frenteBrazo ? 0.08 : vu === "alas" ? 1 : 0.28, frenteBrazo ? 1 : vu === "alas" ? 0.1 : -1, frenteBrazo ? 0.1 : -0.1); brazo(1, vu === "alas" ? 1 : 0.28, vu === "alas" ? 0.1 : -1, -0.1); pierna(0, 0, 0.04, 0); pierna(1, vu === "poder" ? 0.24 : 0, 0.1, 0); }
    else { for (const i of [0, 1]) { brazo(i, 0.62, -0.8 + s * 0.04, 0.12); pierna(i, i ? 0.2 : 0, i ? 0.22 : 0.02, 0.04); } } // flota: manos abiertas hacia abajo y una pierna doblada
    h.D.mano.getWorldPosition(this.boca);
  }
  /** Acerca un hueso a su postura base (la de parado). */
  fija(b, k) { const x = this.mios.find(m => m.b === b); b.quaternion.slerp(x.base, k); b.updateMatrixWorld(true); }
  /** Primera persona: el arma se pone frente a la cámara y al apuntar su mira queda en el centro. `k`: qué tan puesta está. */
  enMano(cam, k, t, vel) {
    // El arma llega un poco tarde a cada giro y sube al sacarla; ya apuntando queda fija en el centro.
    const dt = Math.min(0.05, (t - (this.t0 || t)) / 1000), gy = vuelta(this.cy ?? yaw, yaw), gp = pitch - (this.cp ?? pitch); this.t0 = t; this.cy = yaw; this.cp = pitch; this.peso.x = Math.max(-0.09, Math.min(0.09, (this.peso.x + gy * 0.5) * Math.exp(-dt * 11))); this.peso.y = Math.max(-0.07, Math.min(0.07, (this.peso.y - gp * 0.5) * Math.exp(-dt * 11))); const flota = 1 - k;
    this.grupo.visible = false; if (!this.arma?.visible) return; const pz = PIEZAS[this.armaId], z = 0.62, bal = Math.min(1, vel / 6) * (1 - k);
    P.set((0.34 + this.peso.x) * flota + Math.sin(t / 130) * 0.012 * bal, (-0.36 + this.peso.y - this.saca * 0.5 - this.golpe * 0.09 + Math.sin(t / 700) * 0.005) * flota - pz.ojo * z * k + Math.abs(Math.cos(t / 130)) * 0.016 * bal - this.baja * 0.3, -(0.62 - 0.12 * k + (pz.lejos || 0)) + this.patea * (0.07 + 0.05 * (pz.apoyo ? 1 : 0)));
    this.arma.position.copy(P.applyQuaternion(cam.quaternion).add(cam.position)); this.arma.quaternion.copy(cam.quaternion).multiply(Q.setFromEuler(EU.set(-this.patea * 0.05 * flota + this.baja * 0.6 + this.saca * 0.7 * flota, Math.PI + this.peso.x * flota, -this.peso.x * 1.2 * flota, "YXZ"))); this.arma.scale.setScalar(z); this.arma.userData.manos.visible = !this.suyo || this.suyo.de === "mano";
    this.boca.set(0, 0.15, pz.boca).multiplyScalar(z).applyQuaternion(this.arma.quaternion).add(this.arma.position); if (this.suyo && this.suyo.de !== "mano") cam.getWorldDirection(this.boca).multiplyScalar(0.7).add(cam.position).addScaledVector(ARR, this.suyo.de === "ojos" ? -0.12 : -0.5);
  }
  quitar() { this.fuera = true; quitaEspalda(scene, this); efectos.quita(this); caidas.quita(this); formas.quita(this); protas.quita(this); for (const c of this.cuerpos) c?.fig.quitar(); if (this.arma) scene.remove(this.arma); scene.remove(this.grupo); }
}
const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), P = new T.Vector3(), ARR = new T.Vector3(0, 1, 0), Q = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion(), C2 = new T.Vector3(), QR = new T.Quaternion(), EU = new T.Euler(), MI = new T.Matrix4(), DER = new T.Vector3(), VISTA = new T.Frustum(), ESFERA = new T.Sphere(new T.Vector3(), 2.4);

const HACHA = LISTA_ARMAS.indexOf("hacha"), COLOR_CABLE = { red: "#f2f6ff", cable: "#20242c" };

// ================= Estado de esta pantalla =================
/** Las de quien creó la partida; a los demás les llegan en `inicio`. */ let reglas = leerReglas(q.get("reglas")); let climaPuesto = "dia"; if (reglas.clima !== climaPuesto) mundo.ponClima(climaPuesto = reglas.clima);
let yo = TV, manda = false, canal = null, sala = "", arena = null, gente = [], figuras = new Map(), copias = new Map(), fase = "menu";
let cofres = [], ultima = null, estados = [], desfase = null, mio = null, tMuestra = 0, ultimoCofre = "", finVisto = false;
// `miId`: quién soy en la red; `yo`: el cuerpo que manejo (cambia con el relevo).
let miId = TV, saliendo = false, firmaConduce = "", arribaDesde = 0;
const hud = crearHud({ ficha: p => fichas?.get(p), jugador: id => gente.find(g => g.id === id) });
const final = crearFinal({
  retrato: id => hud.retrato(id),
  TV, alv: ALV, fondo: FONDO, transmite: TRANSMITE, $, get manda() { return manda; }, get miId() { return miId; }, get yo() { return yo; }, get fase() { return fase; }, get vista() { return vista; }, get sigue() { return sigue; }, get gente() { return gente; }, get tam() { return defensa() ? 4 : tam; }, get arena() { return arena; }, get canal() { return canal; }, get reglas() { return reglas; }, get jefe() { return jefe; }, get pings() { return pings; }, get cayo() { return cayo; }, get conMando() { return conMando; }, get finVisto() { return finVisto; },
  nota: (...a) => nota(...a), nombreEquipo: n => nombreEquipo(n), mueveFoco: d => mueveFoco(d), foco: () => foco(), abrePanel: id => abrePanel(id), cierraPanel: () => panel.cierra(), cambioCuerpo: () => cambioCuerpo(), salir: () => salirPartida(),
  armaDe: j => (j.arma === 0 && gente.find(g => g.id === j.id)?.propio?.nombre) || ARMAS[LISTA_ARMAS[j.arma]].nombre,
  cierra: aviso => { canal?.enviar("cierra", { aviso }); final.cerrada(aviso); },
  revancha: ids => { gente = gente.filter(g => g.id.startsWith("cpu") || ids.includes(g.id)); void empezar(); },
});
const burlas = crearBurlas({
  lista: () => { const p = fichas?.get(gente.find(g => g.id === yo)?.personaje); try { return p ? movimientosDeFicha(p.ficha, fichas) : []; } catch { return []; } },
  puede: () => { const y = vista?.j.find(j => j.id === yo); return vista?.fase === "juego" && !!y?.vivo && !y.no && !y.ca && !pausa; },
  elige: id => { if (manda) reparteBurla(miId, id); else canal?.enviar("burla", { id }); }, nota: (...a) => nota(...a), avisa: t => avisa(t),
});
const ultimaBurla = new Map();
function reparteBurla(q, id) {
  const j = arena?.jugadores.find(x => x.id === final.cuerpo(q)), t = performance.now();
  if (!j?.vivo || j.noq || arena.fase !== "juego" || !BURLAS.includes(id) || t - (ultimaBurla.get(q) || 0) < 800) return;
  ultimaBurla.set(q, t); const ev = { k: "burla", j: j.id, id }; paraMandar.push(ev); suceso(ev);
}
/** true: era una burla y ya quedó. Un golpe la corta. */
function burlaSuceso(ev) {
  const f = figuras.get(ev.j); if (ev.k === "dano" && f) f.burla = null; if (ev.k !== "burla") return false;
  if (f) { f.burla = ev.id; f.burlaSeg = SEGUNDOS; f.clip = null; } return true;
}
/** El relevo cambió quién maneja qué: si me tocó otro cuerpo, todo lo mío empieza de él. */
function cambioCuerpo() {
  const f = JSON.stringify([...final.conduce]); if (f === firmaConduce) return; firmaConduce = f; $("aliados").replaceChildren(); aliados.clear();
  const n = final.cuerpo(miId); if (n === yo) return; yo = n; mio = null; cayo = -1e9; armasHud = poderHud = formaHud = ""; armaMal = 0; corriendo = false; cierraRueda(false);
  const j = (manda ? arena?.jugadores : ultima?.j)?.find(x => x.id === yo); if (j) { yaw = manda ? j.e.yaw : j.yaw; pitch = 0; mando.postura = 0; mando.arma = manda ? LISTA_ARMAS.indexOf(j.arma) : j.arma; }
}
const mando = { ...QUIETO }; let yaw = 0, pitch = 0, mira = 0, ojosK = 0, corriendo = false, eraUno = false, primera = guardado("alv-arena-vista") === "primera";
const estado = t => { $("estado").textContent = t; };

// ---------- Equipos ----------
let tam = [1, 2, 3, 4].includes(Number(q.get("equipo"))) ? Number(q.get("equipo")) : 1; const MODOS = ["", "Cada quien por su lado", "Parejas", "Tríos", "Cuartetos"];
/** Defensa: todos juntos contra el gigante. */
const defensa = () => reglas.modo === "defensa", enEquipos = () => tam > 1 || defensa();
const equipoDe = id => { const g = gente.find(x => x.id === id); return defensa() ? g && 0 : g?.equipo; }, nombreEquipo = n => "Equipo " + colorJugador(n).nombre.toLowerCase();
/** ¿Es de otro equipo? Sin equipos, todos menos yo. */
const rival = id => id !== yo && !defensa() && (tam < 2 || equipoDe(id) !== equipoDe(yo));
/** El primer equipo con lugar, empezando por `desde`. */
function conLugar(desde, g) { const total = Math.max(CUANTOS, gente.length), n = Math.ceil(total / tam); for (let i = 0; i < n; i++) { const k = (desde + i) % n; if (gente.filter(x => x !== g && x.equipo === k).length < Math.min(tam, total - k * tam)) return k; } return 0; }
function ponModo(n) { if (n >= CUANTOS) n = 1; tam = n; gente.forEach(g => { delete g.equipo; }); if (tam > 1) gente.forEach(g => { g.equipo = conLugar(0, g); }); avisarSala(); }

// ---------- Red ----------
const llave = (() => { try { const CAJON = "alv-arena-llave" + (q.get("tu") || ""); // ?tu= separa a varios en la misma pestaña (mesa de prueba)
  let k = sessionStorage.getItem(CAJON); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join(""); sessionStorage.setItem(CAJON, k); } return k; } catch { return "0".repeat(32); } })();
const nombrePersonaje = id => (fichas?.get(id)?.ficha.nombre || id).replace(/\s*\(.*\)$/, ""); // sin «(película)»: es el nombre con el que juega
const quien = () => ({ ...(q.get("manda") === "1" && { manda: 1 }), nombre: $("nombre").value.trim().slice(0, 14) || "Jugador", personaje: elegido });
function abrir(rol) {
  const red = redDeUrl(q);
  if (NUBE) {
    if (!cliente) return estado("Sin conexión con ALV.");
    yo = miId = rol === "tv" ? TV : idDeLlave(llave); canal = conDirecto(f => abrirCanalNube(cliente, sala, yo, f, red, ok => { if (fase === "menu" && !ok) estado("Sin conexión, reintentando."); else if (fase === "menu") pintarSala(); }), yo, recibir);
  }
  else if (PESTANAS) { yo = miId = rol === "tv" ? TV : "c" + llave.slice(0, 10); canal = abrirCanal("arena-" + sala, yo, recibir, red); if (rol !== "tv") canal.enviar("hola", quien()); }
  else canal = abrirCanalWs(urlSala(q, sala, rol, rol === "tv" ? "" : llave), recibir, red, (ok, motivo) => { if (fase !== "menu") return; if (rol === "tv") estado(ok ? "Comparte el código. Los lugares libres los juega el CPU." : motivo === "la sala ya tiene TV" ? "Ese código ya se usa. Vuelve a crear la partida." : "Sin servidor de sala: puedes jugar aquí contra el CPU."); else if (!ok) estado("No encuentro el servidor de la partida."); });
}
/** Por internet el estado va más espaciado; por wifi directo, completo. */
const porInternet = () => NUBE && !(manda ? gente.every(g => g.cpu || g.id === TV || canal.directos().includes(g.id)) : canal.directos().length);
const esperan = new Map(); let jefe = null, oido = 0, tHola = 0, partida = 0; // partida: cuál se está jugando, para no volver a empezar al reconectarse
const pings = new Map();
function recibir(m) {
  if (saliendo) return;
  if (m.de === SERVIDOR) {
    if (m.tipo === "bienvenida" && !manda) { yo = miId = m.d.yo; canal.enviar("hola", quien()); }
    if (m.tipo === "salio" && manda) seFue(m.d.id);
    return;
  }
  if (manda) {
    if (m.tipo === "hola") { const h = leerHola(m.d); if (h) { if (m.d.manda === 1) jefe = m.de; entra(m.de, h); } }
    else if (final.recibe(m)) return;
    else if (m.tipo === "burla") reparteBurla(m.de, m.d?.id);
    else if (m.tipo === "cierra") { if (m.de === jefe) salirDeAlv("Quien manda la partida salió"); }
    else if (m.tipo === "adios") seFue(m.de);
    else if (m.tipo === "ping") canal.enviar("pong", { para: m.de, t0: m.d.t0 });
    else if (m.tipo === "equipo") cambiaEquipo(m.de);
    else if (m.tipo === "radar") radar.pide(m.de, m.d);
    else if (m.tipo === "mando") { const e = leerEntrada(m.d), j = arena?.jugadores.find(x => x.id === final.cuerpo(m.de)); pings.set(m.de, performance.now()); if (e && j) { if (j.cpu) { j.cpu = false; j.previa = e; } /* vuelve del CPU: sus cuentas no son toques nuevos */ j.e = e; } }
    return;
  }
  if (m.de !== TV || (m.d.para && m.d.para !== miId)) return; oido = performance.now();
  if (m.tipo === "cierra") return final.cerrada(m.d?.aviso || "La partida se cerró");
  if (m.tipo === "fuera") return salirDeAlv();
  if (m.tipo === "pong") { const r = performance.now() - m.d.t0; if (r >= 0 && r < 1000) viaje = viaje === null ? r : viaje + (r - viaje) * 0.25; return; }
  if (m.tipo === "sala") { gente = m.d.gente; tam = m.d.tam || 1; if (fase !== "menu" && m.d.fase === "menu") aMenu(); if (!gente.some(g => g.id === miId)) { if (m.d.para) estado("La partida ya está llena."); else if (fase === "menu" && oido - tHola > 1000) { tHola = oido; canal.enviar("hola", quien()); } } pintarSala(); }
  else if (m.tipo === "inicio") { if (m.d.mapa && m.d.mapa !== MAPA) { q.set("mapa", m.d.mapa); location.search = q.toString(); return; } /* dos mapas distintos: paredes que no están */ reglas = leerReglas(m.d.reglas); gente = m.d.gente; tam = m.d.tam || 1; cofres = m.d.cofres; if (!m.d.para && !gente.some(g => g.id === miId)) canal.enviar("hola", quien()); /* se perdió el final: se forma para la que sigue */ if (fase !== "menu" && m.d.partida && m.d.partida === partida) return; partida = m.d.partida; iniciar(m.d.yaw?.[yo] ?? 0); }
  else if (m.tipo === "radar") radar.llega(m.d);
  else if (m.tipo === "estado" && fase !== "menu") llega(m.d);
}
function entra(id, h) {
  const ya = gente.find(g => g.id === id);
  if (ya) Object.assign(ya, fase === "menu" ? h : {}, { cpu: false });
  else if (ALV && fase !== "menu") { esperan.set(id, h); canal.enviar("inicio", { para: id, partida, gente, tam, cofres, mapa: MAPA, reglas: escribeReglas(reglas) }); return; } // llegó tarde: mira esta y entra a la que sigue
  else { if (fase !== "menu" || gente.length >= MAX_ARENA) { canal.enviar("sala", { para: id, gente, fase, tam }); return; } const g = { id, ...h, cpu: false }; gente.push(g); if (tam > 1) g.equipo = conLugar(0, g); }
  if (fase !== "menu") canal.enviar("inicio", { para: id, partida, gente, tam, cofres, mapa: MAPA, reglas: escribeReglas(reglas), yaw: { [id]: arena.jugadores.find(j => j.id === final.cuerpo(id))?.e.yaw ?? 0 } });
  avisarSala();
}
/** Se fue: en la sala deja su lugar; en la partida lo sigue el CPU hasta que vuelva. */
function seFue(id) { if (id === TV) return; esperan.delete(id); if (fase === "menu") gente = gente.filter(g => g.id !== id); else { const j = arena.jugadores.find(x => x.id === final.cuerpo(id)); if (j) j.cpu = true; final.seFue(id); } avisarSala(); }
function cambiaEquipo(id) { const g = gente.find(x => x.id === id); if (!g || fase !== "menu" || tam < 2) return; g.equipo = conLugar(g.equipo + 1, g); avisarSala(); }
const pintaColores = () => gente.forEach((g, i) => { g.color = colorJugador(tam > 1 ? g.equipo : i).base; });
/** En ALV empieza sola: con todos adentro, o a los 25 segundos con los que haya. */
let quedaron = 0; const humanos = () => gente.filter(g => !g.cpu).length;
function siEstanTodos() { if (!ALV || !manda || fase !== "menu" || quedaron) return; if (SOLO || humanos() >= ESPERA) { quedaron = setTimeout(() => { quedaron = 0; if (fase === "menu" && (SOLO || humanos())) empezar(); }, Math.max(SOLO ? 2200 : 1200, tutorial?.falta() ?? 0)); tutorial?.ofrece(true); } }
if (ALV) setTimeout(() => { if (manda && fase === "menu" && humanos()) empezar(); }, 25000);
/** De qué sala vino este aparato: al salir regresa a su lobby. */
const VOLVER = /^[A-Z0-9]{4,8}$/.test(q.get("volver") || "") ? "#/sala/" + q.get("volver") : null;
function salirDeAlv(aviso) { if (saliendo) return; saliendo = true; if (manda || q.get("manda") === "1") canal?.enviar("cierra", { aviso: typeof aviso === "string" ? aviso : "Quien llevaba la partida salió" }); else canal?.enviar("adios"); setTimeout(() => { if (!salirDelMarco(VOLVER)) location.href = new URL("../../../" + (VOLVER || ""), location.href).href; }, canal ? 250 : 0); }
// Si quien lleva la partida desaparece, nadie se queda atorado.
setInterval(() => { if (!ALV || manda || fase === "menu" || !oido) return; if (performance.now() - oido > 30000) salirDeAlv(); }, 1000);
const sinPartida = () => !manda && !!oido && performance.now() - oido > 2500;
function avisarSala() { siEstanTodos(); pintaColores(); canal?.enviar("sala", { gente, fase, tam }); pintarSala(); }
addEventListener("pagehide", () => { if (!manda) canal?.enviar("adios"); });

let empezando = false;
async function empezar() {
  // Los poderes y rivales salen de la lista de personajes: si todavía baja, se espera.
  if (empezando) return; empezando = true; if (!fichas) { estado("Cargando personajes."); await bajando.catch(() => {}); } empezando = false; if (!manda) return;
  const pedidos = (q.get("rivales") || "").split(","), sinUsar = l => l.filter(p => fichas?.has(p) && !(defensa() && p === "centinela") && !pedidos.includes(p) && !gente.some(g => g.personaje === p && !g.id.startsWith("cpu"))).sort(() => Math.random() - 0.5), libres = [...sinUsar(PRINCIPALES), ...sinUsar([...(fichas?.keys() || [])].filter(p => !PRINCIPALES.includes(p)))];
  gente = gente.filter(g => !g.id.startsWith("cpu")); if (ALV) { gente = gente.filter(g => !arena || final.conectado(g.id)); for (const [id, h] of esperan) if (gente.length < MAX_ARENA) gente.push({ id, ...h, cpu: false }); esperan.clear(); if (tam > 1) { gente.forEach(g => { delete g.equipo; }); gente.forEach(g => { g.equipo = conLugar(0, g); }); } }
  for (let i = 0; gente.length < CUANTOS; i++) gente.push({ ...(tam > 1 && { equipo: conLugar(0) }), id: "cpu" + i, nombre: "", personaje: pedidos[i] || libres[i] || "iron-man", cpu: true });
  ponNombres(gente, nombrePersonaje); vocero = crearVocero();
  pintaColores(); gente.forEach(g => { g.poder = poderDeQuien(g.personaje); const a = aireDeQuien(g.personaje); g.forma = a.forma; g.bajada = a.bajada; g.vuelo = a.vuelo; g.vueloVe = a.ve; g.vueloColor = a.color; Object.assign(g, cargaDeQuien(g.personaje)); g.prota = PROTAS ? protaDe(g.personaje) : null; g.estilo = PROTAS ? selloDe(g.personaje)?.estilo ?? null : null;
    if (g.prota) { const p = PROTA[g.prota]; Object.assign(g, { poder: { clase: p.clase, nombre: p.poder, color: p.color }, forma: p.forma, vidaMax: p.vida }); if (p.vuelo !== undefined) { g.vuelo = p.vuelo; if (!p.vuelo && g.prota !== "cazador") g.vueloVe = null; } if (p.baja) g.bajada = p.baja; if (g.prota === "strange") Object.assign(g, { vuelo: null, vueloVe: null, bajada: "capa" }); if (g.prota === "joker" && g.propio) g.propio = { ...g.propio, nombre: "Flor ácida" }; /* su disparo se llamaba igual que su definitiva */ } });
  arena = crearArena(gente, Number(q.get("semilla")) || Math.floor(Math.random() * 1e9), { facil: 0.15, dificil: 0.8 }[q.get("nivel")] ?? 0.4, q.get("nave") !== "no", false, reglas, q.has("autos") ? Number(q.get("autos")) : (mundo.calidad === "baja" ? 6 : 10) + (MAPA === "valle" ? 8 : 0));
  cofres = arena.cofres.map(({ x, y, z, tipo }) => ({ x, y, z, tipo })); reloj = performance.now(); pings.clear(); arena.jugadores.forEach(j => pings.set(j.id, reloj));
  const giros = Object.fromEntries(arena.jugadores.map(j => [j.id, j.e.yaw])); partida = Math.floor(Math.random() * 1e9) + 1; canal?.enviar("inicio", { partida, gente, tam, cofres, mapa: MAPA, reglas: escribeReglas(reglas), yaw: giros }); iniciar(giros[TV] ?? 0);
}
function iniciar(rumboInicial) {
  altavoz.calla(); autosVista.limpia(); gigantes.limpia(); marcaJefe.el.hidden = true; $("jefe").hidden = true; jefeHud = ""; piloto.suelta();
  final.limpia(); yo = miId; firmaConduce = ""; burlas.cierra(false);
  if (reglas.clima !== climaPuesto) mundo.ponClima(climaPuesto = reglas.clima);
  fase = "cuenta"; document.body.dataset.fase = "juego"; estados = []; ultima = null; desfase = null; mio = null; finVisto = false; cayo = -1e9; marcas.forEach(m => m.el.remove()); marcas.clear(); $("aliados").replaceChildren(); aliados.clear(); podio.g.visible = false; document.body.classList.remove("final"); ultimoCofre = "";
  document.querySelectorAll(".foco").forEach(x => x.classList.remove("foco")); yaw = rumboInicial; pitch = 0; mira = 0; eraUno = primera; Object.assign(mando, QUIETO, { yaw, primera }); corriendo = false; anteriores = { ...mando }; dedo.tira = dedo.mira = false; document.querySelectorAll("#tactil .on").forEach(b => b.classList.remove("on")); $("bajas").replaceChildren(); $("centro").replaceChildren(); $("herido").className = "";
  radar.limpia(); panel.cierra(); pausa = false; $("pausa").hidden = true; iman = blanco = null; hoyos.forEach(h => { h.visible = false; }); calmaHasta = performance.now() + 8000; lentos = 0; /* al empezar todo tarda: no cuenta para bajar la calidad */ figuras.forEach(f => f.quitar()); figuras = new Map(gente.map(g => [g.id, new Muneco(g)])); copias.forEach(f => f.quitar()); copias.clear(); for (const g of gente) if (g.prota === "engano") for (let n = 0; n < COPIA.tope; n++) copias.set(`${g.id}~${n}`, new Muneco({ ...g, id: `${g.id}-c${n}` })); ponCofres(cofres); heroe.limpia(); sables.limpia(); botin.limpia(); protas.limpia(); rompe.limpia(); quitadas.clear(); paseantes.limpia(); sinCajas = true; despertarAudio(); void despierta();
  if (TRANSMITE) { /* nadie juega aquí */ } else if (!DEDO) try { const p = $("lienzo").requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* sin permiso: se mueve igual */ }
  else if (!enMarco()) { document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.("landscape").catch(() => {})).catch(() => {}); }
}
function aMenu() { autosVista.limpia(); gigantes.limpia(); $("jefe").hidden = true; piloto.suelta(); tablero.pinta(false, false, ""); final.limpia(); burlas.cierra(false); yo = miId; fase = "menu"; podio.g.visible = false; document.body.classList.remove("final"); document.body.dataset.fase = "menu"; arena = null; document.exitPointerLock?.(); if (manda) avisarSala(); }

// ---------- Reglas (solo quien creó la partida) ----------
let reloj = 0, tEstado = 0, paraMandar = [];
// Con un reloj aparte y no con el dibujo: con la ventana tapada, el navegador deja los relojes normales a uno por segundo y a todos se les trababa.
function cadaPaso(f, ms) { try { const w = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: "text/javascript" }))); w.onmessage = f; w.onerror = () => { w.onerror = null; w.terminate(); setInterval(f, ms); }; } catch { setInterval(f, ms); } }
cadaPaso(() => {
  if (!manda || !arena) return;
  const t = performance.now(); let n = 0;
  for (; reloj + PASO * 1000 <= t && n < 90; n++) {
    reloj += PASO * 1000; const y = arena.jugadores.find(j => j.id === final.cuerpo(TV)); if (y) { if (y.cpu) { y.cpu = false; y.previa = { ...mando }; } y.e = { ...mando, v: arena.t }; }
    pasoArena(arena); const voz = vocero?.(arena, arena.eventos, nombreDe); if (voz) arena.eventos.push(voz); if (arena.eventos.length) { for (const ev of arena.eventos) { paraMandar.push(ev); suceso(ev); } arena.eventos.length = 0; }
  }
  if (n === 90) reloj = t;
  for (const j of arena.jugadores) { const n = final.quien(j.id); if (!j.cpu && n !== TV && t - (pings.get(n) || 0) > 4000) j.cpu = true; }
  final.pasoHost();
  if (t - tEstado >= (canal && porInternet() ? 100 : 48)) { tEstado = t; if (canal && gente.some(g => !g.cpu && g.id !== TV)) canal.enviar("estado", { ...vistaDe(arena, paraMandar), fi: final.datos() }); paraMandar = []; }
}, 8);

// ---------- Lo que llega de la partida (los demás) ----------
let anteriores = { ...QUIETO }, malDesde = 0, tarde = 0, lejosDesde = 0;
function llega(v) {
  const t = performance.now(), d = v.t - t; desfase = desfase === null ? d : Math.max(desfase - 0.02, d); // la muestra que menos tardó manda
  // Si la partida se detuvo un rato (quien la lleva tapó su celular), su hora quedó atrás: se vuelve a tomar.
  if (desfase - d > 400) { lejosDesde ||= t; if (t - lejosDesde > 1200) { desfase = d; lejosDesde = tarde = 0; if (mio) mio.rastro = []; } } else lejosDesde = 0;
  tarde = Math.max(Math.min(200, desfase - d), tarde * 0.97);
  if (ultima && v.t <= ultima.t) return; if (ultima) atras += (Math.max(90, Math.min(300, Math.max((v.t - ultima.t) * 1.7, (v.t - ultima.t) * 1.1 + tarde))) - atras) * 0.08; ultima = v; if (!manda) { ponMuros(v.pr?.m || []); romper(v.ro || []); if (mio?.cubre && v.ro?.includes(mio.cubre.b)) mio.cubre = null; } if ((v.ro?.length || 0) > quitadas.size) quitaRotas(v.ro); estados.push(v); if (estados.length > 30) estados.shift();
  final.llega(v.fi);
  const y = v.j.find(j => j.id === yo);
  if (y) {
    const g = gente.find(x => x.id === yo); if (!mio) mio = { ...cuerpoEn(y.x, y.z, y.y, miPoder()?.clase), bajada: g?.bajada || "paracaidas", vuelo: g?.vuelo || null, forma: g?.forma || null, prota: g?.prota || null, cable: !!y.cl, cae: y.ca, rastro: [], talla: tallaBase({ prota: g?.prota }), alto: ALTO * tallaBase({ prota: g?.prota }) }; mio.frio = y.fr; { const vh = y.vh, fila = vh && v.au?.find(a => a[0] === vh[0]); mio.auto = vh?.[0] || 0; mio.asiento = vh?.[1] || 0; if (fila && !vh[1]) piloto.llega(fila, v.t); else piloto.suelta(); } mio.cable = !!y.cl; mio.listo = y.li; mio.conPoder = y.cp; mio.ritmo = { rapido: 1, infinito: 2 }[reglas.poder] || 0; if (Math.abs(mio.impulso - y.im) > 0.2) mio.impulso = y.im; if (Math.abs(mio.recargaRayo - (y.rr || 0)) > 0.3) { mio.recargaRayo = y.rr || 0; if (y.rr) mio.activo = 0; else mio.carga = y.pc; } if (mio.prota === "flash" && Math.abs(mio.aguante - y.ag) > 0.2) { mio.aguante = y.ag; mio.descansa = Math.max(mio.descansa, 0.3); if (y.ag === 0) mio.cansado = true; } if (gente.some(x => x.prota)) [mio.lento, mio.pegado, mio.baila, mio.alzado, mio.mudo, mio.mareo] = [1, 2, 3, 5, 6, 8].map(i => y.pt?.[i] || 0); if (mio.noq !== y.no > 0) { if (y.no) tumbar(mio); else mio.noq = false; } if (Math.abs(mio.gas - y.gs) > 0.2) mio.gas = y.gs;
    // Su personaje se movió aquí sin esperar; se compara con dónde estaba a la hora de ese estado y se corrige poco a poco.
    const p = mio.rastro.find(r => r.t >= v.t) || mio.rastro[mio.rastro.length - 1];
    // La transformación empieza aquí sin esperar; el tiempo que le quitan los golpes y el medidor los dice el otro lado.
    if (p && Math.abs(y.ac - p.activo) > 0.5) { mio.activo = y.ac; mio.pausa = y.pz; }
    if (mio.puesta <= 0) mio.furia = y.fu; if (p && Math.abs(y.tf - p.puesta) > 0.5) { mio.puesta = y.tf; mio.furia = y.fu; mio.agota = y.fa; } else if (p && Math.abs(y.fa - p.agota) > 0.5) { mio.agota = y.fa; if (y.fa > 0) mio.puesta = 0; }
    // Pegado a una pared, trepando o en la escalera, corregir de a poco no alcanza: si la diferencia dura, se copia todo lo del otro lado.
    mio.prepara = y.pr; if (Math.abs(mio.pym - y.py) > 0.3) mio.pym = y.py; const nave = y.ca === 1 || mio.cae === 1 || !!y.vh, modo = u => u.tr || (u.vo ? 5 : u.ca ? 6 : u.cq ? 7 : u.ga ? 4 : u.cu !== null ? 3 : 0); if (p && (Math.hypot(y.x - p.x, y.y - p.y, y.z - p.z) > 0.6 || modo(y) !== p.modo || Math.abs(y.pc - p.carga) > 0.15)) malDesde ||= t; else malDesde = 0;
    if (nave || (malDesde && t - malDesde > 330 && y.tr !== 1)) { malDesde = 0; Object.assign(mio, { x: y.x, y: y.y, z: y.z, vx: y.vx, vy: y.vy, vz: y.vz, piso: y.piso, trepa: null, cubre: null, carga: y.pc, activo: y.ac, pausa: y.pz, puesta: y.tf, furia: y.fu, agota: y.fa, cuelga: y.cq && { x: y.cq[0], y: y.cq[1], z: y.cq[2], l: y.cq[3], meta: y.cq[4], t: y.cq[5] }, gancho: y.ga && { x: y.ga[0], y: y.ga[1], z: y.ga[2] }, doble: !!y.sa, cae: y.ca, vuela: !!y.vo, planea: !!y.pl, esquiva: y.eq || 0, impulso: y.im, recargaRayo: y.rr || 0, gas: y.gs, rueda: y.ru, rumbo: y.rd, racha: y.pt?.[0] || 0, zarpa: y.pt?.[4] || 0, bola: !!y.pt?.[7], escala: y.tr === 2 ? ESCALERAS.reduce((m, e, i, l) => (Math.hypot(e.x - y.x, e.z - y.z) < Math.hypot(l[m].x - y.x, l[m].z - y.z) ? i : m), 0) : -1, rastro: [] }); if (y.cu !== null && !y.tr) mio.cubre = paredCerca(mio); }
    else if (p) { const dx = y.x - p.x, dy = y.y - p.y, dz = y.z - p.z, l = Math.hypot(dx, dy, dz), k = l > 3 ? 1 : l > 0.04 ? 0.18 : 0; if (l > 3) { mio.trepa = mio.cubre = null; mio.escala = -1; } mio.x += dx * k; mio.y += dy * k; mio.z += dz * k; for (const r of mio.rastro) { r.x += dx * k; r.y += dy * k; r.z += dz * k; } }
  }
  for (const ev of v.ev) suceso(ev);
}
/** Autos y cajas que ya no se dibujan. Se comparan con las de cada estado: quien vuelve a conectarse también los ve rotos. */
const quitadas = new Set(); function quitaRotas(l) { const n = l.filter(i => !quitadas.has(i) && CAJAS[i]?.tipo !== "auto"); if (!n.length) return; n.forEach(i => quitadas.add(i)); mundo.quitar(n); }
let tMando = 0, atras = 90, viaje = null, tPing = 0;
function pasoPropio(dt) {
  const t = performance.now(), y = ultima?.j.find(j => j.id === yo);
  if (t - tMando >= (porInternet() ? 80 : 33)) { tMando = t; canal.enviar("mando", { ...mando, freno: +mando.freno, tira: +mando.tira, mira: +mando.mira, corre: +mando.corre, camina: +mando.camina, primera: +mando.primera, jala: +mando.jala, v: Math.max(0, Math.round(horaVista())) }); }
  if (t - tPing > 1000) { tPing = t; canal.enviar("ping", { t0: t }); }
  if (!mio || !y?.vivo || ultima.fase !== "juego") return;
  for (let r = Math.min(0.1, dt); r > 1e-4; r -= PASO) { andar(mio, mando, anteriores, y.cura > ultima.t, Math.min(PASO, r)); anteriores = { ...mando }; chocaVistos(mio, ultima.au); }
  piloto.paso(mando, dt, t + desfase + ida());
  // Lo que hago ahora le llega al otro lado un viaje después: el rastro se apunta a esa hora.
  mio.rastro.push({ t: t + desfase + ida(), x: mio.x, y: mio.y, z: mio.z, modo: mio.trepa ? 1 : mio.escala >= 0 ? 2 : mio.vuela ? 5 : mio.cae ? 6 : mio.cuelga ? 7 : mio.gancho ? 4 : mio.cubre ? 3 : 0, carga: mio.carga, activo: mio.activo, puesta: mio.puesta, agota: mio.agota }); if (mio.rastro.length > 90) mio.rastro.shift();
}
/** Lo que tarda un mando en ir y su efecto en volver, medido; más lo que espera a salir. */
const ida = () => (viaje ?? 16) + (porInternet() ? 40 : 16), horaVista = () => performance.now() + (desfase ?? 0) - atras;
/** Los demás se dibujan un poco atrás (90 ms; más si los estados llegan espaciados), entre dos ya recibidos. */
function vistaAhora() {
  if (manda) { // Las reglas van a 60 pasos por segundo: lo que falta para el siguiente se adelanta, o en pantallas rápidas la cámara tiembla.
    const v = vistaDe(arena, []), f = arena.fase === "juego" ? Math.max(0, Math.min(PASO, (performance.now() - reloj) / 1000)) : 0; v.j.forEach((u, i) => { const j = arena.jugadores[i]; u.x = j.x + j.vx * f; u.z = j.z + j.vz * f; u.y = j.y + (j.piso ? 0 : j.vy * f); u.al = j.alto; }); for (const a of v.au || []) { a[3] += a[7] * f; a[5] += a[8] * f; } return v; }
  if (!ultima) return null; const t = horaVista(); let b = estados.findIndex(s => s.t >= t); if (b < 0) b = estados.length - 1; const s1 = estados[b], s0 = estados[Math.max(0, b - 1)], k = s1.t === s0.t ? 1 : Math.max(0, Math.min(1, (t - s0.t) / (s1.t - s0.t)));
  const mz = (a, c) => a + (c - a) * k;
  return { ...ultima, am: s1.am?.map(c => { const a = s0.am?.find(o => o[0] === c[0]); return a ? c.map((v, i) => (i === 4 ? a[4] + vuelta(a[4], v) * k : (i >= 1 && i <= 3) || (i >= 12 && i <= 15) ? mz(a[i], v) : i === 10 || i === 11 ? (a[9] === c[9] ? mz(a[i], v) : v) : v)) : c; }), au: s1.au?.map(c => { const a = s0.au?.find(o => o[0] === c[0]); return a ? c.map((v, i) => (i === 6 ? a[6] + vuelta(a[6], v) * k : i >= 3 && i <= 5 ? mz(a[i], v) : v)) : c; }), t: performance.now() + desfase, zona: ultima.zona.map((z, i) => (i < 3 ? mz(s0.zona[i], s1.zona[i]) : z)), j: ultima.j.map((u, i) => { const c = s1.j[i], a = gente.some(g => g.prota) && Math.hypot(s0.j[i].x - c.x, s0.j[i].y - c.y, s0.j[i].z - c.z) > 7 ? c : s0.j[i]; /* cruzó un portal: no se le ve volar hasta allá */ return { ...u, x: mz(a.x, c.x), y: mz(a.y, c.y), z: mz(a.z, c.z), vx: c.vx, vy: c.vy, vz: c.vz, piso: c.piso, ca: c.ca, vo: c.vo, gs: c.gs, al: mz(a.al, c.al), ta: mz(a.ta, c.ta), ac: c.ac, fr: c.fr, tf: c.tf, fa: c.fa, no: c.no, le: c.le, ay: c.ay, ga: c.ga, cq: c.cq, py: c.py, pt: c.pt, sa: c.sa, ru: a.ru >= c.ru ? mz(a.ru, c.ru) : c.ru, rd: c.rd, cu: c.cu, tr: c.tr, as: c.as, yaw: a.yaw + vuelta(a.yaw, c.yaw) * k, pitch: mz(a.pitch, c.pitch) }; }) };
}

// ---------- Sucesos: lo que se ve y se oye ----------
const estiloDeJ = id => gente.find(g => g.id === id)?.estilo;
/** El botón de disparar daría su golpe: arma vacía o recargando y un rival a su alcance (aproximado; decide quien lleva la partida). */
const golpeCerca = (v, y) => { const g = y?.vivo && !y.no && !y.tf && protaDeJ(yo) !== "coloso" && GOLPE[estiloDeJ(yo)]; return !!g && (y.recargando || y.balas <= 0) && v.j.some(j => j.vivo && !j.ca && rival(j.id) && Math.hypot(j.x - y.x, j.z - y.z) < g.alcance); };
const formaDeJ = id => gente.find(g => g.id === id)?.forma, protaDeJ = id => gente.find(g => g.id === id)?.prota, vidaDe = id => gente.find(g => g.id === id)?.vidaMax || 100, peleaSinArma = y => !!y && (protaDeJ(y.id) === "garras" || (y.tf > 0 && !!FORMA[formaDeJ(y.id)]?.ataque));
const miVuelo = () => gente.find(g => g.id === yo)?.vuelo;
const poderDeJ = id => gente.find(g => g.id === id)?.poder, miPoder = () => poderDeJ(yo);
/** El poder que trae en este momento: transformado cambia, y en llamas no hay. */
const poderAhora = y => { const f = y?.tf > 0 && FORMA[formaDeJ(y.id)], p = poderDeJ(y?.id); return f ? { nombre: f.poder || f.nombre, color: f.color, clase: f.clase, recarga: f.recarga, dura: 0, cada: 0 } : p && { ...p, recarga: PODER[p.clase].recarga / (protaDeJ(y.id) === "optico" ? VISOR.repone : 1), dura: PODER[p.clase].dura / (protaDeJ(y.id) === "optico" ? VISOR.gasta : 1), cada: PODER[p.clase].cada }; };
const reloj1 = s => { s = Math.ceil(s); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : String(s); };
const nombreDe = id => final.nombre(id);
const avisos = { texto: "", hasta: 0 }; const avisa = (t, ms = 1800) => { avisos.texto = t; avisos.hasta = performance.now() + ms; };
function noticia(t) { const p = document.createElement("p"); p.textContent = t; $("bajas").prepend(p); while ($("bajas").children.length > 4) $("bajas").lastChild.remove(); setTimeout(() => p.remove(), 6000); }
function suceso(ev) {
  if (ev.k === "amenaza") return sucesoGigante(ev);
  if (ev.k === "auto") { autosVista.suceso(ev, camera.position); if (ev.h === "explota") paseantes.espanta(ev.a[0], ev.a[2], 30, 7); else if (ev.h === "choque" || ev.h === "roba") paseantes.espanta(ev.a[0], ev.a[2], 12); if (ev.h === "explota") tiembla = Math.max(tiembla, Math.hypot(ev.a[0] - camera.position.x, ev.a[2] - camera.position.z) < 25 ? 0.9 : tiembla); return; }
  if (ev.k === "voz") { if (!FONDO) altavoz.di(ev); return; }
  radar.suceso(ev);
  // Los transeúntes se asustan con tiros y golpes; a quien le den, al suelo.
  { const q = figuras.get(ev.j)?.grupo.position; if (q && ["tiro", "heroe", "ataque", "estilo", "cayo", "rayon", "carta", "garra"].includes(ev.k)) { paseantes.espanta(q.x, q.z, 18, ev.k === "cayo" ? 3 : 0); if (ev.k === "tiro") for (const b of ev.a) paseantes.balazo(q, [b[0], b[2]]); else if (ev.k !== "cayo" && ev.k !== "tiro") paseantes.espanta(q.x, q.z, 2.6, 2.6); } }
  if (burlaSuceso(ev)) return;
  const f = figuras.get(ev.j), lejos = f ? f.grupo.position.distanceTo(camera.position) : 0;
  if (ev.k === "tiro" && f && (ev.arma === "batarang" || (ev.arma === "pistola" && f.propio))) {
    const p = ev.arma === "batarang" ? BATE : f.propio, mia = ev.j === yo, l = mia ? 0 : lejos; f.tiro = 1.1; f.patea = 0.7;
    for (const [x, y, z, le] of ev.a) { const q = new T.Vector3(x, y, z); tiros.tira(p, f.boca, q, !!le, l, f.grupo.scale.x); if (!le && (p.tipo === "rayo" || p.tipo === "laser")) pega(q, false); }
    if (mia) vibra(0.25, 45);
  } else if (ev.k === "pym" && f) {
    const c = ev.si ? "#3f8cff" : "#ff4a3a", p = f.grupo.position.clone().add(C.set(0, 1.3, 0)), l = 1 / (1 + (ev.j === yo ? 0 : lejos) / 9); efectos.aro(p, ARR, ev.si ? 0.4 : 2.6, ev.si ? 3.2 : 0.3, c, 0.5); nube(p, "fuego", { a: 0.8, b: 3, dura: 0.3, op: 0.6, color: c }); saltan(p, 8, [c, 0xffffff], 3.5, 0.35); (ev.si ? [220, 147] : [700, 1050]).forEach((h, i) => setTimeout(() => nota(h, 0.25, 0.13 * l), i * 90)); if (ev.j === yo) { avisa(ev.si ? "Gigante: aguantas más" : "Chico: corres más", 1600); vibra(0.5, 160); }
  } else if (ev.k === "tiro" && f) {
    f.patea = 1; truena(...TRUENO[ev.arma], ev.j === yo ? 0 : lejos); fogon.position.copy(f.boca); fogon.intensity = 1.6; if (ev.arma === "pistola") nota(1900, 0.04, 0.05 / (1 + (ev.j === yo ? 0 : lejos) / 9)); else if (ev.arma === "fusil") nota(190, 0.06, 0.09 / (1 + (ev.j === yo ? 0 : lejos) / 9)); else if (ev.arma === "escopeta") { const l = ev.j === yo ? 0 : lejos; setTimeout(() => truena(2100, 0.07, 0.16, l), 330); setTimeout(() => truena(2900, 0.06, 0.16, l), 450); } if (ev.arma === "precision" && ev.j === yo) setTimeout(() => { truena(4200, 0.05, 0.25); setTimeout(() => truena(3400, 0.06, 0.25), 170); }, 520);
    for (const [x, y, z, le] of ev.a) { const p = new T.Vector3(x, y, z); trazo(f.boca, p, f.lento ? 0.45 : 0.07); if (!le) { saltan(p, 1, 0xd8d2c4, 2.4, 0.3); pega(p, ev.arma === "precision"); } }
    if (f.arma?.visible) { const g = ev.arma === "escopeta" || ev.arma === "precision" ? 1.5 : 1, k = f.arma.scale.x; nube(f.boca, "fuego", { a: 0.95 * g * k, b: 0.4 * g * k, dura: 0.055, op: 1 }); nube(f.boca, "humo", { v: D.set(0, 0.25, 1.6).applyQuaternion(f.arma.quaternion).clone(), a: 0.16 * k, b: 0.8 * g * k, dura: 0.5, op: 0.2 }); casquillo(f, ev.arma); }
    if (ev.j === yo) { const recio = ev.arma === "escopeta" || ev.arma === "precision"; vibra(recio ? 0.8 : 0.25, recio ? 130 : 45); }
  } else if (f && ["cruza", "caja", "area", "tela", "garra", "azota", "devuelve", "suelta", "revive", "bala", "copia", "sacude", "estilo", "kripto", "ruleta", "choca", "misil", "salta", "carta", "baraja", "rayon"].includes(ev.k)) {
    const mia = ev.j === yo || ev.q === yo || !!ev.q?.includes?.(yo); tiembla = Math.max(tiembla, protas.suceso(ev, id => figuras.get(id), p => p.distanceTo(camera.position)));
    if (!manda && mio && ev.j === yo) { if (ev.k === "cruza") { teletransporta(mio, ...ev.a); mio.rastro = []; } else if (ev.k === "garra" && ev.salto) { mio.zarpa = 0; mio.vx *= 0.2; mio.vz *= 0.2; } else if (ev.k === "kripto") mio.vuela = false; }
    if (ev.j === yo) { if (ev.k === "kripto") avisa("¡Kriptonita! Ni vuelas ni tienes poderes", 2600); else if (ev.k === "ruleta") avisa(["¡Va a tronar!", "¡Suerte! Vida y poder listos", "¡A bailar todos, hasta tú!"][ev.n], 2000); }
    if (mia && ev.k !== "copia") vibra(["bala", "salta", "rayon", "baraja"].includes(ev.k) || (ev.k === "garra" && !ev.q.length) ? 0.25 : 0.7, ev.k === "bala" ? 60 : 180);
    if (ev.k === "caja" && ev.h === "truena" && !ev.o && ev.j === yo && ev.q.length) avisa("¡Cayó! Tu poder está listo", 1800); else if (ev.k === "tela" && ev.q === yo) avisa("Te pegaron al piso. Todavía disparas", 1800); else if (ev.k === "cruza" && ev.como === "piso" && ev.j === yo) avisa("¡Te abrieron el piso!", 1400); else if (ev.k === "area" && ev.q.includes(yo)) avisa({ redada: "Atrapado en la red", gas: "¡A bailar!", torbellino: "¡Te jala la Fuerza!", lento: "Cámara lenta: sal del círculo", abismo: "", silencio: "Te apagaron los poderes" }[ev.c] || "", 1800);
    else if (ev.k === "devuelve" && ev.q.includes(yo)) avisa("¡Te regresa las balas!", 1400); else if (ev.k === "revive") { if (ev.j === yo) avisa("¡De regreso! Ya no hay otra", 2200); else if (lejos < 45) avisa(`${nombreDe(ev.j)} se levantó`, 1600); }
  } else if (ev.k === "poder" && f && PROTA[f.prota]?.clase === ev.c) { f.lanza = 0.45; if (ev.c === "aplauso") f.aplaude = 0.5; protas.lanza(ev.c, f, ev.j === yo ? 0 : lejos, ev, id => figuras.get(id)); if (ev.j === yo) vibra(0.5, 130); if (ev.c === "asfixia" && ev.q.includes(yo)) avisa("Te levantó con la Fuerza", 1300); else if (ev.q.includes(yo) && ev.c === "lazo") avisa("Amarrado. Ven a tu equipo tras las paredes", 2000); else if (ev.q.includes(yo) && ev.c === "desarma") avisa("¡Te tiró el arma!", 1600); else if (ev.q.includes(yo) && ev.c === "descarga") avisa("Aturdido", 1300);
  } else if (ev.k === "forma" && f && FORMA[ev.f].corta) {
    if (ev.si) { protas.empieza(ev.f, f, ev.j === yo ? 0 : lejos); f.gesto = GESTOS[f.prota] || null; f.gestoSeg = 0.9; if (ev.j === yo) vibra(1, 300); if (ev.j === yo || lejos < 45) avisa(ev.j === yo ? `¡${FORMA[ev.f].nombre}!` : `${nombreDe(ev.j)}: ${FORMA[ev.f].nombre}`, 1500); }
  } else if (ev.k === "poder" && f) {
    const p = ev.f ? FORMA[ev.f] : poderDeJ(ev.j) || PODER[ev.c], pies = f.grupo.position.clone(), mano = f.boca.clone(); f.lanza = 0.45; if (ev.c === "onda") f.golpe = 1; if (ev.f === "hulk") f.aplaude = 0.5;
    const dados = ev.q.map(id => figuras.get(id)?.grupo.position.clone().add(new T.Vector3(0, 1.4, 0))).filter(Boolean); if (ev.f === "odin") formas.cadena(dados, ev.j === yo ? 0 : lejos);
    efectos.lanza(ev.c, { mano, pies, hasta: ev.a ? new T.Vector3(...ev.a) : mano, color: p.color, lejos: ev.j === yo ? 0 : lejos, rivales: dados }); if (ev.j === yo) vibra(0.6, 160);
  } else if (ev.k === "forma" && f) {
    const mia = ev.j === yo, k = formas.cambia(ev.f, ev.si, f, mia ? 0 : lejos), d = FORMA[ev.f]; tiembla = Math.max(tiembla, k / (1 + (mia ? 0 : lejos) / 8)); if (mia) { vibra(ev.si ? 1 : 0.4, ev.si ? 450 : 150); avisa(!ev.si ? "Se acabó. Recupera el aliento" : ev.f === "hulk" ? "¡Hulk! Golpea y corre: todo se rompe" : ev.f === "odin" ? "¡Poder de Odín!" : "¡En llamas! Sostén saltar para subir", 2200); } else if (ev.si && lejos < 45) avisa(`${nombreDe(ev.j)}: ${d.nombre}`, 1500);
  } else if (ev.k === "ataque" && f) {
    f.puno = 1 - f.puno; const mia = ev.j === yo; if (ev.f === "fuego") { f.lanza = 0.28; const m = (f.puno ? f.hu.I : f.hu.D)?.mano; formas.lanzaFuego(m ? m.getWorldPosition(new T.Vector3()) : f.boca, new T.Vector3(...ev.a), mia ? 0 : lejos); if (mia) vibra(0.25, 60); }
    else { f.pega = 0.42; truena(ev.q.length ? 420 : 1300, 0.2, ev.q.length ? 0.6 : 0.16, mia ? 0 : lejos); for (const id of ev.q) { const g = figuras.get(id)?.grupo.position; if (g) nube(P.copy(g).add(C.set(0, 1.5, 0)), "fuego", { a: 0.7, b: 2, dura: 0.16, op: 0.9, color: FORMA[ev.f].color }); } if (mia) { vibra(ev.q.length ? 0.9 : 0.3, 110); if (ev.q.length) tiembla = Math.max(tiembla, 0.18); } }
  } else if (ev.k === "salto") { if (f) caidas.sale(f); truena(1400, 0.4, 0.3, lejos); if (ev.j === yo) { vibra(0.4, 160); const g = gente.find(x => x.id === yo); avisa(g?.vuelo ? "Salta para volar. Sostenlo para subir" : BAJADA[g?.bajada || "paracaidas"].nombre, 2600); } }
  else if (ev.k === "cayo" && f) { const k = caidas.cayo(ev, f, ev.j === yo ? 0 : lejos); f.golpe = 1; tiembla = Math.max(tiembla, k / (1 + (ev.j === yo ? 0 : lejos) / 8)); if (ev.j === yo) { vibra(Math.min(1, k + 0.2), 120 + k * 260); avisa(lugarDe(f.grupo.position).n, 2200); }
  } else if (ev.k === "avienta") { if (ev.j === yo) { vibra(0.8, 200); if (!manda && mio) empujar(mio, ...ev.v); }
  } else if (ev.k === "heroe" && f) {
    const mia = ev.j === yo, l = mia ? 0 : lejos;
    if (ev.arma === "sable" && ev.h === "golpe") { f.pega = 0.42; f.tajo = ev.s; truena(2600, 0.16, 0.18, l); for (const id of ev.q) { const g = figuras.get(id)?.grupo.position; if (g) sables.choca(P.copy(g).add(C.set(0, 1.6, 0)), colorSable(f.personaje), l); } if (mia) { vibra(ev.q.length ? 0.8 : 0.25, 90); if (ev.q.length) tiembla = Math.max(tiembla, 0.14); } }
    else if (ev.h === "choca") { for (const id of ev.q) { const g = figuras.get(id); if (g) sables.choca(P.copy(f.boca).lerp(g.boca, 0.5), colorSable(g.personaje), l); } if (mia || ev.q.includes(yo)) { vibra(0.9, 140); tiembla = Math.max(tiembla, 0.2); } }
    else if (ev.h === "golpe") { f.pega = 0.42; truena(ev.q.length ? 420 : 1300, 0.2, ev.q.length ? 0.6 : 0.16, l); for (const id of ev.q) { const g = figuras.get(id)?.grupo.position; if (g) { P.copy(g).add(C.set(0, 1.5, 0)); nube(P, "fuego", { a: 0.7, b: 2.2, dura: 0.16, op: 1, color: HEROE.martillo.color }); nota(1480, 0.3, 0.12 / (1 + l / 9)); } } if (mia) { vibra(ev.q.length ? 0.9 : 0.3, 110); if (ev.q.length) tiembla = Math.max(tiembla, 0.18); } }
    else if (ev.h === "lanza") { f.lanza = 0.3; heroe.lanza(ev, f, l); if (mia) vibra(0.5, 90); }
    else if (ev.h === "prepara") { heroe.prepara(ev.a[0], ev.s); truena(3000, 0.9, 0.25, l); nota(110, 0.9, 0.16 / (1 + l / 9)); }
    else if (ev.h === "rafaga") { efectos.haz(f.boca, C.set(...ev.a[0]), HEROE[ev.arma].color, 0.07, 0.16); truena(ev.arma === "repulsor" ? 2200 : 3600, 0.18, 0.3, l); nota(ev.arma === "repulsor" ? 520 : 990, 0.12, 0.1 / (1 + l / 9)); if (mia) vibra(0.4, 80); }
    else { f.pega = 0.3; heroe.rayo(ev.a[0], Math.min(l, camera.position.distanceTo(P.set(...ev.a[0])))); tiembla = Math.max(tiembla, 0.6 / (1 + P.set(...ev.a[0]).distanceTo(camera.position) / 14)); if (mia) vibra(1, 260); }
  } else if (ev.k === "derriba") { rompe.derriba(ev, p => Math.hypot(p.x - camera.position.x, p.z - camera.position.z)); paseantes.espanta(ev.o[0], ev.o[1], 14, 3);
  } else if (ev.k === "rompe") {
    quitaRotas(ev.b); const b = CAJAS[ev.b[0]], p = { x: b.x, y: b.y + 0.8, z: b.z }, l = ev.j === yo ? 0 : lejos, auto = b.tipo === "auto"; saltan(p, 22, auto ? [0xd3402f, 0x2c6fb5, 0x3a3f45, 0xcfd6dd] : [0xa8743f, 0x8a5a2a, 0xc99a5b], 9, 0.9); truena(auto ? 210 : 420, 0.7, 1, l); if (auto) nota(1700, 0.2, 0.1 / (1 + l / 9));
    for (let i = 0; i < 10; i++) nube(P.set(p.x + (Math.random() - 0.5) * b.w, p.y + Math.random(), p.z + (Math.random() - 0.5) * b.d), "humo", { v: new T.Vector3((Math.random() - 0.5) * 4, 1.5, (Math.random() - 0.5) * 4), a: 0.6, b: 2.6, dura: 0.8, op: 0.5, color: 0x8d857a }); tiembla = Math.max(tiembla, 0.45 / (1 + l / 8)); if (ev.j === yo) vibra(1, 200);
  } else if (ev.k === "esquiva" && f) { const g = f.grupo.position, l = ev.j === yo ? 0 : lejos; for (let i = -1; i <= 1; i++) nube(P.set(g.x + i * 0.5, g.y + 1.4, g.z), "brasa", { a: 1.1, b: 0.1, dura: 0.22, op: 0.9, color: PROTA.flash.color }); nota(1760, 0.07, 0.1 / (1 + l / 9)); if (ev.j === yo) vibra(0.2, 40);
  } else if (ev.k === "frena" && f && f.armaId === "sable") { const l = ev.j === yo ? 0 : lejos, c = colorSable(f.personaje), de = figuras.get(ev.a); sables.choca(f.boca, c, l); if (de) efectos.haz(f.boca, C.copy(de.grupo.position).add(C2.set(0, 1.6, 0)), c, 0.05, 0.14); if (ev.j === yo) vibra(0.4, 70);
  } else if (ev.k === "frena" && f) { const l = ev.j === yo ? 0 : lejos; heroe.frena(f.boca, ev.n, ev.roto, l); if (ev.j === yo) { vibra(ev.roto ? 1 : 0.4, ev.roto ? 350 : 80); if (ev.roto) avisa("Se rompió tu escudo"); } if (ev.roto) noticia(`Se rompió el escudo de ${nombreDe(ev.j)}`);
  } else if (ev.k === "roto") { if (f) { saltan(f.boca, 22, [HEROE[ev.arma].color, 0x8d96a3, 0x3a3f45], 6, 0.9); truena(700, 0.35, 0.5, ev.j === yo ? 0 : lejos); } if (ev.j === yo) avisa(`Se rompió: ${ARMAS[ev.arma].nombre}`);
  } else if (ev.k === "aviso") { if (ev.que === "suministros") { avisa("Bajan suministros: míralos en el mapa", 3400); [392, 523, 659].forEach((h, i) => setTimeout(() => nota(h, 0.22), i * 120)); } else noticia(`${nombreDe(ev.j)} abrió la bóveda`);
  } else if (ev.k === "cartuchos") { if (ev.j === yo) { nota(520, 0.08); noticia("Recogiste cartuchos"); }
  } else if (ev.k === "toma") { const a = ARMAS[ev.arma].nombre; noticia(`${nombreDe(ev.j)} trae: ${a}`); if (ev.j === yo) { if (ev.g) guarda(ev.arma); else avisa(HEROE[ev.arma]?.que || a, 4200); [523, 784, 1047].forEach((h, i) => setTimeout(() => nota(h, 0.25), i * 90)); vibra(0.6, 200); } else if (lejos < 50 && rival(ev.j)) avisa(`${nombreDe(ev.j)} trae: ${a}`, 1800);
  } else if (ev.k === "dano") {
    if (f) saltan({ x: f.grupo.position.x, y: f.grupo.position.y + 1.6, z: f.grupo.position.z }, 3 + Math.min(9, Math.round(ev.n / 9)), ev.esc ? 0x4bb4ff : [f.color, 0xffffff], 3.4, 0.6); if (f) f.duele = Math.min(1, f.duele + ev.n / 45);
    if (ev.de === yo) { if (f && ev.j !== yo) marca(ev); relanza($("golpe"), "ya" + (ev.cab ? " cab" : "")); nota(ev.cab ? 1250 : 820, 0.07); } if (ev.j === yo) { relanza($("herido"), "ya"); truena(500, 0.14, 0.3); vibra(0.55, 110); }
  } else if (ev.k === "baja") {
    if (ev.j === yo) cayo = performance.now(); const g = figuras.get(ev.de); if (f && g && g !== f) f.empuje = f.grupo.position.clone().sub(g.grupo.position).setY(0).normalize();
    if (f) { saltan(f.grupo.position, 16, [f.color, 0xffcf2e, 0x2b2f36, 0xffffff], 6, 1.1); truena(900, 0.4, 0.45, lejos); }
    noticia(ev.de ? `${nombreDe(ev.de)} desarmó a ${nombreDe(ev.j)}` : defensa() ? `El Centinela desarmó a ${nombreDe(ev.j)}` : tam > 1 ? `${nombreDe(ev.j)} quedó fuera` : `La zona desarmó a ${nombreDe(ev.j)}`);
    if (ev.de === yo) avisa(`Desarmaste a ${nombreDe(ev.j)}`);
  } else if (ev.k === "noquea") {
    if (f) { saltan(f.grupo.position, 8, [f.color, 0xffcf2e], 4, 0.7); truena(700, 0.3, 0.35, lejos); } noticia(ev.de ? `${nombreDe(ev.de)} noqueó a ${nombreDe(ev.j)}` : `${defensa() ? "El Centinela" : "La zona"} noqueó a ${nombreDe(ev.j)}`);
    if (ev.j === yo) { vibra(1, 320); nota(190, 0.5, 0.2); } else if (ev.de === yo) avisa(`Noqueaste a ${nombreDe(ev.j)}`); else if (!rival(ev.j)) { avisa(`Noquearon a ${nombreDe(ev.j)}. Levántalo`, 2600); nota(300, 0.35, 0.18); }
  } else if (ev.k === "levanta") {
    if (f) for (let i = 0; i < 10; i++) { const a = i * 0.628; nube(P.set(f.grupo.position.x + Math.cos(a) * 0.7, f.grupo.position.y + 0.3, f.grupo.position.z + Math.sin(a) * 0.7), "brasa", { v: new T.Vector3(0, 2.6, 0), a: 0.4, b: 0.1, dura: 0.7, op: 0.9, color: 0x7df0a0 }); }
    if (!rival(ev.j)) { nota(660, 0.14); setTimeout(() => nota(880, 0.25), 110); avisa(ev.j === yo ? `${nombreDe(ev.de)} te levantó` : `${nombreDe(ev.j)} volvió`); }
  } else if (ev.k === "cofre") { cajitas.abre(ev.i, null, reglas.pelea === "poderes" ? [ev.extra] : [ev.arma, ev.extra]); if (ev.j === yo) { const extra = { botiquin: "botiquín", escudo: "escudo", batarang: "3 batarangs", pym: "partículas Pym" }[ev.extra]; if (ev.g) guarda(ev.arma); else avisa(reglas.pelea === "poderes" ? extra[0].toUpperCase() + extra.slice(1) : `${ARMAS[ev.arma].nombre} y ${extra}`); nota(660, 0.12); setTimeout(() => nota(990, 0.2), 90); } }
  else if (ev.k === "cura" && ev.j === yo) nota(740, 0.3);
  else if (ev.k === "vacia" && ev.j === yo) { truena(5000, 0.05, 0.3); nota(180, 0.08, 0.1); avisa(sinCartuchos() ? "Sin cartuchos" : "Recarga", 900); }
}
/** Lo que hace el Centinela: el módulo lo dibuja; aquí, los avisos y lo que es mío. */
function sucesoGigante(ev) {
  gigantes.suceso(ev, vista?.am, camera.position); const t = performance.now();
  if (ev.h === "dano") {
    if (ev.j !== yo) return; const m = marcaJefe, buena = ev.p === 3, pierna = ev.p < 2; m.n = t - m.t < 700 && m.p === ev.p ? m.n + ev.n : ev.n; m.t = t; m.p = ev.p; const b = m.el.firstElementChild; b.textContent = m.n; b.className = ""; void b.offsetWidth; b.className = "sale" + (buena ? " cab" : pierna ? "" : " poco");
    relanza($("golpe"), "ya" + (buena ? " cab" : "")); nota(buena ? 1250 : pierna ? 820 : 430, 0.07);
  } else if (ev.h === "llega") { avisa("¡Ahí viene el Centinela!", 3200); noticia("Llegó un Centinela"); paseantes.espanta(ev.a[0], ev.a[2], 60, 12); }
  else if (ev.h === "apunta") { if (ev.j === yo) { avisa("¡Te está apuntando! Cúbrete", 1500); vibra(0.7, 260); relanza($("herido"), "ya"); } }
  else if (ev.h === "pisa" || ev.h === "onda") paseantes.espanta(ev.a[0], ev.a[2], 30, 6);
  else if (ev.h === "cae") { avisa("¡Cayó! Denle al núcleo", 2600); noticia(ev.j ? `${nombreDe(ev.j)} lo tumbó` : "El Centinela cayó"); }
  else if (ev.h === "muere") { avisa("¡Centinela destruido!", 2600); if (ev.j) noticia(`${nombreDe(ev.j)} dio el último golpe`); }
}
// Daño que hago: el número y lo que le queda, sobre el rival. Los tiros seguidos se suman.
const marcas = new Map(); let cayo = -1e9, tiembla = 0, lejosAire = 0;
function marca(ev) {
  let m = marcas.get(ev.j); const t = performance.now(); if (!m) { const el = document.createElement("div"); el.className = "marca"; el.append(document.createElement("b"), document.createElement("i"), document.createElement("i")); $("danos").append(el); marcas.set(ev.j, m = { el, n: 0, t: -1e9 }); }
  m.n = t - m.t < 700 ? m.n + ev.n : ev.n; m.t = t; const b = m.el.firstElementChild; b.textContent = m.n; b.className = ""; void b.offsetWidth; b.className = "sale" + (ev.cab ? " cab" : ev.esc ? " esc" : "");
}
const marcaJefe = (() => { const el = document.createElement("div"); el.className = "marca jefe"; el.append(document.createElement("b")); el.hidden = true; $("danos").append(el); return { el, n: 0, t: -1e9, p: 0 }; })();
function pintarMarcas(t) {
  { const m = marcaJefe, a = vista.am?.[0]; m.el.hidden = !a || t - m.t > 900 || vista.fase !== "juego"; if (!m.el.hidden) { gigantes.parte(a, m.p, P).project(camera); if (P.z > 1) m.el.hidden = true; else m.el.style.transform = `translate(${((P.x + 1) / 2 * innerWidth).toFixed(1)}px,${Math.max(90, (1 - P.y) / 2 * innerHeight).toFixed(1)}px)`; } }
  for (const [id, m] of marcas) {
    const f = figuras.get(id), j = vista.j.find(x => x.id === id), va = t - m.t < 2200 && f && j && vista.fase === "juego"; if (va) P.copy(f.grupo.position).setY(f.grupo.position.y + (j.vivo ? j.al : 2) + 0.55).project(camera); m.el.hidden = !va || P.z > 1; if (m.el.hidden) continue;
    m.el.style.transform = `translate(${((P.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - P.y) / 2 * innerHeight).toFixed(1)}px)`; const [, e, v] = m.el.children; e.style.setProperty("--k", j.escudo / 100); v.style.setProperty("--k", j.no ? j.no / duraNoqueo(j.nq) : j.vida / vidaDe(j.id)); m.el.classList.toggle("fin", !j.vivo);
  }
}
// Compañeros: su nombre y su vida se ven siempre, aunque los tape una pared; fuera de cuadro, se quedan en la orilla.
const aliados = new Map();
function pintarAliados() {
  if (!enEquipos()) return; const X = innerWidth, Y = innerHeight, puestos = [];
  for (const j of vista.j) {
    if (j.id === yo || rival(j.id)) continue; let m = aliados.get(j.id); if (!m) { const el = document.createElement("div"); el.append(document.createElement("b"), document.createElement("i")); el.firstChild.textContent = nombreDe(j.id); el.append(document.createElement("em")); $("aliados").append(el); aliados.set(j.id, m = el); }
    m.hidden = !j.vivo || j.ca === 1 || vista.fase !== "juego" || sigue?.id === j.id || (j.no && caidoCerca?.id === j.id); /* a su lado ya lo dice el aviso */ if (m.hidden) continue;
    P.set(j.x, j.y + j.al + 0.5, j.z); const lejos = P.distanceTo(camera.position), atras = C.copy(P).sub(camera.position).dot(D) < 0; P.project(camera); if (atras) { P.x *= -1; P.y = -1; }
    /* son muchos: solo los cercanos que se ven, y siempre quien pide ayuda */ if (defensa() && !j.no && (atras || lejos > 90 || Math.abs(P.x) > 1)) { m.hidden = true; continue; }
    let y = Math.max(Y * 0.16, Math.min(Y * 0.74, (1 - P.y) / 2 * Y)); const x = Math.max(56, Math.min(X - (y < Y * 0.45 ? 66 + $("mapa").offsetWidth : 56), (P.x + 1) / 2 * X)); /* sin tapar el mapa */ while (puestos.some(p => Math.abs(p[0] - x) < 70 && Math.abs(p[1] - y) < 36)) y += 37; puestos.push([x, y]); m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    m.className = j.no ? "caido" : ""; m.children[1].style.setProperty("--k", j.no ? (j.le || j.no / duraNoqueo(j.nq)) : j.vida / vidaDe(j.id)); pon(m.children[2], j.no ? (j.le ? "Lo levantan" : `Noqueado ${Math.ceil(j.no)}`) : lejos > 14 ? `${Math.round(lejos)} m` : "");
  }
}
function relanza(el, clase) { el.className = ""; void el.offsetWidth; el.className = clase; }

// ================= Controles =================
const teclas = new Set(), mouse = { tira: false, mira: false }, dedo = { x: 0, z: 0, tira: false, mira: false }; let conMando = false, pausa = false;
const usa = si => { if (conMando !== si) { conMando = si; document.body.classList.toggle("mando", si); armasHud = ""; pintaControles(); tutorial?.pinta(); } };
const jugando = () => fase !== "menu";
let sens = Math.max(0.4, Math.min(2.2, Number(guardado("alv-arena-sens")) || 1)), invertido = guardado("alv-arena-invertir") === "si";
/** Gira la mira. Con acercamiento gira menos, en la misma proporción que se ve más grande. */
let miro = 0;
const FOV = 62, tanF = f => Math.tan(f * Math.PI / 360); let fov = FOV;
function gira(dx, dy) { if (dx || dy) miro = performance.now(); const s = sens * (tanF(fov) / tanF(FOV)) ** 0.85; yaw -= dx * s; pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch - dy * s * (invertido ? -1 : 1))); }
function cambiaArma(paso) { const y = vista?.j.find(j => j.id === yo); if (!y) return; if (y.vh) { mando.radio++; return; } const l = misArmas(y); mando.arma = l[(l.indexOf(y.arma) + paso + l.length) % l.length]; }
/** Las que trae, en orden: la suya, las de cofre, la de héroe y los accesorios. */
const misArmas = y => [...y.armas].sort((a, b) => a - b), miCarga = () => gente.find(g => g.id === yo) || {};
const nombreArma = i => (i === 0 && miCarga().propio?.nombre) || ARMAS[LISTA_ARMAS[i]].nombre, fotoDe = i => fotoArma(renderer, i === 0 && miCarga().propio && miCarga().propio.de !== "arma" ? { martillo: "martillo" }[miCarga().propio.de] || (miCarga().propio.tipo === "bate" ? "batarang" : "propio") : LISTA_ARMAS[i], (i === 0 && miCarga().propio?.color) || "");
// Rueda para elegir arma: dejando presionado el botón de arma (o Tab). La partida sigue mientras.
const rueda = { si: false, x: 0, y: 0, sel: 0, l: [], n: 0, fija: false };
function abreRueda() {
  const y = vista?.j.find(j => j.id === yo); if (!y?.vivo || y.no || y.ca || pausa || vista.fase !== "juego" || peleaSinArma(y)) return; const l = misArmas(y), n = 1 + CUPO[miCarga().mochila ? "mochila" : "sin"]; Object.assign(rueda, { si: true, x: 0, y: 0, l, n, sel: Math.max(0, l.indexOf(y.arma)), fija: false });
  $("rueda").replaceChildren(...Array.from({ length: n }, (_, i) => { const b = document.createElement("button"), a = i / n * Math.PI * 2; b.style.setProperty("--x", Math.sin(a).toFixed(3)); b.style.setProperty("--y", (-Math.cos(a)).toFixed(3)); if (l[i] === undefined) { b.disabled = true; b.textContent = "Libre"; return b; } b.dataset.i = i; const f = new Image(); f.src = fotoDe(l[i]); f.alt = ""; b.append(f, nombreArma(l[i])); return b; }), Object.assign(document.createElement("p"), { textContent: miCarga().mochila ? "Tu mochila" : "Lo que cargas" })); $("rueda").hidden = false; pintaRueda();
}
function pintaRueda() { const { x, y, n, l } = rueda; if (Math.hypot(x, y) > 0.45) { let mejor = rueda.sel, cual = -2; for (let i = 0; i < l.length; i++) { const a = i / n * Math.PI * 2, c = (x * Math.sin(a) - y * Math.cos(a)) / Math.hypot(x, y); if (c > cual) { cual = c; mejor = i; } } if (mejor !== rueda.sel) nota(700, 0.04, 0.05); rueda.sel = mejor; } $("rueda").querySelectorAll("button").forEach((b, i) => b.classList.toggle("va", i === rueda.sel)); }
function cierraRueda(toma) { if (!rueda.si) return; rueda.si = false; $("rueda").hidden = true; if (toma && rueda.l[rueda.sel] !== undefined) mando.arma = rueda.l[rueda.sel]; }
const parate = () => { mando.postura = 0; };
/** Un toque agacha o levanta; dejarlo presionado, acuesta. */
let tAgacha = 0; /** Un toque agacha; dos seguidos ruedan o esquivan hacia donde empuja la palanca. */
const volando = () => !!vista?.j.find(j => j.id === yo)?.vo; // en el aire ese botón baja
const agacha = () => { if (volando()) return; const t = performance.now(); if (t - tAgacha < 330) { tAgacha = 0; mando.rueda++; mando.postura = 0; return; } tAgacha = t; mando.postura = mando.postura ? 0 : 1; corriendo = false; }, acuesta = () => { if (volando()) return; mando.postura = mando.postura === 2 ? 0 : 2; corriendo = false; };
const salta = () => { if (enAuto()) return; if (mando.postura) parate(); else mando.salta++; }, corre = si => { corriendo = si; if (si) { parate(); mando.camina = false; } }, camina = () => { mando.camina = !mando.camina; corriendo = false; };
const cambiaVista = () => { primera = !primera; mando.primera = primera; guardado("alv-arena-vista", primera ? "primera" : "tercera"); avisa(primera ? "Primera persona" : "Tercera persona", 900); };
/** Segundos para que se abran los poderes. */
const faltaPoder = t => Math.max(0, (3000 + Number(reglas.espera) * 1000 - t) / 1000);
/** Usa el poder. Si todavía no se puede, dice por qué. */
function usaPoder() {
  const c = manda ? arena?.jugadores.find(j => j.id === yo) : mio, y = vista?.j.find(j => j.id === yo), p = poderAhora(y); if (!c || !p || !y?.vivo || y.no || y.ca || vista.fase !== "juego") return;
  if (puedeForma(c, y.curando) || puedePoder(c, mando, y.curando)) { mando.poder++; if (mando.postura && p.clase === "vuelo") parate(); return; }
  avisa(c.baila > 0 ? "Bailando no puedes" : c.mudo > 0 ? `Sin poderes ${Math.ceil(c.mudo)}` : c.alzado > 0 ? "Te tienen en el aire" : reglas.pelea === "armas" ? "Partida de solo armas" : !c.conPoder ? `${p.nombre} en ${reloj1(faltaPoder(vista.t))}` : c.recargaRayo > 0 ? "Recargando el rayo" : p.clase === "laser" && !c.activo && c.carga < LASER.minimo ? "Sin rayo: recarga" : c.puesta > 0 && !p.clase ? (c.forma === "fuego" ? "Dispara para lanzar fuego" : `${p.nombre}: aprovecha`) : c.activo > 0 && !p.cada ? `${p.nombre}: ya lo traes puesto` : c.activo > 0 && c.pausa > 0 ? `${p.nombre} en ${Math.ceil(c.pausa)}` : !c.activo && c.carga < (p.clase === "laser" ? LASER.minimo : 1) ? `${p.nombre} en ${reloj1((1 - c.carga) * p.recarga)}` : y.curando ? "Primero termina de curarte" : c.trepa || c.escala >= 0 ? "Aquí no puedes usarlo" : c.cubre && APUNTA.has(p.clase) ? "Asómate para usarlo" : "Apunta a algo más cerca", 900); nota(170, 0.12);
}
const HACE = { KeyB: usaPoder, KeyC: agacha, KeyZ: acuesta, KeyX: camina, KeyV: cambiaVista, KeyT: () => buscaRival(), Space: salta };
const TOQUES = { KeyR: "recarga", KeyE: "usa", KeyQ: "cura", KeyG: "cubre", KeyF: "tiros" };
addEventListener("keydown", e => { if (!jugando() || e.target.tagName === "INPUT") return; usa(false); if (burlas.abierta && e.code === "Escape") return burlas.cierra(false); if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) return ponPausa(!pausa); if (CEJAS[e.code] && !e.repeat && !(pausa && !panel.abierto)) { if (panel.cual === CEJAS[e.code]) panel.cierra(); else abrePanel(CEJAS[e.code]); return; } if (panel.abierto && panel.mando(e.code)) return e.preventDefault(); if (pausa) { const d = { ArrowUp: "arr", ArrowDown: "aba", ArrowLeft: "izq", ArrowRight: "der" }[e.code]; if (d || e.code === "Enter") e.preventDefault(); if (d) mueveFoco(d); else if (e.code === "Enter" && !e.repeat) foco()?.click(); return; } if (!e.repeat && (burlas.tecla(e.code) || final.tecla(e.code))) return e.preventDefault(); if (["Space", "ArrowUp", "ArrowDown", "Tab"].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === "Tab") abreRueda(); teclas.add(e.code); if (TOQUES[e.code]) mando[TOQUES[e.code]]++; HACE[e.code]?.(); if (e.code === "ShiftLeft") parate(); const y = vista?.j.find(j => j.id === yo), n = /^Digit[1-9]$/.test(e.code) && y ? misArmas(y)[e.code[5] - 1] : undefined; if (n !== undefined) mando.arma = n; });
addEventListener("keyup", e => { teclas.delete(e.code); if (e.code === "Tab") cierraRueda(true); }); addEventListener("blur", () => { cierraRueda(false); teclas.clear(); mouse.tira = mouse.mira = false; });
if (!DEDO) {
  addEventListener("mousemove", e => { if (burlas.abierta) burlas.mueve(e.movementX, e.movementY); else if (rueda.si) { const l = Math.max(1, Math.hypot(rueda.x + e.movementX / 70, rueda.y + e.movementY / 70)); rueda.x = (rueda.x + e.movementX / 70) / l; rueda.y = (rueda.y + e.movementY / 70) / l; pintaRueda(); } else if (jugando() && !pausa) { gira(e.movementX * 0.0023, e.movementY * 0.0023); } });
  addEventListener("mousedown", e => { if (!jugando() || pausa || e.target.closest("button")) return; despertarAudio(); usa(false); if (burlas.abierta) return burlas.cierra(true); if (!document.pointerLockElement) try { $("lienzo").requestPointerLock?.()?.catch?.(() => {}); } catch { /* sin permiso */ } if (e.button === 0) { mouse.tira = true; mando.tiros++; } if (e.button === 2) mouse.mira = true; });
  addEventListener("mouseup", e => { if (e.button === 0) mouse.tira = false; if (e.button === 2) mouse.mira = false; }); addEventListener("contextmenu", e => e.preventDefault());
  addEventListener("wheel", e => { if (jugando()) cambiaArma(e.deltaY > 0 ? 1 : -1); }, { passive: true });
}
// Dedos: la mitad izquierda mueve, la derecha mira; los botones también giran la cámara si se arrastran.
const toques = new Map(), PAL = $("palanca");
addEventListener("pointerdown", e => {
  if (e.pointerType === "mouse" || !jugando() || e.target.closest("#centro, .final-ui")) return; despertarAudio(); document.body.classList.add("dedo"); if (burlas.abierta) return burlas.cierra(false); if (rueda.si) { const i = e.target.closest("[data-i]")?.dataset.i; if (i) rueda.sel = Number(i); cierraRueda(!!i); return; } const b = e.target.closest("[data-t]")?.dataset.t;
  const t = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, b, anda: !b && e.clientX < innerWidth * 0.42 }; toques.set(e.pointerId, t);
  if (b === "tira") { dedo.tira = true; mando.tiros++; } else if (b === "salta") salta(); else if (b === "agacha") { t.desde = performance.now(); t.larga = setTimeout(() => { acuesta(); t.larga = 0; }, 350); } else if (b === "corre") corre(!corriendo); else if (b === "vista") cambiaVista(); else if (b === "mira") { dedo.mira = !dedo.mira; e.target.classList.toggle("on", dedo.mira); } else if (b === "arma") { t.larga = setTimeout(() => { t.larga = 0; t.rueda = true; abreRueda(); }, 260); } else if (b === "poder") usaPoder(); else if (b === "mochila") abrePanel("mochila"); else if (b === "burla") burlas.abre(); else if (b) mando[b]++;
});
addEventListener("pointermove", e => { const t = toques.get(e.pointerId); if (!t) return; if (t.rueda) { rueda.x = (e.clientX - t.x0) / 60; rueda.y = (e.clientY - t.y0) / 60; if (rueda.si) pintaRueda(); return; } if (t.anda) { const dx = (e.clientX - t.x0) / 56, dy = (e.clientY - t.y0) / 56, l = Math.max(1, Math.hypot(dx, dy)); dedo.x = dx / l; dedo.z = -dy / l; PAL.firstElementChild.style.transform = `translate(${dedo.x * 42}px,${-dedo.z * 42}px)`; } else { const k = 0.0052 * (blanco ? 0.7 : 1); gira((e.clientX - t.x) * k, (e.clientY - t.y) * k); }; t.x = e.clientX; t.y = e.clientY; });
const suelta = e => { const t = toques.get(e.pointerId); if (!t) return; toques.delete(e.pointerId); if (t.anda) { dedo.x = dedo.z = 0; PAL.firstElementChild.style.transform = ""; } if (t.b === "tira") dedo.tira = false; if (t.larga) { clearTimeout(t.larga); if (t.b === "arma") cambiaArma(1); else agacha(); } if (t.rueda && Math.hypot(rueda.x, rueda.y) > 0.45) cierraRueda(true); }; addEventListener("pointerup", suelta); addEventListener("pointercancel", suelta);
// Una llamada o cambiar de app no siempre avisa que se levantó el dedo: se quedaba caminando o disparando.
const sueltaTodo = () => { for (const [id, t] of [...toques]) { clearTimeout(t.larga); t.larga = 0; suelta({ pointerId: id }); } }; addEventListener("blur", sueltaTodo); document.addEventListener("visibilitychange", () => { if (document.hidden) sueltaTodo(); });
// Control: el mismo reparto que ALVacío (mandos-locales.js) con los cambios que cada quien hizo en Configuración → Mando.
//   A salta o trepa · B agacha (sostenido, acuesta) · X abre o recarga · Y cambia de arma · B dos toques rueda · LB busca rival (apuntar) · RB se cubre (cubrirse) · RT dispara · LT mira
//   L3 corre · R3 poder · cruceta: izquierda y derecha arma, arriba caminar, abajo cura · SELECT primera o tercera persona · START pausa
const PAD = ["a", "b", "x", "y", "lb", "rb", "lt", "rt", "sel", "start", "l3", "r3", "arriba", "abajo", "izq", "der"];
let antes = new Set(), aFondo = 0, empujaMira = 0, bDesde = 0, yDesde = 0, selDesde = 0, dirMenu = null, dirDesde = 0;
/** Palanca redonda: zona muerta pequeña, fina cerca del centro y completa en la orilla. */
const palanca = (x, y, curva) => { const l = Math.hypot(x, y), k = Math.max(0, Math.min(1, (l - 0.13) / 0.8)); return l < 1e-3 ? [0, 0, 0] : [x / l * k ** curva, y / l * k ** curva, k]; };
function vibra(fuerte, ms) { if (!conMando) return; try { controlAhora()?.vibrationActuator?.playEffect?.("dual-rumble", { duration: ms, strongMagnitude: fuerte, weakMagnitude: Math.min(1, fuerte * 1.4) })?.catch?.(() => {}); } catch { /* no vibra */ } }
const controlAhora = () => [...(navigator.getGamepads?.() || [])].find(p => p?.connected);
/** Un cuadro del control. En los menús mueve el foco; en la partida devuelve lo que se sostiene. */
function leerControl(dt) {
  const c = enOrden(controlAhora() ?? null); if (!c) { antes = new Set(); return null; }
  // Un gatillo justo a la mitad y sin apretar es que el control todavía no manda nada.
  const aj = ajustesMando(), fis = new Set(PAD.filter((_, i) => c.buttons[i] && (c.buttons[i].pressed || (c.buttons[i].value > 0.2 && c.buttons[i].value !== 0.5)))), nuevos = [...fis].filter(b => !antes.has(b)); antes = fis;
  if (nuevos.length || c.axes.slice(0, 4).some(a => Math.abs(a) > 0.35)) usa(true);
  const [i, d] = aj.zurdo ? [2, 0] : [0, 2], [mx, my, ml] = palanca(c.axes[i] || 0, c.axes[i + 1] || 0, 1);
  const enMenu = fase === "menu" || pausa || finVisto;
  if (enMenu) {
    if (nuevos.length) despertarAudio();
    const va = ml < 0.6 ? null : Math.abs(mx) > Math.abs(my) ? (mx > 0 ? "der" : "izq") : my > 0 ? "aba" : "arr", t = performance.now();
    if (!va) dirMenu = null; else if (va !== dirMenu || t - dirDesde > 330) { dirMenu = va; dirDesde = t; if (panel.cual !== "mapa") mueveFoco(va); }
    for (const b of nuevos) { if (panel.abierto) { if (b === "lb" || b === "rb") { panel.mueve(b === "lb" ? -1 : 1); continue; } if (b === "sel" || b === "start") { panel.cierra(); continue; } if (panel.mando(b)) continue; } const m = delMenu(b, aj.menus); if (["arr", "aba", "izq", "der"].includes(m)) mueveFoco(m); else if (m === "x") foco()?.click(); else if (b === "start") { if (pausa) ponPausa(false); else (visible($("empezar")) || visible($("crear")) || document.querySelector("#centro button"))?.click(); } else if (m === "o" && pausa) ponPausa(false); }
    return null;
  }
  const hace = b => enElJuego(b, aj.juego), ap = new Set([...fis].map(hace));
  for (const f of nuevos) {
    const b = hace(f);
    if (burlas.abierta) { if (b === "b") burlas.cierra(false); continue; }
    if (final.boton(b, f)) continue;
    if (b === "a") { if (!enAuto()) salta(); } else if (b === "b") bDesde = performance.now(); else if (b === "x") { const v = vista?.j.find(j => j.id === yo); if (v?.vh ? !(v.vh[1] && v.balas < ARMAS[LISTA_ARMAS[v.arma]].cargador) : cofreAlcance >= 0 || caidoCerca || sueltaAlcance || autoAlcance) mando.usa++; else mando.recarga++; } else if (b === "y") yDesde = performance.now(); else if (f === "der") cambiaArma(1); else if (f === "izq") cambiaArma(-1); else if (b === "rb") mando.cubre++; else if (b === "lb") buscaRival(); else if (f === "r3") usaPoder();
    else if (f === "rt") mando.tiros++; else if (f === "l3") corre(!corriendo); else if (f === "arriba") arribaDesde = performance.now(); else if (f === "abajo") mando.cura++; else if (b === "sel") selDesde = performance.now(); else if (b === "start") { ponPausa(true); return null; }
  }
  // Cruceta arriba: un toque sigue siendo caminar; sostenida abre las burlas y al soltar sale la elegida.
  if (arribaDesde && !fis.has("arriba")) { if (burlas.abierta) burlas.cierra(true); else camina(); arribaDesde = 0; } else if (arribaDesde && !burlas.abierta && performance.now() - arribaDesde > 280 && !burlas.abre()) arribaDesde = 0;
  if (burlas.abierta && arribaDesde) { burlas.apunta(c.axes[d] || 0, c.axes[d + 1] || 0); return { x: mx, z: -my, tira: false, mira: false, sube: 0 }; }
  if (selDesde && performance.now() - selDesde > 320) { selDesde = 0; abrePanel("mapa"); return null; } if (selDesde && !ap.has("sel")) { selDesde = 0; cambiaVista(); }
  if (bDesde && performance.now() - bDesde > 350) { acuesta(); bDesde = 0; } else if (bDesde && !ap.has("b")) { agacha(); bDesde = 0; }
  if (yDesde && !ap.has("y")) { if (rueda.si) cierraRueda(true); else cambiaArma(1); yDesde = 0; } else if (yDesde && !rueda.si && performance.now() - yDesde > 230) { abreRueda(); if (!rueda.si) yDesde = 0; }
  if (rueda.si) { rueda.x = c.axes[d] || 0; rueda.y = c.axes[d + 1] || 0; pintaRueda(); return { x: mx, z: -my, tira: false, mira: fis.has("lt"), sube: 0 }; }
  // Mirar: a medio recorrido ya responde; a fondo acelera, y junto a un rival frena solo mientras no se empuja a fondo.
  const [x, y, l] = palanca(c.axes[d] || 0, c.axes[d + 1] || 0, 1.45); empujaMira = l; aFondo = l > 0.95 && !fis.has("lt") ? Math.min(1, aFondo + dt * 4) : 0;
  const freno = blanco && l < 0.9 ? 0.7 : 1; gira(x * dt * (3.7 + 2.3 * aFondo) * freno, y * dt * 2.5 * freno);
  if (l > 0 || ml > 0) sigueBlanco();
  return { x: mx, z: -my, tira: fis.has("rt"), mira: fis.has("lt"), sube: ap.has("a") - ap.has("b") };
}

// ---------- Ayuda para apuntar (control y dedos; el ratón va solo) ----------
let blanco = null, iman = null, ultimoRival = null, ultimoGiro = 0, miraba = false;
const oculto = j => j.oc > 0 || (j.ac > 0 && poderDeJ(j.id)?.clase === "invisible");
/** Rivales a la vista, con cuánto hay que girar para tenerlos en el centro de la mira. */
function rivalesALaVista() {
  if (!vista || vista.fase !== "juego" || !vista.j.find(j => j.id === yo)?.vivo) return [];
  return vista.j.filter(j => rival(j.id) && j.vivo && !j.ca && !oculto(j)).map(j => {
    const medio = j.y + (j.al ?? ALTO) * 0.55, d = new T.Vector3(j.x, medio, j.z).sub(camera.position), l = d.length(); d.divideScalar(l);
    const y = Math.atan2(d.x, d.z), p = Math.asin(Math.max(-1, Math.min(1, d.y)));
    // Rumbo desde mi cuerpo: la cámara se mueve al girar y, medido desde ella, la ayuda respondía a mi propio giro.
    const u = vista.j.find(k => k.id === yo), cy = Math.atan2(j.x - u.x, j.z - u.z), cp = Math.atan2(medio - ojosDe({ ...u, alto: u.al }).y, Math.hypot(j.x - u.x, j.z - u.z));
    return { id: j.id, l, y, p, cy, cp, dy: vuelta(yaw, y) * Math.cos(pitch), dp: p - pitch, ve: l < 60 && rayoMapa(camera.position, d, l) > l - 0.8 };
  }).concat((vista.am || []).flatMap(a => puntosGigante(gigante(a))).map(o => {
    const d = new T.Vector3(o.x, o.y, o.z).sub(camera.position), l = d.length(); d.divideScalar(l); const y = Math.atan2(d.x, d.z), p = Math.asin(Math.max(-1, Math.min(1, d.y))), u = vista.j.find(k => k.id === yo);
    return { id: o.id, l, y, p, cy: Math.atan2(o.x - u.x, o.z - u.z), cp: Math.atan2(o.y - ojosDe({ ...u, alto: u.al }).y, Math.hypot(o.x - u.x, o.z - u.z)), dy: vuelta(yaw, y) * Math.cos(pitch), dp: p - pitch, ve: l < 60 && rayoMapa(camera.position, d, l) > l - 1.8 };
  })).filter(r => r.ve).map(r => ({ ...r, err: Math.hypot(r.dy, r.dp) }));
}
function buscaBlanco() { const b = rivalesALaVista().filter(r => r.err < 0.035 + Math.atan(1 / r.l)).sort((a, b) => a.err - b.err)[0] || null; blanco = b ? { ...b, antes: blanco?.id === b.id ? { y: blanco.cy, p: blanco.cp } : null } : null; }
/** Con el rival junto a la mira, acompaña parte de su movimiento. */
function sigueBlanco() { if (!blanco?.antes) return; yaw += vuelta(blanco.antes.y, blanco.cy) * 0.55; pitch += (blanco.cp - blanco.antes.p) * 0.45; blanco.antes = null; }
/** LB: voltea hacia el rival más cercano a la mira; otra vez, al siguiente. */
function buscaRival() { const l = rivalesALaVista().filter(r => Math.abs(r.dy) < 1.5).sort((a, b) => a.err - b.err), t = performance.now(); if (!l.length) return avisa("Sin rivales a la vista", 700); const r = t - ultimoGiro < 2500 ? l.find(x => x.id !== ultimoRival) || l[0] : l[0]; ultimoRival = r.id; ultimoGiro = t; iman = { id: r.id, hasta: t + 260 }; }
function pasoIman(dt) {
  // Al poner la mira con un rival casi enfrente, la acaba de acomodar.
  if (mando.mira && !miraba && (conMando || dedo.mira)) { const r = rivalesALaVista().sort((a, b) => a.err - b.err)[0]; if (r && r.err < 0.17) iman = { id: r.id, hasta: performance.now() + 170 }; } miraba = mando.mira;
  if (!iman) return; if (conMando && empujaMira > 0.6) { iman = null; return; } const r = rivalesALaVista().find(x => x.id === iman.id); if (!r || performance.now() > iman.hasta) { iman = null; return; }
  const k = 1 - Math.exp(-dt * 20); yaw += vuelta(yaw, r.y) * k; pitch += r.dp * k;
}

// ---------- Menús con el control ----------
const visible = el => (el && !el.disabled && el.getClientRects().length ? el : null);
const zona = () => (panel.abierto ? $("panel") : graficos.abierto ? $("graficos") : pausa ? $("pausa") : fase === "menu" ? $("menu") : $("centro"));
const opciones = () => [...zona().querySelectorAll("button,input")].filter(visible);
const foco = () => { const o = opciones(); return o.find(x => x.classList.contains("foco")) || o.find(x => x.id === "empezar" || x.id === "crear") || o[0] || null; };
function ponFoco(el) { document.querySelectorAll(".foco").forEach(x => x.classList.remove("foco")); if (!el) return; el.classList.add("foco"); el.scrollIntoView({ block: "nearest", inline: "nearest" }); }
function mueveFoco(d) {
  const de = foco(); if (!de) return; if (!de.classList.contains("foco")) return ponFoco(de); const a = de.getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2, h = d === "der" || d === "izq", s = d === "der" || d === "aba" ? 1 : -1;
  if (h && de.dataset.ajuste) return ajusta(de, s); if (graficos.abierto) { const o = opciones(); return ponFoco(o[o.indexOf(de) + s] || de); } /* dos columnas: izquierda y derecha cambian el valor, así que arriba y abajo recorren todo */
  const l = opciones().map(o => { const b = o.getBoundingClientRect(), x = b.x + b.width / 2 - ax, y = b.y + b.height / 2 - ay; return { o, v: (h ? x : y) * s, w: Math.abs(h ? y : x) }; }).filter(x => x.o !== de && x.v > 4 && (!h || x.w < a.height)).sort((x, y) => (x.v + x.w * (h ? 3 : 0.3)) - (y.v + y.w * (h ? 3 : 0.3)));
  if (l[0]) { ponFoco(l[0].o); if (l[0].o.role === "option") l[0].o.click(); }
}
function ajusta(el, s, vuelta) { if (hud.ajusta(el, s, vuelta) || graficos.ajusta(el, s)) return; if (el.dataset.ajuste === "sens") { sens = Math.round(Math.max(0.4, Math.min(2.2, sens + s * 0.1)) * 10) / 10; guardado("alv-arena-sens", String(sens)); } else { invertido = !invertido; guardado("alv-arena-invertir", invertido ? "si" : "no"); } pintaAjustes(); }
const textoSens = () => `Sensibilidad ${Math.round(sens * 10)}`, textoInv = () => `Arriba y abajo: ${invertido ? "al revés" : "normal"}`;
function pintaAjustes() { for (const [id, t] of [["sens", textoSens], ["inv", textoInv]]) document.querySelectorAll(`[data-ajuste=${id}]`).forEach(el => { el.textContent = t(); }); }
/** La partida es de todos y no se detiene: la pausa solo suelta tu control. */
/** El panel detiene tu mando como la pausa; con SELECT sostenido o con la tecla de cada ceja. */
const CEJAS = { KeyM: "mapa", KeyI: "mochila", KeyO: "jugadores" };
const panel = crearPanel({ caja: $("panel"), alCambiar: si => { pausa = si; teclas.clear(); mouse.tira = mouse.mira = false; if (si) document.exitPointerLock?.(); } });
// La mochila: lo que se pide viaja en el mando, como cualquier otro botón.
const miEstado = () => vista?.j.find(j => j.id === yo), reservaDe = y => { const k = CON_CARTUCHO.indexOf(LISTA_ARMAS[y.arma]); return k < 0 ? -1 : y.mo?.r[k] ?? -1; }, sinCartuchos = () => { const y = miEstado(); return !!y && reservaDe(y) === 0; };
const botin = crearBotin({ scene, cajitas, panel, yo: () => { const y = miEstado(); return y && { ...y, personaje: gente.find(g => g.id === yo)?.personaje }; }, pide: (hace, obj) => { if (obj === 90 && hace === 0) mando.cura++; else { mando.bolsa++; mando.obj = hace * 100 + obj; } }, foto: i => fotoDe(i), nombre: i => nombreArma(i), cierra: () => panel.cierra() });
final.ceja(panel);
const radar = crearRadar({ scene, camera, panel, graficos, guardado, abre: () => abrePanel("mapa"), audio: () => (audio && audio.state === "running" && !FONDO ? { ctx: audio, ruido } : null), enviar: (d, para) => canal?.enviar("radar", para ? { ...d, para } : d),
  info: () => ({ sigue, yo: miId, yaw, tam: defensa() ? 4 : tam, cofres, rival, oculto, manda, gente, equipoDe, enJuego: fase !== "menu" && vista?.fase === "juego" }) });
function abrePanel(id) { cierraRueda(false); if (!jugando() || finVisto || graficos.abierto) return; panel.abre(id); }
function ponPausa(si) { if (panel.abierto) return panel.cierra(); if (!si && graficos.abierto) return graficos.cierra(); cierraRueda(false); if (si && (!jugando() || finVisto)) return; pausa = si; $("pausa").hidden = !si; teclas.clear(); mouse.tira = mouse.mira = false; if (si) { document.exitPointerLock?.(); pintaAjustes(); ponFoco($("seguir")); } }
// La pantalla no se apaga a media partida, ni en el celular ni en la que transmite.
let cerrojo = null; async function despierta() { if (FONDO || document.hidden || cerrojo || !jugando() || !("wakeLock" in navigator)) return; try { cerrojo = await navigator.wakeLock.request("screen"); cerrojo.addEventListener("release", () => { cerrojo = null; }); } catch { cerrojo = null; } }
document.addEventListener("visibilitychange", () => void despierta()); addEventListener("pointerdown", () => void despierta());
// El gesto de «atrás» se confunde con la palanca y sacaba de la partida: ahora abre la pausa.
let guardia = false; if (DEDO && ALV) { addEventListener("pointerup", () => { if (!guardia && jugando()) { guardia = true; history.pushState({ alvJuego: 1 }, ""); } }); addEventListener("popstate", () => { guardia = false; ponPausa(true); }); }
$("seguir").onclick = () => ponPausa(false);
const mueveSens = (s, vuelta) => { sens = Math.round((vuelta && sens >= 2.2 ? 0.4 : Math.max(0.4, Math.min(2.2, sens + s * 0.1))) * 10) / 10; guardado("alv-arena-sens", String(sens)); };
hud.cejas(panel, { abre: abrePanel, controles: () => pintaControles(), datos: () => { const y = miEstado(), g = miCarga(); if (!y) return null; const p = poderAhora(y); return { id: yo, nombre: g.nombre, personaje: fichas?.get(g.personaje)?.ficha.nombre || g.nombre, vida: y.vida, tope: vidaDe(yo), escudo: y.escudo, bajas: y.bajas, poder: reglas.pelea === "armas" ? "" : p?.nombre || "", que: reglas.pelea === "armas" || !p?.clase ? "" : PODER[p.clase]?.que || "", estilo: GOLPE[estiloDeJ(yo)]?.nombre || "Sin golpe especial" }; },
  ajustes: [{ id: "sens", texto: textoSens, mueve: mueveSens }, { id: "inv", texto: textoInv, mueve: () => { invertido = !invertido; guardado("alv-arena-invertir", invertido ? "si" : "no"); } }] });
function salirPartida() { if (ALV) return salirDeAlv(); if (manda) aMenu(); else { canal?.enviar("adios"); location.href = location.pathname; } }
$("salir").onclick = () => { ponPausa(false); salirPartida(); };

function leerMandos(dt) {
  buscaBlanco(); const k = c => (teclas.has(c) ? 1 : 0), g = leerControl(dt); gira((k("ArrowRight") - k("ArrowLeft")) * dt * 2.2, (k("ArrowDown") - k("ArrowUp")) * dt * 1.4); if (toques.size) sigueBlanco();
  let x = k("KeyD") - k("KeyA") + dedo.x + (g?.x || 0), z = k("KeyW") - k("KeyS") + dedo.z + (g?.z || 0); const l = Math.max(1, Math.hypot(x, z)); x /= l; z /= l;
  // La mira no se mueve al disparar: solo el arma patea.
  Object.assign(mando, { mx: x, mz: z, yaw, pitch, primera, tira: mouse.tira || dedo.tira || !!g?.tira || teclas.has("KeyF"), mira: mouse.mira || dedo.mira || !!g?.mira, corre: teclas.has("ShiftLeft") || corriendo, sube: Math.sign(k("Space") - k("KeyC") + (g?.sube || 0) + [...toques.values()].reduce((s, t) => s + (t.b === "salta") - (t.b === "agacha"), 0)) });
  if (corriendo && (Math.hypot(x, z) < 0.3 || mando.mira || mando.tira || pausa)) corriendo = false; // correr se suelta solo al frenar o apuntar
  if (peleaSinArma(vista?.j.find(j => j.id === yo))) mando.mira = mando.primera = false; // sin arma no hay mira, y se ve desde afuera
  const yo1 = vista?.j.find(j => j.id === yo); if (yo1 && (esHeroe(LISTA_ARMAS[yo1.arma]) || (yo1.arma === 0 && miCarga().propio?.de === "martillo"))) mando.primera = false; // se juegan viéndose de cuerpo entero
  // Si el arma cambió sola (una caja, un escudo roto), el mando se entera: si no, el siguiente cambio se perdía.
  if (!yo1 || yo1.arma === mando.arma || yo1.hf > 0 || yo1.pr > 0) armaMal = 0; else if ((armaMal += dt) > 0.6) { armaMal = 0; mando.arma = yo1.arma; }
  if (rueda.si) { mando.tira = false; if (!yo1?.vivo || yo1.no) cierraRueda(false); }
  mando.freno = false;
  if (yo1?.vh && !yo1.vh[1]) { // al volante: gatillos o pedales, palanca y freno de mano
    const p = tablero.pisa; Object.assign(mando, { mz: Math.max(-1, Math.min(1, z + (g?.tira ? 1 : 0) - (g?.mira ? 1 : 0) + (p.acelera ? 1 : 0) - (p.reversa ? 1 : 0))), freno: mando.sube > 0 || !!p.mano, tira: false, mira: false, corre: false }); }
  if (pausa) Object.assign(mando, { mx: 0, mz: 0, tira: false, mira: false, corre: false, sube: 0, freno: false }); pasoIman(dt); mando.yaw = yaw; mando.pitch = pitch; if (window.__arena.fijo) Object.assign(mando, window.__arena.fijo);
}

// ================= Cuadro por cuadro =================
let tFoco = 0, abreFov = 0, sinCajas = true, sueltaAlcance = null, armaMal = 0; let vista = null, enemigo = false, tapada = false, lente = false, cofreAlcance = -1, caidoCerca = null, sigue = null, previo = performance.now(), lentos = 0, calmaHasta = 0, cuadros = 0, tMedida = previo;
const ojo = new T.Vector3(); window.__arena = { get vista() { return vista; }, get yo() { return yo; }, get arena() { return arena; }, get figuras() { return figuras; }, get gente() { return gente; }, mando, get mio() { return mio; }, fps: 0, mundo, renderer, scene, camera, graficos, mirar: (a, b) => { yaw = a; pitch = b; }, foto: null };
// ---------- Autos ----------
const gigantes = crearGigantes({
  scene, nube, saltan, col, truena, nota, aro: efectos.aro,
  tiemble(v, lejos, ms) { const f = v * Math.max(0, 1 - lejos / 65); if (f > 0.03) { tiembla = Math.max(tiembla, f); vibra(Math.min(1, f), ms); } },
  async figura(id) { const m = await bajando, p = m.get(id); return p ? FigurasMJ.crear(p.ficha, { base: p.base, idFigura: "gigante-" + id, poderes: [] }) : null; },
});
const autosVista = crearAutosVista({ scene, nube, saltan, truena, audio: () => audio }), piloto = crearPiloto();
const tablero = crearTablero({ alEstacion: () => mando.radio++ });
let autoAntes = 0, yawAuto = 0, autoAlcance = null;
const enAuto = () => !!vista?.j.find(j => j.id === yo)?.vh;
/** Dibuja los autos, sienta a quien va dentro, hace que la vista siga al volante y pone la radio. */
function ponAutos(y, dt, t) {
  gigantes.pon(vista.am, dt, t, camera.position);
  autosVista.pon(vista.au, manda ? null : piloto.auto, dt, t, camera.position);
  for (const j of vista.j) { const o = j.vh && autosVista.de(j.vh[0]); if (!o) continue; Object.assign(j, lugarEn(o, j.vh[1]), { vx: 0, vz: 0, vy: 0, piso: true, rumboAuto: o.yaw }); if (!j.vh[1]) Object.assign(j, { yaw: o.yaw, pitch: 0, mira: false }); }
  const o = y?.vh && autosVista.de(y.vh[0]), maneja = !!o && !y.vh[1];
  if (maneja) { // la mirada gira con el auto y regresa atrás de él si no la mueves
    if (autoAntes !== o.id) { yaw = o.yaw; pitch = 0; } else { yaw += vuelta(yawAuto, o.yaw); if (Math.abs(o.v) > 3 && performance.now() - miro > 900) { yaw += vuelta(yaw, o.yaw) * (1 - Math.exp(-dt * 3)); pitch *= Math.exp(-dt * 3); } }
    autoAntes = o.id; yawAuto = o.yaw;
  } else autoAntes = 0;
  autoAlcance = y?.vivo && !y.vh && !y.no && !y.ca && !y.tf ? autoJunto(vista.au, y) || null : null;
  // La radio: la de tu auto; si no, la del más cercano, bajito.
  let r = o, cerca = o ? 1 : 0; if (!r && sigue) { let m = 14; for (const a of autosVista.todos.values()) { const l = Math.hypot(a.x - sigue.x, a.z - sigue.z); if (a.estacion && !a.civil && a.lugares.some(i => i >= 0) && l < m) { m = l; r = a; cerca = 0.35 * (1 - l / 14); } } }
  const suena = r ? Math.max(0, vista.t - r.desde) / 1000 : 0; autosVista.radio.pon(r && vista.fase === "juego" && !FONDO ? r.estacion : 0, suena, cerca);
  tablero.pinta(!!o && y.vivo, maneja, o ? autosVista.radio.texto(o.estacion, suena) : "");
}
/** Las copias de Loki: figuras suyas que ya se bajaron al empezar y solo se asoman cuando hacen falta. */
function ponCopias(dt) {
  for (const [id, f] of copias) {
    const [de, n] = id.split("~"), j = vista.j.find(x => x.id === de); if (!j) continue; const s = vista.fase === "juego" && vista.pr?.s.find(s => vista.j[s[1]]?.id === de && s[2] === +n), va = !!s, base = { ...j, pt: undefined, pa: undefined, oc: 0, tf: 0, tr: 0, cu: null, ru: 0, sa: 0, cq: null, ga: null, fr: 0, ac: 0, no: 0, ay: null, vo: 0, hf: 0, pr: 0, fa: 0, al: ALTO, ta: 1, vida: 100, escudo: 0, mira: false, as: false, recargando: false, curando: false, vivo: true, pitch: 0 };
    if (!va) { f.copia = null; f.poner({ ...base, ca: 1 }, dt, "juego"); ponEspalda(scene, f, [], { ver: false, talla: 1, lejos: 99 }); continue; }
    const [, , , x, y, z, vx, vz, r] = s, c = f.copia?.id === s[0] ? f.copia : (f.copia = { id: s[0], x, y, z }), k = manda ? 1 : 1 - Math.exp(-dt * 12); c.x += vx * dt * (1 - k); c.z += vz * dt * (1 - k); c.x += (x - c.x) * k; c.y += (y - c.y) * k; c.z += (z - c.z) * k;
    const e = { ...base, x: c.x, y: c.y, z: c.z, vx, vz, vy: 0, piso: true, ca: 0, yaw: r }; f.poner(e, dt, "juego"); ponEspalda(scene, f, espaldaDe(f, e), { mochila: f.mochila, ver: true, talla: 1, lejos: f.grupo.position.distanceTo(camera.position) });
  }
}
function cuadro(t) {
  requestAnimationFrame(cuadro); const dt = Math.min(0.1, (t - previo) / 1000); previo = t;
  cuadros++; if (t - tMedida > 2000) { const fps = cuadros * 1000 / (t - tMedida); window.__arena.fps = Math.round(fps); cuadros = 0; tMedida = t; if (jugando() && !document.hidden && fps < 40 && nitidez > 0.7 && t > calmaHasta && ++lentos >= 2) { lentos = 0; if (graficos.auto) graficos.baja(); } }
  if (fase === "menu") { leerControl(dt); const a = t / 9000; camera.position.set(Math.cos(a) * 0.62 * MEDIO, 0.26 * MEDIO, Math.sin(a) * 0.62 * MEDIO); camera.lookAt(0, 0, 0); pared.visible = false; luzEn(0, 0); mundo.dibujar(t); return; }
  leerMandos(dt); if (!manda) pasoPropio(dt); vista = vistaAhora(); if (!vista) { mundo.dibujar(t); return; }
  const y = vista.j.find(j => j.id === yo); ponAutos(y, dt, t); if (y && !y.vh && !manda && mio && y.vivo && y.ca !== 1 && mio.cae !== 1 && vista.fase === "juego") Object.assign(y, { x: mio.x, y: mio.y, z: mio.z, vx: mio.vx, vy: mio.vy, vz: mio.vz, piso: mio.piso, pa: undefined, ...poseDe(mio), al: mio.alto });
  if (y) { y.yaw = yaw; y.pitch = pitch; y.mira = mando.mira; }
  const enPodio = vista.fase === "fin" && vista.t - vista.desde > (defensa() ? 4200 : 2300); podio.g.visible = enPodio; if (enPodio) podio.acomoda(vista); document.body.classList.toggle("final", enPodio);
  for (const j of vista.j) { j.recargando = j.recarga > vista.t; j.curando = j.cura > vista.t; if (j.pa !== undefined) { j.tr = 2; j.cu = j.pa; } /* Venom en la pared: postura de escalera */ const f = figuras.get(j.id); if (f) { f.poner(j, dt, vista.fase); } }
  ponCopias(dt);
  // Fuera de la pelea se sigue a quien queda (cambia solo si lo desarman).
  if (y && (y.vivo || t - cayo < 2300)) sigue = y; else { const v = final.aQuienSigo(vista, y, sigue); if (v) sigue = v; } // primero, su equipo
  // Transmisión: se pasa de una persona a otra y la cámara voltea con ella.
  if (TRANSMITE && sigue) { if (t - tFoco > 12000 || !sigue.vivo) { tFoco = t; const vivos = vista.j.filter(j => j.vivo), l = vivos.filter(j => !gente.find(g => g.id === j.id)?.cpu), de = l.length ? l : vivos; sigue = de[(de.findIndex(j => j.id === sigue.id) + 1) % de.length] || sigue; } const k = 1 - Math.exp(-dt * 5); yaw += vuelta(yaw, sigue.yaw) * k; pitch += ((sigue.pitch || 0) - pitch) * k; }
  if (sigue) {
    const id = LISTA_ARMAS[sigue.arma], ar = ARMAS[id], pone = sigue === y && mando.mira && !y.no && !y.ay && !y.recargando && !y.curando && !y.tr; mira = Math.max(0, Math.min(1, mira + (pone ? dt : -dt) * 1000 / ar.apuntaMs));
    if (enPodio) podio.camara(t, dt);
    else if (vista.fase === "fin" && vista.am) { /* el gigante estalla, o celebra: que se vea entero */ const g = gigante(vista.am[0]), o = { x: g.x, y: 8, z: g.z }, a = Math.atan2(camera.position.x - g.x, camera.position.z - g.z) + dt * 0.12, r = { x: Math.sin(a), y: 0, z: Math.cos(a) }, l = Math.max(12, Math.min(25, rayoMapa(o, r, 26) - 1)); ojo.set(g.x + r.x * l, 7.5, g.z + r.z * l); camera.position.lerp(ojo, Math.min(1, dt * 4)); camera.lookAt(g.x, 5.5, g.z); }
    else if (vista.fase === "fin" || !sigue.vivo) { const a = t / 2600; const o = { x: sigue.x, y: sigue.y + 2.4, z: sigue.z }, r = { x: Math.sin(a), y: 0, z: Math.cos(a) }, l = Math.max(1.6, Math.min(6, rayoMapa(o, r, 6.4) - 0.4)); ojo.set(o.x + r.x * l, o.y, o.z + r.z * l); camera.position.lerp(ojo, Math.min(1, dt * 3)); camera.lookAt(sigue.x, sigue.y + 1.5, sigue.z); }
    else if (sigue.vh && autosVista.de(sigue.vh[0]) && !sigue.vh[1]) { camaraAuto(camera, autosVista.de(sigue.vh[0]), sigue === y ? yaw : autosVista.de(sigue.vh[0]).yaw, sigue === y ? pitch : 0, dt, (o, d, max) => rayoMapa(o, d, max)); lente = false; }
    else if (sigue.ca === 1) { const l = 42; camera.position.set(sigue.x - Math.sin(yaw) * Math.cos(pitch - 0.3) * l, sigue.y + 3 - Math.sin(pitch - 0.3) * l, sigue.z - Math.cos(yaw) * Math.cos(pitch - 0.3) * l); camera.lookAt(sigue.x, sigue.y + 3, sigue.z); lejosAire = 14; }
    else {
      const cuerpo = { ...sigue, alto: sigue.al }, uno = !sigue.ca && !sigue.no && !sigue.ay && !figuras.get(sigue.id)?.burla && enPrimera(sigue === y && mando.primera, id, mira); if (sigue === y && uno !== eraUno) { conservaPunto(cuerpo, eraUno, uno); eraUno = uno; Object.assign(sigue, { yaw, pitch }); } const c = camaraDe(cuerpo, sigue.yaw, sigue.pitch, mira, uno); ojosK = Math.max(0, Math.min(1, ojosK + (uno ? dt : -dt) * 9));
      camera.position.copy(v3(c.pos)); if (ojosK > 0 && ojosK < 1) camera.position.lerp(v3(camaraDe(cuerpo, sigue.yaw, sigue.pitch, mira, !uno).pos), uno ? 1 - ojosK : ojosK);
      // En el aire la cámara se aleja, para ver a dónde cae o vuela.
      lejosAire += ((sigue.vh ? 3 : sigue.ca ? 6 : sigue.cq ? 2.5 : sigue.vo && !(sigue === y && mando.mira) ? 3 : 0) - lejosAire) * (1 - Math.exp(-dt * 3)); if (!uno && lejosAire > 0.05) { const at = { x: -c.dir.x, y: -c.dir.y, z: -c.dir.z }, l = Math.max(0, Math.min(lejosAire, rayoMapa(camera.position, at, lejosAire + 0.4) - 0.4)); camera.position.addScaledVector(v3(at), l); }
      if (tiembla > 0.01) { camera.position.x += (Math.random() - 0.5) * tiembla * 0.5; camera.position.y += (Math.random() - 0.5) * tiembla * 0.5; tiembla *= Math.exp(-dt * 5); }
      camera.lookAt(C.copy(camera.position).add(v3(c.dir))); const f = figuras.get(sigue.id); if (f && uno && ojosK > 0.6) f.enMano(camera, mira, t, Math.hypot(sigue.vx, sigue.vz)); else if (f && (uno || c.atras < 1.1)) f.grupo.visible = false;
      lente = ar.mira === "telescopio" && uno && mira > 0.6; if (lente && f?.arma) f.arma.visible = false;
    }
    const ft = window.__arena.foto; if (ft) { const o = ft.jefe && vista.am ? gigante(vista.am[0]) : sigue, a = o.yaw + ft.giro; camera.position.set(o.x + Math.sin(a) * ft.lejos, o.y + ft.alto, o.z + Math.cos(a) * ft.lejos); camera.lookAt(o.x, o.y + (ft.jefe ? 6.5 : 1.5), o.z); } // ver la figura de cerca al probar
    if (!enPodio) fov = Math.atan(tanF(FOV) / (1 + (ar.zoom - 1) * mira)) * 360 / Math.PI + 9 * abreFov; const rapido = sigue === y && (figuras.get(yo)?.corre > 0.5 || (y.vo && Math.hypot(y.vx, y.vz) > 12)) && !mando.mira; abreFov += ((rapido ? 1 : 0) - abreFov) * (1 - Math.exp(-dt * 5)); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); } luzEn(sigue.x, sigue.z);
  }
  // ¿La mira está sobre alguien a la vista? La pinta de rojo y frena un poco el giro.
  camera.getWorldDirection(D); let suLejos = 99; enemigo = !!y?.vivo && vista.j.some(j => { if (!rival(j.id) || !j.vivo || j.ca || oculto(j)) return false; C.set(j.x, j.y + j.al * 0.52, j.z).sub(camera.position); const l = C.dot(D); suLejos = l; return l > 1 && l < 60 && C.addScaledVector(D, -l).length() < j.al * 0.36 && rayoMapa(camera.position, D, l) >= l - 0.7; }); if (!enemigo && y?.vivo && vista.am) { const l = tocaGigante(camera.position, D, vista.am); enemigo = l < 90 && rayoMapa(camera.position, D, l) >= l - 0.1; }
  mando.jala = enemigo && suLejos < PODER.gancho.alcance;
  // La bala sale del cuerpo, no de la cámara: si algo la tapa antes de llegar a donde se apunta, la mira lo avisa.
  tapada = false; if (y?.vivo) { const yc = { ...y, alto: y.al }, a = camaraDe(yc, yaw, pitch, mira, enPrimera(mando.primera, LISTA_ARMAS[y.arma], mira)), o = { x: a.pos.x + a.dir.x * a.atras, y: a.pos.y + a.dir.y * a.atras, z: a.pos.z + a.dir.z * a.atras }, l = blanco ? blanco.l - a.atras : rayoMapa(o, a.dir, 60); P.copy(v3(ojosDe(yc))); C.set(o.x + a.dir.x * l, o.y + a.dir.y * l, o.z + a.dir.z * l).sub(P); const m = C.length(); tapada = rayoMapa(P, C.divideScalar(m), m) < m - 1; }
  protas.pon(vista.pr, dt, t, camera.position); protas.huellas(vista.j, sigue === y && y?.vivo && protaDeJ(yo) === "cazador" ? rival : null, dt); document.body.classList.toggle("noche", !!y?.vivo && vista.fase === "juego" && vista.j.some(j => j.vivo && j.tf > 0 && rival(j.id) && formaDeJ(j.id) === "noche")); const [zx, zz, zr] = vista.zona; pared.visible = zr > 0.05 && !enPodio && !defensa(); pared.position.set(zx, 20, zz); pared.scale.set(Math.max(0.01, zr), 1, Math.max(0.01, zr)); pared.material.uniforms.t.value = t / 1000;
  botin.cofres(vista, cofres); botin.paquetes(vista.pq || [], t); radar.suministros((vista.su || []).filter(([i]) => vista.cofres[i] !== 1).map(([, x, , z]) => ({ x, z, color: "#ffd400", nombre: "Suministros" })).concat((vista.am || []).map(gigante).filter(g => presente(g) && g.estado !== "muerto").map(g => ({ x: g.x, z: g.z, color: "#ff5ad1", nombre: "Centinela" })))); vista.cofres.forEach((a, i) => { if (a === 1) cajitas.abre(i); });
  const tiradas = vista.sueltas; tiradas.primera = sinCajas; sinCajas = false; heroe.pon(tiradas, LISTA_ARMAS, dt, t, camera.position, (x, z) => { if (vista.fase !== "juego") return; avisa(`Caja de héroe: ${lugarDe({ x, z }).n}`, 3400); [392, 523, 659].forEach((h, i) => setTimeout(() => nota(h, 0.22), i * 120)); });
  caidas.ponNave(vista.ruta, vista.t, t);
  // Quien queda fuera de la vista no se dibuja.
  camera.updateMatrixWorld(); VISTA.setFromProjectionMatrix(mtz.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!enPodio) for (const f of figuras.values()) if (f.id !== sigue?.id && f.grupo.visible) { ESFERA.center.copy(f.grupo.position); ESFERA.center.y += 1.4; if (!VISTA.intersectsSphere(ESFERA)) { f.grupo.visible = false; if (f.arma) f.arma.visible = false; } }
  for (const j of vista.j) { const f = figuras.get(j.id); if (f) caidas.puesto(f, j, f.info, j.id === yo, dt, t); }
  for (const j of vista.j) { const f = figuras.get(j.id); if (f) ponEspalda(scene, f, espaldaDe(f, j), { mochila: f.mochila, ver: j.vivo && !f.roto && f.prota !== "garras" && !(j.tf > 0 && FORMA[f.forma]?.ataque) && f.silueta !== 1, talla: j.ta || 1, lejos: f.grupo.position.distanceTo(camera.position), ...(grande(f.personaje) ? { atras: 0.75, ancho: 1.7 } : null) }); }
  for (const j of vista.j) { const f = figuras.get(j.id); if (f) efectos.puesto(f, j, poderDeJ(j.id), j.id === yo, dt, t); if (f) formas.puesto(f, j, f.forma, dt); if (f) rayoPuesto(f, j, dt, t); if (f) protas.puesto(f, j, dt, t, j.vivo && !j.ca && rival(j.id) && sigue === y && y?.vivo && !!((y.tf > 0 && ["noche", "caceria"].includes(formaDeJ(yo))) || j.vi === -1 || j.vi === (equipoDe(yo) ?? gente.findIndex(g => g.id === yo)) || (protaDeJ(yo) === "patriota" && Math.hypot(j.x - y.x, j.z - y.z) < RAYOS_X))); }
  pasoEfectos(dt); efectos.paso(dt); caidas.paso(dt); panel.paso(dt); radar.paso(dt, vista); formas.paso(dt); protas.paso(dt); heroe.paso(dt); sables.paso(dt, figuras, yo, camera.position); cajitas.paso(dt); tiros.paso(dt); rompe.rotas(vista.ro, vista.po); rompe.paso(dt); paseantes.paso(dt, vista.t, camera.position, { semilla: Math.abs(Math.round((vista.ruta?.[0] ?? 1) * 100)) + 1, cuantos: mundo.op.ciudadanos ? [0, 14, 24, 30][mundo.op.detalles] : 0, lejos: [0, 35, 55, 80][mundo.op.detalles], jugadores: vista.j, autos: vista.au }); mundo.dibujar(t); pintarMarcas(t); camera.getWorldDirection(D); pintarAliados(); pintarHud(y, t); final.paso(vista); if (burlas.abierta && (!y?.vivo || y.no || pausa || vista.fase !== "juego")) burlas.cierra(false);
}
/** Rayo continuo de Cíclope: de los ojos a donde apunta, mientras lo tenga prendido. */
function rayoPuesto(f, j, dt, t) {
  const p = poderDeJ(j.id), suyo = j.id === yo; if (p?.clase !== "laser" || !(j.ac > 0) || !j.vivo || j.tr || j.ru > 0 || !f.hu.cabeza || (!suyo && !f.grupo.visible)) return efectos.continuo(f);
  f.tiro = 0.3; const uno = suyo && ojosK > 0.6, cam = suyo && !window.__arena.foto ? { pos: camera.position, dir: camera.getWorldDirection(new T.Vector3()), atras: uno ? 0 : 4 } : camaraDe({ ...j, alto: j.al }, j.yaw, j.pitch, j.mira ? 1 : 0), desde = v3(cam.pos).clone().addScaledVector(v3(cam.dir), cam.atras), dir = v3(cam.dir).clone();
  const corta = (o, d, max) => { let l = rayoMapa(o, d, max); for (const x of vista.j) if (x.id !== j.id && x.vivo && !x.ca) l = Math.min(l, rayoCuerpo(o, d, { ...x, alto: x.al, talla: x.ta })); return l; };
  const meta = desde.addScaledVector(dir, corta(desde, dir, PODER.laser.alcance)), a = uno ? camera.position.clone().addScaledVector(dir, 0.6).addScaledVector(ARR, -0.12) : f.hu.cabeza.getWorldPosition(new T.Vector3()).addScaledVector(ARR, 0.34 * (j.ta || 1)), d = meta.clone().sub(a), l = d.length(); d.divideScalar(l); if (!uno) a.addScaledVector(d, 0.35);
  efectos.continuo(f, a, a.clone().addScaledVector(d, Math.max(0.3, Math.min(l, corta(a, d, l)))), p.color, dt);
  if (t - (f.zumba || 0) > 150) { f.zumba = t; const x = suyo ? 0 : a.distanceTo(camera.position); truena(4200, 0.2, 0.22, x); nota(180 + Math.random() * 14, 0.18, 0.06 / (1 + x / 9)); if (suyo) vibra(0.18, 120); }
}
/** Lo que trae y no está en la mano; la pistola, en su funda. */
function espaldaDe(f, j) { const l = []; for (const i of j.armas) { const a = LISTA_ARMAS[i]; if ((a === "pistola" && !j.li) || (i === j.arma && !j.gesto) || (a === "pistola" && f.propio && f.propio.de !== "arma") || (a === "hacha" && f.armaId === "hacha")) continue; l.push(a); } return l; }
// ---------- Podio: en el claro de una esquina, con la arena de fondo ----------
const podio = (() => {
  const g = new T.Group(), R = Math.PI / 4, puestos = [[0, 1.5, 0xe39a00, "festejo"], [2.7, 1, 0x7f8ba3, "saludo"], [-2.7, 0.65, 0xa5562a, "saludo"], [5.2, 0.16, 0x4a5170, "derrota"]];
  const botones = [];
  // El lugar despejado más cercano a la esquina de siempre: ni la tarima ni la cámara pueden quedar dentro de algo.
  const [PX, PZ] = (() => {
    const s = Math.SQRT1_2, libre = (x, z) => { for (let u = -7; u <= 7; u += 1.4) for (let w = -2; w <= 12; w += 1.4) { const a = x + (u + w) * s, b = z + (w - u) * s; if (CAJAS.some(c => c.y < 6 && c.y + c.h > 0.3 && Math.abs(c.x - a) < c.w / 2 + (c.tipo === "arbol" ? 2 : 0.8) && Math.abs(c.z - b) < c.d / 2 + (c.tipo === "arbol" ? 2 : 0.8))) return false; } return true; };
    for (let r = 0; r < 70; r += 3) for (let n = 0; n < Math.max(1, r * 2); n++) { const a = n / Math.max(1, r * 2) * Math.PI * 2, x = 37 + Math.cos(a) * r, z = 37 + Math.sin(a) * r; if (Math.abs(x) < MEDIO - 14 && Math.abs(z) < MEDIO - 14 && libre(x, z)) return [x, z]; }
    return [37, 37];
  })();
  for (const [x, h, c] of puestos) { const m = new T.MeshStandardMaterial({ color: col(c), roughness: 0.3 }), b = new T.Mesh(new T.BoxGeometry(2.4, h, 2.4).translate(x, h / 2, 0), m), s = mundo.juntar([-0.6, 0.6].flatMap(a => [-0.6, 0.6].map(d => [m, new T.CylinderGeometry(0.36, 0.36, 0.14, 20).translate(x + a, h + 0.07, d)]))); botones.push(b, ...s); }
  puestos.slice(0, 3).forEach(([x, h], i) => { const l = h * 0.86, n = new T.Mesh(new T.PlaneGeometry(l, l), new T.MeshBasicMaterial({ transparent: true, map: dibujo(128, (d, w) => { d.font = "italic 800 124px 'Barlow Condensed',sans-serif"; d.textAlign = "center"; d.textBaseline = "middle"; d.fillStyle = "#0d0e1a"; d.fillText(i + 1, w / 2, w / 2 + 8); }) })); n.position.set(x, h / 2, 1.21); g.add(n); });
  const solos = [...g.children, ...botones], tarima = (() => { const m = new T.MeshStandardMaterial({ color: col(0xe39a00), roughness: 0.3 }), t = new T.Group(), xs = [-4.2, -3, -1.8, -0.6, 0.6, 1.8, 3, 4.2]; t.add(new T.Mesh(new T.BoxGeometry(9.8, 1.2, 2.4).translate(0, 0.6, 0), m), ...mundo.juntar(xs.flatMap(x => [-0.6, 0.6].map(d => [m, new T.CylinderGeometry(0.36, 0.36, 0.14, 20).translate(x, 1.27, d)])))); return t; })();
  g.add(...botones, tarima); g.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; }); g.position.set(PX, 0, PZ); g.rotation.y = R; g.visible = false; scene.add(g);
  let papel = 0, medio = 0.75;
  return { g, R,
    /** Pone a cada quien en su lugar; el orden sale de cómo quedaron. */
    acomoda(v) {
      const en = (j, x, h, gesto) => Object.assign(j, { x: g.position.x + Math.cos(R) * x, y: h + 0.14, z: g.position.z - Math.sin(R) * x, yaw: R, pitch: 0, vx: 0, vz: 0, vy: 0, piso: true, al: ALTO, ta: 1, pr: 0, hf: 0, cu: null, tr: 0, ac: 0, fr: 0, tf: 0, fa: 0, ga: null, ru: 0, sa: 0, ca: 0, vo: 0, no: 0, ay: null, vivo: true, gesto }), grupo = enEquipos() && !!v.ganador;
      tarima.visible = grupo; solos.forEach(o => { o.visible = !grupo; }); medio = grupo ? 0 : 0.75;
      if (grupo) { const e = equipoDe(v.ganador), l = v.j.filter(j => equipoDe(j.id) === e); v.j.forEach(j => { if (!l.includes(j)) j.vivo = false; }); const cabe = Math.min(2.4, 8.6 / Math.max(1, l.length - 1)); return l.forEach((j, i) => en(j, (i - (l.length - 1) / 2) * cabe, 1.2, i % 2 ? "saludo" : "festejo")); } // el equipo completo, en una sola tarima
      const l = porPuesto(v), mia = l.findIndex(j => j.id === yo); if (mia > 3) l[3] = l[mia]; l.slice(0, 4).forEach((j, i) => { const [x, h, , gesto] = puestos[i]; en(j, x, h, v.ganador || i ? gesto : "derrota"); }); },
    camara(t, dt) { const a = R + Math.sin(t / 3600) * 0.16, l = 9.2; camera.position.set(PX + medio + Math.sin(a) * l, 2.7, PZ - medio + Math.cos(a) * l); camera.lookAt(PX + medio, 1.75, PZ - medio); fov = camera.fov = Math.min(85, Math.atan(tanF(46) * Math.max(1, 1.65 / camera.aspect)) * 360 / Math.PI); camera.updateProjectionMatrix(); if ((papel += dt) > 0.12) { papel = 0; for (let i = 0; i < 2; i++) saltan({ x: PX + (Math.random() - 0.5) * 8, y: 6, z: PZ + (Math.random() - 0.5) * 8 }, 1, [0xffcf2e, 0xe8343a, 0x4bb4ff, 0x4fd06a][Math.floor(Math.random() * 4)], 1.4, 0.85); } } };
})();
/** Al pasar del hombro a los ojos (telescopio o cambio de vista) la mira sigue en el mismo punto. */
function conservaPunto(c, antes, ahora) {
  const a = camaraDe(c, yaw, pitch, mira, antes), o = blanco ? blanco.l : a.atras + rayoMapa({ x: a.pos.x + a.dir.x * a.atras, y: a.pos.y + a.dir.y * a.atras, z: a.pos.z + a.dir.z * a.atras }, a.dir, 90), p = { x: a.pos.x + a.dir.x * o, y: a.pos.y + a.dir.y * o, z: a.pos.z + a.dir.z * o };
  for (let i = 0; i < 5; i++) { const n = camaraDe(c, yaw, pitch, mira, ahora).pos, dx = p.x - n.x, dz = p.z - n.z; if (Math.hypot(dx, dz) < 1) return; yaw += vuelta(yaw, Math.atan2(dx, dz)); pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, Math.atan2(p.y - n.y, Math.hypot(dx, dz)))); }
}

// ---------- HUD ----------
/** Lo último que se guardó sin cambiar lo de la mano. */ const guardada = { texto: "", hasta: 0 }, guarda = a => { const n = ARMAS[a].nombre; Object.assign(guardada, { texto: `${n} ${/a$/.test(n) ? "guardada" : "guardado"}`, hasta: performance.now() + 2600 }); };
const pon = (el, t) => { if (el.textContent !== t) el.textContent = t; }; let avisoAv = -1e9, hudT = 0, armasHud = "", poderHud = "", poderListo = false, formaHud = "", formaLista = false;
const NOMBRES_PAD = { l3: "L3", r3: "R3", arriba: "▲", abajo: "▼" };
/** El botón que hace algo, como se ve en lo que se está usando; en el control respeta los cambios de cada quien. */
const LUGAR = { a: "x", b: "o", x: "c", y: "t", lb: "l1", rb: "r1", lt: "l2", rt: "r2", start: "start", sel: "sel" }, TECLA = { a: "Espacio", x: "R", y: "Rueda", rb: "G", lb: "T", usa: "E", cura: "Q" };
const chapa = (b, tecla = b) => { const el = document.createElement("i"); if (conMando && NOMBRES_PAD[b]) { el.className = "tecla"; el.textContent = NOMBRES_PAD[b]; } else if (conMando) { const f = Object.keys(LUGAR).find(k => enElJuego(k, ajustesMando().juego) === b) || b; el.className = "btn" + (/\d|start|sel/.test(LUGAR[f]) ? " ancho" : ""); el.style.backgroundImage = `var(--btn-${LUGAR[f]}-img)`; } else { el.className = "tecla"; el.textContent = TECLA[tecla] || tecla; } return el; };
let avisoAhora = null;
/** Aviso con su botón: ponAviso("Abrir", "x", "usa"). En el celular basta el texto. */
function ponAviso(t, b = "", tecla = b) { const dedos = document.body.classList.contains("dedo") && !conMando, k = t + b + conMando + dedos; if (k === avisoAhora) return; avisoAhora = k; $("aviso").replaceChildren(...(t ? [...(b && !dedos ? [chapa(b, tecla)] : []), t] : [])); }
const CONTROLES = [["rt", "Dispara", "Clic"], ["lt", "Mira", "Clic der."], ["a", "Salta y trepa · en el aire, otro salto, vuela o se columpia · volando, sostenido sube"], ["l3", "Corre", "Shift"], ["arriba", "Camina", "X"], ["b", "Agacha · volando, sostenido baja", "C"], ["b", "Dos toques: rueda", "C"], ["b", "Sostenido: acuesta", "Z"], ["rb", "Cubrirse", "G"], ["x", "Abre o recarga", "E · R"], ["y", "Cambia de arma", "1 a 7"], ["y", "Sostenido: elige arma", "Tab"], ["lb", "Busca rival", "T"], ["r3", "Poder y transformación", "B"], ["abajo", "Cura", "Q"], ["arriba", "Sostenido: burlas", "H"], ["sel", "1.ª o 3.ª persona", "V"], ["sel", "Sostenido: mapa y mochila", "M · I"]];
function pintaControles() { document.querySelectorAll(".controles").forEach(c => c.replaceChildren(...CONTROLES.map(([b, t, k]) => { const s = document.createElement("span"); s.append(chapa(b, k), t); return s; }))); }
alCambiarEstilo(() => { avisoAhora = null; pintaControles(); }); addEventListener("gamepadconnected", () => { usa(true); pintaControles(); }); addEventListener("gamepaddisconnected", () => { usa(false); pintaControles(); if (jugando()) ponPausa(true); }); pintaControles();
let jefeHud = "";
/** La barra del Centinela: vida, piernas y qué hacer ahora. */
function pintaJefe(v) {
  const a = v.am?.[0], g = a && gigante(a), el = $("jefe"), ve = !!g && presente(g) && v.fase !== "cuenta" && !document.body.classList.contains("final"); el.hidden = !ve; if (!ve) return;
  const abierto = g.estado === "rodillas" && g.k > 0.5, que = vista.fase === "fin" && g.estado !== "muerto" ? "Ganó" : g.estado === "muerto" ? "Destruido" : g.estado === "llega" ? "Aterrizando" : abierto ? `¡Al núcleo! ${Math.ceil(g.falta)}` : g.estado === "levanta" ? "Se levanta: aléjate" : g.estado === "pisa" ? "Va a pisar" : g.estado === "apunta" || g.estado === "ojos" ? "Rayo de ojos" : "Rompe una pierna para tirarlo", clave = [g.vida, ...g.pies, que].join(); if (clave === jefeHud) return; jefeHud = clave;
  el.classList.toggle("abierto", abierto); el.style.setProperty("--k", Math.max(0, g.vida / g.vidaMax)); el.querySelectorAll("s").forEach((s, i) => { s.style.setProperty("--k", Math.max(0, g.pies[i])); s.classList.toggle("rota", g.pies[i] <= 0); }); pon(el.querySelector("em"), que);
}
function pintarHud(y, t) {
  // La abertura de la mira es la dispersión real en la pantalla. En primera persona, al apuntar se usa la mira del arma.
  const ar = y && ARMAS[LISTA_ARMAS[y.arma]], sinCanon = !!y && ((y.arma === 0 && miCarga().propio && miCarga().propio.de !== "arma") || y.arma > 6), porArma = mando.primera && mira > 0.8 && !sinCanon, sep = ar ? Math.max(3, (ar.abre + (ar.abreMira - ar.abre) * mira) * innerHeight / (2 * tanF(fov)) * (y.al < 1.4 * y.ta ? 0.55 : y.al < 2.2 * y.ta ? 0.75 : 1) * (y.piso ? 1 : 1.8)) : 9; $("mira").style.setProperty("--s", sep.toFixed(1) + "px");
  $("mira").className = [tapada && "tapada", enemigo && !tapada && "enemigo", ar && mira > 0.5 && (sinCanon ? "punto" : ar.mira)].filter(Boolean).join(" "); $("mira").style.visibility = y?.vivo && y.li && vista.fase !== "fin" && !y.tr && !lente && !(porArma && !tapada) ? "" : "hidden"; $("lente").hidden = !lente; $("lente").className = enemigo ? "enemigo" : "";
  if (t - hudT < 90) return; hudT = t; pintaJefe(vista); const v = vista, [zx, zz, zr, , , , cierra, hasta] = v.zona, seg = reloj1(Math.max(0, (hasta - v.t) / 1000));
  const gig = defensa() && v.am?.[0] && gigante(v.am[0]), espera = gig && gig.estado === "llega" && gig.falta <= 0; if (defensa()) pon($("vivos"), `En pie ${v.j.filter(j => j.vivo && !j.no).length} de ${v.j.length}`); else pon($("vivos"), `Quedan ${v.j.filter(j => j.vivo).length}${tam > 1 ? ` · Equipos ${new Set(v.j.filter(j => j.vivo).map(j => equipoDe(j.id))).size}` : ""} · Bajas ${y?.bajas ?? 0}`); pon($("zona"), y?.ca === 1 ? "En la nave" : defensa() ? (espera ? `Llega en ${reloj1(Math.max(0, LLEGA - (v.t - v.desde) / 1000))}` : reloj1(Math.max(0, (v.t - v.desde) / 1000))) : hasta < 0 ? "Zona cerrada" : cierra ? `La zona se cierra ${seg}` : `Zona en ${seg}`);
  const afuera = y?.vivo && !defensa() && Math.hypot(y.x - zx, y.z - zz) > zr; if (afuera) $("herido").className = "fuera"; else if ($("herido").className === "fuera") $("herido").className = "";
  if (y) {
    document.body.classList.toggle("noq", y.no > 0); hud.vida(yo, y.no ? Math.ceil(y.no) : y.vida, y.no ? duraNoqueo(y.nq) : vidaDe(yo), y.escudo, !!y.no);
    lentoSon = y.pt?.[1] > 0 ? 0.45 : 1; $("impulso").hidden = poderDeJ(yo)?.clase !== "laser"; hud.placa("impulso", y.im); $("impulso").classList.toggle("vacio", y.im < LASER.salto); hud.placa("aguante", y.ag); const propio = manda ? arena.jugadores.find(j => j.id === yo) : mio; $("aguante").classList.toggle("vacio", !!propio?.cansado); pon($("postura"), !y.vivo ? "" : y.no ? "Noqueado" : y.pt?.[8] > 0 ? "Aturdido" : y.pt?.[5] > 0 ? "En el aire" : y.pt?.[6] > 0 ? `Sin poderes ${Math.ceil(y.pt[6])}` : y.pt?.[3] > 0 ? `Bailando ${Math.ceil(y.pt[3])}` : y.pt?.[2] > 0 ? `Pegado al piso ${Math.ceil(y.pt[2])}` : y.pt?.[1] > 0 ? "En cámara lenta" : y.tf > 0 ? "" : y.fa > 0 ? "Cansado" : y.ca === 1 ? "" : y.ca ? "Cayendo" : y.cq ? "Columpiándote" : y.vo ? (protaDeJ(yo) === "cazador" ? `Jetpack ${reloj1(y.ac)}` : `${VUELO[miVuelo()]?.nombre || "Volando"} ${reloj1(y.gs * (VUELO[miVuelo()]?.seg || 0) / (protaDeJ(yo) === "acero" ? CANSA_VUELO : protaDeJ(yo) === "hierro" ? HIERRO.gasta : 1))}`) : y.tr ? "Trepando" : y.cu !== null ? "Cubierto" : mando.postura === 2 ? "Acostado" : mando.postura ? "Agachado" : y.an ? (y.an > 1 ? `${y.an} anillos` : "1 anillo") : propio?.corriendo ? "Corriendo" : mando.camina ? "Caminando" : "");
    const fo = FORMA[formaDeJ(yo)], llena = !!fo && y.fu >= 1 && y.tf <= 0, pd = poderAhora(y), laser = pd?.clase === "laser", falta = y.cp ? 0 : faltaPoder(v.t), listo = y.cp && !!pd?.clase && (laser ? !y.rr && y.pc > LASER.minimo : y.ac > 0 ? pd.cada > 0 && y.pz <= 0 : y.pc >= 1), toca = document.querySelector("[data-t=poder]");
    if (pd) { const k = !pd.clase ? 0 : falta ? 1 - falta / Math.max(1, Number(reglas.espera)) : y.rr ? 1 - y.rr / LASER.recarga : y.ac > 0 && !laser ? y.ac / Math.max(0.1, pd.dura) : y.pc, queda = falta ? reloj1(falta) : !y.cp ? "" : y.rr ? "Recargando" : laser ? reloj1(y.pc * pd.dura) : y.ac > 0 ? reloj1(y.ac) : y.pc < 1 ? reloj1((1 - y.pc) * pd.recarga) : "", cual = pd.nombre + listo + conMando + llena + queda; for (const el of [$("poder"), toca]) { const f = llena && el === toca; el.style.setProperty("--k", f ? 1 : k.toFixed(2)); el.style.setProperty("--p", f ? fo.color : pd.color); el.classList.toggle("listo", (listo && (laser || k > 0.98)) || f); el.classList.toggle("puesto", y.ac > 0); } pon(toca, llena ? fo.nombre.split(" ").pop() : "Poder"); $("poder").hidden = !pd.clase || reglas.pelea === "armas"; if (cual !== poderHud) { if (poderHud && listo && !poderListo && !finVisto) nota(990, 0.12, 0.07); poderListo = listo; poderHud = cual; $("poder").lastElementChild.replaceChildren(...(listo && !llena ? [chapa("r3", "B")] : []), queda ? `${pd.nombre} ${queda}` : pd.nombre); } }
    // Transformación: se llena jugando y, ya puesta, dice lo que le queda.
    $("forma").hidden = !fo || reglas.pelea === "armas"; document.body.classList.toggle("sin-arma", peleaSinArma(y)); if (fo) { const el = $("forma"), k = y.tf > 0 ? y.tf / duraDe({ forma: formaDeJ(yo), prota: protaDeJ(yo) }) : y.fu, nom = y.tf > 0 ? `${fo.nombre} ${reloj1(y.tf)}` : fo.nombre, cual = nom + llena + conMando; el.style.setProperty("--k", k.toFixed(2)); el.style.setProperty("--p", fo.color); el.classList.toggle("listo", llena); el.classList.toggle("puesto", y.tf > 0); if (cual !== formaHud) { if (llena && !formaLista) { [523, 659, 988].forEach((h, i) => setTimeout(() => nota(h, 0.2), i * 90)); avisa(`Listo: ${fo.nombre}`, 1800); } formaLista = llena; formaHud = cual; el.lastElementChild.replaceChildren(...(llena ? [chapa("r3", "B")] : []), nom); } }
    // Sentido arácnido: un arco alrededor de la mira, del lado de quien le apunta por la espalda.
    $("sentido").hidden = y.av === undefined || !y.vivo; if (y.av !== undefined) { $("sentido").style.transform = `rotate(${-vuelta(yaw, y.av)}rad)`; if (t - avisoAv > 1500) { nota(1320, 0.09, 0.12); setTimeout(() => nota(1760, 0.12, 0.12), 90); vibra(0.5, 150); } avisoAv = t; }
    const cerca = golpeCerca(v, y) && GOLPE[estiloDeJ(yo)].nombre, clave = [yo, cerca, y.arma, y.armas, y.balas, y.recargando, reservaDe(y), y.bot, y.hf > 0, y.pr > 0, y.li].join(); if (clave !== armasHud) { armasHud = clave; $("armas").replaceChildren(...(y.li ? misArmas(y) : []).map(i => { const d = document.createElement("div"), a = ARMAS[LISTA_ARMAS[i]], f = new Image(); f.src = fotoDe(i); f.alt = nombreArma(i); d.append(f); if (i === y.arma) { d.className = "va"; d.append(nombreArma(i)); const b = document.createElement("b"); b.textContent = !a.recargaMs ? (y.hf > 0 ? "Regresa" : y.pr > 0 ? "Quieto" : y.balas) : cerca || (y.recargando ? "Recarga" : reservaDe(y) >= 0 ? `${y.balas}/${reservaDe(y)}` : `${y.balas}/${a.cargador}`); d.append(b); } return d; }), Object.assign(document.createElement("div"), { textContent: y.li ? `Botiquín ${y.bot}` : "Sin arma" })); }
  }
  cofreAlcance = y?.vivo ? cofreCerca(cofres.map((c, i) => ({ ...c, abierto: !!v.cofres[i] })), y) : -1;
  sueltaAlcance = y?.vivo && !y.no && !y.tf && !y.ca && protaDeJ(yo) !== "garras" ? sueltaCerca([...v.sueltas, ...(protaDeJ(yo) === "joker" ? [] : (v.pr?.c || []).filter(c => !c[5])).map(([id, x, a, z]) => [id, x, a, z, -1, 0])] /* la caja falsa se anuncia igual */.map(([id, x, a, z, arma, usos]) => ({ id, x, y: a, z, arma, usos })), y) || null : null;
  caidoCerca = y?.vivo && !y.no && enEquipos() ? v.j.find(j => j.no && !rival(j.id) && junto(j, y)) || null : null; pon(document.querySelector("[data-t=usa]"), caidoCerca ? "Levanta" : y?.vh ? "Bajar" : sueltaAlcance?.arma >= 0 ? "Toma" : autoAlcance && cofreAlcance < 0 && !sueltaAlcance ? "Subir" : "Abrir"); const suya = y && LISTA_ARMAS[y.arma]; pon(document.querySelector("[data-t=tira]"), protaDeJ(yo) === "garras" ? "Garras" : golpeCerca(v, y) ? GOLPE[estiloDeJ(yo)].nombre : suya === "martillo" && !mando.mira ? "Golpe" : suya === "pym" ? (mando.mira ? "Crece" : "Encoge") : suya === "hacha" ? "Rayo" : suya === "sable" ? (mando.mira ? "Lanza" : "Corta") : esHeroe(suya || "") ? "Lanza" : "Fuego"); pon(document.querySelector("[data-t=mira]"), suya === "broquel" ? "Escudo" : suya === "sable" ? "Bloquea" : "Mira");
  document.body.classList.toggle("mirando", !y || (!y.vivo && sigue !== y)); document.body.classList.toggle("aire", !!y?.ca); $("tanque").hidden = !miVuelo() || y?.tf > 0; if (y && miVuelo()) { hud.placa("tanque", y.gs); $("tanque").classList.toggle("vacio", y.gs < 0.2); }
  if (sinPartida()) ponAviso("Se cortó la conexión. Buscando la partida"); else if (y?.ca === 1 && v.fase === "juego") ponAviso(`Salta sobre ${lugarDe(y).n}`, "a"); else if (v.fase !== "juego") ponAviso(""); else if (!y?.vivo) ponAviso(sigue === y ? "Te desarmaron" : TRANSMITE ? `Sigues a ${nombreDe(sigue?.id)}` : ""); else if (y.no) ponAviso(y.le ? `Te levantan ${Math.ceil((1 - y.le) * NOQUEO.levanta)}` : `Noqueado ${Math.ceil(y.no)}. Arrástrate hacia tu equipo`); else if (y.ay) ponAviso(`Quieto. Levantas a ${nombreDe(y.ay)} ${Math.ceil((1 - (v.j.find(j => j.id === y.ay)?.le || 0)) * NOQUEO.levanta)}`); else if (caidoCerca) ponAviso(`Levantar a ${nombreDe(caidoCerca.id)}`, "x", "usa"); else if (sueltaAlcance) ponAviso(sueltaAlcance.arma < 0 ? "Abrir caja de héroe" : `Tomar ${ARMAS[LISTA_ARMAS[sueltaAlcance.arma]].nombre}, le quedan ${sueltaAlcance.usos}`, "x", "usa"); else if (y.vh) { const parado = Math.hypot(autosVista.de(y.vh[0])?.vx || 0, autosVista.de(y.vh[0])?.vz || 0) < 1; ponAviso(avisos.hasta > t ? avisos.texto : parado && !document.body.classList.contains("dedo") ? "Bajar" : "", avisos.hasta > t || !parado && !document.body.classList.contains("dedo") ? "" : "x", "usa"); } else if (cofreAlcance >= 0) ponAviso("Abrir", "x", "usa"); else if (autoAlcance) ponAviso(autoAlcance.civil ? "Quitar el auto" : "Subir", "x", "usa"); else if (y.curando) ponAviso("Curando"); else if (guardada.hasta > t) ponAviso(guardada.texto, "y", "1-7"); else if (avisos.hasta > t) ponAviso(avisos.texto); else if (y.ca || y.pl) { const m = Math.max(0, Math.round(rayoMapa({ x: y.x, y: y.y + 0.2, z: y.z }, { x: 0, y: -1, z: 0 }, 90))), g = gente.find(x => x.id === yo); if (y.pl) ponAviso(`Dejar de volar · ${m} m`, "a"); else if (g?.vuelo) ponAviso(`Volar · ${m} m`, "a"); else if (BAJADA[g?.bajada || "paracaidas"].abre && m > AUTO_ABRE) ponAviso(`${y.ca === 3 ? "Cerrar" : "Abrir"} · ${m} m`, "a"); else ponAviso(`${m} m`); } else if (afuera) ponAviso("Regresa a la zona"); else if (!y.li) { const l = Math.min(...cofres.map((c, i) => (v.cofres[i] ? Infinity : Math.hypot(c.x - y.x, c.z - y.z)))); ponAviso(`Sin arma. Busca una caja${l < Infinity ? `, la más cercana a ${Math.round(l)} m` : ""}`); } else if (y.vida < 45 && y.bot) ponAviso("Curarte", "abajo", "cura"); else if (poderDeJ(yo)?.clase === "laser" && y.cp && !y.rr && !(y.ac > 0) && y.pc <= LASER.minimo) ponAviso("Recarga el rayo", "x", "R"); else if (!peleaSinArma(y) && ARMAS[LISTA_ARMAS[y.arma]].recargaMs && !y.recargando && y.balas <= ARMAS[LISTA_ARMAS[y.arma]].cargador * 0.25) ponAviso("Recargar", "x"); else if (LISTA_ARMAS[y.arma] === "pym" && !y.py) ponAviso(mando.mira ? "Te hace gigante" : "Te hace chico. Apuntando, gigante", "rt", "Clic"); else if (y.cu === null && !y.tr && !mando.mira && Math.hypot(y.vx, y.vz) < 1.2 && paredCerca(y)) ponAviso("Cubrirte", "rb"); else ponAviso("");
  if (v.fase === "cuenta") { const n = String(Math.max(1, Math.ceil((3000 - v.t) / 1000))); if ($("centro").textContent !== n) { $("centro").textContent = n; nota(520, 0.12); } } else if (v.fase === "juego" && $("centro").childNodes.length) { $("centro").replaceChildren(); nota(1040, 0.3); }
  if (v.fase === "fin" && !finVisto && document.body.classList.contains("final")) pintarFinal(v);
  radar.mapa(v);
}
/** Cuánto del daño al Centinela hizo cada quien, y el orden del podio y de la tabla: en Defensa, por ese daño. */ const parteDe = (v, j) => v.ap?.[v.j.findIndex(x => x.id === j.id)] ?? 0, porPuesto = v => [...v.j].sort(defensa() ? (a, b) => parteDe(v, b) - parteDe(v, a) : (a, b) => a.lugar - b.lugar);
/** Final: quién ganó y la tabla con el lugar y las bajas de cada quien. */
function pintarFinal(v) {
  if (FONDO) { finVisto = true; setTimeout(empezar, 4000); return; }
  finVisto = true; document.exitPointerLock?.(); const enGrupo = enEquipos() && !!v.ganador, suyo = equipoDe(v.ganador), g = !!v.ganador && !(enGrupo ? rival(v.ganador) : v.ganador !== yo), nodo = (tag, props, ...h) => { const e = Object.assign(document.createElement(tag), props); e.append(...h); return e; }, parte = j => parteDe(v, j), todos = porPuesto(v), mia = todos.findIndex(j => j.id === yo), orden = defensa() ? (mia > 3 ? [...todos.slice(0, 3), todos[mia]] : todos.slice(0, 4)) : enGrupo ? todos.filter(j => equipoDe(j.id) === suyo) : mia > 3 ? [...todos.slice(0, 3), todos[mia]] : todos.slice(0, 4);
  const lista = nodo("ol", { id: "tabla" }, ...orden.map(j => { const i = todos.indexOf(j), li = nodo("li", { className: [(enGrupo || j.id === v.ganador) && "gana", j.id === yo && "yo"].filter(Boolean).join(" ") }, nodo("b", { textContent: enGrupo && !defensa() ? 1 : i + 1 }), nodo("span", { textContent: nombreDe(j.id) + (j.id === yo ? " (tú)" : "") }), nodo("em", { textContent: defensa() ? `${parte(j)}% del daño` : `${j.bajas} ${j.bajas === 1 ? "baja" : "bajas"}` })); li.style.setProperty("--c", gente.find(x => x.id === j.id)?.color || "#fff"); return li; }));
  orden.forEach((j, i) => lista.children[i].prepend(hud.retrato(j.id)));
  const [quienVa, pie] = final.pieFinal(salirPartida);
  const bajas = n => `${n} ${n === 1 ? "baja" : "bajas"}`, mios = enGrupo && !g && todos.filter(j => !rival(j.id)), renglon = mios?.length ? [nodo("p", { id: "tuyos", textContent: `Tu equipo, lugar ${mios[0].lugar}: ${mios.map(j => `${j.id === yo ? "tú" : nombreDe(j.id)} ${bajas(j.bajas)}`).join(" · ")}` })] : [];
  $("centro").replaceChildren(nodo("strong", { textContent: defensa() ? (g ? "¡Salvaron la ciudad!" : "El Centinela ganó") : !v.ganador ? "Empate" : enGrupo ? (g ? "¡Ganó tu equipo!" : `Gana el ${nombreEquipo(suyo).toLowerCase()}`) : g ? "¡Ganaste!" : `Gana ${nombreDe(v.ganador)}` }), nodo("div", { className: "bajo" }, lista, ...renglon, quienVa, pie)); if (pie.firstElementChild && conMando) ponFoco(pie.firstElementChild);
  [523, 659, 784].forEach((h, i) => setTimeout(() => nota(g ? h : h / 2, 0.35), i * 130));
}
// ================= Menú =================
/** La carga de ALV: mapa, reglas elegidas y quién entra. */
function pintaCarga() {
  if (!ALV || FONDO || fase !== "menu") return;
  const nodo = (t, texto) => Object.assign(document.createElement(t), { textContent: texto ?? "" });
  const lugar = MAPAS.find(m => m.id === MAPA)?.nombre ?? "";
  $("carga-mapa").src = dibujoMapa(MAPA); $("carga-nombre").textContent = lugar;
  // Antes de crear la sala de esta partida todavía no hay lista: entra al menos quien está aquí.
  const personas = gente.filter(g => !g.id.startsWith("cpu")), l = personas.length || TRANSMITE ? personas : [{ ...quien() }];
  const cpu = SOLO || q.get("crear") === "si" ? Math.max(0, CUANTOS - Math.max(l.length, ESPERA)) : 0;
  $("carga-resumen").textContent = resumenArena(lugar, reglas, ["solos", "solos", "parejas", "equipos", "equipos"][tam], SOLO || q.get("crear") === "si" ? cpu : 0, q.get("nivel") || "normal");
  $("carga-gente").replaceChildren(...l.map((g, i) => { const li = nodo("li"), f = fichas?.get(g.personaje); li.style.setProperty("--c", g.color || colorJugador(i).base); if (f) li.append(Object.assign(new Image(), { alt: "", src: new URL(`${g.personaje}-busto.webp`, f.base).href })); li.append(nodo("span", g.nombre === "Jugador" && f ? f.ficha.nombre : g.nombre)); return li; }), ...(cpu ? [nodo("li", `${cpu} del CPU`)] : []));
}
// Los botones de la carga; saltar la lectura empieza ya (solo lo ve quien lleva la partida).
const tutorial = ALV && !FONDO && !TRANSMITE ? crearTutorial({ chapa: (b, tecla) => chapa(b, tecla), dedo: () => DEDO && !conMando, alSaltar: () => { clearTimeout(quedaron); quedaron = 0; if (fase === "menu") void empezar(); } }) : null;
const diPoder = () => { const pr = PROTAS && protaDe(elegido); if (pr) { const d = PROTA[pr]; $("su-poder").replaceChildren(Object.assign(document.createElement("b"), { textContent: d.poder }), `${PODER[d.clase].que} · Con el medidor lleno, ${FORMA[d.forma].nombre}: ${(d.que || FORMA[d.forma].que).toLowerCase()} · ${d.rasgo} · ${d.debil}`); return $("su-poder").style.setProperty("--p", d.color); } const p = poderDeQuien(elegido); $("su-poder").replaceChildren(Object.assign(document.createElement("b"), { textContent: p.nombre }), PODER[p.clase].que + " · " + (c => `Dispara: ${c.propio?.nombre || "pistola"}${c.mochila ? ", con mochila" : ""}${c.cable ? " · Se columpia" : ""} · `)(cargaDeQuien(elegido)) + (a => comoBaja(a.bajada, a.vuelo) + (a.forma ? ` · Con el medidor lleno: ${FORMA[a.forma].nombre}, ${FORMA[a.forma].dura / 60} min` : ""))(aireDeQuien(elegido))); $("su-poder").style.setProperty("--p", p.color); };
let elegido = q.get("personaje") || !ALV && guardado("alv-arena-personaje") || ALV && PRINCIPALES[Math.floor(Math.random() * PRINCIPALES.length)] || "iron-man"; $("nombre").value = q.get("nombre") || q.get("yo") || guardado("alv-arena-nombre") || "";
function pintarSala() {
  pintaCarga();
  $("sala").hidden = !canal; $("entrar").hidden = !!canal; $("codigo-sala").textContent = sala; $("empezar").hidden = !manda; const li = (t, c) => { const e = document.createElement("li"); e.textContent = t; e.style.setProperty("--c", c); return e; }, l = gente.filter(g => !g.id.startsWith("cpu")), dice = g => g.nombre + (g.id === yo ? " (tú)" : "");
  $("modos").replaceChildren(...(manda ? [1, 2, 3, 4].filter(n => n < CUANTOS) : [tam]).map(n => { const b = document.createElement("button"); b.textContent = MODOS[n]; b.setAttribute("aria-pressed", n === tam); b.disabled = !manda; b.onclick = () => { ponModo(n); if (conMando) ponFoco($("modos").children[n - 1]); }; return b; })); $("cambia").hidden = tam < 2;
  $("gente").replaceChildren(...(tam > 1 ? [...new Set(l.map(g => g.equipo))].sort((a, b) => a - b).map(n => li(`${nombreEquipo(n)}: ${l.filter(g => g.equipo === n).map(dice).join(", ")}`, colorJugador(n).base)) : l.map(g => li(dice(g), g.color))));
  if (!manda && canal) estado("Esperando a que empiece la partida.");
  if (ALV) estado(SOLO ? "Preparando la nave." : manda && humanos() < ESPERA ? `Van ${humanos()} de ${ESPERA}. Empieza al llegar todos, o en unos segundos.` : "¡Ya casi! La nave está por salir.");
}
bajando.then(m => {
  if (!m.has(elegido)) elegido = "iron-man"; diPoder(); pintaCarga(); const ids = [...new Set([elegido, ...PRINCIPALES, ...m.keys()])].filter(i => m.has(i));
  $("figuras").replaceChildren(...ids.map(id => { const { ficha, base } = m.get(id), b = document.createElement("button"), i = new Image(); i.loading = "lazy"; i.alt = ""; i.src = new URL(`${id}-busto.webp`, base).href; b.append(i, ficha.nombre || id); b.setAttribute("role", "option"); b.setAttribute("aria-selected", id === elegido); b.onclick = () => { elegido = id; guardado("alv-arena-personaje", id); diPoder(); $("figuras").querySelectorAll("button").forEach(x => x.setAttribute("aria-selected", x === b)); const y = gente.find(g => g.id === yo); if (y && manda) { y.personaje = id; avisarSala(); } else if (canal) canal.enviar("hola", quien()); }; return b; }));
}).catch(() => estado("No encuentro a los personajes: falta el servidor 4193. Se juega con figuras de color."));
$("nombre").onchange = () => { guardado("alv-arena-nombre", $("nombre").value); const y = gente.find(g => g.id === yo); if (y && manda) { y.nombre = quien().nombre; avisarSala(); } else if (canal) canal.enviar("hola", quien()); };
$("crear").onclick = () => { manda = true; yo = miId = TV; sala = (q.get("sala") || salaNueva()).toUpperCase(); gente = TRANSMITE ? [] : [{ id: TV, ...quien(), cpu: false }]; if (!SOLO) abrir("tv"); ponModo(tam); };
$("cambia").onclick = () => { if (manda) cambiaEquipo(yo); else canal?.enviar("equipo", {}); };
$("unir").onclick = () => { const c = $("codigo").value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return estado("Escribe las 4 letras de la partida."); sala = c; estado("Entrando a la partida."); abrir("cel"); };
$("codigo").onkeydown = e => { if (e.key === "Enter") $("unir").click(); }; $("empezar").onclick = empezar;
$("fuera").onclick = salirDeAlv; $("alto").onclick = () => ponPausa(true); $("gira").querySelector("button").onclick = () => $("salir").click();
if (SOLO || (ALV && q.get("crear") === "si")) bajando.catch(() => {}).then(() => $("crear").click()); else if (q.get("sala") && q.get("crear") !== "si") { $("codigo").value = q.get("sala"); $("unir").click(); }
pintaCarga(); tutorial?.pinta();
requestAnimationFrame(cuadro);

