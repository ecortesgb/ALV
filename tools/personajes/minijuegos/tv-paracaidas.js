// La TV conserva T y juzga. El celular solo manda «abrí a esta hora» en el reloj de la TV.
import { acotarToque, MAX_INCERTIDUMBRE } from "/src/personajes/minijuegos/reloj.ts";
import { abrir, avanzar, altura, crearPartida, empezar, ranking } from "/src/personajes/minijuegos/paracaidas.ts";
import { margenParacaidas } from "/src/personajes/minijuegos/rivales.ts";
import { separarPlacas, seguir } from "/src/personajes/minijuegos/camara.ts";
import { crearEncuadreFranjas, crearTV, libreAbajo, ahoraJuego as ahora, aJuego } from "./tv-comun.js";

const q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const escena = EscenaMJ.crear($("lienzo"), { fov: 32, cielo: 0x293b65 });
const { franja } = crearEncuadreFranjas(escena, () => tv && tv.enPartida());
escena.scene.fog = null; escena.camera.far = 5000; escena.camera.updateProjectionMatrix();
const piso = EscenaMJ.pista(escena.scene, 60);
// Metros lógicos → escena. La escala es común a todos, nunca depende del tamaño del personaje.
const METRO = 0.25, DESCENSO = 0.7, ETIQUETA = 62;
let partida = null, pid = "", numPartida = 0, cuenta = 0, participantes = [], bajada = null;
const puestos = new Map();
// Lo más alto que se ve por encima de quien va más abajo. Los que abrieron antes salen de cuadro y su placa se queda arriba.
const VISTA = 7;
let luzAlto = 0;
var tv; // var: la franja pregunta por la fase desde antes de que exista
tv = crearTV({
  juego: "paracaidas", escena, topeEtiquetas: () => franja() + ETIQUETA,
  alUnirse: () => { if (tv.fase === "lobby") acomodar(); botonEmpezar(); },
  alSalir: () => { if (tv.fase === "lobby") acomodar(); botonEmpezar(); },
  alMensaje: (j, m) => {
    if (m.tipo === "salto") recibirToque(j, m.d);
    else if (m.tipo === "empezar" && tv.esAnfitrion(j)) iniciar();
    else if (m.tipo === "otra" && tv.fase === "fin" && tv.esAnfitrion(j)) aLobby();
  },
});
tv.extra = () => ({
  pid, ronda: partida?.ronda || 0, participantes,
  activa: partida?.fase === "ronda",
  tocados: partida ? [...partida.aperturas.keys()] : [],
  estrellados: partida ? [...partida.resultados].filter(([, h]) => h === null).map(([id]) => id) : [],
  puntos: partida ? Object.fromEntries(partida.puntos) : {},
  ranking: partida?.fase === "fin" ? ranking(partida) : null,
  puedeEmpezar: tv.todosListos(),
}); // No envía T, inicio, impacto, alturas ni el plan de los bots.
function recibirToque(j, d) {
  const llegada = ahora(), no = motivo => tv.canal.enviar("eco", { para: j.id, ok: false, motivo });
  if (partida && tv.fase === "juego") eventos(avanzar(partida, llegada));
  if (!partida || tv.fase !== "juego" || partida.fase !== "ronda" || d.pid !== pid) return no("otra ronda");
  if (!Number.isFinite(d.inc) || d.inc < 0 || d.inc > MAX_INCERTIDUMBRE) return no("reloj");
  const s = acotarToque(aJuego(d.s), llegada);
  if (s === null) return no("hora");
  const repetido = partida.aperturas.has(j.id);
  eventos(abrir(partida, j.id, s, llegada));
  const ok = !repetido && partida.aperturas.has(j.id);
  tv.canal.enviar("eco", { para: j.id, ok, motivo: ok ? "" : "toque ignorado", atraso: Math.round(llegada - s) });
  tv.difundir();
}
function fila() { return [...tv.jugadores.values()].sort((a, b) => a.n - b.n); }
function animar(j, nombre) {
  const f = j?.figura;
  const clip = f && [nombre, "reposo", "caer", "aterrizar", "ko", "festejo", "derrota", "caminar", "saludo", "golpe"].find(n => f.tiene(n));
  if (clip) f.anim(clip, { mezcla: 0.08 });
}
const material = color => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.65, side: THREE.DoubleSide });
function limpiarPuestos() {
  puestos.forEach(p => {
    escena.scene.remove(p.paracaidas);
    p.paracaidas.traverse(o => { o.geometry?.dispose(); });
    p.material.dispose(); p.cuerda.dispose(); p.etiqueta.remove();
  });
  puestos.clear();
}
function acomodar() {
  limpiarPuestos();
  const lista = fila(), anchos = lista.map(j => Math.max(3.2, (j.figura?.ancho() || 1.8) * 1.6));
  const total = anchos.reduce((a, b) => a + b + 1, 0);
  let x = -total / 2;
  lista.forEach((j, i) => {
    j.x = x + anchos[i] / 2; x += anchos[i] + 1;
    if (j.figura) { j.figura.obj.position.set(j.x, 0, 0); j.figura.obj.rotation.y = 0; }
    j.aro && (j.aro.visible = true);
    crearPuesto(j, anchos[i] / 2);
  });
  dibujar(ahora());
}
function crearPuesto(j, radio) {
  const alto = j.figura?.alto() || 2.7, paracaidas = new THREE.Group();
  const mat = material(j.color.base), cuerda = new THREE.LineBasicMaterial({ color: "#f4efde" });
  // Domo hemisférico y cuatro cuerdas. Se infla desde el arnés durante los mismos 400 ms lógicos.
  const domo = new THREE.Mesh(new THREE.SphereGeometry(radio, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  const base = alto + 1.1; domo.scale.y = 0.65; domo.position.y = base; paracaidas.add(domo);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, alto * 0.7, 0), new THREE.Vector3(Math.cos(a) * radio, base, Math.sin(a) * radio),
    ]);
    paracaidas.add(new THREE.Line(g, cuerda));
  }
  paracaidas.visible = false; escena.scene.add(paracaidas);
  const etiqueta = document.createElement("div"); etiqueta.className = "altura-individual";
  j.etiqueta.prepend(etiqueta);
  puestos.set(j.id, { paracaidas, domo, material: mat, cuerda, etiqueta, radio, alto,
    techo: base + radio * 0.65, y: 0, enPiso: false, resultado: null, botEn: null });
}

