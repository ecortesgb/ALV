// TV del cuarto de Físico (prototipo, zona aparte). La TV corre src/personajes/minijuegos/cuarto.ts a 60 pasos por
// segundo con lo que mandan los celulares (palanca y botones) y le pone a cada personaje el clip que toca.
// Decidió Codex (encargo 2026-11-26-minijuegos-r1, D6): caja con cámara fija; la plataforma y la cámara que sigue
// quedan fuera de esta entrega (la plataforma sigue en cuarto.ts, con sus pruebas).
import { conBotones } from "./simbolos.js";
import { alargar, arrollar, colocar, crearCuarto, duraSalto, enFoso, entrar, FORMA as FORMAS_PODER, formaDe, mandar, pasoCuarto, salir } from "/src/personajes/minijuegos/cuarto.ts";
import { alCaer, anotarGolpe, avanceEn, avanzarPlataforma, bandos, crearPlataforma, porBandos, radioEn, salioDePartida, tallaDeEscenario } from "/src/personajes/minijuegos/plataforma.ts";
import { pensarVacio, SOLO_VACIO } from "/src/personajes/minijuegos/rivales.ts";
import { climaEnPista, CUERDAS_HASTA, ESCENARIOS, escenarioDe, escenarioDeRonda, hayPisoEn, lePegaElTren, losasDe, MEDIO_RING, RADIO, salidas, trenEn, VIAS, vientoEn } from "/src/personajes/minijuegos/escenarios.ts";
import { BIOS } from "/src/content/bios.ts";
import { NOMBRE_RASGO, rasgosDe } from "/src/personajes/minijuegos/rasgos.ts";
import { anilloDeOnda, armarEscenario } from "./escenarios-3d.js";
import { seguir } from "/src/personajes/minijuegos/camara.ts";
import { sonar } from "/src/app/sonido.ts";
import { crearDefensa } from "./defensa-tv.js";
import { crearTV, deRueda, lanzarEfecto, lucirPoder, SOLO, voltereta } from "./tv-comun.js";

const q = new URLSearchParams(location.search);
const FORMA = "caja";
const $ = id => document.getElementById(id);
const escena = EscenaMJ.crear($("lienzo"), { fov: 34 });
const cuarto = crearCuarto({ forma: FORMA, saltos: 2, agil: true, agarre: true });
const caja = EscenaMJ.cuarto(escena.scene, FORMA, cuarto.cfg.ancho, cuarto.cfg.fondo, cuarto.cfg.radio, { hondo: 14, marco: { esc: 2.2 } });
/** El lugar de abajo: el que se eligió; sin elegir, el de la plataforma de cada ronda (las de altura, sobre la ciudad). */
const lugarDe = id => ["rascacielos", "avion", "tren"].includes(id) ? "alturas" : id;
const fijo = !!EscenaMJ.lugarPedido && !["azar", "mezcla"].includes(EscenaMJ.lugarPedido);
const CAJA0 = { ...cuarto.cfg };
const rasgosDeJ = j => ({ rasgos: rasgosDe(j.figura?.poderes, !!j.figura && j.figura.alto() > 3.6), estilo: j.estilo || "salto", furioso: j.personaje === "hulk" });
const defensa = crearDefensa(escena, cuarto);
const visto = new Map(); // jugador → { anim, desde } ya puesto en su figura

const tv = crearTV({
  juego: "cuarto", escena, topeEtiquetas: 84,
  alUnirse: j => {
    if (!cuarto.cuerpos.has(j.id) && !partida) { // a media partida de ALVacío se espera a que termine
      const escala = j.figura ? j.figura.alto() / 2.7 : 1;
      Object.assign(entrar(cuarto, j.id, escala, j.figura?.ancho()), rasgosDeJ(j));
      tv.pop(j, "¡Llegó!", j.color.claro);
      if (j.figura) j.figura.anim("saludo");
    } else if (j.figura && cuarto.cuerpos.has(j.id)) mudar(j); // cambió de personaje sin salir: antes se quedaba con el tamaño y el poder del otro
    visto.delete(j.id);
    $("sub").textContent = conBotones(`${tv.jugadores.size} en el cuarto · {x} salta · {c} patada · {o} golpe · {t} poder · el anfitrión inicia ALVacío`);
  },
  alTransformar: j => { mudar(j); if (tv.fase === "juego") tv.difundir(); },
  alSalir: j => { salir(cuarto, j.id); defensa.quitar(j.id); visto.delete(j.id); if (partida) eventos(salioDePartida(partida, j.id, reloj)); },
  alMensaje: (j, m) => {
    if (m.tipo === "empezar" && tv.esAnfitrion(j)) { if (m.d.escenario) elegido = escenarioDe(m.d.escenario); return iniciar(m.d.modalidad); }
    if (m.tipo === "equipo") { if (!partida) { pedidos[j.id] = m.d.e; tv.difundir(); } return; }
    if (partida && partida.fase === "fin") return; // en el podio nadie se mueve
    if (m.tipo === "mando") mandar(cuarto, j.id, { x: m.d.x, z: m.d.z, cubre: m.d.c === 1 }); // ya validado y en orden (canal.ts)
    else if (m.tipo === "boton") {
      const c = cuarto.cuerpos.get(j.id); if (!c) return;
      const b = String(m.d.b);
      if (defensa.boton(j.id, m.d)) return tv.difundir();
      if ((b === "poder" || b === "poder2") && seTransforma(j, c)) return;
      // El botón △ del poder de volar despega o aterriza en lugar de tocar el poder.
      const vuela = !partida && (b === "poder" || b === "poder2") && slotVuelo(j) === (b === "poder" ? 0 : 1);
      if (b === "festejo") return festejar(j, c);
      mandar(cuarto, j.id, { x: b === "agarrar" ? 0 : c.mando.x, z: b === "agarrar" ? 0 : c.mando.z, cubre: c.mando.cubre, saltar: b === "saltar", golpe: b === "golpe", patada: b === "patada", agarrar: b === "agarrar",
        ...(b === "agarrar" && Number.isFinite(m.d.x) && Number.isFinite(m.d.z) ? { agarrarX: m.d.x, agarrarZ: m.d.z } : {}),
        poder: b === "poder" && !vuela, poder2: b === "poder2" && !vuela, volar: vuela });
    } else if (m.tipo === "mov") { // rueda, 2ª página: un movimiento de sus sets (canal.ts revisó la forma; aquí, que lo tenga)
      const c = cuarto.cuerpos.get(j.id); if (!c || !j.figura || !j.figura.tieneMov || !j.figura.tieneMov(m.d.m)) return;
      j.movPedido = m.d.m;
      mandar(cuarto, j.id, { x: c.mando.x, z: c.mando.z, mov: true });
    } else if (m.tipo === "gesto") { // rueda de animaciones del mando (canal.ts ya revisó que sea uno de los 4)
      const c = cuarto.cuerpos.get(j.id); if (!c) return;
      mandar(cuarto, j.id, { x: c.mando.x, z: c.mando.z, gesto: m.d.g });
    }
  },
});

