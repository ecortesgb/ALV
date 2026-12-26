// Digno (antes Martillazo): solo el digno levanta el martillo (reglas en martillazo.ts). La TV sortea los botones y los juzga; el
// celular solo manda cuál se apretó y a qué hora. Los botones que vienen nunca se le envían.
import { acotarToque, MAX_INCERTIDUMBRE } from "/src/personajes/minijuegos/reloj.ts";
import { ACIERTO, altura, avanzar, BOTONES_MARTILLO, crearPartida, empezar, pasoEn, ranking, tocar } from "/src/personajes/minijuegos/martillazo.ts";
import { respuestaMartillo } from "/src/personajes/minijuegos/rivales.ts";
import { aTV, crearEncuadreFranjas, crearTV, cuando, ahoraJuego as ahora, aJuego, SOLO } from "./tv-comun.js";
import { dibujoBoton, SIMBOLOS } from "./simbolos.js";
import { crearMartillo } from "./martillo.js";

const $ = id => document.getElementById(id);
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const escena = EscenaMJ.crear($("lienzo"), { fov: 32 });
const { franja, encuadrar } = crearEncuadreFranjas(escena, () => tv && tv.enPartida());
EscenaMJ.pista(escena.scene, 40);
let partida = null, pid = "", numPartida = 0, cuenta = 0, participantes = [];
let anchoFila = 14, altoFila = 2.7, altoFinal = 0;
const puestos = new Map();
var tv; // var: la franja pregunta por la fase desde antes de que exista
tv = crearTV({
  juego: "martillazo", escena, topeEtiquetas: () => franja() + 26,
  alUnirse: () => { if (tv.fase === "lobby") acomodar(); botonEmpezar(); },
  alSalir: () => { if (tv.fase === "lobby") acomodar(); botonEmpezar(); },
  alDesconectar: j => tv.pop(j, "Se desconectó", "#c9d2ff"),
  alMensaje: (j, m) => {
    if (m.tipo === "salto") recibirToque(j, m.d);
    else if (m.tipo === "empezar" && tv.esAnfitrion(j)) iniciar();
    else if (m.tipo === "otra" && tv.fase === "fin" && tv.esAnfitrion(j)) aLobby();
  },
});
tv.extra = () => ({
  pid, ronda: partida?.ronda || 0, participantes, activa: partida?.fase === "ronda",
  puntos: partida ? Object.fromEntries(participantes.map(id => [id, altura(partida, id)])) : {},
  ranking: partida?.fase === "fin" ? ranking(partida) : null,
  puedeEmpezar: tv.todosListos(),
});

function recibirToque(j, d) {
  const llego = ahora();
  if (partida && tv.fase === "juego") eventos(avanzar(partida, llego));
  if (!partida || tv.fase !== "juego" || partida.fase !== "ronda" || d.pid !== pid || !d.b) return;
  if (!Number.isFinite(d.inc) || d.inc < 0 || d.inc > MAX_INCERTIDUMBRE) return;
  const s = acotarToque(aJuego(d.s), llego);
  if (s !== null) eventos(tocar(partida, j.id, d.b, s, llego));
}
function fila() { return [...tv.jugadores.values()].sort((a, b) => a.n - b.n); }
function puntos() {
  fila().forEach(j => {
    let m = j.ficha.querySelector(".puntos-ronda");
    if (!m) { m = document.createElement("div"); m.className = "puntos-ronda"; m.innerHTML = "<i></i><b></b>"; j.ficha.append(m); }
    const a = partida ? altura(partida, j.id) : 0;
    m.style.setProperty("--k", a + "%"); m.classList.toggle("digno", !!partida && a >= partida.cfg.digno); m.lastChild.textContent = a;
    m.classList.toggle("oculto", !partida);
  });
}
function acomodar() {
  const lista = fila();
  const anchos = lista.map(j => (j.figura ? Math.max(1.9, j.figura.ancho()) : 1.9));
  const total = anchos.reduce((a, b) => a + b, 0) + 0.9 * Math.max(0, lista.length - 1);
  let x = -total / 2;
  lista.forEach((j, i) => {
    j.x = x + anchos[i] / 2; x += anchos[i] + 0.9;
    if (j.figura) { j.figura.obj.position.set(j.x, 0, 0); j.figura.obj.rotation.set(0, 0, 0); }
  });
  anchoFila = Math.max(8, total + 2.4);
  altoFila = Math.max(2.7, ...lista.map(j => j.figura ? j.figura.alto() : 2.7));
  camara(); puntos();
}
function camara() {
  // Celular acostado con los botones encima: la fila se corre a la izquierda para que no la tapen.
  const lado = document.body.classList.contains("con-cruz") && innerWidth > innerHeight ? anchoFila * 0.16 : 0;
  encuadrar(anchoFila + lado * 2.4, altoFila + altoFinal);
  if (lado) { escena.camera.translateX(lado); escena.camera.updateMatrixWorld(true); }
  document.documentElement.style.setProperty("--franja-tv", franja() + "px");
}
addEventListener("resize", camara);
function botonEmpezar() {
  if (tv.fase !== "lobby") return;
  const listos = tv.todosListos(), b = $("empezar");
  b.disabled = !listos;
  b.textContent = !tv.jugadores.size ? "¡Empezar!" : !listos ? "Cargando personajes…" : tv.jugadores.size < 2 ? "¡Empezar! (práctica)" : "¡Empezar!";
  $("sub").textContent = tv.jugadores.size ? "Presiona el botón que salga cuando el aro llegue. Solo el digno levanta el martillo" : "Entra desde tu celular";
  tv.difundir();
}
$("empezar").onclick = () => { if (tv.fase === "fin") aLobby(); else iniciar(); };
setInterval(botonEmpezar, 1000);
function letrero(texto, chico = false, nota = "") {
  const c = $("centro"); if (c.textContent !== texto) c.textContent = texto;
  c.classList.remove("oculto"); c.classList.toggle("chico", chico); $("nota").textContent = nota;
}
const callar = () => { $("centro").classList.add("oculto"); $("nota").textContent = ""; };
function limpiarPuestos() { puestos.forEach(p => p.quitar()); puestos.clear(); }

