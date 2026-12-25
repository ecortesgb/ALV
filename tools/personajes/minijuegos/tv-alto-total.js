// Alto total: la TV conserva el historial y juzga; el celular solo comunica su pulsación.
import { acotarToque, MAX_INCERTIDUMBRE } from "/src/personajes/minijuegos/reloj.ts";
import { avanzar, crearPartida, empezar, posicion, ranking, recibir } from "/src/personajes/minijuegos/altoTotal.ts";
import { reaccionLuz } from "/src/personajes/minijuegos/rivales.ts";
import { separarPlacas, seguir } from "/src/personajes/minijuegos/camara.ts";
import { aTV, crearTV, libreAbajo, ahoraJuego as ahora, aJuego } from "./tv-comun.js";

const q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const escena = EscenaMJ.crear($("lienzo"), { fov: 38 });
// La carrera va hacia +x: la ciudad queda al fondo, detrás del vigilante.
EscenaMJ.ciudad(escena.scene, { hacia: 0, abre: 1.5, lejos: 44 });
const INICIO = -13, META = 13, ALTO_VIGILANTE = 6;
let partida = null, pid = "", cuenta = 0, participantes = [], vigilante = null, cargaVigilante = 0;
let fondoPista = 10, pista = null;
/** Cada carril mide lo que su corredor: los gigantes tienen el suyo y no invaden el de junto. */
const anchoDe = j => Math.max(2.2, (j.figura?.ancho() || 1.8) + 0.4);
let carriles = [{ z: 0, w: 2.2 }];
const bots = new Map();
const tv = crearTV({
  juego: "alto", escena,
  alUnirse: () => { if (tv.fase === "lobby") { acomodar(); ponerVigilante(); } botonEmpezar(); },
  alSalir: () => { if (tv.fase === "lobby") { acomodar(); ponerVigilante(); } botonEmpezar(); },
  alDesconectar: j => tv.pop(j, "Se desconectó", "#c9d2ff"), // nunca es una infracción
  alMensaje: (j, m) => {
    if (m.tipo === "corre") entrada(j, m.d);
    else if (m.tipo === "empezar" && tv.esAnfitrion(j)) iniciar();
    else if (m.tipo === "otra" && tv.fase === "fin" && tv.esAnfitrion(j)) aLobby();
  },
});
// FigurasMJ resuelve reposo desde animaciones.mapa; conservar la prioridad de ficha.juego.clips también ahí.
tv.listo.then(catalogo => catalogo.forEach(({ ficha }) => {
  if (ficha.juego?.clips?.reposo) ficha.animaciones = {
    ...ficha.animaciones, mapa: { ...ficha.animaciones?.mapa, reposo: ficha.juego.clips.reposo },
  };
}));
function fila() { return [...tv.jugadores.values()].sort((a, b) => a.n - b.n); }
function bloqueado(j, t) {
  if (!partida || !j.koHasta) return false;
  if (t < j.koHasta) return true;
  return j.exigeSoltar && !j.entradas.some(x => x.a === "suelta");
}
tv.extra = () => ({
  pid, participantes, color: partida?.color || null, puedeEmpezar: listos(),
  atrapados: partida ? partida.jugadores.filter(j => bloqueado(j, ahora())).map(j => j.id) : [],
  ranking: partida?.fase === "fin" ? ranking(partida) : null,
}); // No difundir tramos: su fin futuro es privado y no hay aviso previo de rojo.
function listos() { return tv.todosListos() && !!vigilante; }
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
  const id = tv.disponibles().find(id => !ocupados.has(id));
  if (vigilante?.ficha.id === id) return;
  if (vigilante) { vigilante.quitar(); vigilante = null; }
  if (!id) return;
  try {
    const dato = tv.catalogo().get(id), f = await FigurasMJ.crear(dato.ficha, { base: dato.base, idFigura: "vigilante-alto" });
    if (token !== cargaVigilante) { f.quitar(); return; }
    vigilante = f;
    // El vigilante conserva una talla legible aunque el catálogo entregue una minifig.
    f.obj.scale.multiplyScalar(ALTO_VIGILANTE / f.alto());
    escena.scene.add(f.obj); orientar(); vigilante.obj.rotation.y = Math.PI / 2; camara(); botonEmpezar();
  } catch (e) { console.error("No cargó el vigilante", e); $("sub").textContent = "No cargó el vigilante. Reintenta entrando al lobby."; }
}
function orientar() {
  if (!vigilante) return;
  // Frente local +z: verde mira a la derecha; rojo hacia los corredores a la izquierda.
  vigilante.obj.position.set(META + 3.2, 0, 0); // el giro lo hace girarVigilante, cuadro por cuadro
  animar(vigilante, "reposo");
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
  const azotea = EscenaMJ.losas(76, Math.ceil((fondoPista + 12) / 2) * 2, "#3b4170", "#343a66"); azotea.position.set(-14, -0.03, 0); pista.add(azotea);
  for (let i = 0; i < n; i++) {
    const { z, w: anchoCarril } = carriles[i];
    pista.add(caja(-3, 0, z, 37, 0.05, anchoCarril - 0.2, i % 2 ? "#4a63a8" : "#5a78c0"));
    pista.add(caja(INICIO, 0.04, z, 0.24, 0.05, anchoCarril - 0.2, "#ffffff"));
    for (let x = INICIO + 3.7; x < META - 1; x += 3.71) pista.add(caja(x, 0.03, z, 0.1, 0.05, anchoCarril * 0.4, "#8ea6e6"));
    for (let k = 0; k < 6; k++) for (let q = 0; q < 3; q++) pista.add(caja(META + q * 0.4, 0.05, z + (k - 2.5) * (anchoCarril - 0.2) / 6,
      0.4, 0.06, (anchoCarril - 0.2) / 6, (k + q) % 2 ? "#ffffff" : "#0a1030"));
  }
  for (const lado of [-1, 1]) for (let x = -34; x < 18; x += 3) pista.add(caja(x, 0.35, lado * (fondoPista / 2 + 0.8), 2.9, 0.7, 0.5, Math.round(x / 3) % 2 ? "#ffcf2e" : "#e8343a"));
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
      const d = document.createElement("div"); d.className = "distancia"; j.ficha.appendChild(d);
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
  const c = escena.camera, W = innerWidth, H = innerHeight, lista = fila().filter(j => j.figura && !j.desconectado);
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
/** Voltea en dos décimas: de espaldas en verde, de frente en rojo. */
function girarVigilante(dt) {
  if (!vigilante) return;
  const meta = partida?.color === "rojo" && tv.fase !== "lobby" ? -Math.PI / 2 : Math.PI / 2;
  vigilante.obj.rotation.y = seguir(vigilante.obj.rotation.y, meta, dt, 16);
}
function placas() {
  const cajas = [], de = [], tope = franja() + 12;
  fila().forEach(j => {
    const ver = !!j.figura; j.etiqueta.style.display = ver ? "" : "none"; if (!ver) return;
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
  acomodar(); participantes = fila().map(j => j.id);
  partida = crearPartida(fila()); pid = Math.random().toString(36).slice(2, 12);
  bots.clear(); fila().filter(j => j.bot).forEach(j => bots.set(j.id, { apretado: false, proximo: Infinity, latido: 0 }));
  ["empezar", "sala", "podio"].forEach(id => $(id).classList.add("oculto"));
  $("marcador").classList.remove("oculto"); $("luz").className = "luz";
  cuenta = ahora() + 3000; tv.fase = "cuenta";
}
function aLobby() {
  partida = null; pid = ""; participantes = []; bots.clear(); tv.fase = "lobby";
  tv.limpiarDesconectados();
  ["podio", "marcador"].forEach(id => $(id).classList.add("oculto"));
  ["sala", "empezar"].forEach(id => $(id).classList.remove("oculto"));
  fila().forEach(j => { j.etiqueta.classList.remove("ko"); animar(j.figura, "reposo"); });
  $("luz").className = "luz"; document.body.classList.remove("alto-rojo"); letrero("Entra desde tu celular");
  $("sub").textContent = "Mantén ¡CORRE! en VERDE. Suelta en ROJO.";
  acomodar(); ponerVigilante(); botonEmpezar();
}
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
        if (o && vigilante) {
          tv.fx.rayo({ x: META + 2.6, y: ALTO_VIGILANTE * 0.86, z: 0 }, { x: o.x, y: 1.5, z: o.z }, { dura: 0.45 });
          tv.impacto(j, 0.8); tv.pop(j, "¡Te vio!", "#ff4854");
        }
        animar(j.figura, "ko"); j.etiqueta.classList.add("ko");
      }
      const b = bots.get(ev.id); if (b) b.proximo = partida.jugadores.find(x => x.id === ev.id).koHasta + 80;
    } else if (ev.tipo === "fin") {
      tv.fase = "fin"; document.body.classList.remove("alto-rojo"); podioEnMeta(ev.ranking); tv.celebrar(ev.ranking, { tras: 0.3 });
      const p = $("podio"); p.replaceChildren();
      ev.ranking.forEach(l => {
        const j = tv.jugadores.get(l.id); if (!j) return;
        const d = document.createElement("div"); d.textContent = `${l.lugar}° ${j.nombre} · ${l.distancia.toFixed(2)} s`;
        d.style.background = j.color.base; d.style.color = j.color.texto; p.appendChild(d);
        animar(j.figura, l.lugar === 1 ? "festejo" : "derrota");
      });
      p.classList.remove("oculto"); const ganadores = ev.ranking.filter(l => l.lugar === 1);
      letrero(ganadores.length === 1 ? `¡Gana ${tv.jugadores.get(ganadores[0].id)?.nombre || "Jugador"}!` : "¡Empate!");
      $("sub").textContent = ev.porTiempo ? "Tiempo agotado · clasificación por distancia" : "¡Meta confirmada!";
      const b = $("empezar"); b.classList.remove("oculto"); b.disabled = false; b.textContent = "Otra vez";
    }
    tv.canal.enviar("evento", { ...ev, pid });
  }
  if (evs.length) tv.difundir();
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
        b.apretado = false; entrada(j, { a: "suelta", s: aTV(t), pid, inc: 0 });
        b.proximo = t + 180;
      } else {
        const a = partida.color === "verde" ? "aprieta" : "suelta";
        b.apretado = a === "aprieta"; entrada(j, { a, s: aTV(t), pid, inc: 0 }); b.latido = t;
      }
    }
    if (b.apretado && t - b.latido >= 250) { b.latido = t; entrada(j, { a: "latido", s: aTV(t), pid, inc: 0 }); }
  }
}
setInterval(() => {
  const t = ahora();
  if (tv.fase === "cuenta") {
    letrero(String(Math.max(1, Math.ceil((cuenta - t) / 1000))));
    if (t >= cuenta) { tv.fase = "juego"; eventos(empezar(partida, t)); }
  }
  if (partida && tv.fase === "juego") {
    eventos(avanzar(partida, t)); moverBots(t);
    $("tiempo").textContent = String(Math.max(0, Math.ceil((partida.inicio + 60000 - t) / 1000)));
  }
}, 20);
setInterval(() => { if (tv.fase === "juego") tv.difundir(); else if (tv.fase === "lobby") botonEmpezar(); }, 250);
escena.alCuadro(dt => {
  const t = ahora();
  fila().forEach(j => {
    if (!j.figura) return;
    if (partida) {
      const regla = partida.jugadores.find(x => x.id === j.id), p = posicion(partida, j.id, t);
      const o = j.figura.obj, x = INICIO + (META - INICIO) * p / 7;
      if (tv.fase === "fin" && j.podio) { o.position.set(j.podio.x, 0, j.podio.z); o.rotation.y = -Math.PI / 2; }
      else {
        // Al que atraparon regresa rápido por su carril: antes desaparecía de un punto y salía en el otro.
        o.position.x = x < o.position.x - 0.3 ? Math.max(x, o.position.x - dt * 45) : x;
        if (p > j.ultimoAvance && t - (j.huella || 0) > 230) { j.huella = t; tv.fx.levantar(o.position.x - 0.4, 0, j.z, { n: 2, tam: 0.34, ancho: 0.5 }); }
      }
      const ko = t < regla.koHasta;
      j.etiqueta.classList.toggle("ko", ko);
      j.ficha.querySelector(".distancia").textContent = ko ? "¡KO! · Al inicio" : bloqueado(regla, t) ? "Suelta y vuelve a correr" : `${p.toFixed(2)} / 7 s`;
      if (tv.fase !== "fin") animar(j.figura, ko ? "ko" : p > j.ultimoAvance ? "correr" : "reposo");
      j.ultimoAvance = p;
    } else j.ficha.querySelector(".distancia").textContent = "0.00 / 7 s";
    j.figura.update(dt);
  });
  vigilante?.update(dt); girarVigilante(dt); camara(dt);
});
escena.alFinal(placas);
tv.ponerRivales().then(ponerVigilante);
acomodar(); botonEmpezar();
window.__altoTotal = { tv, get partida() { return partida; }, get pid() { return pid; }, iniciar, aLobby };