/** Otro cuerpo en el mismo lugar: cambia de tamaño y de poder. */
function mudar(j) {
  const c = cuarto.cuerpos.get(j.id); if (!c) return;
  const { x, z, y, rot, vy, enPiso } = c, listo = cuarto.t + 1200; salir(cuarto, j.id); visto.delete(j.id);
  Object.assign(entrar(cuarto, j.id, j.figura.alto() / 2.7, j.figura.ancho()), rasgosDeJ(j), { x, z, y, rot, vy, enPiso }, partida ? { poderListo: listo, recarga: 1200 } : {});
}

/** △ en su forma base (Banner, Tony, Peter…): se transforma en lugar de usar un poder; ya transformado, △ es su poder. */
function seTransforma(j, c) {
  if (!j.otra || j.cambiado || partida && tv.fase !== "juego") return false;
  if (!c.cayendo && !c.de && !["ko", "herido"].includes(c.anim) && cuarto.t >= c.poderListo) tv.transformar(true, j);
  return true;
}

/** La patada de verdad viene en el set «pelea» de las minifiguras; los que no lo tienen usan su golpe. */
const PATADA = "pelea-golpe2";
function patear(j, cu) {
  const f = j.figura, desde = cu.animDesde, golpe = () => f.anim("patada", { mezcla: 0.03, vel: 1.5 });
  if (!f.tieneMov?.(PATADA)) return golpe();
  f.mov(PATADA, { vel: 1.3 }).then(r => { const ya = cuarto.cuerpos.get(j.id); if (!r && ya && ya.animDesde === desde) golpe(); });
}

/** Festejar: cada toque saca el siguiente de los suyos (gestos y bailes de sus sets). */
function festejar(j, c) {
  const lista = ["festejo", ...deRueda(j).map(m => m.id), "especial", "saludo"]; j.vaFestejo = ((j.vaFestejo ?? -1) + 1) % lista.length;
  const cual = lista[j.vaFestejo], base = { x: c.mando.x, z: c.mando.z };
  if (cual.includes("-")) { j.movPedido = cual; mandar(cuarto, j.id, { ...base, mov: true }); } else mandar(cuarto, j.id, { ...base, gesto: cual });
}