function iniciar() {
  if (tv.fase !== "lobby" || !tv.todosListos()) return;
  acomodar(); numPartida++; elegidos = []; trueno = false;
  participantes = fila().map(j => j.id);
  partida = crearPartida(fila(), {}, Date.now()); pid = "";
  // La pantalla se recargó a media partida: sigue en la misma ronda.
  const antes = tv.retomar(participantes); if (antes && antes.ronda <= partida.cfg.rondas.length) { partida.ronda = antes.ronda - 1; partida.suma = new Map(Object.entries(antes.puntos)); }
  limpiarPuestos();
  fila().forEach(j => { if (j.figura) puestos.set(j.id, crearMartillo(escena.scene, j)); });
  if (partida.ronda) puestos.forEach((p, id) => p.altura(altura(partida, id), partida.cfg.digno));
  puntos();
  ["empezar", "podio", "sala"].forEach(id => $(id).classList.add("oculto"));
  $("marcador").classList.remove("oculto"); $("ronda").textContent = partida.ronda + 1;
  cuenta = ahora() + 3000; tv.fase = "cuenta"; altoFinal = 0; camara();
}
function aLobby() {
  limpiarPuestos(); elegidos = []; trueno = false; partida = null; pid = ""; participantes = []; esfera(null);
  tv.limpiarDesconectados();
  fila().forEach(j => { j.alto = 0; j.figura?.anim("reposo"); });
  ["podio", "marcador", "centro"].forEach(id => $(id).classList.add("oculto")); $("nota").textContent = "";
  ["empezar", "sala"].forEach(id => $(id).classList.remove("oculto"));
  tv.fase = "lobby"; altoFinal = 0; acomodar(); botonEmpezar();
}

