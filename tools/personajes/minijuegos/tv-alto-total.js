// Centinelas (antes Alto total): la TV conserva el historial y juzga; el celular solo comunica su pulsación.
import { tallaDe } from "/src/personajes/tallas.ts";
import { acotarToque, MAX_INCERTIDUMBRE } from "/src/personajes/minijuegos/reloj.ts";
import { avanzar, CONFIG_ALTO_TOTAL, crearPartida, empezar, NIVELES, posicion, puntosDeNivel, rankingTotal, recibir, volteado } from "/src/personajes/minijuegos/altoTotal.ts";
import { ratoAsomado, ratoCorriendo, reaccionLuz } from "/src/personajes/minijuegos/rivales.ts";
import { separarPlacas, seguir } from "/src/personajes/minijuegos/camara.ts";
import { aTV, crearTV, libreAbajo, ahoraJuego as ahora, aJuego } from "./tv-comun.js";

const q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const escena = EscenaMJ.crear($("lienzo"), { fov: 38 });
// La carrera va hacia +x: la ciudad queda al fondo, detrás del vigilante.
EscenaMJ.lugar(escena.scene, { hacia: 0, abre: 1.5, lejos: 44, marco: { esc: 2.8, x: 18 } }); // corrido: lo del centro del lugar (mástil, fogata) queda detrás del Centinela
const INICIO = -23, META = 13, ALTO_VIGILANTE = 7.4, CENTINELA = "centinela";
// La partida son tres niveles: `nivel` es el que se juega, `siguiente` cuándo se arma el que viene y `total` lo que lleva cada quien.
let nivel = 0, siguiente = 0, total = {}, final = null;
let partida = null, pid = "", cuenta = 0, participantes = [], cargaVigilante = 0;
/** Los Centinelas: { f, z, dano, humea }. Uno en el primer nivel, dos en el segundo y tres en el tercero. */
let vigilantes = [];
const enTurno = () => vigilantes.slice(0, NIVELES[nivel].cfg.centinelas);
let fondoPista = 10, pista = null;
/** Cada carril mide lo que su corredor: los gigantes tienen el suyo y no invaden el de junto. */
const anchoDe = j => Math.max(2.2, (j.figura?.ancho() || 1.8) + 0.4);
let carriles = [{ z: 0, w: 2.2 }];
const bots = new Map();
const tv = crearTV({
  juego: "alto", escena,
  alUnirse: () => { if (tv.fase === "lobby") { acomodar(); ponerVigilante(); } botonEmpezar(); },
  alSalir: () => { if (tv.fase === "lobby") { acomodar(); ponerVigilante(); } botonEmpezar(); },
  alDesconectar: j => { // nunca es una infracción; y no se le espera en la meta
    tv.pop(j, "Se desconectó", "#c9d2ff");
    ajustarCupo();
  },
  alMensaje: (j, m) => {
    if (m.tipo === "corre") entrada(j, m.d);
    else if (m.tipo === "empezar" && tv.esAnfitrion(j)) iniciar();
  },
});
// FigurasMJ resuelve reposo desde animaciones.mapa; conservar la prioridad de ficha.juego.clips también ahí.
tv.listo.then(catalogo => catalogo.forEach(({ ficha }) => {
  if (ficha.juego?.clips?.reposo) ficha.animaciones = {
    ...ficha.animaciones, mapa: { ...ficha.animaciones?.mapa, reposo: ficha.juego.clips.reposo },
  };
}));
/** Los lugares que faltan por llenar: no cuenta a quien se fue ni a quien quedó eliminado. */
function ajustarCupo() {
  if (partida) partida.cfg.cupo = Math.max(1, Math.min(NIVELES[nivel].cfg.cupo, partida.jugadores.filter(x => x.cruce !== null || x.vidas > 0 && tv.jugadores.get(x.id) && !tv.jugadores.get(x.id).desconectado).length));
}
const VIDAS = CONFIG_ALTO_TOTAL.vidas;
function fila() { return [...tv.jugadores.values()].sort((a, b) => a.n - b.n); }
function bloqueado(j, t) {
  if (!partida || !j.koHasta) return false;
  if (t < j.koHasta) return true;
  return j.exigeSoltar && !j.entradas.some(x => x.a === "suelta");
}
tv.extra = () => ({
  pid, participantes, color: tv.fase === "juego" && partida ? partida.color : null, nivel: nivel + 1, puedeEmpezar: listos(),
  atrapados: partida ? partida.jugadores.filter(j => bloqueado(j, ahora())).map(j => j.id) : [],
  eliminados: partida ? partida.jugadores.filter(j => j.vidas <= 0).map(j => j.id) : [],
  llegaron: partida && tv.fase === "juego" ? partida.jugadores.filter(j => j.cruce !== null).map(j => j.id) : [],
  ranking: final,
}); // No difundir tramos: su fin futuro es privado y no hay aviso previo de rojo.
function listos() { return tv.todosListos() && vigilantes.length > 0; }
function entrada(j, d) {
  if (!partida || tv.fase !== "juego" || d.pid !== pid || d.inc > MAX_INCERTIDUMBRE) return;
  const llegada = ahora(), s = acotarToque(aJuego(d.s), llegada);
  if (s === null) return;
  // recibir incorpora el mensaje antes de avanzar: no cerrar su ventana antes de leer la suelta.
  eventos(recibir(partida, j.id, { a: d.a, s }, llegada));
}
function animar(figura, nombre) {
  if (!figura) return;
  const respaldo = [nombre, "reposo", "correr", "ko", "festejo", "derrota"].find(n => figura.tiene(n));
  if (respaldo && figura.actual() !== respaldo) figura.anim(respaldo, { mezcla: 0.08 });
}
async function ponerVigilante() {
  const token = ++cargaVigilante;
  const ocupados = new Set(fila().map(j => j.personaje));
  // Sin acceso al Centinela vigila otro personaje, como antes.
  const id = tv.disponibles().includes(CENTINELA) ? CENTINELA : tv.disponibles().find(id => !ocupados.has(id));
  if (vigilantes[0]?.f.ficha.id === id) return;
  vigilantes.forEach(v => { reparar(v); v.f.quitar(); }); vigilantes = [];
  if (!id) return;
  try {
    const dato = tv.catalogo().get(id), cuantos = Math.max(...NIVELES.map(n => n.cfg.centinelas));
    const listos = await Promise.all(Array.from({ length: cuantos }, (_, i) => FigurasMJ.crear(dato.ficha, { base: dato.base, idFigura: "vigilante-alto" + i, talla: tallaDe(id) })));
    if (token !== cargaVigilante) { listos.forEach(f => f.quitar()); return; }
    vigilantes = listos.map(f => {
      // El vigilante conserva una talla legible aunque el catálogo entregue una minifig.
      f.obj.scale.multiplyScalar(ALTO_VIGILANTE / f.alto()); f.obj.rotation.y = Math.PI / 2; escena.scene.add(f.obj);
      return { f, z: 0, dano: null, humea: 0 };
    });
    orientar(); camara(); botonEmpezar();
  } catch (e) { console.error("No cargó el vigilante", e); $("sub").textContent = "No cargó el vigilante. Reintenta entrando al lobby."; }
}
/** Los de este nivel, a lo ancho detrás de la meta; los demás esperan escondidos. */
const LUGARES = { 1: [0], 2: [-3.4, 3.4], 3: [0, -6, 6] };
function orientar() {
  const van = enTurno();
  vigilantes.forEach((v, i) => {
    v.f.obj.visible = i < van.length; if (v.dano) v.dano.resto.visible = i < van.length;
    if (i >= van.length) return;
    v.z = LUGARES[van.length][i]; v.f.obj.position.set(META + 4.2 + (van.length > 2 && i ? 1.6 : 0), 0, v.z); // el giro lo hace girarVigilante, cuadro por cuadro
    animar(v.f, "reposo");
  });
}
// ---------- Daño: 1, sin un brazo y chamuscado; 2, además sin armadura, chueco y echando humo ----------
const v4 = new THREE.Vector3(), q4 = new THREE.Quaternion();
function reparar(v) {
  if (!v.dano) return;
  const { resto, originales, brazo } = v.dano;
  escena.scene.remove(resto); resto.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  originales.forEach((m, o) => { o.material.dispose(); o.material = m; o.visible = true; });
  brazo?.scale.setScalar(1); v.f.obj.rotation.z = 0; v.dano = null;
}
function danar(v, n) {
  reparar(v); if (n < 1) return;
  const originales = new Map(), resto = new THREE.Group();
  v.f.obj.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    originales.set(o, o.material); o.material = o.material.clone(); o.material.color.multiplyScalar(n > 1 ? 0.42 : 0.68);
    if (n > 1 && /ARMOUR/.test(o.name)) o.visible = false;
  });
  // Los ladrillos que quedan a la vista donde iba el brazo; los de adentro, al rojo.
  [["#3a3d4a", 0, 0, 0, .95], ["#ff7a1a", .1, -.35, .12, .55], ["#23252e", -.15, .35, -.1, .6], ["#ffd21a", .3, .05, .25, .3]].forEach(([c, x, y, z, t], i) => {
    const m = caja(x, y, z, t, t * .7, t, c); if (i % 2) m.material.emissive = new THREE.Color(c).convertSRGBToLinear(); m.rotation.set(i * .4, i, i * .3); resto.add(m);
    const taco = new THREE.Mesh(new THREE.CylinderGeometry(t * .3, t * .3, t * .2, 12), m.material.clone()); taco.position.set(0, t * .45, 0); m.add(taco);
  });
  escena.scene.add(resto);
  v.dano = { n, originales, resto, brazo: v.f.hueso("LeftArm"), hombro: v.f.hueso("LeftShoulder") };
}
/** El primero viene golpeado de los niveles anteriores; los refuerzos llegan enteros. */
const danarNivel = n => vigilantes.forEach((v, i) => danar(v, n - i));
/** Los clips vuelven a poner el brazo en cada cuadro: aquí se quita otra vez, y salen las chispas y el humo. */
function verDano(v, dt) {
  const { dano } = v; if (!dano) return;
  dano.brazo?.scale.setScalar(0.001);
  if (dano.hombro) { dano.hombro.getWorldPosition(v4); dano.hombro.getWorldQuaternion(q4); dano.resto.position.copy(v4); dano.resto.quaternion.copy(q4); }
  v.f.obj.rotation.z = dano.n > 1 ? 0.07 + Math.sin(ahora() / 90) * 0.012 : 0;
  if ((v.humea -= dt) > 0) return;
  v.humea = dano.n > 1 ? 0.22 : 0.6;
  tv.fx.levantar(v4.x, v4.y, v4.z, { n: dano.n > 1 ? 4 : 2, tam: 0.6, color: "#4a4650", ancho: 0.5 });
  tv.fx.romper(v4.x, v4.y, v4.z, { n: 2, colores: ["#ffd21a", "#ff8a1f"], fuerza: 0.5, tam: 0.12 });
}
/** Dispara el que lo está viendo. Entero usa los ojos; sin un brazo, la mano; destruido, lo que sea. */
let alterna = false;
function disparar(o) {
  const van = enTurno(), t = ahora(), v = van.find((_, i) => volteado(partida, t, i) === 1) || van[0]; if (!v) return;
  const centinela = v.f.ficha.id === CENTINELA, golpes = v.dano?.n || 0, b = { x: o.x, y: 1.5, z: o.z };
  const manos = centinela && (golpes === 1 || golpes > 1 && (alterna = !alterna));
  if (centinela) v.f.anim(manos ? "manos" : "ojos", { mezcla: 0.05 });
  const salen = [];
  if (manos) { const h = v.f.hueso("RightHand"); if (h) { h.getWorldPosition(v4); salen.push({ x: v4.x - 0.4, y: v4.y, z: v4.z }); } }
  if (!salen.length) for (const z of centinela ? [-0.42, 0.42] : [0]) salen.push({ x: v.f.obj.position.x - 0.9, y: ALTO_VIGILANTE * 0.8, z: v.z + z });
  for (const a of salen) { // un núcleo claro dentro de un haz de color
    tv.fx.rayo(a, b, { color: manos ? "#ffb52e" : "#ff3d6e", grueso: manos ? 0.34 : 0.2, dura: 0.55 }); tv.fx.rayo(a, b, { color: "#fff6d8", grueso: manos ? 0.13 : 0.07, dura: 0.55 });
  }
  tv.fx.romper(b.x, 1.2, b.z, { n: 14, colores: ["#ffd21a", "#ff8a1f", "#ffffff"], fuerza: 0.9 }); tv.fx.onda(b.x, 0.05, b.z, { color: "#ffb52e", radio: 2 });
}
function caja(x, y, z, ancho, alto, fondo, color) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.8 }));
  m.position.set(x, y, z); m.receiveShadow = true; return m;
}
function dibujarPista() {
  if (pista) {
    escena.scene.remove(pista);
    pista.traverse(o => { o.geometry?.dispose(); if (o.material) o.material.dispose(); });
  }
  pista = new THREE.Group(); const n = Math.max(1, fila().length);
  // Azotea de ladrillo, carriles y barda; el piso sigue detrás de la cámara para que nunca se vea el corte.
  const azotea = EscenaMJ.losas(96, Math.ceil((fondoPista + 12) / 2) * 2, "#3b4170", "#343a66"); azotea.position.set(-24, -0.03, 0); pista.add(EscenaMJ.deSiempre(azotea));
  for (let i = 0; i < n; i++) {
    const { z, w: anchoCarril } = carriles[i];
    pista.add(caja((INICIO - 7 + META + 2.5) / 2, 0, z, META - INICIO + 9.5, 0.05, anchoCarril - 0.2, i % 2 ? "#4a63a8" : "#5a78c0"));
    pista.add(caja(INICIO, 0.04, z, 0.24, 0.05, anchoCarril - 0.2, "#ffffff"));
    for (let x = INICIO + 3.7; x < META - 1; x += 3.71) pista.add(caja(x, 0.03, z, 0.1, 0.05, anchoCarril * 0.4, "#8ea6e6"));
    for (let k = 0; k < 6; k++) for (let q = 0; q < 3; q++) pista.add(caja(META + q * 0.4, 0.05, z + (k - 2.5) * (anchoCarril - 0.2) / 6,
      0.4, 0.06, (anchoCarril - 0.2) / 6, (k + q) % 2 ? "#ffffff" : "#0a1030"));
  }
  for (const lado of [-1, 1]) for (let x = -43; x < 18; x += 3) pista.add(caja(x, 0.35, lado * (fondoPista / 2 + 0.8), 2.9, 0.7, 0.5, Math.round(x / 3) % 2 ? "#ffcf2e" : "#e8343a"));
  escena.scene.add(pista);
}
function acomodar() {
  // Z negativo está al fondo: los altos nunca quedan delante de una minifig.
  const lista = fila().sort((a, b) => (b.figura?.alto() || 2.7) - (a.figura?.alto() || 2.7) || a.n - b.n);
  const anchos = lista.length ? lista.map(anchoDe) : [2.2]; fondoPista = anchos.reduce((a, b) => a + b, 0);
  let borde = -fondoPista / 2; carriles = anchos.map(w => { const c = { z: borde + w / 2, w }; borde += w; return c; });
  lista.forEach((j, i) => {
    j.z = carriles[i].z;
    if (j.figura) { j.figura.obj.position.set(INICIO, 0, j.z); j.figura.obj.rotation.y = Math.PI / 2; }
    if (!j.ficha.querySelector(".distancia")) {
      const d = document.createElement("div"); d.className = "distancia"; d.append(document.createElement("i"), document.createElement("span")); j.ficha.appendChild(d);
    }
    j.ultimoAvance = 0; j.podio = null;
  });
  dibujarPista(); orientar(); camara();
}
const v3 = new THREE.Vector3();
function franja() { return Math.round(Math.min(200, innerHeight * 0.28)); }
/**
 * Cámara a la espalda de los corredores, con el vigilante de frente al fondo: se le ve voltear, que es la señal del juego.
 * Sigue al más atrasado, así nadie sale de cuadro. Se calcula para que sus pies queden arriba de los botones y el
 * horizonte justo debajo de la franja de avisos.
 */