// ---------- Cámara ----------
const c = escena.camera;
function camaraFija() {
  const ancho = cuarto.cfg.ancho + 2;
  const tanH = Math.tan((c.fov * Math.PI) / 360) * c.aspect;
  const d = Math.max(18, (ancho / 2) / tanH * 1.25);
  c.position.set(0, d * 0.7, d * 0.8); c.lookAt(0, 0.6, -0.9); // un poco más arriba: los altos del fondo no llegan al título
}
camaraFija(); addEventListener("resize", () => { if (!partida) camaraFija(); });
// ALVacío: más baja y cerca que en el cuarto. Sigue a los que quedan en pie y se cierra con ellos, sin perder de vista
// la orilla que tienen al lado.
const vista = { x: 0, z: 0, r: 8, alto: 2.7 };
/** Final: toda la fila entra en la toma, de la placa a la cabeza del más alto, aunque haya gigantes. */
function camaraPodio() {
  const fila = [...cuarto.cuerpos.values()].map(b => ({ x: b.x, f: tv.jugadores.get(b.id) })).filter(o => o.f && o.f.figura);
  if (!fila.length) return false;
  const lado = o => Math.max(1.9, o.f.figura.ancho()) / 2 + 0.4;
  const izq = Math.min(...fila.map(o => o.x - lado(o))), der = Math.max(...fila.map(o => o.x + lado(o)));
  const alto = Math.max(2.7, ...fila.map(o => o.f.alto || 2.7)) + 2.2, x = (izq + der) / 2, sube = 0.2;
  const tanV = Math.tan((c.fov * Math.PI) / 360), d = Math.max((der - izq) / 2 / (tanV * c.aspect), (alto * 0.62) / tanV) * 1.06 + 2;
  c.position.set(x, alto * 0.42 + Math.sin(sube) * d, Math.cos(sube) * d); c.lookAt(x, alto * 0.42, 0);
  escena.alcance = d;
  return true;
}
function camaraVacio(dt) {
  if (partida.fase === "fin" && camaraPodio()) return;
  const vivos = [...partida.vivos].map(id => cuarto.cuerpos.get(id)).filter(b => b && !b.cayendo);
  const lista = vivos;
  let x = 0, z = 0, r = 3;
  if (lista.length) {
    const xs = lista.map(b => b.x), zs = lista.map(b => b.z);
    x = (Math.min(...xs) + Math.max(...xs)) / 2; z = (Math.min(...zs) + Math.max(...zs)) / 2;
    r = Math.max(...lista.map(b => Math.hypot(b.x - x, b.z - z)));
  }
  r = Math.max(escenario === "tren" ? 6 : 3.8, Math.min((escenario === "azotea" ? cuarto.cfg.radio : RADIO[escenario].vista * talla) + 1, r + 2.6));
  if (escenario === "tren") z -= 1.6; // que se vean las vías
  const k = dt ? 2.4 : 1e9; vista.x = seguir(vista.x, x * 0.8, dt || 1, k); vista.z = seguir(vista.z, z * 0.8, dt || 1, k); vista.r = seguir(vista.r, r, dt || 1, k);
  // Con alguien muy alto (Hulk) la cámara sube y se aleja: de espaldas a ella tapaba la plataforma entera.
  const alto = Math.max(2.7, ...lista.map(b => tv.jugadores.get(b.id)?.alto || 2.7)); vista.alto = seguir(vista.alto, alto, dt || 1, k);
  const tanV = Math.tan((c.fov * Math.PI) / 360), sube = (escenario === "tren" ? 0.74 : 0.6) + Math.min(0.22, (vista.alto - 2.7) * 0.08); // radianes sobre el piso
  const d = Math.max(vista.r / (tanV * c.aspect) * 1.12, (vista.r * Math.sin(sube) + 2.4) / tanV, vista.alto * 4.4);
  c.position.set(vista.x, 0.8 + Math.sin(sube) * d, vista.z + Math.cos(sube) * d); c.lookAt(vista.x, 1.1, vista.z);
  escena.alcance = d;
}
// ---------- Del estado del cuarto al clip de cada figura ----------
function animar(j, cu) {
  const f = j.figura; if (!f) return;
  const antes = visto.get(j.id);
  if (antes && antes.anim === cu.anim && antes.desde === cu.animDesde) return;
  const previo = antes ? antes.anim : "reposo";
  visto.set(j.id, { anim: cu.anim, desde: cu.animDesde });
  const aire = duraSalto(cuarto.cfg); // segundos en el aire de un salto normal
  switch (cu.anim) {
    case "saltar": j.brinco = cu.animDesde; f.anim("saltar", { dura: aire + 0.25, mezcla: 0.05 }); tv.polvo(j, { n: 6, tam: 0.42 }); break;
    case "caer": if (previo !== "saltar") f.anim("caer"); break; // el clip de salto ya trae la caída
    case "aterrizar": if (j.personaje === "hulk") { tv.polvo(j, { n: 14, tam: 0.7 }); tv.sacudir(0.2); } else tv.polvo(j, { n: 7, tam: 0.45 }); if (j.vieneDeLejos) { f.anim("aterrizar", { vel: 2.4, mezcla: 0.05 }); j.vieneDeLejos = false; } break;
    // El golpe entra casi sin mezcla y más rápido: pega a la décima de segundo.
    case "golpe": f.anim("golpe", { mezcla: 0.03, vel: 1.7 }); break;
    case "patada": patear(j, cu); break;
    case "agarrar": f.anim("golpe", { mezcla: 0.03, vel: 2 }); break;
    case "agarrado": f.anim("caer", { mezcla: 0.08 }); break; // patalea en el aire
    case "cubre": f.anim("nervios", { mezcla: 0.06 }); break; // encogido detrás del escudo
    case "herido": f.anim("herido", { mezcla: 0.04 }); break;
    case "ko": f.anim("ko", { mezcla: 0.04 }); break;
    case "festejo": f.anim("festejo"); decir(j, 0); break;
    case "saludo": f.anim("saludo"); break;
    case "derrota": f.anim("derrota"); decir(j, 2); break;
    case "especial": f.anim("especial", { mezcla: 0.08 }); break;
    case "poder": lanzarPoder(j, 0); break;
    case "poder2": lanzarPoder(j, 1); break;
    case "volar": despegar(j); break;
    case "mov": {
      const desde = cu.animDesde;
      f.mov(j.movPedido).then(r => {
        const ya = cuarto.cuerpos.get(j.id);
        if (!ya || ya.animDesde !== desde) return;
        if (r) alargar(cuarto, j.id, r.dur * 1000); else f.anim("reposo");
      });
      break;
    }
    case "caminar": f.anim("caminar"); break;
    case "correr": f.anim("correr"); break;
    default: f.anim("reposo");
  }
}

// ---------- Poderes (RT = el primero, X = el segundo): clip del GLB «poderes» y sus efectos (tools/personajes/efectos.js) ----------
// Sin GLB de poderes (personaje sin ellos o aún sin subir): RT hace el movimiento especial de siempre, X nada.
function lanzarPoder(j, i) {
  const f = j.figura, desde = cuarto.cuerpos.get(j.id)?.animDesde;
  if (!f.poder || !(f.poderes && f.poderes[i])) { if (i === 0) f.anim("especial", { mezcla: 0.08 }); return; }
  const b = cuarto.cuerpos.get(j.id), haz = b?.haz; // el rayo se dibuja hasta quien le pega
  lucirPoder(j, escena, i, haz ? { largo: () => haz.llega } : undefined).then(dur => {
    const cu = cuarto.cuerpos.get(j.id);
    if (!cu || cu.animDesde !== desde) return; // ya hace otra cosa
    if (!dur) { if (i === 0) f.anim("especial", { mezcla: 0.08 }); return; }
    if (!cuarto.cfg.combate) alargar(cuarto, j.id, dur * 1000);
  });
}