// ---------- El botón grande de la TV y su aro ----------
const dial = $("dial"), aro = $("aro"), sim = $("sim");
let visto = "", dicho = 0;
function esfera(p) {
  const clave = p ? `${partida.ronda}-${p.i}` : "";
  if (clave !== visto) {
    visto = clave;
    if (p) {
      sim.innerHTML = dibujoBoton(p.boton);
      const c = SIMBOLOS[p.boton]; dial.style.setProperty("--c", c.color); dial.style.setProperty("--o", c.orilla); dial.style.setProperty("--t", c.tinta || "#fff");
      dial.classList.toggle("trampa", p.trampa); dial.setAttribute("aria-label", p.trampa ? "Trampa: no toques" : `Presiona ${c.nombre}`);
      $("orden").textContent = p.trampa ? "¡No toques!" : "";
      callar(); dial.classList.remove("late"); void dial.offsetWidth; dial.classList.add("late");
      if (partida.ronda === 3) tormenta();
    }
    dial.classList.toggle("oculto", !p);
  }
  if (!p) return;
  // El aro llega al borde del botón justo en su momento (k = 1) y luego se apaga.
  aro.style.scale = p.k <= 1 ? 1 + (1 - p.k) * 1.05 : Math.max(0.8, 1 - (p.k - 1) * 0.6);
  aro.style.opacity = p.k <= 1 ? 0.35 + p.k * 0.65 : Math.max(0, 1 - (p.k - 1) * 4);
  dial.classList.toggle("ya", Math.abs(p.k - 1) < 0.12);
}
const DICE = { perfecto: ["¡Perfecto!", "#7dff9b"], bien: ["¡Bien!", "#ffd21a"], justo: ["Apenas", "#ffb35c"], aguanta: ["¡Aguantaste!", "#7dff9b"], mal: ["Otro botón", "#ff6b74"], pronto: ["A destiempo", "#ff6b74"], nada: ["Se te fue", "#c9d2ff"], trampa: ["¡Era trampa!", "#ff6b74"] };
function decir(calidad) {
  const [t, c] = DICE[calidad], d = $("dice"); d.textContent = t; d.style.color = c; d.classList.remove("oculto"); dicho = ahora() + 620;
  if (!quieto) d.animate([{ scale: "1.5", opacity: 0.2 }, { scale: "1", opacity: 1 }], { duration: 160, easing: "ease-out" });
}

// ---------- Rayos ----------
/** Tramo de rayo: orilla de color y centro blanco. */
function destello(a, b, color, grueso, dura) {
  tv.fx.rayo(a, b, { color, grueso, dura }); const z = grueso * 1.2; tv.fx.rayo({ ...a, z: a.z + z }, { ...b, z: b.z + z }, { color: "#ffffff", grueso: grueso * 0.45, dura });
}
/** Rayo quebrado que cae del cielo hasta un punto. */
function relampago(x, y, z, { color = "#5cb6ff", grueso = 0.09, alto = 11, ancho = 1.1 } = {}) {
  let a = { x: x + (Math.random() - 0.5) * 3, y: y + alto, z };
  for (let i = 5; i >= 0; i--) {
    const b = { x: x + (i ? (Math.random() - 0.5) * ancho : 0), y: y + (alto * i) / 6, z };
    destello(a, b, color, grueso, 0.3); a = b;
  }
}
const tormenta = () => { if (!quieto) relampago((Math.random() - 0.5) * 34, -2, -20, { color: "#cfe0ff", grueso: 0.12, alto: 17, ancho: 3 }); };

/** Lo que se ve al ganar: tres rayos al martillo, cielo oscuro y chispas que le recorren el cuerpo hasta que se va la pantalla. */
let elegidos = [];
const luzRayo = new THREE.PointLight(0x7cc4ff, 0, 16, 1.6); escena.scene.add(luzRayo);
// La noche del trueno: bajan las luces y un telón oscuro tapa la ciudad por detrás de los personajes; los rayos se quedan brillantes.
const luces = escena.scene.children.filter(o => o.isLight && o !== luzRayo).map(o => [o, o.intensity]);
const telon = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshBasicMaterial({ color: new THREE.Color("#0a1040").convertSRGBToLinear(), transparent: true, opacity: 0, depthWrite: false, fog: false }));
telon.position.z = -7; telon.visible = false; telon.renderOrder = -1;
escena.scene.traverse(o => { if (o.isInstancedMesh && o.material.transparent) o.renderOrder = -2; }); // las nubes, detrás del telón
 escena.scene.add(telon);
