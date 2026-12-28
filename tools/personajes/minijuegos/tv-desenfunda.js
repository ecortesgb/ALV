// La TV decide el plan, recibe horas del reloj compartido y juzga. El celular solo manda un toque.
import { acotarToque, MAX_INCERTIDUMBRE } from "/src/personajes/minijuegos/reloj.ts";
import { avanzar, blanco, cruces, crearPartida, empezar, mira, ranking, tocar, ZONAS } from "/src/personajes/minijuegos/desenfunda.ts";
import { muerdeAmago, tiroRival } from "/src/personajes/minijuegos/rivales.ts";
import { aTV, crearEncuadreFranjas, crearTV, cuando, lucirPoder, ahoraJuego as ahora, aJuego } from "./tv-comun.js";

const q = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const escena = EscenaMJ.crear($("lienzo"), { fov: 32 });
const { franja, encuadrar } = crearEncuadreFranjas(escena, () => tv && tv.enPartida());
EscenaMJ.pista(escena.scene, 40);
let partida = null, pid = "", numPartida = 0, cuenta = 0, participantes = [];
let anchoFila = 14, altoFila = 2.7, altoFinal = 0, tension = 0;
var tv; // var: la franja pregunta por la fase desde antes de que exista
tv = crearTV({
  juego: "desenfunda", escena, topeEtiquetas: () => franja() + 26,
  alUnirse: () => { if (tv.fase === "lobby") acomodar(); botonEmpezar(); },
  alSalir: () => { if (tv.fase === "lobby") acomodar(); botonEmpezar(); },
  alDesconectar: j => tv.pop(j, "Se desconectó", "#c9d2ff"),
  alMensaje: (j, m) => {
    // El contrato existente permite «salto»: aquí representa el toque de DISPARA.
    if (m.tipo === "salto") recibirToque(j, m.d);
    else if (m.tipo === "empezar" && tv.esAnfitrion(j)) iniciar();
  },
});
tv.extra = () => ({
  pid, ronda: partida?.ronda || 0, participantes,
  activa: partida?.fase === "ronda", ya: !!partida?.dioYa, // el ¡YA! solo cuando ya salió
  tocados: partida ? [...partida.toques.keys()] : [],
  adelantados: partida ? [...partida.adelantados] : [],
  puntos: partida ? Object.fromEntries(partida.puntos) : {},
  ranking: partida?.fase === "fin" ? ranking(partida) : null,
  puedeEmpezar: tv.todosListos(),
}); // No difundir el estado de reglas completo: contiene la hora futura del YA.