// ---------- Vuelo (Elías, 27 nov: «que Iron Man pueda volar por todos lados controlado») ----------
// Los que traen el poder volar o levitar despegan con ese botón. En el aire se repite su clip de vuelo y sale la estela
// (efecto «volar» sobre un punto a sus pies, para que el efecto no mueva la figura: la altura la pone cuarto.ts).
const VUELO = new Set(["volar", "levitar"]);
const slotVuelo = j => (j.figura && j.figura.poderes ? j.figura.poderes.findIndex(p => VUELO.has(p.id)) : -1);
function despegar(j) {
  const f = j.figura, i = slotVuelo(j), desde = cuarto.cuerpos.get(j.id)?.animDesde;
  f.anim("caer"); // mientras baja el clip (o si no hay): brazos en el aire
  if (i < 0) return;
  j.vueloClip = null;
  // Con el set «vuelo» (Iron Man, Thor...): flota quieto y vuela al moverse (lo cambia estela() cada cuadro).
  if (f.tieneMov && f.tieneMov("vuelo-flotar")) {
    j.efVuelo = (f.poderes[i].efectos || []).find(ef => ef && ef.tipo === "volar") || null; j.estelaT = 0;
    return;
  }
  f.poder(i, { bucle: true }).then(r => {
    const cu = cuarto.cuerpos.get(j.id);
    if (!cu || cu.animDesde !== desde || !cu.vuela) return;
    if (!r) return;
    j.efVuelo = r.efectos.find(ef => ef && ef.tipo === "volar") || null;
    j.estelaT = 0;
  });
}
/** Su frase (content/bios.ts), escrita: la voz es solo de Don ALVur. */
const decir = (j, n) => { const b = BIOS[j.personaje]; if (b) tv.pop(j, b.frases[n], "#ffffff", 2200); };
/** El aplauso de Hulk arranca rocas del piso a su alrededor. */
function levantarRocas(j) {
  const b = cuarto.cuerpos.get(j.id); if (!b || b.cayendo) return;
  for (let i = 0; i < 6; i++) { const a = b.rot + (i / 6) * Math.PI * 2; tv.fx.romper(b.x + Math.sin(a) * 2, b.y + 0.1, b.z + Math.cos(a) * 2, { n: 5, colores: ["#6b6660", "#8b857c", "#4c4a48"], fuerza: 0.7, tam: 0.42 }); }
  tv.sacudir(0.4);
}
/** Poder que lo cambia un rato (cuarto.ts, FORMA): sus luces mientras dura. */
function ponerForma(j, ev, poder) {
  const F = FORMAS_PODER[ev.rasgo]; if (!F) return;
  const dura = F.ms / 1000;
  if (ev.rasgo === "chico" || ev.rasgo === "gigante") lanzarEfecto(j, escena, { tipo: "puf" });
  else if (ev.rasgo === "llamas" && poder) lanzarEfecto(j, escena, poder.efectos[0], { dura, retraso: 0 });
  else lanzarEfecto(j, escena, { ...(poder?.efectos[0] || {}), tipo: "velocidad" }, { a: 0, dura, retraso: 0 });
}
const TAMANO = { chico: 0.45, gigante: 1.5 };
/** El tamaño de Ant-Man y las vueltas de Taz. */
function dibujarForma(j, cu, dt) {
  const f = j.figura, forma = formaDe(cuarto, cu), meta = TAMANO[forma] || 1, va = f.tam || 1;
  if (va !== meta) { const n = Math.abs(meta - va) < 0.02 ? meta : seguir(va, meta, dt, 9); f.obj.scale.multiplyScalar(n / va); f.tam = n; j.alto = 0; }
  if (forma === "giro") f.obj.rotation.y = cu.rot + cuarto.t / 45;
}
function estela(j, cu, dt) {
  if (cu.vuela && j.figura.tieneMov && j.figura.tieneMov("vuelo-flotar")) {
    const quiere = Math.hypot(cu.mando.x, cu.mando.z) > 0.08 && j.figura.tieneMov("vuelo-volar") ? "vuelo-volar" : "vuelo-flotar";
    if (quiere !== j.vueloClip) { j.vueloClip = quiere; j.figura.mov(quiere, { bucle: true }); }
  } else j.vueloClip = null;
  if (!cu.vuela || !j.efVuelo || !window.EfectosALV) { if (j.estela && !cu.vuela) { try { j.estela.fin(); } catch (_) { /* ya terminó */ } j.estela = null; } return; }
  j.estelaT = (j.estelaT || 0) - dt;
  if (j.estelaT > 0) return;
  j.estelaT = 2.6; // cada efecto dura 3 s: se encadenan sin hueco
  j.estela = lanzarEfecto(j, escena, j.efVuelo, { a: 0.2, dura: 3, retraso: 0 });
  if (!j.estela) j.efVuelo = null;
}
// Los celulares de quienes vuelan cambian A y B a «Sube» y «Baja». En ALVacío van también la ronda, quién sigue en pie,
// los puntos y, al final, el podio (con él, el celular del anfitrión de la sala reporta la XP).
tv.extra = () => ({
  ...defensa.extra(),
  vuelan: [...cuarto.cuerpos.values()].filter(c => c.vuela).map(c => c.id),
  modalidad, bandos: bandos(modalidad, tv.jugadores.size), pedidos, escenario: elegido || "mezcla",
  recargas: partida ? Object.fromEntries([...cuarto.cuerpos.values()].filter(c => c.poderListo > cuarto.t).map(c => [c.id, [Math.round(c.poderListo - cuarto.t), c.recarga]])) : {},
  atrapados: [...cuarto.cuerpos.values()].filter(c => c.de).map(c => c.id),
  ...(partida ? { pid, ronda: partida.ronda, rondas: partida.cfg.rondas, vivos: [...partida.vivos], puntos: partida.puntos,
    equipo: porBandos(partida) ? partida.equipo : null, ranking: ranking } : {}),
});