/** Cámara frontal: ajusta también profundidad de los domos y 62 px de etiquetas. Exportada para simular O2. */
export function encuadrarGrupo(camera, limites, anchoPx, altoPx, franjaPx, librePx = 0) {
  const tanV = Math.tan(camera.fov * Math.PI / 360), tanH = tanV * anchoPx / altoPx;
  const arriba = franjaPx + ETIQUETA + 12, abajo = altoPx - 24 - librePx;
  const h = Math.max(24, abajo - arriba), w = Math.max(24, anchoPx - 48);
  const profundidad = limites.profundidad + 0.5;
  const k = altoPx / (2 * tanV), a = arriba - altoPx / 2, b = abajo - altoPx / 2;
  const distancia = profundidad + Math.max(12,
    (limites.maxX - limites.minX) / (2 * tanH) * anchoPx / w,
    ((limites.maxY - limites.minY) * k + (Math.abs(a) + Math.abs(b)) * profundidad) / h - profundidad);
  // La parte trasera del domo también importa: toda la escena está bajo el centro óptico.
  const y = (limites.maxY + (a * distancia + Math.abs(a) * profundidad) / k +
    limites.minY + (b * distancia - Math.abs(b) * profundidad) / k) / 2;
  const x = (limites.minX + limites.maxX) / 2;
  camera.aspect = anchoPx / altoPx; camera.position.set(x, y, distancia);
  camera.lookAt(x, y, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  return { distancia, arriba, abajo };
}
const v = new THREE.Vector3();
// Viento: rayas que pasan hacia arriba mientras caen. Un solo lote de piezas repetidas.
const RAYAS = 46, viento = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.5, 0.035), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5, depthWrite: false }), RAYAS);
viento.frustumCulled = false; viento.visible = false; escena.scene.add(viento);
const rayas = [...Array(RAYAS)].map((_, i) => ({ x: ((i * 0.618) % 1) * 2 - 1, y: ((i * 0.377) % 1) * 22, z: -5 + ((i * 0.271) % 1) * 9 })), m4 = new THREE.Matrix4();
function soplar(t, y, ancho) {
  viento.visible = !quieto && y > 0.6;
  if (!viento.visible) return;
  rayas.forEach((r, i) => viento.setMatrixAt(i, m4.makeTranslation(r.x * (ancho / 2 + 3), y - 9 + ((r.y + t * 0.024) % 22), r.z)));
  viento.instanceMatrix.needsUpdate = true;
}
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
function dibujar(t, dt = 0) {
  const lista = fila();
  const cayendo = partida && tv.fase !== "lobby" && tv.fase !== "cuenta";
  const hComun = cayendo ? altura(partida, t) * METRO : 0;
  const limites = { minX: -5, maxX: 5, minY: Infinity, maxY: 0, profundidad: 0 };
  lista.forEach(j => {
    const p = puestos.get(j.id); if (!p || !j.figura) return;
    const a = partida?.aperturas.get(j.id);
    let y = hComun;
    if (cayendo && a && a.fin <= partida.impacto + partida.cfg.margenMs && t >= a.fin) {
      y = Math.max(0, a.altura * METRO - Math.max(0, t - a.fin) / 1000 * DESCENSO);
    }
    // Al cerrar el juicio, la pausa trae al piso a los que abrieron alto, antes de la próxima caída.
    if (bajada && p.resultado !== null) y = (bajada.alturas.get(j.id) || 0) * (1 - Math.min(1, (t - bajada.t) / 900));
    if (!cayendo) y = 0;
    p.y = y; j.figura.obj.position.set(j.x, y, 0);
    if (j.aro) { j.aro.visible = y === 0; j.aro.position.x = j.x; j.aro.position.z = 0; }
    if (cayendo && y <= 0 && !p.enPiso && t >= partida.impacto && p.resultado === "aterriza") {
      p.enPiso = true; animar(j, "aterrizar"); tv.polvo(j, { n: 9 });
    }
    const abierto = cayendo && a && p.resultado !== "estrella";
    p.paracaidas.visible = !!abierto && !p.enPiso;
    const progreso = abierto ? Math.max(0.02, Math.min(1, (t - a.s) / partida.cfg.aperturaMs)) : 0;
    p.paracaidas.position.set(j.x, y, 0); p.paracaidas.scale.set(progreso, 1, progreso);
    p.domo.scale.y = 0.65 * progreso;
    // En caída libre se zarandean; con el paracaídas abierto se mecen.
    const libre = cayendo && y > 0 && !abierto, meneo = quieto || !y ? 0 : libre ? Math.sin(t / 90 + j.n * 2) * 0.13 : Math.sin(t / 420 + j.n) * 0.09;
    j.figura.obj.rotation.z = p.paracaidas.rotation.z = meneo;
    limites.minX = Math.min(limites.minX, j.x - p.radio);
    limites.maxX = Math.max(limites.maxX, j.x + p.radio);
    limites.minY = Math.min(limites.minY, y);
    limites.profundidad = Math.max(limites.profundidad, p.radio);
  });
  if (!Number.isFinite(limites.minY)) limites.minY = 0;
  const abajo = limites.minY;
  lista.forEach(j => {
    const p = puestos.get(j.id); if (!p || !j.figura || p.y > abajo + VISTA) return;
    limites.maxY = Math.max(limites.maxY, p.y + (p.paracaidas.visible ? p.techo : p.alto) + 0.35);
  });
  if (tv.fase === "fin") limites.maxY += 1.7; // las torres
  // Siempre se ve un tramo hacia abajo: así el piso entra a cuadro poco a poco y se siente venir.
  limites.minY = Math.max(0, abajo - 2.6);
  const alto = limites.maxY - limites.minY;
  luzAlto = dt ? seguir(luzAlto, alto, dt, 6) : alto; limites.maxY = limites.minY + luzAlto; // abrir no hace brincar la cámara
  encuadrarGrupo(escena.camera, limites, innerWidth, innerHeight, franja(), libreAbajo());
  soplar(t, cayendo && !bajada && lista.some(j => !partida.aperturas.has(j.id)) ? abajo : 0, limites.maxX - limites.minX);
  if (dt && cayendo && !bajada && abajo > 0 && abajo < 5) tv.sacudir(dt * 1.9); // el piso ya está encima
  document.documentElement.style.setProperty("--franja-tv", franja() + "px");
  $("altimetro").textContent = cayendo ? `${altura(partida, t).toFixed(1)} m` : "— m";
}
/** Placas sobre cada domo. Quien quedó arriba, fuera de cuadro, deja la suya en el borde con una flecha. */
function placas() {
  const cajas = [], de = [], tope = franja() + ETIQUETA;
  fila().forEach(j => {
    const p = puestos.get(j.id); if (!p || !j.figura) return;
    v.set(j.x, j.figura.obj.position.y + (p.paracaidas.visible ? p.techo : p.alto) + 0.35, 0).project(escena.camera);
    const y = (1 - v.y) / 2 * innerHeight, w = j.etiqueta.offsetWidth || 90, lado = Math.min(innerWidth / 2, w / 2 + 6);
    j.etiqueta.style.display = ""; j.etiqueta.classList.toggle("arriba", tv.fase === "juego" && y < tope - 30);
    const x = Math.max(lado, Math.min(innerWidth - lado, (v.x + 1) / 2 * innerWidth));
    j.etiqueta.style.left = x + "px";
    cajas.push({ x, y: Math.max(tope, y), w, h: j.etiqueta.offsetHeight || 44 }); de.push(j);
  });
  separarPlacas(cajas).forEach((y, i) => { de[i].etiqueta.style.top = Math.max(tope, y) + "px"; });
}
function botonEmpezar() {
  if (tv.fase !== "lobby") return;
  const listos = tv.todosListos(), b = $("empezar"); b.disabled = !listos;
  b.textContent = !tv.jugadores.size || listos ? "¡Empezar!" : "Cargando personajes…";
  $("sub").textContent = tv.jugadores.size ? "Abre lo más tarde que puedas · abrir tarda 400 ms · 3 rondas" : "Entra desde tu celular";
  tv.difundir();
}
let seEstrello = null; // lo cuenta Don ALVur
function letrero(texto) { $("centro").textContent = texto; $("centro").classList.remove("oculto"); }
function iniciar() {
  if (tv.fase !== "lobby" || !tv.todosListos()) return;
  acomodar(); numPartida++; bajada = null;
  participantes = fila().map(j => j.id); partida = crearPartida(fila()); pid = "";
  ["empezar", "podio", "sala"].forEach(id => $(id).classList.add("oculto"));
  $("marcador").classList.remove("oculto"); $("ronda").textContent = "1";
  cuenta = ahora() + 3000; tv.fase = "cuenta";
}
function aLobby() {
  partida = null; pid = ""; participantes = []; bajada = null;
  tv.limpiarDesconectados();
  fila().forEach(j => { j.etiqueta.classList.remove("fuera"); animar(j, "reposo"); });
  ["podio", "marcador", "centro"].forEach(id => $(id).classList.add("oculto"));
  ["empezar", "sala"].forEach(id => $(id).classList.remove("oculto"));
  tv.fase = "lobby"; acomodar(); botonEmpezar();
}
function tabla(filas, final = false) {
  const podio = $("podio"); podio.replaceChildren();
  filas.forEach(l => {
    const j = tv.jugadores.get(l.id); if (!j) return;
    const d = document.createElement("div");
    d.textContent = `${l.lugar}° ${j.nombre} · ${l.puntos} pts${final ? "" : l.altura === null ? " · KO" : ` · ${l.altura.toFixed(1)} m`}`;
    d.style.background = j.color.base; d.style.color = j.color.texto; podio.appendChild(d);
  });
  podio.classList.remove("oculto");
}
function eventos(evs) {
  for (const ev of evs) {
    if (ev.tipo === "ronda") {
      pid = `${numPartida}-${ev.ronda}-${Math.random().toString(36).slice(2, 8)}`; bajada = null;
      $("ronda").textContent = ev.ronda;
      ["centro", "podio"].forEach(id => $(id).classList.add("oculto"));
      acomodar();
      fila().forEach(j => { j.etiqueta.classList.remove("fuera"); animar(j, "caer"); });
      bots();
    } else if (ev.tipo === "abre") {
      const p = puestos.get(ev.id), a = partida.aperturas.get(ev.id);
      if (p) p.etiqueta.textContent = `${a.altura.toFixed(1)} m`;
      animar(tv.jugadores.get(ev.id), "reposo");
      const j = tv.jugadores.get(ev.id);
      if (j?.figura && p) { tv.fx.levantar(j.x, p.y + p.alto, 0, { n: 7, tam: 0.55 }); tv.sacudir(0.12); }
    } else if (ev.tipo === "aterriza" || ev.tipo === "estrella") {
      const j = tv.jugadores.get(ev.id), p = puestos.get(ev.id);
      if (p) { p.resultado = ev.tipo; if (ev.tipo === "estrella") p.etiqueta.textContent = "¡Te estrellaste!"; }
      if (ev.tipo === "estrella") { seEstrello = ev.id; j?.etiqueta.classList.add("fuera"); animar(j, "ko"); if (p) p.y = 0; if (j?.figura) j.figura.obj.position.y = 0; tv.impacto(j, 1, 0.15); tv.pop(j, "¡PUM!", "#e8343a"); }
    } else if (ev.tipo === "puntos") {
      bajada = { t: ahora(), alturas: new Map([...puestos].map(([id, p]) => [id, p.y])) };
      tabla(ev.tabla); letrero(ev.ronda < 3 ? "¡Siguiente caída!" : "Resultados");
      if (seEstrello && ev.ronda < 3) tv.narrador.decir("estrella", seEstrello, 2000); seEstrello = null;
    } else if (ev.tipo === "fin") {
      tv.fase = "fin"; tabla(ev.ranking, true); tv.celebrar(ev.ranking, { tras: 1.1 });
      const ganadores = ev.ranking.filter(l => l.lugar === 1);
      letrero(ganadores.length === 1 ? `¡Gana ${tv.jugadores.get(ganadores[0].id)?.nombre || "Jugador"}!` : "¡Empate!");
      // Primero llegan al piso, luego celebran: no pisa el clip de aterrizaje.
      const token = pid;
      setTimeout(() => { if (pid === token && tv.fase === "fin") ev.ranking.forEach(l => animar(tv.jugadores.get(l.id), l.lugar === 1 ? "festejo" : "derrota")); }, 1400);
      const b = $("empezar"); b.classList.remove("oculto"); b.disabled = false; b.textContent = "Otra vez";
    }
    tv.canal.enviar("evento", { ...ev, pid });
  }
  if (evs.length) tv.difundir();
}
// Rivales del juego: abren con lo justo según su nivel; si se confían, no alcanza a abrir y se estrellan.
function bots() {
  fila().filter(j => j.bot).forEach(j => {
    puestos.get(j.id).botEn = Math.max(partida.inicioRonda + 500, partida.impacto - partida.cfg.aperturaMs - margenParacaidas(j.rival));
  });
}
$("empezar").onclick = () => { if (tv.fase === "fin") aLobby(); else iniciar(); };
setInterval(botonEmpezar, 1000);
setInterval(() => {
  const t = ahora();
  if (tv.fase === "cuenta") {
    letrero(String(Math.max(1, Math.ceil((cuenta - t) / 1000))));
    if (t >= cuenta) { tv.fase = "juego"; eventos(empezar(partida, t)); }
  }
  if (partida && tv.fase === "juego") {
    fila().filter(j => j.bot).forEach(j => {
      const p = puestos.get(j.id);
      if (p?.botEn !== null && p?.botEn <= t && partida.fase === "ronda") {
        const s = p.botEn; p.botEn = null; eventos(abrir(partida, j.id, s, t));
      }
    });
    eventos(avanzar(partida, t));
  }
}, 20);
escena.alCuadro(dt => { tv.jugadores.forEach(j => j.figura?.update(dt)); dibujar(ahora(), dt); });
escena.alFinal(placas);
acomodar(); botonEmpezar(); tv.ponerRivales();
window.__paracaidas = { tv, escena, franja, puestos, encuadrarGrupo, get partida() { return partida; }, get pid() { return pid; }, iniciar, aLobby };