let atras = INICIO;
function camara(dt = 0) {
  const c = escena.camera, W = innerWidth, H = innerHeight, lista = fila().filter(j => j.figura && j.figura.obj.visible && !j.desconectado);
  const tanV = Math.tan(c.fov * Math.PI / 360), tanH = tanV * W / H, medio = H / 2;
  const meta = tv.fase === "fin" ? META - 7 : Math.min(META - 13, ...lista.map(j => j.figura.obj.position.x));
  atras = dt ? seguir(atras, meta, dt, 1.8) : meta;
  const horizonte = franja() + 66, pies = H - 84 - libreAbajo();
  const cae = Math.atan((medio - horizonte) / medio * tanV), hasta = cae + Math.atan((pies - medio) / medio * tanV), t = Math.tan(hasta);
  const alto = Math.max(2.7, ...lista.map(j => j.alto || j.figura.alto()));
  const x = Math.max((fondoPista + 1.4) / 2 / tanH, Math.min(17, (alto + 0.7) / t));
  c.position.set(atras - x, x * t, 0); c.lookAt(atras - x + 10, x * t - Math.tan(cae) * 10, 0);
  escena.alcance = x + 5;
  c.updateMatrixWorld(true);
}
/** De espaldas en verde; en rojo voltea el que está de turno. Cada nivel giran más rápido. */
function girarVigilante(v, i, dt) {
  // Entre niveles se les ve de frente, para que se note el daño.
  const cuanto = tv.fase === "juego" && partida ? volteado(partida, ahora(), i) : siguiente || tv.fase === "fin" ? 1 : 0;
  v.f.obj.rotation.y = seguir(v.f.obj.rotation.y, Math.PI / 2 - Math.PI * cuanto, dt, NIVELES[nivel].gira);
}
function placas() {
  const cajas = [], de = [], tope = franja() + 12;
  fila().forEach(j => {
    const ver = !!j.figura && j.figura.obj.visible; if (j.aro) j.aro.visible = ver; j.etiqueta.style.display = ver ? "" : "none"; if (!ver) return;
    const o = j.figura.obj.position;
    v3.set(o.x, o.y + (j.alto || (j.alto = j.figura.alto())) + 0.25, o.z).project(escena.camera);
    const w = j.etiqueta.offsetWidth || 90, lado = Math.min(innerWidth / 2, w / 2 + 6);
    const x = Math.max(lado, Math.min(innerWidth - lado, (v3.x + 1) / 2 * innerWidth));
    j.etiqueta.style.left = x + "px";
    cajas.push({ x, y: Math.max(tope, (1 - v3.y) / 2 * innerHeight), w, h: j.etiqueta.offsetHeight || 38 }); de.push(j);
    if (j.aro) { j.aro.position.x = o.x; j.aro.position.z = o.z; j.aro.scale.setScalar(Math.min(1, (j.figura.ancho() || 1) * 0.75)); }
  });
  separarPlacas(cajas).forEach((y, i) => { de[i].etiqueta.style.top = Math.max(tope, y) + "px"; });
}
addEventListener("resize", () => camara());
function botonEmpezar() {
  if (tv.fase !== "lobby") return;
  $("empezar").disabled = !listos();
  $("empezar").textContent = tv.jugadores.size && !listos() ? "Cargando personajes…" : "¡Empezar!";
  tv.difundir();
}
function letrero(texto) { $("centro").textContent = texto; }
$("empezar").onclick = () => tv.fase === "fin" ? aLobby() : iniciar();
function iniciar() {
  if (tv.fase !== "lobby" || !listos()) return;
  tv.transformar(true);
  participantes = fila().map(j => j.id); total = Object.fromEntries(participantes.map(id => [id, { puntos: 0, distancia: 0 }])); final = null;
  ["empezar", "sala", "podio"].forEach(id => $(id).classList.add("oculto"));
  $("marcador").classList.remove("oculto"); armarNivel(0);
}
/** Pone a todos en la salida contra el Centinela de ese nivel. */
function armarNivel(n) {
  nivel = n; siguiente = 0; danarNivel(n); acomodar();
  const lista = fila().filter(j => total[j.id]);
  partida = crearPartida(lista, NIVELES[n].cfg); pid = Math.random().toString(36).slice(2, 12);
  bots.clear(); lista.filter(j => j.bot).forEach(j => bots.set(j.id, { apretado: false, asoma: Infinity, proximo: Infinity, latido: 0 }));
  lista.forEach(j => { j.etiqueta.classList.remove("ko"); animar(j.figura, "reposo"); });
  $("luz").className = "luz"; $("centro").style.color = ""; $("nivel").textContent = `Nivel ${n + 1} de ${NIVELES.length} · ${NIVELES[n].nombre}`;
  cuenta = ahora() + 3000; tv.fase = "cuenta"; tv.difundir();
}
function aLobby() {
  partida = null; pid = ""; participantes = []; bots.clear(); tv.fase = "lobby"; nivel = 0; siguiente = 0; final = null; danarNivel(0);
  tv.limpiarDesconectados();
  ["podio", "marcador"].forEach(id => $(id).classList.add("oculto"));
  ["sala", "empezar"].forEach(id => $(id).classList.remove("oculto"));
  fila().forEach(j => { j.etiqueta.classList.remove("ko"); animar(j.figura, "reposo"); });
  $("luz").className = "luz"; document.body.classList.remove("alto-rojo"); letrero("Entra desde tu celular");
  $("sub").textContent = "Mantén ¡CORRE! en VERDE. Suelta en ROJO.";
  acomodar(); ponerVigilante(); botonEmpezar();
}
const vidasDe = id => partida?.jugadores.find(x => x.id === id)?.vidas ?? 0;
function eventos(evs) {
  for (const ev of evs) {
    if (ev.tipo === "luz") {
      $("luz").className = `luz ${ev.color}`;
      $("centro").style.color = ev.color === "verde" ? "#8cf09a" : "#ff4854";
      letrero(ev.color.toUpperCase()); orientar();
      document.body.classList.toggle("alto-rojo", ev.color === "rojo"); if (ev.color === "rojo") tv.sacudir(0.35);
      bots.forEach((b, id) => { b.proximo = ahora() + reaccionLuz(tv.jugadores.get(id).rival, ev.color); });
    } else if (ev.tipo === "atrapado") {
      const j = tv.jugadores.get(ev.id);
      if (j) {
        // La mirada del vigilante lo alcanza donde iba; las reglas ya lo mandaron al inicio.
        const o = j.figura?.obj.position;
        if (o) {
          const quedan = vidasDe(ev.id);
          disparar(o); tv.impacto(j, 0.8); if (quedan) tv.pop(j, quedan === 1 ? "¡Última vida!" : `¡Te vio! Quedan ${quedan}`, "#ff4854");
        }
        animar(j.figura, "ko"); j.etiqueta.classList.add("ko");
      }
      const b = bots.get(ev.id); if (b) b.proximo = partida.jugadores.find(x => x.id === ev.id).koHasta + 80;
    } else if (ev.tipo === "elimina") { // sin vidas: se desarma ahí mismo y espera el siguiente nivel
      const j = tv.jugadores.get(ev.id), o = j?.figura?.obj.position; bots.delete(ev.id); ajustarCupo();
      if (o) {
        tv.pop(j, "¡Eliminado!", "#ff4854"); tv.sacudir(0.6);
        for (const y of [0.5, 1.4, 2.3]) tv.fx.romper(o.x, y, o.z, { n: 16, colores: [j.color.base, j.color.claro || j.color.base, "#ffcf2e", "#2a2d3a"], fuerza: 1.1, tam: 0.32 });
        tv.fx.levantar(o.x, 0, o.z, { n: 8, tam: 0.8, ancho: 1.4 }); j.figura.obj.visible = false;
      }
    } else if (ev.tipo === "cruza") { // le pega al Centinela y se queda en la meta, a salvo
      const j = tv.jugadores.get(ev.id), l = partida.jugadores.filter(x => x.cruce !== null).length; bots.delete(ev.id);
      if (j) { tv.pop(j, `¡${l}.º lugar!`, ["#ffd21a", "#dfe6f5", "#e0955a"][l - 1] || "#8cf09a"); golpear(j.z); }
    } else if (ev.tipo === "fin") {
      document.body.classList.remove("alto-rojo"); $("luz").className = "luz"; $("centro").style.color = "#ffd21a";
      ev.ranking.forEach(l => { const t = total[l.id], p = puntosDeNivel(l); if (!t) return; t.puntos += p; t.distancia += l.distancia; if (p) tv.pop(tv.jugadores.get(l.id), `+${p}`, "#8cf09a"); });
      if (!ev.porTiempo) tv.fx.despues(0.35, () => { if (tv.fase !== "lobby") danarNivel(Math.min(2, nivel + 1)); });
      if (nivel < NIVELES.length - 1) { // el que cruza lo daña: sigue el siguiente nivel
        const g = !ev.porTiempo && ev.ranking.filter(l => l.lugar === 1).map(l => tv.jugadores.get(l.id)?.nombre || "Jugador").join(" y ");
        tv.fase = "cuenta"; siguiente = ahora() + 3600; $("centro").style.color = "#ffd21a"; letrero((g ? `¡${g} llegó primero!` : partida.jugadores.every(x => x.vidas <= 0) ? "¡Nadie quedó en pie!" : "¡Se acabó el tiempo!") + " Viene otro Centinela");
        break;
      }
      final = rankingTotal(total);
      tv.fase = "fin"; podioEnMeta(final); tv.celebrar(final, { tras: 0.3, deLado: true });
      tv.tabla(final, l => `${l.puntos} pts`);
      final.forEach(l => { const j = tv.jugadores.get(l.id); if (j) animar(j.figura, l.lugar === 1 ? "festejo" : "derrota"); }); const ganadores = final.filter(l => l.lugar === 1);
      letrero(ganadores.length === 1 ? `¡Gana ${tv.jugadores.get(ganadores[0].id)?.nombre || "Jugador"}!` : "¡Empate!");
      $("sub").textContent = `${final[0].puntos} puntos en ${NIVELES.length} niveles`;
      const b = $("empezar"); b.classList.remove("oculto"); b.disabled = false; b.textContent = "Revancha";
    }
    tv.canal.enviar("evento", { ...ev, ...(ev.tipo === "atrapado" ? { quedan: vidasDe(ev.id) } : {}), pid });
  }
  if (evs.length) tv.difundir();
}
/** Alguien cruzó: el Centinela que tiene más cerca recibe el golpe y vuelan piezas. */
function golpear(z) {
  const v = [...enTurno()].sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z))[0]; if (!v) return;
  if (v.f.tiene("tocado")) v.f.anim("tocado");
  const o = v.f.obj.position; tv.sacudir(0.7);
  for (const y of [2.5, 4.5, 6]) tv.fx.romper(o.x - 0.6, y, o.z, { n: 14, colores: ["#7b3fd1", "#d6449c", "#6d1238", "#ffd21a"], fuerza: 1.2, tam: 0.34 });
  tv.fx.levantar(o.x - 1, 0, o.z, { n: 10, tam: 1, ancho: 2 });
}
/** Al terminar todos se juntan delante de la meta, mirando a la cámara, el primero al centro. */
function podioEnMeta(orden) {
  const f = [];
  orden.map(l => tv.jugadores.get(l.id)).filter(j => j && j.figura).forEach((j, i) => (i % 2 ? f.push(j) : f.unshift(j)));
  const anchos = f.map(j => anchoDe(j)); let z = -anchos.reduce((a, b) => a + b, 0) / 2;
  f.forEach((j, i) => { j.podio = { x: META - 3, z: z + anchos[i] / 2 }; z += anchos[i]; });
}
function moverBots(t) {
  for (const [id, b] of bots) {
    if (tv.fase !== "juego") break;
    const j = tv.jugadores.get(id), regla = partida.jugadores.find(x => x.id === id);
    if (t >= b.proximo) {
      b.proximo = Infinity;
      if (bloqueado(regla, t)) {
        b.apretado = false; b.asoma = Infinity; entrada(j, { a: "suelta", s: aTV(t), pid, inc: 0 });
        b.proximo = t + 180;
      } else {
        const a = partida.color === "verde" ? "aprieta" : "suelta";
        b.apretado = a === "aprieta"; entrada(j, { a, s: aTV(t), pid, inc: 0 }); b.latido = t;
        b.asoma = b.apretado ? t + ratoCorriendo(j.rival) : Infinity;
      }
    } else if (b.apretado && t >= b.asoma && partida.color === "verde") { // se asoma: suelta y al rato sigue
      b.apretado = false; b.asoma = Infinity; entrada(j, { a: "suelta", s: aTV(t), pid, inc: 0 }); b.proximo = t + ratoAsomado(j.rival);
    }
    if (b.apretado && t - b.latido >= 250) { b.latido = t; entrada(j, { a: "latido", s: aTV(t), pid, inc: 0 }); }
  }
}
setInterval(() => {
  const t = ahora();
  if (tv.fase === "cuenta" && siguiente) { if (t >= siguiente) armarNivel(nivel + 1); }
  else if (tv.fase === "cuenta") {
    letrero(String(Math.max(1, Math.ceil((cuenta - t) / 1000))));
    if (t >= cuenta) { tv.fase = "juego"; eventos(empezar(partida, t)); }
  }
  if (partida && tv.fase === "juego") {
    eventos(avanzar(partida, t)); moverBots(t);
    $("tiempo").textContent = String(Math.max(0, Math.ceil((partida.inicio + partida.cfg.limiteMs - t) / 1000)));
  }
}, 20);
setInterval(() => { if (tv.fase === "juego") tv.difundir(); else if (tv.fase === "lobby") botonEmpezar(); }, 250);
escena.alCuadro(dt => {
  const t = ahora();
  fila().forEach(j => {
    if (!j.figura) return;
    if (partida) {
      const regla = partida.jugadores.find(x => x.id === j.id); if (!regla) { j.figura.update(dt); return; } j.figura.obj.visible = regla.vidas > 0 || tv.fase === "fin"; const p = posicion(partida, j.id, t);
      const o = j.figura.obj, x = INICIO + (META - INICIO) * p * 1000 / partida.cfg.metaMs;
      if (tv.fase === "fin" && j.podio) { o.position.set(j.podio.x, 0, j.podio.z); o.rotation.y = -Math.PI / 2; }
      else {
        // Al que atraparon regresa rápido por su carril: antes desaparecía de un punto y salía en el otro.
        o.position.x = x < o.position.x - 0.3 ? Math.max(x, o.position.x - dt * 45) : x;
        if (p > j.ultimoAvance && t - (j.huella || 0) > 230) { j.huella = t; tv.fx.levantar(o.position.x - 0.4, 0, j.z, { n: 2, tam: 0.34, ancho: 0.5 }); }
      }
      const ko = t < regla.koHasta;
      j.etiqueta.classList.toggle("ko", ko);
      const vidas = j.ficha.querySelector(".distancia i"), pts = `${total[j.id]?.puntos ?? 0} pts`;
      if (vidas.dataset.n !== String(regla.vidas)) { vidas.dataset.n = regla.vidas; vidas.replaceChildren(...Array.from({ length: VIDAS }, (_, i) => { const c = document.createElement("b"); c.textContent = "\u2665\uFE0E"; c.className = i < regla.vidas ? "" : "perdida"; return c; })); vidas.setAttribute("aria-label", `${regla.vidas} vidas`); }
      j.ficha.querySelector(".distancia span").textContent = regla.vidas <= 0 ? `Eliminado · ${pts}` : regla.cruce !== null ? `¡En la meta! · ${pts}` : ko ? "¡KO! · Al inicio" : bloqueado(regla, t) ? "Suelta y vuelve a correr" : `${Math.round(p * 100000 / partida.cfg.metaMs)} % · ${pts}`;
      if (tv.fase !== "fin") animar(j.figura, regla.cruce !== null ? "festejo" : ko ? "ko" : p > j.ultimoAvance ? "correr" : "reposo");
      j.ultimoAvance = p;
    } else { j.figura.obj.visible = true; j.ficha.querySelectorAll(".distancia > *").forEach(x => { x.replaceChildren(); delete x.dataset.n; }); }
    j.figura.update(dt);
  });
  enTurno().forEach((v, i) => { v.f.update(dt); girarVigilante(v, i, dt); verDano(v, dt); }); camara(dt);
});
escena.alFinal(placas);
tv.ponerRivales().then(ponerVigilante);
acomodar(); botonEmpezar();
window.__altoTotal = { tv, get partida() { return partida; }, get pid() { return pid; }, get nivel() { return nivel; }, get vigilantes() { return vigilantes; }, get final() { return final; }, armarNivel, iniciar, aLobby };