// ---------- ALVacío (Elías, 27 nov): sin paredes, plataforma en la azotea; tira a los demás, gana el último en pie ----------
// El anfitrión lo inicia desde su celular (o el botón de la TV). Rondas de plataforma que se encoge; al final, podio con
// puntos y la XP como los otros minijuegos (mj-plataforma, migración 054). Al terminar se vuelve al cuarto de pruebas.
const EQUIPOS = [{ nombre: "Rojo", base: "#ff4d4d" }, { nombre: "Azul", base: "#3d8bff" }, { nombre: "Verde", base: "#3cc95a" }, { nombre: "Amarillo", base: "#ffc400" }, { nombre: "Morado", base: "#a15cff" }, { nombre: "Rosa", base: "#ff6fb5" }, { nombre: "Turquesa", base: "#1fc7c1" }];
/** Escenario elegido (null: uno distinto por ronda), en cuál empieza la mezcla y con quién pidió ir cada quien. */
let elegido = escenarioDe(q.get("escenario")), empieza = 0, escenario = "azotea", tablado = null, avance = -1, soplaba = false;
const pedidos = {}, anillos = [];
let trenS = 0, tren = trenEn(0); // la estación: segundos de la ronda y por dónde va el tren
let talla = 1; // con gigantes, el escenario crece
let partida = null, azotea = null, pid = "", ranking = null, numPartida = 0, reloj = 0;
let modalidad = ["equipos", "parejas"].includes(q.get("modalidad")) ? q.get("modalidad") : "solos";
const enPie = () => [...tv.jugadores.values()].filter(j => j.figura && !j.desconectado && cuarto.cuerpos.has(j.id));
function letrero(texto, chico = false) {
  const c = $("centro"); if (!c) return;
  c.textContent = texto; c.classList.remove("oculto"); c.classList.toggle("chico", chico);
  clearTimeout(letrero.t); letrero.t = setTimeout(() => c.classList.add("oculto"), chico ? 3200 : 1800);
}
function iniciar(m) {
  if (partida) return;
  if (m === "solos" || m === "equipos" || m === "parejas") modalidad = m;
  const ids = enPie().map(j => j.id), antes = tv.retomar(ids); // la pantalla se recargó a media partida: sigue en la misma ronda
  if (antes?.modalidad) modalidad = antes.modalidad;
  talla = tallaDeEscenario(ids.map(id => cuarto.cuerpos.get(id).radio));
  const p = crearPlataforma(ids, modalidad, reloj, { ...(SOLO ? SOLO_VACIO : {}), radio: 7.5 * talla, radioMin: (SOLO ? 2 : 2.4) * talla }, pedidos);
  if (!p) { letrero("Se necesitan 2 o más", true); return; }
  partida = p; ranking = null; numPartida++; pid = `plat-${numPartida}-${Math.random().toString(36).slice(2, 7)}`;
  // Sin paredes: la caja se va y queda la azotea. Nadie vuela; el que cae no vuelve.
  caja.visible = false;
  document.body.classList.toggle("por-bandos", porBandos(p));
  azotea = EscenaMJ.azotea(escena.scene, p.cfg.radio); empieza = antes?.empieza ?? Math.floor(Math.random() * ESCENARIOS.length);
  if (antes && antes.ronda <= p.cfg.rondas) { p.ronda = antes.ronda - 1; Object.assign(p.puntos, antes.puntos); if (antes.equipo && ids.every(id => id in antes.equipo)) ids.forEach(id => { p.equipo[id] = antes.equipo[id]; }); }
  Object.assign(cuarto.cfg, { forma: "plataforma", radio: p.cfg.radio, reaparecer: false, sinVuelo: true, empuje: 5.5, golpesKo: 99, combate: true,
    amigos: porBandos(p) ? (a, b) => p.equipo[a] === p.equipo[b] : undefined });
  ["sala", "empezar", "podio"].forEach(id => $(id)?.classList.add("oculto"));
  $("marcador")?.classList.remove("oculto");
  tv.jugadores.forEach(j => {
    if (!p.ids.includes(j.id) || !j.aro) return;
    if (porBandos(p)) vestir(j, p.equipo[j.id]);
  });
  tv.fx.piso = (x, z) => ((escenario === "azotea" ? Math.hypot(x, z) < cuarto.cfg.radio : hayPisoEn(losasDe(escenario), x / talla, z / talla, avance)) ? 0 : escenario === "tren" && z < VIAS.borde * talla ? -VIAS.hondo : null); // los ladrillos también se caen del edificio
  tv.fase = "juego"; tv.entrar(); // la entrada de cámara va con la primera ronda
}
/** Color de su bando en el aro, la punta de arriba y su ficha; las fichas quedan juntas por bando. Sin bando: su color. */
function vestir(j, b) {
  const e = b === undefined ? null : EQUIPOS[b];
  if (j.aro) j.aro.material.color.set(e ? e.base : j.color.base);
  j.etiqueta.style.setProperty("--c", e ? e.base : j.color.base);
  j.ficha.classList.toggle("bando", !!e); j.ficha.classList.toggle("der", (e ? b : j.n) % 2 === 1); if (e) j.ficha.style.setProperty("--e", e.base); j.ficha.style.order = e ? b * 10 + j.n : j.n;
}
/** Pone el escenario de la ronda: losas, cuerdas y viento. */
function montar(id) {
  escenario = id; if (tablado) { tablado.quitar(); tablado = null; }
  if (!fijo) EscenaMJ.cambiarLugar(lugarDe(id));
  azotea.grupo.visible = id === "azotea"; avance = -1; soplaba = false;
  if (id !== "azotea") tablado = armarEscenario(escena.scene, id, talla);
  trenS = 0; tren = trenEn(0); tv.jugadores.forEach(j => { j.arrollado = null; });
  const l = losasDe(id), vias = id === "tren";
  Object.assign(cuarto.cfg, { foso: vias ? { borde: VIAS.borde * talla, hondo: VIAS.hondo } : undefined, muros: vias ? { x: VIAS.lado * talla, atras: VIAS.fondo * talla, frente: VIAS.frente * talla } : undefined,
    hayPiso: l.length ? (x, z) => hayPisoEn(l, x / talla, z / talla, avance) : undefined, cuerdas: id === "ring" ? MEDIO_RING * talla : null, viento: { x: 0, z: 0 } });
}
function prepararRonda() {
  montar(escenarioDeRonda(elegido, empieza, partida.ronda));
  // Por bandos salen intercalados: nadie empieza entre dos rivales.
  colocar(cuarto, partida.ids, Math.min(4.2 * talla, partida.cfg.radio - 1.6));
  if (escenario !== "azotea") salidas(escenario, partida.ids.length).forEach((p, i) => { const b = cuarto.cuerpos.get(partida.ids[i]); if (b) Object.assign(b, { x: p.x * talla, z: p.z * talla, rot: Math.atan2(-p.x, -p.z) }); });
  partida.ids.forEach(id => { const j = tv.jugadores.get(id); if (j && j.figura) j.figura.obj.visible = true; visto.delete(id); });
  azotea.setRadio(partida.cfg.radio); cuarto.cfg.radio = partida.cfg.radio;
}
function aCuarto() {
  partida = null; ranking = null;
  if (tablado) { tablado.quitar(); tablado = null; } escenario = "azotea"; tv.jugadores.forEach(j => { j.arrollado = null; });
  if (azotea) { azotea.quitar(); azotea = null; }
  caja.visible = true; tv.fx.piso = () => 0; escena.alcance = 0; camaraFija();
  Object.assign(cuarto.cfg, CAJA0, { hayPiso: undefined, foso: undefined, muros: undefined, cuerdas: null, viento: { x: 0, z: 0 }, amigos: undefined });
  // Todos de vuelta al cuarto (y los que llegaron a media partida, adentro).
  tv.jugadores.forEach(j => {
    if (j.figura) { j.figura.obj.visible = true; vestir(j); }
    if (!cuarto.cuerpos.has(j.id) && j.figura) Object.assign(entrar(cuarto, j.id, j.figura.alto() / 2.7, j.figura.ancho()), rasgosDeJ(j));
  });
  colocar(cuarto, [...cuarto.cuerpos.keys()], 3);
  ["marcador", "podio", "centro"].forEach(id => $(id)?.classList.add("oculto"));
  ["sala", "empezar"].forEach(id => $(id)?.classList.remove("oculto"));
  $("empezar").textContent = "ALVacío"; tv.fase = "lobby";
}
/** Podio sobre la azotea: vuelven todos, en fila y por lugar, cada quien en su torre. */
function formar(orden) {
  const lista = orden.map(l => tv.jugadores.get(l.id)).filter(j => j && j.figura && cuarto.cuerpos.has(j.id));
  // El primero al centro y los demás a los lados.
  const fila = []; lista.forEach((j, i) => (i % 2 ? fila.push(j) : fila.unshift(j)));
  const anchos = fila.map(j => Math.max(1.9, j.figura.ancho()) + 0.4), cabe = Math.max(partida.cfg.radio, anchos.reduce((a, b) => a + b, 0) / 2 + 0.8);
  montar("azotea"); azotea.setRadio(cabe); cuarto.cfg.radio = cabe; // todos adentro, por anchos que sean
  colocar(cuarto, lista.map(j => j.id), 0);
  let x = -anchos.reduce((a, b) => a + b, 0) / 2;
  fila.forEach((j, i) => {
    const b = cuarto.cuerpos.get(j.id); b.x = x + anchos[i] / 2; b.z = 0; b.rot = 0; x += anchos[i];
    j.figura.obj.visible = true; j.figura.obj.position.set(b.x, 0, 0); visto.set(j.id, { anim: b.anim, desde: b.animDesde });
    const gana = orden.find(l => l.id === j.id).lugar === 1, repite = () => { if (tv.fase === "fin") j.figura.anim("festejo", { luego: repite }); };
    if (gana) repite(); else j.figura.anim("derrota");
  });
}
function marcador() {
  const m = $("marcador"); if (!m || !partida) return;
  const n = partida.vivos.size;
  m.textContent = `Ronda ${partida.ronda} / ${partida.cfg.rondas} · ${n} en pie`;
  partida.ids.forEach(id => {
    const j = tv.jugadores.get(id); if (!j || !j.ficha) return;
    let e = j.ficha.querySelector(".puntos-ronda");
    if (!e) { e = document.createElement("div"); e.className = "puntos-ronda"; j.ficha.append(e); }
    e.textContent = `${partida.puntos[id] || 0} pts`;
  });
}
function eventos(evs) {
  for (const ev of evs) {
    if (ev.tipo === "ronda") { prepararRonda(); if (ev.n === 1) partida.ids.forEach(id => tv.jugadores.get(id)?.figura?.companero(2)); tv.guardarAvance({ ronda: ev.n, puntos: partida.puntos, modalidad, equipo: partida.equipo, empieza }); const x = ESCENARIOS.find(k => k.id === escenario); letrero(`Ronda ${ev.n}: ${x.nombre}`); setTimeout(() => { if (partida && partida.fase === "ronda" && escenario !== "azotea") letrero(x.aviso, true); }, 2000); }
    else if (ev.tipo === "fuera") {
      const j = tv.jugadores.get(ev.id), por = ev.por && tv.jugadores.get(ev.por);
      if (por) tv.pop(por, "+1 ¡Lo tiraste!", "#8cf09a");
      // El rival atrevido lo presume, si no tiene a nadie encima.
      if (por && por.bot && por.rival.arrojo > 0.55 && cuarto.cuerpos.has(por.id) && solosCerca(por)) { mandar(cuarto, por.id, { x: 0, z: 0, festejo: true }); por.piensaEn = reloj + 900; }
      tv.sacudir(0.35);
      if (j) letrero(por ? `¡${por.nombre} tiró a ${j.nombre}!` : `¡${j.nombre} cayó!`, true);
    } else if (ev.tipo === "ganaRonda") {
      if (!ev.ids.length) { letrero("¡Cayeron todos!", true); tv.narrador.decir("todosCaen", null, 2600); }
      else if (ev.equipo !== null) letrero(`¡Gana el equipo ${EQUIPOS[ev.equipo].nombre}!`, true);
      else letrero(`¡${tv.jugadores.get(ev.ids[0])?.nombre || "Jugador"} queda en pie!`, true);
      ev.ids.forEach(id => { const j = tv.jugadores.get(id); if (j && j.figura && cuarto.cuerpos.get(id)?.enPiso) { j.figura.anim("festejo"); if (!j.figura.enHombro) j.figura.companero(2.5); } });
      if (ev.ids.length === 1 && partida.ronda < partida.cfg.rondas) tv.mirar(tv.jugadores.get(ev.ids[0]), { entra: 0.45, dura: 1.6, sale: 0.5, rodeo: 0.3, aire: 1.2 });
    } else if (ev.tipo === "fin") {
      ranking = ev.ranking; tv.fase = "fin"; formar(ev.ranking); tv.celebrar(ev.ranking, { tras: 0.35 });
      tv.tabla(ev.ranking, l => `${l.puntos} pts`);
      const g = ev.ranking.filter(l => l.lugar === 1);
      letrero(g.length === 1 ? `¡Gana ${tv.jugadores.get(g[0].id)?.nombre || "Jugador"}!` : "¡Empate!", true);
      const b = $("empezar"); if (b) { b.textContent = "Revancha"; b.classList.remove("oculto"); }
    }
    marcador();
  }
  tv.difundir();
}
$("empezar")?.addEventListener("click", () => { if (!partida) iniciar(); else if (partida.fase === "fin") aCuarto(); });