function recibirToque(j, d) {
  const llego = ahora();
  if (partida && tv.fase === "juego") eventos(avanzar(partida, llego));
  const no = motivo => tv.canal.enviar("eco", { para: j.id, ok: false, motivo });
  if (!partida || tv.fase !== "juego" || partida.fase !== "ronda" || d.pid !== pid) return no("otra ronda");
  if (!Number.isFinite(d.inc) || d.inc > MAX_INCERTIDUMBRE) return no("reloj");
  const s = acotarToque(aJuego(d.s), llego);
  if (s === null) return no("hora");
  const repetido = partida.toques.has(j.id);
  eventos(tocar(partida, j.id, s, llego));
  if (!repetido && partida.dioYa && partida.toques.has(j.id) && !partida.adelantados.has(j.id)) { hoyo(j, s); tv.pop(j, "¡Pum!", "#ffffff"); if (tv.solo && !j.bot) mandar("no", "Ya disparaste"); }
  const ok = !repetido && partida.toques.has(j.id);
  tv.canal.enviar("eco", { para: j.id, ok, motivo: ok ? "" : "toque ignorado", atraso: Math.round(llego - s) });
  tv.difundir();
}
function fila() { return [...tv.jugadores.values()].sort((a, b) => a.n - b.n); }
function puntos() {
  fila().forEach(j => {
    let m = j.ficha.querySelector(".puntos-ronda");
    if (!m) { m = document.createElement("div"); m.className = "puntos-ronda"; j.ficha.append(m); }
    const n = partida?.puntos.get(j.id) || 0;
    m.textContent = `${n} ${n === 1 ? "punto" : "puntos"}`;
  });
}
function acomodar() {
  const lista = fila();
  const anchos = lista.map(j => j.figura ? Math.max(1.6, j.figura.ancho()) : 1.8);
  const total = anchos.reduce((a, b) => a + b, 0) + 0.9 * Math.max(0, lista.length - 1);
  let x = -total / 2;
  lista.forEach((j, i) => {
    j.x = x + anchos[i] / 2; x += anchos[i] + 0.9;
    if (j.figura) { j.figura.obj.position.set(j.x, 0, 0); j.figura.obj.rotation.y = 0; }
  });
  anchoFila = Math.max(10, total + 3);
  altoFila = Math.max(2.7, ...lista.map(j => j.figura ? j.figura.alto() : 2.7));
  camara(); puntos();
}
const base = new THREE.Vector3(), haciaDonde = new THREE.Vector3();
function camara() {
  encuadrar(anchoFila, altoFila + altoFinal);
  base.copy(escena.camera.position);
  document.documentElement.style.setProperty("--franja-tv", franja() + "px");
}
addEventListener("resize", camara);
function botonEmpezar() {
  if (tv.fase !== "lobby") return;
  const listos = tv.todosListos(), b = $("empezar");
  b.disabled = !listos;
  b.textContent = !tv.jugadores.size ? "¡Empezar!" : !listos ? "Cargando personajes…" : tv.jugadores.size < 2 ? "¡Empezar! (práctica)" : "¡Empezar!";
  $("sub").textContent = tv.jugadores.size ? "Espera el ¡YA! y dispara al blanco · 7 duelos" : "Entra desde tu celular";
  tv.difundir();
}
$("empezar").onclick = () => { if (tv.fase === "fin") aLobby(); else iniciar(); };
setInterval(botonEmpezar, 1000);
function letrero(texto, chico = false, ya = false) {
  const c = $("centro"); c.textContent = texto;
  c.classList.remove("oculto"); c.classList.toggle("chico", chico); c.classList.toggle("ya", ya);
}
function iniciar() {
  if (tv.fase !== "lobby" || !tv.todosListos()) return;
  tv.transformar(true);
  acomodar(); numPartida++;
  participantes = fila().map(j => j.id);
  partida = crearPartida(fila(), {}, Date.now()); pid = "";
  // La pantalla se recargó a media partida: sigue en la misma ronda.
  const antes = tv.retomar(participantes); if (antes && antes.ronda <= partida.cfg.rondasMax) { partida.ronda = antes.ronda - 1; partida.puntos = new Map(Object.entries(antes.puntos)); }
  fila().forEach(j => { j.fuera = false; j.etiqueta.classList.remove("fuera"); j.figura?.anim("nervios"); });
  puntos();
  ["empezar", "podio", "sala"].forEach(id => $(id).classList.add("oculto"));
  $("marcador").classList.remove("oculto"); $("ronda").textContent = partida.ronda + 1;
  cuenta = ahora() + 3000; tv.fase = "cuenta"; altoFinal = 0; camara();
}
function aLobby() {
  partida = null; pid = ""; participantes = []; verMira(null); mandar("");
  tv.limpiarDesconectados();
  fila().forEach(j => { j.fuera = false; j.etiqueta.classList.remove("fuera"); j.figura?.anim("reposo"); });
  ["podio", "marcador", "centro"].forEach(id => $(id).classList.add("oculto"));
  ["empezar", "sala"].forEach(id => $(id).classList.remove("oculto"));
  tv.fase = "lobby"; altoFinal = 0; acomodar(); botonEmpezar();
}
// ---------- La mira ----------
const caja = $("mira"), diana = caja.querySelector(".mi-blanco"), punto = caja.querySelector(".mi-punto"), manda = $("manda");
/** De la escala de la mira (−1 a 1) al ancho de la barra; en las orillas queda aire para que no se corte. */
const enBarra = u => u * caja.clientWidth * 0.46;
function verMira(como) {
  caja.classList.toggle("ve", !!como); caja.classList.toggle("espera", como === "espera");
  if (como !== "espera") return;
  diana.querySelectorAll("u").forEach(u => u.remove());
  [...ZONAS].reverse().forEach((z, i) => { diana.children[i].style.width = 2 * enBarra(z * partida.tiro.tam) + "px"; });
  ponMira(partida.ya);
}
function ponMira(t) { diana.style.transform = `translateX(${enBarra(blanco(partida, t))}px)`; punto.style.transform = `translateX(${enBarra(mira(partida, t))}px)`; }
/** El tiro se queda pintado en el blanco, donde pegó, con el color de quien disparó. */
function hoyo(j, s) {
  const u = document.createElement("u"); u.style.cssText = `--c:${j.color.base};left:${enBarra(mira(partida, s) - blanco(partida, s))}px`; diana.append(u);
}
/** Qué hacer con el botón ahora: tachado mientras no toca, encendido con el ¡YA!. */
function mandar(clase, texto = "") { manda.className = "mi-manda " + clase; manda.lastElementChild.textContent = texto; }
const DICE = ["Falló", "Orilla", "¡Cerca!", "¡Al centro!"], TINTE = ["#ff8a8f", "#ffffff", "#ffd21a", "#8cf09a"];
let pronto = null; // quién se adelantó esta ronda (lo cuenta Don ALVur)
function eventos(evs) {
  for (const ev of evs) {
    if (ev.tipo === "ronda") {
      // Un token nuevo por ronda, dentro de los 20 caracteres admitidos por canal.ts.
      pid = `${numPartida}-${ev.ronda}-${Math.random().toString(36).slice(2, 8)}`;
      $("ronda").textContent = ev.ronda; tv.guardarAvance({ ronda: ev.ronda, puntos: Object.fromEntries(partida.puntos) });
      fila().forEach(j => { j.fuera = false; j.etiqueta.classList.toggle("fuera", j.desconectado); j.figura?.anim("nervios"); });
      letrero(ev.ronda === partida.cfg.rondasMax ? "Último: vale doble" : "Quietos…", true); verMira("espera"); mandar("no", "Todavía no");
      tension = ahora(); pronto = null;
    } else if (ev.tipo === "amago") { letrero(ev.texto); tv.sacudir(0.22); amagoBots(); }
    else if (ev.tipo === "ya") { letrero("¡YA!", false, true); verMira("va"); mandar("si", "Dispara al blanco"); tension = 0; tv.sacudir(0.5); fila().forEach(j => { if (!j.fuera) tv.polvo(j, { n: 5, tam: 0.4 }); }); bots(); }
    else if (ev.tipo === "adelantado") {
      const j = tv.jugadores.get(ev.id);
      pronto = ev.id;
      if (j) {
        j.fuera = true; j.etiqueta.classList.add("fuera");
        j.figura?.anim("herido", { mezcla: 0.05, luego: () => j.figura.anim("reposo") });
        tv.fx.romper(j.x, 2, 0.4, { n: 10, colores: [j.color.base, "#ffffff"], fuerza: 0.6 }); tv.sacudir(0.3);
        tv.pop(j, "¡Adelantado!", "#e8343a");
      }
    } else if (ev.tipo === "gana") {
      juzgar(ev.tiros);
      ev.ids.forEach(id => {
        const j = tv.jugadores.get(id);
        // El disparo es su poder principal (rayos de Cíclope, palma de Iron Man); sin poderes, su especial o un golpe.
        if (j?.figura) lucirPoder(j, escena).then(d => { if (!d) j.figura.anim(j.figura.tiene("especial") ? "especial" : "golpe", { mezcla: 0.05 }); });
      });
      // Los que perdieron el duelo reciben el tiro; la cámara va con el más rápido.
      fila().filter(j => !ev.ids.includes(j.id) && !j.fuera && !j.desconectado).forEach(j => {
        tv.fx.despues(0.25, () => { if (tv.fase === "fin") return; j.figura?.anim("herido", { mezcla: 0.05, luego: () => j.figura.anim("reposo") }); tv.fx.romper(j.x, 1.6, 0.4, { n: 9, colores: [j.color.base, "#ffffff"], fuerza: 0.55 }); });
      });
      tv.sacudir(0.45);
      if (ev.ids.length === 1) tv.mirar(tv.jugadores.get(ev.ids[0]), { entra: 0.18, dura: 0.85, sale: 0.4, rodeo: -0.2, aire: 1.2 });
      const nombres = ev.ids.map(id => tv.jugadores.get(id)?.nombre || "Jugador");
      letrero(nombres.length === 1 ? `¡${nombres[0]}!` : "¡Empate en el duelo!", true);
      puntos(); if (pronto) tv.narrador.decir("adelantado", pronto, 2200);
    } else if (ev.tipo === "sinGanador") { juzgar(ev.tiros); letrero(ev.tiros.length ? "Nadie atinó" : "Nadie disparó", true); if (pronto || !ev.tiros.length) tv.narrador.decir(pronto ? "adelantado" : "nadieDispara", pronto, 2200); }
    else if (ev.tipo === "fin") {
      tv.fase = "fin"; verMira(null); tension = 0; altoFinal = 2.2; camara(); tv.celebrar(ev.ranking);
      $("marcador").classList.add("oculto");
      tv.tabla(ev.ranking, l => `${l.puntos} ${l.puntos === 1 ? "punto" : "puntos"}`);
      const ganadores = ev.ranking.filter(l => l.lugar === 1);
      letrero(ganadores.length === 1 ? `¡Gana ${tv.jugadores.get(ganadores[0].id)?.nombre || "Jugador"}!` : "¡Empate!", true);
      const b = $("empezar"); b.classList.remove("oculto"); b.disabled = false; b.textContent = "Revancha";
    }
    tv.canal.enviar("evento", { ...ev, pid });
  }
  if (evs.length) tv.difundir();
}
function juzgar(tiros) {
  mandar(""); puntos();
  tiros.forEach(t => { const j = tv.jugadores.get(t.id); if (j) tv.pop(j, t.puntos ? `${DICE[t.zona]} +${t.puntos}` : DICE[0], TINTE[t.zona]); });
}
// Rivales del juego: reaccionan cuando ven el ¡YA! (no reciben el plan) y a veces caen en un amago.
function dispara(j, token) {
  if (partida && tv.fase === "juego" && pid === token) recibirToque(j, { pid: token, s: aTV(ahora()), inc: 0 });
}
function bots() {
  const token = pid;
  const pasa = cruces(partida);
  fila().filter(j => j.bot).forEach(j => cuando(ahora() + tiroRival(j.rival, pasa), () => dispara(j, token)));
}
function amagoBots() {
  const token = pid;
  fila().filter(j => j.bot && muerdeAmago(j.rival)).forEach(j => cuando(ahora() + 190 + Math.random() * 160, () => { if (partida && !partida.dioYa) dispara(j, token); }));
}
setInterval(() => {
  const t = ahora();
  if (tv.fase === "cuenta") {
    const falta = Math.ceil((cuenta - t) / 1000);
    letrero(falta > 0 ? String(falta) : "Quietos…");
    if (t >= cuenta) { tv.fase = "juego"; eventos(empezar(partida, t)); }
  }
  if (partida && tv.fase === "juego") eventos(avanzar(partida, t));
}, 20);
escena.alCuadro(dt => {
  tv.jugadores.forEach(j => j.figura?.update(dt));
  if (partida?.fase === "ronda" && partida.dioYa) ponMira(ahora());
  // Suspenso: mientras no sale el ¡YA! la cámara se va cerrando poco a poco; al salir, se suelta de golpe.
  const u = tension && partida?.fase === "ronda" ? Math.min(1, (ahora() - tension) / 4200) : 0, c = escena.camera;
  c.position.copy(base); if (u) c.position.addScaledVector(c.getWorldDirection(haciaDonde), base.z * 0.09 * u);
});
escena.alFinal(() => tv.etiquetas());
acomodar(); botonEmpezar(); tv.ponerRivales();
window.__desenfunda = { tv, get partida() { return partida; }, get pid() { return pid; }, iniciar, aLobby };