let trueno = false, sombra = 0;
function oscurecer(dt) {
  if (sombra === (trueno ? 1 : 0)) return;
  sombra = trueno ? Math.min(1, sombra + dt * 3) : 0;
  telon.visible = sombra > 0; telon.material.opacity = 0.8 * sombra; luces.forEach(([l, i]) => { l.intensity = i * (1 - 0.5 * sombra); });
}
function golpeDeTrueno() {
  if (tv.fase !== "fin") return;
  elegidos.forEach(({ p, j }) => {
    const cae = grueso => { if (tv.fase !== "fin") return; const c = p.cabeza(); relampago(c.x, c.y, c.z, { grueso }); };
    cae(0.13); tv.fx.despues(0.12, () => cae(0.1)); tv.fx.despues(0.3, () => cae(0.07)); tv.fx.despues(0.95, () => cae(0.1));
    tv.fx.onda(j.x, 0, 0.3, { color: "#bfe6ff", radio: 5 }); tv.fx.levantar(j.x, 0.2, 0.3, { n: 10, ancho: 1.4 }); p.cargar(2.4);
  });
  trueno = true; tv.sacudir(0.75);
  if (!quieto) $("luz").animate([{ opacity: 0 }, { opacity: 0.6, offset: 0.1 }, { opacity: 0.1, offset: 0.35 }, { opacity: 0.35, offset: 0.45 }, { opacity: 0 }], { duration: 620 });
  tv.fx.despues(0.5, corriente);
}
const azar = a => (Math.random() - 0.5) * 2 * a;
function corriente() {
  if (tv.fase !== "fin" || quieto) return;
  elegidos.concat(elegidos).forEach(({ p, j }) => {
    const alto = j.figura.alto(), y0 = j.figura.obj.position.y, c = p.cabeza();
    // Del martillo al cuerpo y del cuerpo al piso, siempre por enfrente para que se vea.
    let a = Math.random() < 0.5 ? c : { x: j.x + azar(0.9), y: y0 + alto * (0.4 + Math.random() * 0.5), z: 1 };
    const fin = { x: j.x + azar(2), y: 0.05, z: 0.9 + azar(0.6) };
    for (let i = 1; i <= 4; i++) { const k = i / 4, b = { x: a.x + (fin.x - a.x) * k + azar(0.35) * (i < 4), y: a.y + (fin.y - a.y) * k, z: a.z + (fin.z - a.z) * k + azar(0.2) }; destello(a, b, "#3fa4ff", 0.045, 0.22); a = b; }
    if (Math.random() < 0.05) { relampago(c.x, c.y, c.z, { grueso: 0.07 }); p.cargar(1.6); }
  });
  tv.fx.despues(0.09 + Math.random() * 0.12, corriente);
}
function finDePartida(ev) {
  tv.narrador.nadie = !ev.dignos.length;
  tv.fase = "fin"; esfera(null); $("dice").classList.add("oculto"); $("marcador").classList.add("oculto");
  altoFinal = ev.dignos.length ? 1.5 : 0; camara();
  const ganadores = ev.ranking.filter(l => l.lugar === 1), nombre = tv.jugadores.get(ganadores[0].id)?.nombre || "Jugador";
  elegidos = [];
  puestos.forEach((p, id) => {
    const j = tv.jugadores.get(id);
    if (ev.dignos.includes(id)) { p.alzar(); if (j?.figura) { elegidos.push({ p, j }); j.alto = j.figura.alto() + 0.7 * p.tam + 0.55; } } // la placa y la cámara cuentan con el martillo arriba
    else { p.soltar(); tv.fx.despues(0.45, () => { if (tv.fase !== "fin") return; j?.figura?.anim("derrota"); tv.fx.levantar(p.piedra.x, p.piedra.y + 0.3, p.piedra.z, { n: 6 }); }); }
  });
  if (elegidos.length) tv.fx.despues(0.85, golpeDeTrueno);
  tv.celebrar(ev.ranking, { conTorres: false, frente: 5.25, bajo: -0.1, tras: ev.dignos.length ? 1.25 : 0.7, aire: ev.dignos.length ? 1.2 : 1.5 });
  tv.tabla(ev.ranking, l => l.puntos);
  letrero(!ev.dignos.length ? "Nadie fue digno" : ganadores.length > 1 ? "¡Trueno compartido!" : `¡El trueno es de ${nombre}!`, true);
  const b = $("empezar"); b.classList.remove("oculto"); b.disabled = false; b.textContent = "Otra vez";
}
let cayo = null; // quién cayó en la trampa esta ronda (lo cuenta Don ALVur)
function juicio(ev) {
  if (ev.calidad === "trampa") cayo = ev.id;
  const j = tv.jugadores.get(ev.id), p = puestos.get(ev.id), bien = ACIERTO.has(ev.calidad);
  if (!j || !p) return;
  const libre = p.libre; p.altura(ev.puntos, partida.cfg.digno); p.tiron(bien ? 0.4 + ev.gana * 0.1 : -1);
  if (SOLO && !j.bot) decir(ev.calidad);
  else if (ev.calidad === "perfecto" || ev.calidad === "mal" || ev.calidad === "trampa") tv.pop(j, ev.calidad === "perfecto" ? "¡Perfecto!" : ev.calidad === "mal" ? "¡Ese no!" : "¡Trampa!", DICE[ev.calidad][1]);
  if (ev.calidad === "perfecto") tv.fx.onda(j.x, 0, p.piedra.z, { color: "#8cf09a", radio: 1.5 });
  else if (ev.calidad === "mal" || ev.calidad === "trampa") {
    if (ev.calidad === "trampa") relampago(j.x, j.figura.alto() * 0.8, 0.2, { color: "#ff5a64", grueso: 0.05, alto: 5, ancho: 0.7 });
  } else if (ev.calidad === "bien") tv.fx.levantar(j.x, 0.3, p.piedra.z, { n: 4, tam: 0.3 });
  if (!libre && p.libre) { // salió de la piedra
    tv.fx.romper(p.piedra.x, p.piedra.y + 0.7, p.piedra.z + 0.3, { n: 16, colores: ["#8b93a8", "#aab2c6", j.color.base], fuerza: 0.8 });
    tv.sacudir(0.3); tv.pop(j, "¡Lo sacó!", "#ffffff");
  }
  puntos();
}
const NOTAS = ["Presiona el botón que salga cuando el aro llegue", "Ahora salen los cuatro botones", "Más rápido. Si sale tachado, no lo toques"];
function eventos(evs) {
  for (const ev of evs) {
    if (ev.tipo === "ronda") {
      pid = `${numPartida}-${ev.ronda}-${Math.random().toString(36).slice(2, 8)}`;
      $("ronda").textContent = ev.ronda; tv.guardarAvance({ ronda: ev.ronda, puntos: Object.fromEntries(partida.suma) });
      letrero(`Ronda ${ev.ronda}: ${partida.cfg.rondas[ev.ronda - 1].nombre}`, true, NOTAS[ev.ronda - 1] || "");
      bots(); cayo = null;
    } else if (ev.tipo === "juicio") juicio(ev);
    else if (ev.tipo === "finRonda" && ev.ronda < partida.cfg.rondas.length) {
      esfera(null);
      tv.narrador.ronda(ranking(partida), cayo && { momento: "trampa", id: cayo }, partida.cfg.pausaMs + 900);
      const orden = ranking(partida), j = tv.jugadores.get(orden[0].id);
      if (orden[0].puntos > 0 && orden[1]?.puntos !== orden[0].puntos) { letrero(`${j?.nombre || "Jugador"} va ganando`, true); if (orden.length > 1) tv.mirar(j, { entra: 0.3, dura: 0.9, aire: 1.35, rodeo: 0.15 }); }
      else letrero("¡Van parejos!", true);
    } else if (ev.tipo === "fin") finDePartida(ev);
    tv.canal.enviar("evento", { ...ev, pid });
  }
  if (evs.length) tv.difundir();
}
// Rivales del juego: cada uno decide su botón y su hora con el error de su nivel.
function bots() {
  const token = pid;
  fila().filter(j => j.bot).forEach(j => partida.pasos.forEach(p => {
    const r = respuestaMartillo(j.rival, p.trampa); if (!r) return;
    const otros = BOTONES_MARTILLO.filter(b => b !== p.boton), b = r.bien ? p.boton : otros[Math.floor(Math.random() * otros.length)];
    cuando(p.hora + r.error, () => { if (partida && tv.fase === "juego" && pid === token) recibirToque(j, { pid: token, s: aTV(ahora()), inc: 0, b }); });
  }));
}
setInterval(() => {
  const t = ahora();
  if (tv.fase === "cuenta") {
    const falta = Math.ceil((cuenta - t) / 1000);
    if (falta > 0) letrero(String(falta));
    if (t >= cuenta) { tv.fase = "juego"; eventos(empezar(partida, t)); }
  }
  if (partida && tv.fase === "juego") eventos(avanzar(partida, t));
  if (dicho && t > dicho) { dicho = 0; $("dice").classList.add("oculto"); }
}, 20);
escena.alCuadro(dt => {
  const p = partida && tv.fase === "juego" ? pasoEn(partida, ahora()) : null;
  if (tv.fase === "juego") esfera(p);
  // Mientras se cierra el aro todos hacen fuerza.
  const fuerza = p && !p.trampa ? Math.min(1, p.k) : 0;
  oscurecer(dt);
  const c = tv.fase === "fin" && elegidos[0]?.p.cabeza(); luzRayo.intensity = c ? 4 + Math.sin(ahora() / 60) : 0; if (c) luzRayo.position.set(c.x, c.y - 0.4, c.z + 1.6);
  tv.jugadores.forEach(j => { j.figura?.update(dt); if (j.figura) puestos.get(j.id)?.cuadro(dt, fuerza); });
});
escena.alFinal(() => tv.etiquetas());
acomodar(); botonEmpezar(); tv.ponerRivales();
window.__martillazo = { tv, escena, puestos, get partida() { return partida; }, get pid() { return pid; }, iniciar, aLobby };