// ---------- Rivales del juego (jugar solo, o ?bots=N): en ALVacío pelean de verdad; en el cuarto solo pasean ----------
const solosCerca = j => { const c = cuarto.cuerpos.get(j.id); return ![...cuarto.cuerpos.values()].some(o => o !== c && !o.cayendo && Math.hypot(o.x - c.x, o.z - c.z) < 4); };
function moverRivales() {
  tv.jugadores.forEach(j => {
    if (!j.bot || !cuarto.cuerpos.has(j.id) || reloj < (j.piensaEn || 0)) return;
    if (partida) {
      if (partida.fase !== "ronda" || !partida.vivos.has(j.id)) return;
      const p = partida, d = pensarVacio(j.rival, j.id, cuarto, p.vivos, otro => porBandos(p) && p.equipo[otro] === p.equipo[j.id]);
      if (d.mando.poder && seTransforma(j, cuarto.cuerpos.get(j.id))) { j.piensaEn = reloj + 500; return; }
      mandar(cuarto, j.id, { ...d.mando, patada: Math.random() < 0.08 }); j.piensaEn = reloj + d.esperaMs;
      return;
    }
    const a = Math.random() * Math.PI * 2, r = Math.random(), fuerza = r < 0.25 ? 0 : r < 0.75 ? 0.5 : 1;
    mandar(cuarto, j.id, { x: Math.cos(a) * fuerza, z: Math.sin(a) * fuerza, saltar: Math.random() < 0.15, golpe: Math.random() < 0.25, patada: Math.random() < 0.08 });
    j.piensaEn = reloj + 900;
  });
}

// ---------- La estación: el tren avisa, cruza y se lleva a quien esté en las vías ----------
function pasarTren(cuenta) {
  const antes = tren; trenS += 1 / 60; tren = trenEn(trenS);
  if (tren.fase === "avisa" && antes.fase !== "avisa") { letrero("¡Ahí viene el tren!", true); sonar("bocina"); }
  if (tren.fase === "pasa" && antes.fase !== "pasa") { sonar("tren"); tv.sacudir(0.35); }
  if (!cuenta) return;
  for (const id of [...partida.vivos]) {
    const b = cuarto.cuerpos.get(id); if (!b || !enFoso(cuarto, b)) continue;
    const g = partida.golpes[id]; if (g && reloj - g.t < partida.cfg.creditoMs) g.t = reloj; // quien lo tiró se lleva el punto aunque el tren tarde
    if (!lePegaElTren(tren, b.x / talla, b.z / talla, b.radio / talla)) continue;
    const j = tv.jugadores.get(id); if (j) { j.arrollado = { va: tren.va, z: b.z, n: tren.n, l: Math.random() - 0.5 }; tv.pop(j, "¡Se lo llevó el tren!", "#ff8a1f"); tv.quejarse(j, "golpe"); }
    tv.sacudir(0.7);
    for (const e of arrollar(cuarto, id)) if (e.tipo === "cae" && partida) eventos(alCaer(partida, id, reloj));
  }
}

// ---------- Simulación: pasos fijos de 1/60 s con su propio reloj, aparte del dibujo ----------
// (sigue corriendo aunque la pestaña de la TV no se vea; si se atrasa mucho, no intenta alcanzar más de 0.25 s)
let resto = 0, antes = performance.now();
setInterval(() => {
  const ya = performance.now();
  if (tv.pausada) { antes = ya; return; } // en pausa ALVacío no avanza (ni la plataforma se encoge)
  resto = Math.min(250, resto + ya - antes); antes = ya;
  while (resto >= 1000 / 60) {
    resto -= 1000 / 60;
    reloj += 1000 / 60;
    moverRivales();
    if (partida) {
      if (partida.fase === "ronda") {
        const r = radioEn(partida, reloj), s = (reloj - partida.desde) / 1000; cuarto.cfg.radio = r; azotea?.setRadio(r);
        const antesDe = avance; avance = avanceEn(partida, reloj);
        if (escenario === "ring" && cuarto.cfg.cuerdas !== null && avance >= CUERDAS_HASTA) { cuarto.cfg.cuerdas = null; letrero("¡Se rompieron las cuerdas!", true); tv.sacudir(0.5); }
        else if (!["azotea", "ring", "tren"].includes(escenario) && antesDe < 0 && avance >= 0) letrero(escenario === "avion" ? "¡Se desarma el avión!" : "¡Se cae el techo!", true);
        const v = vientoEn(escenario, s, partida.ronda), k = climaEnPista(EscenaMJ.clima, s); cuarto.cfg.viento = { x: v.x + k.x, z: v.z + k.z }; cuarto.cfg.resbala = k.resbala;
        if (v.llega && !soplaba) letrero("¡Viene una ráfaga!", true); soplaba = v.llega;
      } else { cuarto.cfg.viento = { x: 0, z: 0 }; cuarto.cfg.resbala = 0; }
      if (escenario === "tren") pasarTren(partida.fase === "ronda");
      const ev = avanzarPlataforma(partida, reloj);
      if (ev.length) eventos(ev);
    }
    for (const ev of pasoCuarto(cuarto, 1000 / 60)) {
      if (ev.tipo === "golpe") { tv.pop(tv.jugadores.get(ev.a), "¡Pum!", "#ff8a1f"); tv.impacto(tv.jugadores.get(ev.a), 0.3, 0.6); if (partida) anotarGolpe(partida, ev.de, ev.a, reloj); }
      if (ev.tipo === "foso") { const j = tv.jugadores.get(ev.id); if (j) { j.vieneDeLejos = true; tv.pop(j, j.bot ? "¡A las vías!" : "¡Salta para subir!", "#ffd21a"); tv.quejarse(j, "cae"); } }
      if (ev.tipo === "cae" && partida) eventos(alCaer(partida, ev.id, reloj));
      if (ev.tipo === "poder") { const j = tv.jugadores.get(ev.id), nom = j && j.figura && j.figura.poderes && j.figura.poderes[ev.n === 2 ? 1 : 0]; tv.pop(j, ev.rasgo === "salto" ? `¡${NOMBRE_RASGO[ev.rasgo]}!` : nom ? nom.nombre : "¡Poder!", "#b46cff");
        if (j && j.figura && ev.rasgo === "salto") { tv.polvo(j, { n: 12, tam: 0.6 }); tv.sacudir(0.2); } if (j) ponerForma(j, ev, nom); if (j && ev.rasgo === "trueno") setTimeout(() => levantarRocas(j), 450); }
      if (ev.tipo === "poder" && partida) tv.difundir(); // el celular enseña cuánto falta para el siguiente
      if (ev.tipo === "bloquea") { tv.pop(tv.jugadores.get(ev.a), "¡Se cubrió!", "#8cf09a"); defensa.pega(ev.a); if (partida) anotarGolpe(partida, ev.de, ev.a, reloj); }
      if (ev.tipo === "rayado") { if (ev.cubierto) defensa.pega(ev.a); tv.pop(tv.jugadores.get(ev.a), ev.cubierto ? "¡Se cubrió!" : "¡Uy!", ev.cubierto ? "#8cf09a" : "#ffd21a"); if (partida) anotarGolpe(partida, ev.de, ev.a, reloj); }
      if (ev.tipo === "onda") { const b = cuarto.cuerpos.get(ev.id); if (b) { anillos.push(anilloDeOnda(escena.scene, b.x, b.y, b.z, ev.r, tv.jugadores.get(ev.id)?.color.claro || "#ffffff")); tv.sacudir(0.35); } }
      if (ev.tipo === "agarra") { tv.pop(tv.jugadores.get(ev.de), "¡Te tengo!", "#ffd21a"); if (partida) anotarGolpe(partida, ev.de, ev.a, reloj); tv.difundir(); }
      if (ev.tipo === "suelta") { if (ev.modo === "zafa") tv.pop(tv.jugadores.get(ev.a), "¡Se zafó!", "#8cf09a"); if (partida) anotarGolpe(partida, ev.de, ev.a, reloj); tv.difundir(); }
      if (ev.tipo === "salto" && ev.n) { const j = tv.jugadores.get(ev.id); if (j) tv.polvo(j, { n: 5, tam: 0.36 }); }
      if (ev.tipo === "despega" || ev.tipo === "aterriza") { const j = tv.jugadores.get(ev.id); if (ev.tipo === "despega") tv.pop(j, "¡A volar!", "#7fd8ff"); else if (j) j.vieneDeLejos = true; tv.difundir(); }
      if (ev.tipo === "ko") { tv.pop(tv.jugadores.get(ev.id), "¡K.O.!", "#e8343a"); tv.impacto(tv.jugadores.get(ev.id), 0.7); }
      if (ev.tipo === "cae") { const j = tv.jugadores.get(ev.id); if (j) { j.vieneDeLejos = true; tv.pop(j, "¡Aaah!", "#7cc0ff"); tv.quejarse(j, "cae"); } }
    }
  }
}, 8);

// ---------- Cuadro por cuadro: solo dibujo ----------
escena.alCuadro(dt => {
  tv.jugadores.forEach(j => {
    const cu = cuarto.cuerpos.get(j.id);
    if (!j.figura || !cu) return;
    animar(j, cu);
    j.figura.update(dt);
    j.figura.obj.position.set(cu.x, cu.y, cu.z);
    j.figura.obj.rotation.y = cu.rot; j.figura.obj.rotation.x = 0; dibujarForma(j, cu, dt);
    if (j.estilo === "pirueta" && !cu.enPiso && (cu.anim === "saltar" || cu.anim === "caer") && !cu.cayendo) voltereta(j.figura, Math.min(1, (cuarto.t - (j.brinco ?? 0)) / (duraSalto(cuarto.cfg) * 850)));
    if (j.arrollado) { // va pegado al frente del tren hasta que se mete al túnel
      const a = j.arrollado, va = tren.fase === "pasa" && tren.n === a.n && Math.abs(tren.x) < VIAS.lado + 6;
      j.figura.obj.visible = va; j.figura.obj.position.set((tren.x + a.va * 0.7) * talla, -VIAS.hondo + 0.55, (VIAS.eje + a.l) * talla); j.figura.obj.rotation.y = a.va * Math.PI / 2;
    }
    estela(j, cu, dt);
    if (j.aro) j.aro.visible = cu.enPiso && !cu.cayendo;
    if (partida && cu.y < -16) j.figura.obj.visible = false; // ya cayó del edificio
  });
  defensa.cuadro(dt, tv.jugadores, partida?.fase !== "fin");
  for (let i = anillos.length; i--;) if (!anillos[i](dt)) anillos.splice(i, 1);
  // Recarga del poder: en su ficha (barra) y, en tu botón, si juegas aquí.
  if (partida) tv.jugadores.forEach(j => { const b = cuarto.cuerpos.get(j.id); if (!b) return; const k = Math.round((1 - Math.max(0, Math.min(1, (b.poderListo - cuarto.t) / b.recarga))) * 20) / 20; if (j.recarga === k) return; j.recarga = k; j.ficha.style.setProperty("--p", k); if (j.id === "pc-tactil") document.body.style.setProperty("--p", k); });
  if (partida) {
    tablado?.avance(avance, dt); tablado?.viento(cuarto.cfg.viento, dt); tablado?.tren(tren, dt);
    camaraVacio(dt);
    // El borde avisa en rojo cuando la plataforma se está encogiendo.
    const mengua = partida.fase === "ronda" && cuarto.cfg.radio < partida.cfg.radio - 0.02, late = mengua ? 0.45 + 0.45 * Math.sin(reloj / 110) : 0;
    azotea.aro.material.emissive.setRGB(0.09 + late, 0.03 * (1 - late), 0); azotea.aro.material.color.setRGB(1, 0.62 * (1 - late), 0.03);
  }
});
escena.alFinal(() => tv.etiquetas());

tv.ponerRivales();
window.__cuarto = { tv, cuarto, get partida() { return partida; }, get escenario() { return escenario; }, get tren() { return tren; } };
