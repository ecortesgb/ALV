// TV de Mini-Juegos y del cuarto de Físico: lo que comparten (prototipo, zona aparte).
// Sala, canal con los celulares, reloj (contesta pings), registro de jugadores, carga de personajes y etiquetas.
// Lo que llega pasa por el contrato (`validarDeCelular`) y por la secuencia de cada celular (Codex O3).
// Durante una partida nadie se borra: quien se va queda «desconectado» hasta volver al lobby (Codex O1).
import { abrirCanal, abrirCanalNube, abrirCanalWs, conDirecto, ahora, crearSecuencias, redDeUrl, salaNueva, urlSala, validarDeCelular, SERVIDOR } from "/src/personajes/minijuegos/canal.ts";
import { colorJugador } from "/src/app/colorJugador.ts";
import { salirDelMarco } from "/src/app/marco.ts";
import qrcode from "qrcode-generator";
import { cliente } from "/src/servicios/cliente.ts";
import { completaActiva, completaPosible, ponerCompleta, quitarCompleta, recordarCompleta } from "/src/app/pantallaCompleta.ts";
import { crearMandosLocales } from "./mandos-locales.js";
import { conControl } from "/src/app/controlFisico.ts";
import { fuentePrivada } from "/src/servicios/personajesPrivados.ts";
import { movimientosDeFicha, poderesDeFicha } from "/src/personajes/plano.ts";
import { tallaDe } from "/src/personajes/tallas.ts";
import { formaEnJuego } from "/src/personajes/formas.ts";
import { estiloDe } from "/src/personajes/minijuegos/rasgos.ts";
import { SETS } from "/src/personajes/sets.ts";
import { accionesDe } from "/src/personajes/acciones.ts";
import { sonar, sonarPoder } from "/src/app/sonido.ts";
import { guardarRegreso } from "/src/personajes/minijuegos/regresoTablero.ts";
import { crearRival, elegirRivales, nivelValido, RIVALES_SOLO } from "/src/personajes/minijuegos/rivales.ts";
import { crearSolo, YO } from "./solo.js";
import { crearCarga } from "./carga-tv.js";
import { pistaDeBotones } from "./como.js";
import { portadasValidas } from "/src/app/portadas.ts";
import { COPA, crearCopa } from "./copa.js";
import { leerAvance, puntosAlVolver } from "/src/personajes/minijuegos/avance.ts";
import * as camara from "/src/personajes/minijuegos/camara.ts";
import { crearEfectos } from "./efectos-mj.js";
import { crearNarrador } from "./narrador.js";
import { gritar, prepararGritos } from "/src/app/gritos.ts";
import { crearSerie, leerSerie, metaDeParametro, registrarResultado, serializarSerie, textoMarcador } from "/src/personajes/minijuegos/serie.ts";

const q = new URLSearchParams(location.search);
/** ?canal=pestanas: modo de prueba sin servidor (BroadcastChannel). Por omisión, WebSocket al servidor de sala (D8). */
export const PESTANAS = q.get("canal") === "pestanas";
const DIRECTO = q.get("directo") === "si"; // solo para probar: en la app publicada el wifi directo va siempre
/** ?canal=nube: Realtime de Supabase (no necesita la PC). Sin nube configurada, cae a pestañas. */
// Publicado (sin servidor de desarrollo) la nube es la opción por omisión: no hay PC ni servidor 4200.
const CANAL = q.get("canal") || (import.meta.env.DEV ? "" : "nube");
export const NUBE = CANAL === "nube" && !!cliente;
// Modelos del mismo aparato que sirvió la página: en esta PC, localhost; si la TV abre la página desde otro aparato de la
// casa (http://192.168.x.x:4202/…), la PC tiene que correr el servidor de personajes con --red (launch: personajes-privados-red).
// Modo Fiesta (laptop sin internet): la laptop sirve los personajes en /privados-fiesta/ (tools/fiesta/servidor.mjs);
// ni la entrega privada (necesita internet y https) ni el 4193 existen ahí (28 nov: la TV se quedaba cargando).
const FIESTA = import.meta.env.VITE_ALV_FIESTA === "1";
export const FUENTE = (q.get("fuente") || (FIESTA ? `${location.origin}/privados-fiesta/` : `http://${location.hostname}:4193/`)).replace(/\/?$/, "/");
export const MAX_JUGADORES = 14;
/** Jugar solo (?solo=facil|normal|dificil): una persona contra rivales del juego, en este aparato y sin sala. */
export const SOLO = nivelValido(q.get("solo")) ? q.get("solo") : null;
/** Dificultad de los rivales de pantalla (?nivel=facil|normal|dificil). */
const NIVEL_BOTS = nivelValido(q.get("nivel")) ? q.get("nivel") : "normal";
/** Serie al mejor de N, solo en partidas normales con ranking. */
const META_SERIE = !COPA ? metaDeParametro(q.get("gana")) : null;
/** ALV Tablero: el minijuego cierra una ronda del tablero (partida, ronda y código de la sala de ALV a la que se vuelve). */
export const TABLERO = (() => {
  const partida = q.get("tablero") || "", ronda = Number(q.get("ronda")), codigo = q.get("codigo") || "";
  return /^[A-Za-z0-9-]{1,80}$/.test(partida) && Number.isInteger(ronda) && ronda >= 1 && /^[A-Z0-9]{6}$/.test(codigo) ? { partida, ronda, codigo } : null;
})();
/** Torneo mixto: el mismo camino de ida y vuelta del tablero, con partida «serie-<sala>». */
const SERIE = !!TABLERO && TABLERO.partida.startsWith("serie-");
/** ¿Esta pestaña lleva el marcador? Entonces aquí se guarda el podio y se vuelve a la sala, no a la TV. */
const llevaSerie = () => { try { return SERIE && "serie-" + JSON.parse(sessionStorage.getItem("alv-serie") || "null").sala === TABLERO.partida; } catch { return false; } };
const aSala = tipo => { const a = `#/${tipo}/${TABLERO.codigo}`; if (!salirDelMarco(a)) location.assign(new URL(a, new URL("../../../", location.href)).href); };
const SIN_SENAL_MS = 15000, /** Jugando se nota antes: el juego se pausa y lo espera. */ SIN_SENAL_JUEGO_MS = 7000;
// Solo para pruebas: ?fallar=hulk,thor hace que esos personajes «no carguen» en la TV (prueba de Codex O7).
const FALLAR = new Set((q.get("fallar") || "").split(",").filter(Boolean));

// ---------- Pausa (Elías, 27 nov: «menú o botón de pausa en las partidas, sobre todo cuando hay tiempo») ----------
// El reloj del juego se detiene mientras dura la pausa; el de los celulares (pings) sigue igual. Los toques llegan con
// la hora de la TV sin pausa, así que cada juego los pasa por aJuego() antes de compararlos con ahoraJuego().
let pausaDesde = null, enPausa = 0;
/** Hora de la TV para el juego: no avanza en pausa. */
export const ahoraJuego = () => (pausaDesde ?? ahora()) - enPausa;
/** Hora de un toque (hora de la TV sin pausa) en el reloj del juego. */
export const aJuego = s => (typeof s === "number" ? s - enPausa : s);
/** Al revés: del reloj del juego a la hora de la TV (para lo que «aprieta» un rival, que entra como un celular). */
export const aTV = s => s + enPausa;
/** Hace algo cuando el reloj del juego llegue a esa hora (en pausa espera). Se olvida al volver al lobby. */
let citas = [];
export const cuando = (hora, fn) => { citas.push({ hora, fn }); };
setInterval(() => {
  if (!citas.length || pausaDesde !== null) return;
  const t = ahoraJuego(), ya = citas.filter(c => c.hora <= t);
  if (!ya.length) return;
  citas = citas.filter(c => c.hora > t);
  ya.sort((a, b) => a.hora - b.hora).forEach(c => c.fn());
}, 10);
/** A dónde vuelve «Salir»: a la página anterior de ALV si de ahí vino (ALV PARTY, Modos), si no al inicio. */
export function salirAAlv() {
  if (salirDelMarco()) return;
  const raiz = new URL("../../../", location.href);
  let mismo = false;
  try { mismo = !!document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1; } catch { mismo = false; }
  if (mismo) history.back(); else location.assign(new URL(SOLO ? "#/solo" : "#/inicio", raiz).href);
}

/** Jugando solo con el celular parado, el botón grande ocupa el borde de abajo: la fila sube estos píxeles. */
export const libreAbajo = () => (document.body.classList.contains("con-cruz") && innerHeight > innerWidth ? 236 : SOLO && innerHeight > innerWidth && !matchMedia("(hover:hover) and (pointer:fine)").matches ? 90 : document.body.dataset.fase === "fin" && !SOLO ? 46 : 0);

/** Franjas de Física (O4): texto arriba, cabezas + 62 px de etiqueta abajo; pies a 24 px del borde. */
export function crearEncuadreFranjas(escena, enPartida = () => false) {
  const ETIQUETA = 30, v3 = new THREE.Vector3();
  // Jugando solo con el celular acostado los avisos caben en menos: la fila se ve más grande.
  // En la partida ya no hay código ni QR que respetar: la franja se angosta y los personajes crecen.
  function franja() {
    const ancha = innerWidth > innerHeight;
    if (ancha && innerHeight <= 480 && document.body.dataset.fase === "fin") return Math.round(innerHeight * 0.2);
    if (ancha && (SOLO || enPartida())) return Math.round(innerHeight * (innerHeight <= 480 ? 0.36 : SOLO ? 0.29 : 0.37));
    return Math.round(innerHeight * 0.13 + Math.min(260, innerHeight * 0.36));
  }
  function encuadrar(ancho, alto) {
    // Pies a 70 px del borde: abajo a la izquierda están «Salir» y «Pausa» (658–698 px a 720); con 8 en la fila la
    // figura de la orilla quedaba detrás de ellos (ALV Tablero, 18 dic 2026).
    const c = escena.camera, H = innerHeight, fondo = H - (document.body.dataset.fase === "fin" ? (H <= 480 ? 100 : 130) : 70) - libreAbajo(); // al final, aire para las placas
    const tanV = Math.tan((c.fov * Math.PI) / 360), tanH = tanV * c.aspect;
    const yPant = y => { v3.set(0, y, 0).project(c); return ((1 - v3.y) / 2) * H; };
    let d = Math.max(12, (ancho / 2) / tanH);
    for (let i = 0; i < 60; i++, d *= 1.04) {
      let lo = -alto * 3, hi = alto * 4, mira = 0;
      for (let k = 0; k < 30; k++) { // dónde mirar para que los pies queden en «fondo»
        mira = (lo + hi) / 2;
        c.position.set(0, alto * 0.6, d); c.lookAt(0, mira, 0); c.updateMatrixWorld(true);
        if (yPant(0) > fondo) hi = mira; else lo = mira;
      }
      if (yPant(alto) - ETIQUETA >= franja()) break;
    }
  }
  return { franja, encuadrar };
}

/** Lanza el poder i de un jugador (clip del GLB de poderes y sus efectos). Sin i: el primero que no sea de volar.
 *  → Promise<duración en s, o 0 si no tiene o no bajó>. Lo usan el cuarto y ¡Desenfunda! (el disparo). */
// Efectos que mueven la figura (vuelo, supervelocidad): aquí la posición la pone el juego cada cuadro, así que van sobre
// un punto a sus pies (hijo de la figura) y solo se ve su estela alrededor.
const MUEVEN = new Set(["volar", "velocidad"]);
/** Lanza un efecto de poder sobre el jugador, con su sonido y el tope de cámara. → { fin() } o null. */
export function lanzarEfecto(j, escena, ef, cambios) {
  const f = j && j.figura;
  if (!f || !self.EfectosALV || !ef) return null;
  let obj = f.obj;
  if (MUEVEN.has(ef.tipo)) { if (!j.pies) { j.pies = new THREE.Object3D(); f.obj.add(j.pies); } obj = j.pies; }
  try {
    return self.EfectosALV.lanzar(escena.scene, { obj, hueso: f.hueso }, cambios ? Object.assign({}, ef, cambios) : ef,
      { escala: f.alto(), sonar: sonarPoder, camara: escena.camera });
  } catch (e) { console.warn("efecto", e); return null; }
}

/** Los nombres de sus poderes, los dos que se usan. Con una transformación pendiente solo está esa. */
const poderesDe = (j, juego) => (juego === "cuarto" && j.otra && !j.cambiado ? ["Transformarse"] : j.figura && j.figura.poderes ? j.figura.poderes.map(x => x.nombre).slice(0, 2) : []);
/** Los movimientos de sus sets que se pueden pedir (los de andar no). */
export function deRueda(j) {
  const f = j && j.figura;
  if (!f || !Array.isArray(f.movs)) return [];
  return f.movs.filter(m => { const i = m.id.indexOf("-"), set = SETS[m.id.slice(0, i)]; return !!set?.movs[m.id.slice(i + 1)]?.rueda; }).map(m => ({ id: m.id, nombre: m.nombre }));
}
/** Lo que hace su personaje con cada flecha del mando. */
const flechasDe = j => accionesDe((j && j.personaje) || "", deRueda(j));

export function lucirPoder(j, escena, i, cambios) {
  const f = j && j.figura;
  if (!f || !f.poder || !f.poderes) return Promise.resolve(0);
  const k = i != null ? i : f.poderes.findIndex(p => p.id !== "volar" && p.id !== "levitar");
  if (k < 0 || !f.poderes[k]) return Promise.resolve(0);
  return f.poder(k).then(r => {
    if (!r) return 0;
    if (self.EfectosALV) r.efectos.forEach(ef => lanzarEfecto(j, escena, ef, cambios));
    return r.dur;
  });
}

/** Una vuelta hacia atrás sobre su cintura: u de 0 a 1 a lo largo del salto. Va después de poner posición y rumbo. */
export function voltereta(f, u) {
  const a = -2 * Math.PI * u * u * (3 - 2 * u), c = f.alto0 ??= f.alto() * 0.5, atras = -c * Math.sin(a), o = f.obj;
  o.rotation.order = "YXZ"; o.rotation.x = a; o.position.y += c * (1 - Math.cos(a));
  o.position.x += Math.sin(o.rotation.y) * atras; o.position.z += Math.cos(o.rotation.y) * atras;
}

export function crearTV({ juego, escena, alUnirse, alMensaje, alSalir, alDesconectar, alAnfitrion, alTransformar, topeEtiquetas = 118 }) {
  const sala = (q.get("sala") || salaNueva()).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  if (!q.get("sala")) { q.set("sala", sala); history.replaceState(null, "", "?" + q.toString()); }
  // id → { id, nombre, personaje, n, color, figura, estado: "cargando"|"listo"|"error", desconectado, bot, visto }
  const jugadores = new Map();
  let catalogo = new Map();
  // En la nube: los personajes de la entrega privada (service worker + bucket, como el HUB); la TV necesita sesión.
  // La base es la raíz de la app (donde vive sw-privados.js), no esta carpeta.
  const fuente = NUBE && !q.get("fuente") && !FIESTA
    ? fuentePrivada({ cliente, base: new URL("../../../", location.href).href }).then(f => {
      if (!f) { const e = document.getElementById("como"); if (e) e.textContent = "Inicia sesión en ALV en esta TV para ver los personajes"; throw new Error("sin fuente privada"); }
      return f;
    })
    : Promise.resolve(FUENTE);
  const listo = fuente.then(f => FigurasMJ.indice(f)).then(m => { catalogo = m; return m; });
  // Sin personajes nadie puede entrar (los celulares se quedan en «Entrando…»): que la TV lo diga en vez de quedarse callada.
  listo.catch(e => {
    const el = document.getElementById("como");
    if (el && !String(e && e.message).includes("sin fuente privada")) el.textContent = "No cargaron los personajes. Revisa la conexión y recarga esta pantalla.";
  });
  // La carga abre con la portada pública y cambia a la de los personajes cuando ya bajó completa (como en ALV).
  listo.then(({ portadas: p }) => { const hay = portadasValidas(p?.nombres); document.querySelectorAll(".so-portada,.ca-portada").forEach(f => {
    const nombre = f.src.split("/arte/")[1]; if (!hay.includes(nombre)) return;
    const x = new Image(); x.onload = () => { f.src = x.src; }; x.src = p.base + nombre;
  }); }, () => {});
  const capa = document.getElementById("capa");
  // Copa ALV: tarjeta antes de cada juego, tabla al terminar y el siguiente juego en esta misma sala.
  const fotoDe = p => { const x = catalogo.get(p); if (!x) return ""; const f = x.ficha.fotos && typeof x.ficha.fotos.tarjeta === "string" ? x.ficha.fotos.tarjeta : `${p}-tarjeta.webp`; try { return new URL(f, new URL(x.base, location.href)).href; } catch { return ""; } };
  const copa = COPA ? crearCopa({ sala, jugadores, nivel: SOLO, alSalir: () => cerrarTodos(), foto: fotoDe, alCambiar: () => difundir() }) : null;
  const seq = crearSecuencias();
  let fase = "lobby", extra = () => ({}), anfitrionServidor = null;
  let serieFinalizada = false, serieAutoPendiente = false, serieTimer = 0;
  let placaSerie = null;
  if (META_SERIE) {
    placaSerie = document.createElement("div");
    placaSerie.id = "marcador-serie";
    Object.assign(placaSerie.style, {
      position: "fixed", zIndex: "30", top: "max(12px, env(safe-area-inset-top))", left: "50%",
      transform: "translateX(-50%)", padding: "9px 16px", borderRadius: "999px",
      background: "rgba(10, 16, 34, .92)", color: "#fff", font: "700 16px/1.2 system-ui, sans-serif",
      boxShadow: "0 5px 22px rgba(0,0,0,.3)", textAlign: "center", whiteSpace: "nowrap", pointerEvents: "none",
    });
    placaSerie.classList.add("oculto");
    document.body.appendChild(placaSerie);
  }

  function registrarSerie(ranking) {
    if (!META_SERIE || !placaSerie || !Array.isArray(ranking) || serieFinalizada) return;
    const ids = [...new Set(ranking.map(l => l && l.id).filter(id => typeof id === "string" && jugadores.has(id)))].sort();
    const participantes = ids.map(id => { const j = jugadores.get(id); return { id, nombre: String(j.nombre || "Jugador").trim().slice(0, 40) || "Jugador" }; });
    if (participantes.length < 2) return;
    const clave = `alv-minijuegos-serie:${juego}:${sala}`;
    let previa = null;
    try { previa = leerSerie(sessionStorage.getItem(clave)); } catch { previa = null; }
    const coincide = previa && previa.meta === META_SERIE && previa.jugadores.length === participantes.length &&
      previa.jugadores.every((j, i) => j.id === participantes[i].id && j.nombre === participantes[i].nombre);
    const base = coincide ? previa : crearSerie(META_SERIE, participantes);
    if (!base) return;
    const paso = registrarResultado(base, ranking.filter(l => l && l.lugar === 1).map(l => l.id));
    try { sessionStorage.setItem(clave, serializarSerie(paso.estado)); } catch { /* la serie sigue en memoria para esta pantalla */ }
    placaSerie.textContent = paso.decision === "finalizar"
      ? `Serie final: ${paso.ganadores.map(id => jugadores.get(id)?.nombre || "Jugador").join(" y ")}`
      : textoMarcador(paso.estado);
    placaSerie.classList.remove("oculto");
    if (paso.decision === "finalizar") { serieFinalizada = true; clearTimeout(serieTimer); return; }
    serieAutoPendiente = true;
    clearTimeout(serieTimer);
    serieTimer = setTimeout(() => { if (serieAutoPendiente && fase === "fin") revancha(); }, 5000);
  }
  // ---------- Revancha (Elías, 26 dic 2026): los mismos, con las mismas condiciones, y empieza sin pasar por la sala ----------
  let finDesde = 0, otraVez = 0; // hasta cuándo se intenta empezar
  /** ¿El final ofrece Revancha y Salir? La Copa, el torneo y el tablero siguen su propio camino. */
  const hayRevancha = () => fase === "fin" && !copa && !TABLERO && !serieAutoPendiente;
  function revancha() {
    const b = document.getElementById("empezar"); if (fase !== "fin" || !b || copa) return;
    // Terminada la serie, la revancha es una serie nueva.
    if (serieFinalizada) { serieFinalizada = false; try { sessionStorage.removeItem(`alv-minijuegos-serie:${juego}:${sala}`); } catch { /* sin almacenamiento */ } placaSerie?.classList.add("oculto"); }
    serieAutoPendiente = false; clearTimeout(serieTimer); otraVez = Date.now() + 15000;
    b.disabled = false; b.click(); // cada juego vuelve a acomodar a su gente
    limpiarDesconectados();
  }
  // El botón de la pantalla, al final, también es la revancha (el primer toque llega aquí antes que al juego).
  document.getElementById("empezar")?.addEventListener("click", e => { if (fase !== "fin" || copa || otraVez) return; e.stopImmediatePropagation(); if (SOLO || hayRevancha()) setTimeout(revancha); /* aparte: un botón no se puede tocar a sí mismo a medio toque */ }, true);
  setInterval(() => {
    if (!otraVez) return;
    if (fase !== "lobby" && fase !== "fin" || Date.now() > otraVez) { otraVez = 0; return; }
    const b = document.getElementById("empezar"), todos = [...jugadores.values()];
    if (fase === "lobby" && todos.length > 1 && todos.every(j => j.estado === "listo") && b && !b.disabled) b.click();
  }, 150);

  // ---------- Cámara y efectos (24 dic 2026): el juego pone el encuadre y aquí se mueve encima ----------
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const director = camara.crearDirector(quieto), fx = crearEfectos(escena, quieto);
  const mira3 = new THREE.Vector3();
  /** Punto del encuadre: donde la vista pasa más cerca del centro de la escena (o a `alcance` si el juego lo dice). */
  function encuadreDe(cam) {
    cam.getWorldDirection(mira3);
    const p = cam.position, d = escena.alcance || Math.max(4, -(p.x * mira3.x + p.y * mira3.y + p.z * mira3.z));
    return { pos: [p.x, p.y, p.z], mira: [p.x + mira3.x * d, p.y + mira3.y * d, p.z + mira3.z * d], d };
  }
  let ladoFinal = null; // al final el ganador baja un poco: arriba van el letrero y su corona
  escena.mover = (cam, dt) => {
    torres(dt);
    const p = camara.pose(director, encuadreDe(cam), dt);
    if (!quieto) { cam.position.set(...p.pos); cam.lookAt(...p.mira); if (p.giro) cam.rotateZ(p.giro); }
    if (ladoFinal && p.k > 0) {
      const alto = 2 * Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(p.pos[0] - p.mira[0], p.pos[1] - p.mira[1], p.pos[2] - p.mira[2]) * p.k;
      cam.translateX(ladoFinal[0] * alto * cam.aspect); cam.translateY(ladoFinal[1] * alto);
    }
    capa.classList.toggle("toma", p.k > 0.35);
  };
  /** Acerca la cámara a un jugador. Solo cuando nadie está jugando: a media jugada estorbaría a los demás. */
  function mirar(j, op = {}) {
    if (!j || !j.figura) return;
    const o = j.figura.obj.position, alto = j.alto || (j.alto = j.figura.alto()), e = encuadreDe(escena.camera);
    camara.acercar(director, [o.x, o.y + alto * (op.altura ?? 0.82), o.z], { cerca: camara.cercaPara(alto * (op.aire || 1), escena.camera.fov, escena.camera.aspect, e.d), ...op });
    jugadores.forEach(x => x.etiqueta.classList.toggle("foco", x === j));
  }
  const coloresDe = j => [j.color.base, j.color.claro || j.color.base, "#ffffff"];
  /** Se queja quien recibe el golpe («golpe») o se cae («cae»), y Don ALVur a veces lo comenta. */
  function quejarse(j, cual) {
    if (!j || !j.figura) return;
    sonar(cual === "cae" ? "mov-caer" : "mov-golpe-fuerte"); gritar(j.id, j.personaje, cual, j.figura.alto()); narrador?.vivo(cual);
  }
  /** Golpe a un jugador: ladrillos de su color, onda, sacudida, golpe seco y su quejido. fuerza 0 a 1. */
  function impacto(j, fuerza = 0.6, altura = 0.5, cual = "golpe") {
    if (!j || !j.figura) return;
    quejarse(j, cual);
    const o = j.figura.obj.position;
    fx.romper(o.x, o.y + (j.alto || 2.6) * altura, o.z + 0.4, { n: Math.round(8 + fuerza * 26), colores: coloresDe(j), fuerza: 0.6 + fuerza * 0.7 });
    fx.onda(o.x, 0, o.z, { color: j.color.base, radio: 1.6 + fuerza * 2.4 });
    camara.golpear(director, 0.25 + fuerza * 0.45);
  }
  function polvo(j, op) { if (j && j.figura) { const o = j.figura.obj.position; fx.levantar(o.x, Math.max(0, o.y), o.z, { ancho: Math.max(1, j.figura.ancho() * 0.6), ...op }); } }

  /**
   * Resultados: medalla, nombre y su dato. Al final van en la placa al pie de cada quien (Elías, 24 dic: el nombre una
   * sola vez); la lista solo sale entre rondas o si a alguien no le cargó su figura.
   */
  let datos = new Map();
  function tabla(ranking, dato = () => "") {
    const p = document.getElementById("podio"); if (!p) return; p.replaceChildren();
    datos = new Map(ranking.map(l => { const j = jugadores.get(l.id); return [l.id, j ? String(dato(l, j) ?? "") : ""]; }));
    if (fase === "fin" && ranking.every(l => !jugadores.has(l.id) || jugadores.get(l.id).figura)) { p.classList.add("oculto"); return; }
    ranking.forEach(l => {
      const j = jugadores.get(l.id); if (!j) return;
      const d = document.createElement("div"); d.className = `lugar l${Math.min(4, l.lugar)}`; d.style.setProperty("--c", j.color.base);
      [["i", l.lugar], ["b", j.nombre], ["span", dato(l, j)]].forEach(([t, txt]) => { if (txt === "" || txt == null) return; const x = document.createElement(t); x.textContent = txt; d.appendChild(x); });
      p.appendChild(d);
    });
    p.classList.remove("oculto");
  }

  // Torres del final: cada quien sube sobre ladrillos de su color según su lugar.
  const ALTOS = [2.2, 1.65, 1.25, 0.95];
  const altoTorre = lugar => ALTOS[lugar - 1] ?? 0.9; // nadie se queda sin su lugar en el podio
  let podio = null;
  const suelta = new THREE.BoxGeometry(1, 1, 1), taco = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12);
  function quitarTorres() { if (!podio) return; podio.forEach(x => { if (x.corona) { scene3().remove(x.corona); x.corona.traverse(o => o.material?.dispose()); } scene3().remove(x.g); x.g.traverse(o => { if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); if (x.h && x.j.figura) x.j.figura.obj.position.y = 0; }); podio = null; }
  const scene3 = () => escena.scene;
  // Oro, plata y bronce para los tres primeros; los demás, de su color.
  const METALES = ["#ffc21f", "#c9d3e3", "#d07a3a"];
  /** Placa al pie de cada quien: medalla con su lugar, nombre y lo que hizo. */
  function letreroDe(j, lugar, ancho, alto) {
    const c = document.createElement("canvas"), k = 240; c.width = Math.round(ancho * k); c.height = Math.round(alto * k);
    const x = c.getContext("2d"), H = c.height, W = c.width, metal = METALES[lugar - 1] || "#ffffff", nombre = j.nombre.toUpperCase(), dato = datos.get(j.id) || "";
    x.fillStyle = metal; x.fillRect(0, 0, W, H); x.fillStyle = "#0d0e1a"; x.fillRect(8, 8, W - 16, H - 16);
    x.fillStyle = j.color.base; x.fillRect(8, H - 20, W - 16, 12);
    const letra = n => { x.font = `italic 800 ${n}px "Barlow Condensed",sans-serif`; };
    x.textBaseline = "middle"; x.textAlign = "center";
    // La medalla, cortada en diagonal: oro, plata y bronce; de su color los demás.
    const wm = H * 0.56; x.fillStyle = lugar <= 3 ? metal : j.color.base;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(wm, 0); x.lineTo(wm * 0.78, H); x.lineTo(0, H); x.fill();
    letra(H * 0.72); x.fillStyle = lugar <= 3 ? "#0d0e1a" : j.color.texto; if (lugar > 3) { x.lineWidth = 10; x.lineJoin = "round"; x.strokeStyle = "#0d0e1a"; x.strokeText(lugar, wm * 0.45, H * 0.5); x.fillStyle = "#ffffff"; } x.fillText(lugar, wm * 0.45, H * 0.5);
    const cabe = W - wm - 26, cx = wm + 4 + cabe / 2; let n = H * (dato ? 0.48 : 0.6);
    letra(n); while (n > H * 0.26 && x.measureText(nombre).width > cabe) letra(n -= 3);
    x.fillStyle = "#ffffff"; x.fillText(nombre, cx, H * (dato ? 0.34 : 0.48), cabe);
    if (dato) { letra(H * 0.31); x.fillStyle = "#ffd21a"; x.fillText(dato, cx, H * 0.72, cabe); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = -0.12; return m;
  }
  /** El ganador al centro, el segundo a su izquierda, el tercero a su derecha y los demás hacia afuera. → id → x */
  function lugaresDelPodio(ranking) {
    const l = [...ranking].sort((a, b) => a.lugar - b.lugar).map(r => jugadores.get(r.id)).filter(j => j && j.figura), orden = [];
    l.forEach((j, i) => (i % 2 ? orden.unshift(j) : orden.push(j)));
    const w = orden.map(j => Math.max(2.15, j.figura.ancho() * 0.98) + 0.25), medio = l.reduce((s, j) => s + j.figura.obj.position.x, 0) / (l.length || 1);
    let x = medio - w.reduce((a, b) => a + b, 0) / 2;
    return new Map(orden.map((j, i) => { x += w[i]; return [j.id, x - w[i] / 2]; }));
  }
  /** Columna de luz que cae sobre los tres primeros. Solo la pared de atrás: la de enfrente les lavaba el color. */
  let velada = null;
  function luzDe(lugar, ancho) {
    if (!velada) { const c = document.createElement("canvas"); c.width = 1; c.height = 64; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "#000"); g.addColorStop(0.35, "#777"); g.addColorStop(1, "#fff"); x.fillStyle = g; x.fillRect(0, 0, 1, 64); velada = new THREE.CanvasTexture(c); }
    const m = new THREE.Mesh(new THREE.CylinderGeometry(ancho * 0.22, ancho * 0.72, 11, 28, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(METALES[lugar - 1]).convertSRGBToLinear(), alphaMap: velada, transparent: true, opacity: lugar === 1 ? 0.75 : 0.36, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }));
    m.position.y = 5.5; return m;
  }
  /** Corona de ladrillos dorados para quien ganó: baja del cielo y se queda flotando sobre su cabeza. */
  function coronaDe(ancho) {
    const g = new THREE.Group(), oro = () => new THREE.MeshStandardMaterial({ color: new THREE.Color("#ffc21f").convertSRGBToLinear(), roughness: 0.22, metalness: 0.4, emissive: 0x6b4300 }), n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, pon = (geo, y, sx, sy) => { const m = new THREE.Mesh(geo, oro()); m.scale.set(sx, sy, sx === 1 ? 1 : 0.13); m.position.set(Math.sin(a) * 0.5, y, Math.cos(a) * 0.5); m.rotation.y = a; g.add(m); };
      pon(suelta, 0, 0.31, 0.24); if (i % 2 === 0) { pon(suelta, 0.24, 0.17, 0.26); pon(taco, 0.41, 1, 1); g.children[g.children.length - 1].scale.setScalar(0.6); }
    }
    g.scale.setScalar(Math.max(0.95, Math.min(1.7, ancho * 0.5))); return g;
  }
  /** Relámpago que cae del cielo hasta su cabeza. */
  function relampago(x, y, z) {
    let a = { x: x + (Math.random() - 0.5) * 3, y: y + 9, z };
    for (let i = 1; i <= 7; i++) { const u = i / 7, b = { x: i === 7 ? x : a.x + (x - a.x) * u + (Math.random() - 0.5) * 1.5, y: y + 9 * (1 - u), z }; fx.rayo(a, b, { color: "#ffffff", grueso: 0.07, dura: 0.42 }); fx.rayo(a, b, { color: "#ffd21a", grueso: 0.17, dura: 0.3 }); a = b; }
  }
  function destello() {
    if (quieto) return;
    const d = document.createElement("div"); d.className = "destello-fin"; document.body.append(d); setTimeout(() => d.remove(), 700);
  }
  /** Mientras dura el final, quien ganó presume: su poder o su especial y luego su festejo, por turnos. */
  function presumir(j, n = 0) {
    if (fase !== "fin" || !j.figura) return;
    const f = j.figura, festeja = () => { if (fase === "fin") f.anim("festejo", { luego: () => f.anim("reposo", { mezcla: 0.2 }) }); };
    (n % 2 ? Promise.resolve(0) : lucirPoder(j, escena)).then(d => {
      if (fase !== "fin") return;
      if (!d) { if (!(n % 2) && f.tiene("especial")) f.anim("especial", { mezcla: 0.08, luego: festeja }); else festeja(); } else fx.despues(d, festeja);
      fx.despues(d + 3.4, () => presumir(j, n + 1));
    });
  }
  /** Sin torres (Digno) solo salen los letreros, a `frente` de cada quien. */
  function levantarTorres(ranking, conTorres = true, frente = 1, bajo = 0.45, deLado = false) {
    quitarTorres(); podio = [];
    if (conTorres && !deLado) lugaresDelPodio(ranking).forEach((x, id) => { jugadores.get(id).figura.obj.position.x = x; });
    // Cada placa mide lo que hay hasta el vecino más cercano: así ninguna tapa a otra.
    const eje = deLado ? "z" : "x", xs = ranking.map(l => jugadores.get(l.id)?.figura?.obj.position[eje]).filter(Number.isFinite);
    const hueco = x => Math.max(1.1, Math.min(...xs.map(o => Math.abs(o - x)).filter(d => d > 0.01), 9) - 0.08);
    ranking.forEach(l => {
      const j = jugadores.get(l.id), h = conTorres ? altoTorre(l.lugar) : 0;
      if (!j || !j.figura) return;
      if (!h) {
        // Al adelantarse hacia la cámara los letreros también se juntan entre sí: el hueco se encoge en la misma medida.
        const g = new THREE.Group(), o = j.figura.obj.position, cam = escena.camera.position, junta = frente / Math.max(frente + 1, cam.z - o.z);
        const p = letreroDe(j, l.lugar, Math.min(2.1, hueco(o[eje]) * (1 - junta)), 0.8); p.position.set((cam.x - o.x) * junta, bajo, frente); g.add(p);
        if (l.lugar <= 3) g.add(luzDe(l.lugar, 2)); g.position.set(o.x, 0, o.z); scene3().add(g); podio.push({ j, g, h, t: 0, corona: conCorona(j, l) }); return;
      }
      const g = new THREE.Group(), w = Math.max(1.75, j.figura.ancho() * 0.98), n = Math.ceil(h / 0.38);
      const tono = METALES[l.lugar - 1] || j.color.base, brillo = l.lugar <= 3 ? { roughness: 0.28, metalness: 0.35 } : { roughness: 0.5 };
      const placa = letreroDe(j, l.lugar, Math.min(Math.max(2.15, w), hueco(j.figura.obj.position[eje])), 0.9); placa.position.set(0, 0.47, w / 2 + 0.08); g.add(placa);
      for (let i = 0; i < n; i++) {
        const c = new THREE.Color(tono).convertSRGBToLinear(); if (i % 2) c.multiplyScalar(0.8);
        const m = new THREE.Mesh(suelta, new THREE.MeshStandardMaterial({ color: c, ...brillo })); m.scale.set(w, 0.36, w); m.position.y = h - 0.18 - i * 0.38; m.castShadow = m.receiveShadow = true; g.add(m);
      }
      for (let x = -1; x <= 1; x += 2) { const t = new THREE.Mesh(taco, new THREE.MeshStandardMaterial({ color: new THREE.Color(tono).convertSRGBToLinear(), ...brillo })); t.position.set(x * (w / 2 - 0.22), h + 0.05, w / 2 - 0.22); g.add(t); }
      g.position.set(j.figura.obj.position.x, -h, j.figura.obj.position.z); if (deLado) g.rotation.y = -Math.PI / 2; scene3().add(g); // deLado: la fila corre en z y la cámara mira desde -x (Alto total)
      if (l.lugar <= 3) { const luz = luzDe(l.lugar, w); luz.position.y += h; g.add(luz); }
      // El tercero sube primero y el ganador al último.
      podio.push({ j, g, h, x: g.position.x, t: -0.32 * Math.max(0, 4 - l.lugar), corona: conCorona(j, l) });
    });
  }
  function conCorona(j, l) { if (l.lugar !== 1) return null; const c = coronaDe(j.figura.ancho()); c.t = -1.9; c.visible = false; scene3().add(c); return c; }
  /** Dónde queda alguien en el podio. Cada juego lo regresa a su lugar viejo en cada cuadro: su posición no sirve para esto. */
  function sitio(j) {
    const x = podio?.find(p => p.j === j), o = j.figura.obj.position;
    return { x: Number.isFinite(x?.x) ? x.x : o.x, y: x?.h ? x.h : o.y, z: o.z };
  }
  function flotaCorona(x, dt) {
    const c = x.corona, o = sitio(x.j); c.t += dt; c.visible = c.t > 0;
    const u = Math.min(1, Math.max(0, c.t) / 0.55), rebota = u < 1 ? 5 * (1 - u * u) : 0.07 * Math.sin(c.t * 2.4);
    c.position.set(o.x, o.y + (x.j.alto || (x.j.alto = x.j.figura.alto())) + 0.42 + rebota, o.z); if (!quieto) c.rotation.y += dt * 0.9;
  }
  function torres(dt) {
    if (!podio) return;
    podio.forEach(x => {
      if (x.corona && x.j.figura) flotaCorona(x, dt);
      if (!x.h) return;
      x.t += dt; const u = Math.max(0, Math.min(1, x.t / 0.7)), k = 1 - (1 - u) ** 3 * (1 - u * 0.6);
      if (u >= 1 && !x.llego) { x.llego = true; fx.levantar(x.g.position.x, 0, x.g.position.z, { n: 10, ancho: 1.6 }); }
      x.g.position.y = x.h * (k - 1); if (x.j.figura) { x.j.figura.obj.position.y = x.h * k; if (Number.isFinite(x.x)) x.j.figura.obj.position.x = x.x; }
    });
  }
  /**
   * Final de todos los minijuegos: torres por lugar, confeti y la cámara con quien ganó. conTorres: false donde los
   * personajes no están en fila (ALVacío y Alto total).
   */
  function celebrar(ranking, { conTorres = true, tras = 0, aire = 1.5, frente = 1, bajo = 0.45, deLado = false } = {}) {
    fx.despues(tras, () => {
      if (fase !== "fin") return;
      destello(); levantarTorres(ranking, conTorres, frente, bajo, deLado);
      const g = ranking.filter(l => l.lugar === 1).map(l => jugadores.get(l.id)).filter(j => j && j.figura);
      if (!g.length) return;
      const j = g[0], o = j.figura.obj.position;
      // Cuando ya está arriba: relámpago, ladrillos dorados y su movimiento. Segundo y tercero saludan.
      fx.despues(conTorres ? 1.75 : 0.9, () => {
        if (fase !== "fin") return;
        g.forEach(x => {
          const p = sitio(x), y = p.y + (x.alto || 2.7);
          if (!quieto) { relampago(p.x, y, p.z); fx.despues(0.16, () => relampago(p.x, y, p.z)); }
          fx.romper(p.x, y + 0.3, p.z, { n: 26, colores: ["#ffc21f", "#ffe89a", "#ffffff"], fuerza: 1.15 }); fx.onda(p.x, p.y, p.z, { color: "#ffd21a", radio: 5, dura: 0.7 }); presumir(x);
        });
        camara.golpear(director, 0.5);
        ranking.filter(l => l.lugar === 2 || l.lugar === 3).forEach(l => { const x = jugadores.get(l.id)?.figura; if (x) x.anim("saludo", { mezcla: 0.15, luego: () => x.anim("reposo", { mezcla: 0.3 }) }); });
      });
      fx.confeti(g.reduce((s, x) => s + sitio(x).x, 0) / g.length, Math.max(0, o.y) + 1.5, o.z, { ancho: g.length > 1 ? 7 : 4, tandas: 7 });
      // Un solo ganador: toma de héroe y luego la cámara regresa para que se vea el podio completo.
      if (g.length === 1) fx.despues(conTorres ? 1.1 : 0, () => {
        if (fase !== "fin") return;
        ladoFinal = [0, 0.08];
        const s = sitio(j);
        camara.acercar(director, [s.x, s.y + (j.alto || 2.7) * 0.5, s.z], { cerca: camara.cercaPara((j.alto || 2.7) * (SOLO && innerHeight > innerWidth ? 1.4 * aire : aire), escena.camera.fov, escena.camera.aspect, encuadreDe(escena.camera).d), entra: 0.7, dura: 3.1, sale: 0.9, rodeo: 0.22 });
        jugadores.forEach(x => x.etiqueta.classList.toggle("foco", x === j));
      });
    });
  }
  // Los letreros del centro entran con un golpe cada vez que cambian.
  const centro = document.getElementById("centro");
  if (centro && !quieto) {
    let dicho = "";
    new MutationObserver(() => {
      const t = centro.textContent; if (t === dicho || centro.classList.contains("oculto")) return;
      dicho = t; centro.animate([{ scale: "1.55", opacity: 0.2 }, { scale: "0.94", opacity: 1, offset: 0.6 }, { scale: "1", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.9,.3,1)" });
    }).observe(centro, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }
  function cambioDeFase(f) {
    document.body.dataset.fase = f;
    jugadores.forEach(j => { if (!j.figura) return; if (j.figura.enHombro) { j.figura.final(f === "fin"); if (f !== "fin") j.figura.companero(f === "lobby" ? 5 : f === "cuenta" ? 3 : 0); } else j.figura.companero(f === "fin" ? 1e9 : f === "lobby" ? 5 : 3); }); // Grogu saluda al empezar y al final; en la batalla no está
    if (f === "fin") finDesde = Date.now();
    if (f === "lobby") transformar(false);
    { const b = document.getElementById("empezar"); if (b) { if (f === "fin") b.dataset.f = "x"; else delete b.dataset.f; } }
    if (f === "cuenta") { camara.entrar(director); prepararGritos(); }
    if (f === "lobby" || f === "cuenta") { quitarTorres(); fx.limpiar(); camara.soltar(director); ladoFinal = null; }
  }
  cambioDeFase("lobby");
  if (juego !== "fisico") pistaDeBotones(juego);

  const sesiones = new Map(); // de → sesión: un celular recargado empieza a contar desde 1
  const alLlegar = crudo => {
    // Avisos del servidor de sala: quién entró o salió y quién es el anfitrión (lo decide él, no los mensajes).
    if (crudo.de === SERVIDOR) {
      if (crudo.tipo === "bienvenida") mostrarDirecciones(Array.isArray(crudo.d.direcciones) ? crudo.d.direcciones : [], !!crudo.d.red);
      else if (crudo.tipo === "entro" && typeof crudo.d.id === "string") seq.olvidar(crudo.d.id); // celular recargado: su cuenta empieza en 1
      else if (crudo.tipo === "salio" && typeof crudo.d.id === "string") {
        // Un parpadeo de internet no lo saca si sigue contestando (por wifi o ya reconectado): si de veras se fue, lo nota el reloj.
        const j = jugadores.get(crudo.d.id); if (j && !(NUBE && Date.now() - j.visto < 5000)) quitar(crudo.d.id);
      }
      else if (crudo.tipo === "anfitrion") { anfitrionServidor = typeof crudo.d.id === "string" ? crudo.d.id : null; avisarAnfitrion(); difundir(); }
      return;
    }
    const d = validarDeCelular(crudo);
    if (!d) return;
    if (typeof crudo.d._v === "string" && sesiones.get(crudo.de) !== crudo.d._v) { sesiones.set(crudo.de, crudo.d._v); seq.olvidar(crudo.de); }
    // Pings y holas no se ordenan (pueden cruzarse con los demás); lo de juego sí, por tipo.
    if (!["ping", "hola"].includes(crudo.tipo) && !seq.nueva(crudo.de + "|" + crudo.tipo, d.n)) return;
    const m = { de: crudo.de, tipo: crudo.tipo, d };
    const j = jugadores.get(m.de);
    if (j) { j.visto = Date.now(); 
      // Al cerrarse, el celular suelta la palanca después de despedirse: eso no es haber vuelto.
      if (m.tipo === "adios") j.despedida = Date.now(); else if (j.desconectado && (m.tipo === "hola" || Date.now() - (j.despedida || 0) > 1500)) reconectar(j); }
    if (m.tipo === "ping") { canal.enviar("pong", { para: m.de, t0: d.t0, t: ahora() }); return; }
    if (m.tipo === "hola") return unir(m.de, d);
    if (m.tipo === "adios") return quitar(m.de, d.va === true);
    if (copa && m.tipo === "otra") { if (fase === "fin" && j && j.id === anfitrionId()) copa.seguir(); return; } // «Siguiente juego» desde el celular
    if (m.tipo === "otra") { if (hayRevancha() && j && j.id === anfitrionId()) revancha(); return; }
    if (m.tipo === "menu") { if (j && j.id === anfitrionId()) enMenu(d.b); return; }
    if (m.tipo === "pausa") { if (j && j.id === anfitrionId()) pausar(d.si); return; }
    if (m.tipo === "cerrar") { if (j && j.id === anfitrionId()) cerrarTodos(); return; } // el anfitrión sale desde su celular: la pantalla y los demás también
    if (pausaDesde !== null) return; // en pausa no cuenta ningún toque
    if (j && !j.desconectado && alMensaje) alMensaje(j, m);
  };
  const estadoConexion = document.getElementById("como");
  const canal = SOLO || (PESTANAS && !DIRECTO) || (CANAL === "nube" && !cliente) ? abrirCanal(sala, "tv", alLlegar, redDeUrl(q))
    : PESTANAS ? conDirecto(f => abrirCanal(sala, "tv", f, redDeUrl(q)), "tv", alLlegar) // para probar el wifi directo sin servidor
    : NUBE ? conDirecto(f => abrirCanalNube(cliente, sala, "tv", f, redDeUrl(q), abierto => {
      if (estadoConexion) estadoConexion.textContent = abierto ? "" : "Sin conexión: reintentando…";
      if (abierto) mostrarDirecciones([location.host], true);
    }), "tv", alLlegar)
    : abrirCanalWs(urlSala(q, sala, "tv"), alLlegar, redDeUrl(q), (abierto, motivo) => {
      if (!estadoConexion) return;
      if (!abierto) estadoConexion.textContent = motivo === "la sala ya tiene TV" ? "Esta sala ya tiene TV abierta" : "Sin servidor de sala (4200): reintentando…";
    });

  /**
   * Anfitrión: con WebSocket lo asigna el servidor (primer celular conectado). En pestañas no hay quién lo garantice:
   * se toma el primero de la fila (solo pruebas).
   */
  /** Se acaba el juego para todos: los celulares regresan a ALV (a su mando) junto con la pantalla. */
  let cerrando = false;
  function cerrarTodos() { if (cerrando) return; cerrando = true; canal.enviar("cierra", {}); setTimeout(salirAAlv, SOLO ? 0 : 300); }
  function anfitrionId() {
    if (!SOLO && !PESTANAS && !NUBE) { const j = jugadores.get(anfitrionServidor); return j && !j.desconectado ? j.id : null; }
    const vivos = [...jugadores.values()].filter(j => !j.bot && !j.desconectado).sort((a, b) => Number(!!b.manda) - Number(!!a.manda) || a.n - b.n); // el celular del anfitrión; si no está, el primero que entró
    return vivos.length ? vivos[0].id : null;
  }

  /** Cómo entran los celulares: dirección de la casa + QR (solo si el servidor escucha en la red). */
  let dirControl = null;
  function urlControl() { return dirControl; }
  function svgQr(url, cellSize) { const c = qrcode(0, "M"); c.addData(url); c.make(); return c.createSvgTag({ cellSize, margin: 2 }); } // SVG generado aquí, sin texto de jugadores
  function mostrarDirecciones(ips, enRed) {
    const caja = document.getElementById("sala");
    if (!caja || !estadoConexion) return;
    const ruta = location.pathname.replace(/[^/]+$/, "control.html");
    const ip = ips[0];
    if (!enRed || !ip) { estadoConexion.textContent = "Solo esta PC (servidor sin --red)"; return; }
    const url = NUBE ? `${location.origin}${ruta}?canal=nube&sala=${sala}` : `http://${ip}:${location.port || 80}${ruta}?sala=${sala}`;
    estadoConexion.textContent = url; dirControl = url;
    let qr = caja.querySelector(".qr");
    if (!qr) { qr = document.createElement("div"); qr.className = "qr"; caja.appendChild(qr); }
    qr.innerHTML = svgQr(url, 3);
  }

  // ---------- Fichas de arriba: aro del color de cada quien con su cara, su nombre y lo que ponga cada juego ----------
  const gente = document.createElement("div");
  gente.className = "gente"; document.body.appendChild(gente);
  const COPIAR = ["fuera", "ko", "foco"];
  function ponerFicha(j) {
    j.ficha = document.createElement("div"); j.ficha.className = "ficha" + (SOLO && j.bot ? " rival" : "");
    j.ficha.innerHTML = `<span class="cara"><i></i></span><b></b>`;
    gente.appendChild(j.ficha);
    // Lo que el juego marca en la etiqueta (fuera, KO) también se ve en la ficha.
    new MutationObserver(() => COPIAR.forEach(c => j.ficha.classList.toggle(c, j.etiqueta.classList.contains(c)))).observe(j.etiqueta, { attributes: true, attributeFilter: ["class"] });
  }
  function cara(j, personaje) {
    const aro = j.ficha.querySelector(".cara"), i = aro.querySelector("i"); i.textContent = j.nombre.slice(0, 1).toUpperCase();
    if (j.conCara === personaje) return; j.conCara = personaje;
    aro.querySelector("img")?.remove();
    const img = new Image(); img.alt = ""; img.onerror = () => img.remove(); img.src = `${catalogo.get(personaje).base}${personaje}-busto.webp`; aro.appendChild(img);
  }

  /** Todos los del catálogo que traen su GLB «juego» (desde 2026-11-26 son los 120), por nombre. */
  function disponibles() { return [...catalogo.keys()]; }

  async function traer(id, personaje) {
    const { ficha, base } = catalogo.get(personaje);
    const figura = await FigurasMJ.crear(ficha, { base, idFigura: id, talla: tallaDe(personaje), poderes: ficha.id ? poderesDeFicha(ficha, base, catalogo) : [],
      movs: ficha.id && juego === "cuarto" ? movimientosDeFicha(ficha, catalogo) : [] });
    figura.topar(4.1); if (fase === "lobby") figura.companero(5);
    return { figura, estilo: estiloDe(personaje, figura.poderes, figura.alto() > 3.6) };
  }
  /** Con `solo`, nada más ese jugador (ALVacío: △ transforma a quien sigue en su forma base; Elías, 27 dic 2026).
   *  Banner se vuelve Hulk, Tony se pone el traje… al empezar la partida, y regresan al lobby como eran (Elías, 26 dic 2026).
   *  Cada juego lo llama antes de acomodar a la gente: la otra forma puede ser más ancha. */
  function transformar(si, solo) {
    jugadores.forEach(j => {
      if (solo && j !== solo) return;
      if (!j.figura || !j.otra || !!j.cambiado === si) return;
      const de = j.figura, a = j.otra.figura;
      a.obj.position.copy(de.obj.position); a.obj.rotation.copy(de.obj.rotation); a.obj.visible = de.obj.visible;
      escena.scene.remove(de.obj); escena.scene.add(a.obj);
      j.figura = a; [j.otra, j.estilo] = [{ figura: de, estilo: j.estilo }, j.otra.estilo];
      j.cambiado = si; j.alto = 0; j.pies = null;
      a.anim("reposo", { mezcla: 0 }); lanzarEfecto(j, escena, { tipo: "puf" });
      if (si) pop(j, `¡${a.ficha.nombre}!`, "#ffd21a");
      alTransformar?.(j);
    });
  }

  async function unir(id, d, bot = false) {
    await listo;
    const ya = jugadores.get(id);
    // En partida: solo los que ya estaban (y sin cambiar de personaje).
    if (fase !== "lobby" && !(bot && !ya)) { if (!ya) canal.enviar("lleno", { para: id }); return; }
    // Los bots ceden un lugar cuando llega una persona a una sala llena; el total nunca supera 14.
    if (!bot && !ya) while (jugadores.size >= MAX_JUGADORES) {
      const rival = [...jugadores.values()].filter(j => j.bot).sort((a, b) => b.n - a.n)[0];
      if (!rival) { canal.enviar("lleno", { para: id }); return; }
      borrar(rival);
    }
    const personaje = catalogo.has(d.personaje) ? d.personaje : disponibles()[jugadores.size % Math.max(1, disponibles().length)];
    const nombre = String(d.nombre || "Jugador").replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, bot ? 24 : 16).trim() || "Jugador";
    let j = ya;
    if (!j) {
      if (jugadores.size >= MAX_JUGADORES) { canal.enviar("lleno", { para: id }); return; }
      const libre = k => ![...jugadores.values()].some(o => o.n === k), filas = [...Array(MAX_JUGADORES).keys()];
      // En la Copa cada quien conserva su lugar y su color; los nuevos toman uno que nadie haya usado, si queda.
      const mio = copa ? copa.lugarDe(id) : undefined, apartados = copa ? copa.apartados() : null;
      const n = mio !== undefined && filas.includes(mio) && libre(mio) ? mio : filas.find(k => libre(k) && !(apartados && apartados.has(k))) ?? filas.find(libre);
      j = { id, nombre, personaje: null, n, color: colorJugador(n), figura: null, estado: "cargando", desconectado: false, bot, visto: Date.now(), rival: bot ? crearRival(SOLO || NIVEL_BOTS) : null };
      jugadores.set(id, j);
      j.etiqueta = document.createElement("div");
      j.etiqueta.className = "etiqueta";
      j.etiqueta.innerHTML = `<div class="placa"></div>`;
      if (SOLO && bot) j.etiqueta.classList.add("rival");
      capa.appendChild(j.etiqueta);
      ponerFicha(j);
    }
    j.nombre = nombre;
    j.cuenta = typeof d.cuenta === "string" ? d.cuenta : null; j.manda = d.manda === true;
    // Sobre la figura solo va una punta de su color; el nombre está arriba, en su ficha (Elías, 24 dic: tapaban a los personajes).
    for (const x of [j.etiqueta, j.ficha]) { x.classList.toggle("yo", !!SOLO && id === YO); x.style.setProperty("--c", j.color.base); x.style.setProperty("--ct", j.color.texto); }
    j.ficha.style.order = j.n; j.ficha.classList.toggle("der", j.n % 2 === 1); j.ficha.querySelector("b").textContent = nombre;
    cara(j, personaje);
    if (j.personaje !== personaje || j.estado === "error") { // el mismo después de un error = reintento
      j.personaje = personaje; j.estado = "cargando"; difundir();
      const ficha = catalogo.get(personaje).ficha;
      const mio = (j.carga = (j.carga || 0) + 1);
      try {
        if (FALLAR.has(personaje)) throw new Error("carga fallida a propósito (?fallar)");
        // Su otra forma baja al mismo tiempo; se espera un poco para que no empiece la partida sin ella.
        const forma = formaEnJuego(personaje), otra = forma && catalogo.has(forma) ? traer(id, forma).catch(e => { console.warn("sin su otra forma", forma, e); return null; }) : null;
        const { figura: f, estilo } = await traer(id, personaje);
        if (otra) await Promise.race([otra, new Promise(r => setTimeout(r, 4000))]);
        if (mio !== j.carga || !jugadores.has(id)) { f.quitar(); otra?.then(o => o?.figura.quitar()); return; }
        if (j.figura) j.figura.quitar();
        j.otra?.figura.quitar(); j.otra = null; j.cambiado = false;
        j.figura = f; j.estilo = estilo; j.alto = 0; j.pies = null; j.estado = "listo";
        escena.scene.add(f.obj);
        if (!j.aro) { j.aro = EscenaMJ.aro(j.color.base, 1); escena.scene.add(j.aro); }
        otra?.then(o => { if (!o) return; if (mio === j.carga && jugadores.has(id) && j.figura === f) j.otra = o; else o.figura.quitar(); }); // si no alcanza a bajar, juega sin transformarse
      } catch (e) {
        if (mio !== j.carga) return;
        j.estado = "error"; console.error("No cargó", personaje, e);
        // Para saber por qué (Elías, 28 nov): qué personaje y qué pasó, en el panel de la sala de esta pantalla.
        const como = document.getElementById("como");
        if (como) como.textContent = `No cargó ${personaje}: ${String((e && e.message) || e).slice(0, 90)}`;
        // Sin pedirle al celular que elija (Elías, 28 nov): se intenta con otro personaje, hasta 2 veces.
        j.fallos = (j.fallos || 0) + 1;
        const otros = disponibles().filter(x => x !== personaje && !FALLAR.has(x));
        if (j.fallos <= 2 && otros.length) {
          const otro = otros[Math.floor(Math.random() * otros.length)];
          setTimeout(() => unir(id, Object.assign({}, d, { personaje: otro }, bot ? { nombre: nombreDe(otro) } : {}), bot), 0); return;
        }
        if (bot) { borrar(j); return; } // un rival que no carga no detiene la partida
      }
    }
    if (alUnirse) alUnirse(j);
    avisarAnfitrion();
    difundir();
  }

  const nombreDe = p => String(catalogo.get(p)?.ficha.nombre || p);
  /** Rivales del juego: los de jugar solo, o ?bots=N para probar sin celulares. Cada uno con el nombre de su personaje. */
  let rivalesPuestos = false;
  // Si la pantalla se recarga a media partida, los juegos por rondas siguen en la ronda en la que iban (avance.ts).
  const claveAvance = `alv-mj-avance-${juego}-${sala}`;
  let avance = null; try { avance = leerAvance(sessionStorage.getItem(claveAvance), Date.now()); } catch { /* sin almacenamiento */ }
  const olvidarAvance = () => { avance = null; try { sessionStorage.removeItem(claveAvance); } catch { /* sin almacenamiento */ } };
  /** Al abrir cada ronda: { ronda, puntos, … }. */
  function guardarAvance(d) {
    const rivales = [...jugadores.values()].filter(j => j.bot).sort((a, b) => Number(a.id.slice(3)) - Number(b.id.slice(3))).map(j => j.personaje);
    try { sessionStorage.setItem(claveAvance, JSON.stringify({ t: Date.now(), rivales, ...d })); } catch { /* sin almacenamiento */ }
  }
  /** Al empezar: el avance con los puntos de quienes están, o null si la partida es nueva. Se usa una sola vez. */
  function retomar(ids) {
    const a = avance; avance = null; if (!a) return null;
    const puntos = puntosAlVolver(a, ids); return puntos ? { ...a, puntos } : null;
  }
  async function ponerRivales() {
    await listo;
    const n = Math.max(SOLO ? 1 : 0, Math.min(13, Number(q.get("bots")) || (SOLO ? RIVALES_SOLO : 0)));
    const deAntes = avance?.rivales.filter(p => catalogo.has(p)), mismos = copa ? copa.rivales() : deAntes?.length === n ? deAntes : null; // en la Copa, los rivales son los mismos de principio a fin
    await Promise.all((mismos || elegirRivales(disponibles(), q.get("personaje"), n)).map((p, i) => unir("bot" + (i + 1), { nombre: nombreDe(p), personaje: p }, true)));
    rivalesPuestos = true;
  }

  /** Se fue (adiós o sin señal). En el lobby se borra; en partida queda desconectado y sigue en la fila. */
  /** Los que se cayeron a media partida: el juego se pausa y los espera (Elías, 26 dic 2026). */
  const ausentes = new Set(); let pausaSola = false, regreso = null;
  function quitar(id, aProposito = false) {
    const j = jugadores.get(id);
    if (!j) return;
    if (fase !== "lobby") {
      if (!j.desconectado) { j.desconectado = true; j.etiqueta.classList.add("fuera");
        if (!SOLO && !aProposito && !j.bot && enJuego()) {
          clearTimeout(regreso); regreso = null; ausentes.add(id);
          if (pausaDesde === null) { pausaSola = true; pausar(true); } else pintarPausa();
        } else if (alDesconectar) alDesconectar(j);
        difundir(); }
      return;
    }
    borrar(j);
  }
  function reconectar(j) { j.desconectado = false; j.etiqueta.classList.remove("fuera");
    // Volvieron todos: sigue solo, con un respiro para que tomen el celular.
    if (ausentes.delete(j.id) && !ausentes.size && pausaSola && pausaDesde !== null) { clearTimeout(regreso); regreso = setTimeout(() => pausar(false), 3000); }
    pintarPausa(); difundir(); }
  function borrar(j) {
    if (j.figura) j.figura.quitar();
    j.otra?.figura.quitar();
    if (j.aro) escena.scene.remove(j.aro);
    j.etiqueta.remove(); j.ficha.remove();
    jugadores.delete(j.id);
    seq.olvidar(j.id);
    if (alSalir) alSalir(j);
    avisarAnfitrion();
    difundir();
  }
  /** Avisa al juego quién es el anfitrión ahora (Físico anula la ronda si cambió con la palabra tapada; Codex N1). */
  let anfitrionVisto;
  function avisarAnfitrion() {
    const a = anfitrionId();
    if (a === anfitrionVisto) return;
    anfitrionVisto = a;
    if (alAnfitrion) alAnfitrion(a);
  }
  /** Pausa o reanuda (anfitrión desde su celular, o la TV con su botón o Esc/P). En el lobby no hay pausa. */
  function pausar(si) {
    si = !!si && enJuego();
    if (si === (pausaDesde !== null)) return;
    if (si) pausaDesde = ahora(); else { enPausa += ahora() - pausaDesde; pausaDesde = null; }
    escena.pausa = si;
    // Se decidió seguir sin ellos: hasta ahora cuenta como que dejaron la partida.
    if (!si) { clearTimeout(regreso); regreso = null; pausaSola = false; const sin = [...ausentes]; ausentes.clear(); sin.forEach(id => { const j = jugadores.get(id); if (j && j.desconectado && alDesconectar) alDesconectar(j); }); }
    pintarPausa();
    difundir();
  }
  // Botones de la TV: «Salir» siempre (abajo a la izquierda) y «Pausa» durante la partida; el letrero de pausa encima.
  const barra = document.createElement("div");
  barra.className = "barra-tv"; if (TABLERO || copa) { barra.classList.add("sin-o"); if (TABLERO) document.body.classList.add("con-tablero"); }
  barra.innerHTML = `<button type="button" class="b-salir pl"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>Salir</button><button type="button" class="b-pausa pl oculto"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>Pausa</button>${completaPosible() ? `<button type="button" class="b-completa pl" aria-label="Pantalla completa" title="Pantalla completa"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"/></svg></button>` : ""}`;
  barra.querySelector(".b-salir").dataset.f = "o";
  document.body.appendChild(barra);
  const velo = document.createElement("div");
  velo.className = "pausa-tv pared oculto";
  velo.innerHTML = `<div><b>Pausa</b><small>El anfitrión elige con su mando</small><div class="qr oculto"></div>
    <button type="button" class="b-seguir pl ya" data-f="x">Reanudar</button><button type="button" class="b-salir2 pl">Salir al menú</button></div>`;
  document.body.appendChild(velo);
  // Salir a media partida pausa primero: desde el letrero se confirma con «Salir al menú».
  barra.querySelector(".b-salir").onclick = () => { if (enJuego()) pausar(true); else cerrarTodos(); };
  recordarCompleta(); const bc = barra.querySelector(".b-completa"); if (bc) bc.onclick = () => (completaActiva() ? quitarCompleta() : void ponerCompleta());
  barra.querySelector(".b-pausa").onclick = () => pausar(true);
  velo.querySelector(".b-seguir").onclick = () => pausar(false);
  velo.querySelector(".b-salir2").onclick = () => cerrarTodos();
  addEventListener("keydown", e => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === "Escape" || e.key === "p" || e.key === "P") pausar(pausaDesde === null);
  });
  function nombresAusentes() { return [...ausentes].map(id => jugadores.get(id)?.nombre).filter(Boolean); }
  function enJuego() { return fase !== "lobby" && fase !== "fin"; }
  function pintarPausa() {
    const quienes = nombresAusentes(), espera = quienes.length > 0;
    velo.querySelector("b").textContent = espera ? `Se desconectó ${quienes.join(", ")}` : regreso ? "¡Ya volvió!" : "Pausa";
    velo.querySelector("small").textContent = espera ? "El juego espera. Abre ALV en tu celular y toca «Reconectar», o escanea el código." : regreso ? "Seguimos en 3 segundos" : "El anfitrión elige con su mando";
    velo.querySelector(".b-seguir").textContent = espera ? "Seguir sin esperar" : "Reanudar";
    velo.classList.toggle("espera", espera || !!regreso);
    const caja = velo.querySelector(".qr"), url = espera ? urlControl() : null;
    caja.classList.toggle("oculto", !url);
    if (url && caja.dataset.url !== url) { caja.dataset.url = url; caja.innerHTML = svgQr(url, 5); }
    velo.classList.toggle("oculto", pausaDesde === null);
    barra.querySelector(".b-pausa").classList.toggle("oculto", !enJuego() || pausaDesde !== null);
  }

  // ---------- Con celulares de mando, la pantalla no lleva botones: solo opciones, y se eligen con el mando ----------
  // (Elías, 26 dic 2026: «me debe seguir mostrando el mando y yo elegir en pantalla la opción»).
  const CON_MANDO = !SOLO && q.get("tactil") !== "1" && Number(q.get("jugadores")) > 0;
  document.body.classList.toggle("con-mando", CON_MANDO);
  // Con un control de Xbox las opciones también se marcan y se eligen con él; el ratón sigue sirviendo.
  const CON_PAD = conControl() && (!!SOLO || q.get("tactil") === "1");
  let enfocado = null, firmaMenu = "";
  const aLaVista = b => !!b && !b.disabled && b.getClientRects().length > 0 && getComputedStyle(b).visibility !== "hidden";
  /** Lo que se puede elegir ahora, en orden. Vacío: no hay nada que elegir. */
  function opciones() {
    const de = (caja, cual) => (caja ? [...caja.querySelectorAll(cual)].filter(aLaVista) : []);
    if (pausaDesde !== null) return de(velo, ".pl");
    const tabla = document.querySelector(".co-tabla"); if (tabla) return de(tabla, ".so-b");
    if (fase === "lobby") return de(document.querySelector(".co-carta:not(.ido)") || document.querySelector(".carga-tv:not(.ido)"), ".so-b, .pl");
    // Un respiro, para que el último golpe no escoja nada.
    const otra = document.getElementById("empezar"); // cada juego la enseña cuando acaba su podio
    return hayRevancha() && Date.now() - finDesde > 1500 && aLaVista(otra) ? [otra, barra.querySelector(".b-salir")] : [];
  }
  /** 0: nada; 1: opciones con ✕; 2: además ○ sale. El mando enciende solo lo que sirve. */
  const queElige = (l = opciones()) => (l.some(b => b.dataset.f === "o") ? 2 : l.length ? 1 : 0);
  function pintarMenu() {
    if (!CON_MANDO && !(CON_PAD && hayPad())) return;
    const l = opciones(); if (!l.includes(enfocado)) enfocado = l[0] || null;
    document.querySelectorAll(".elegido-tv").forEach(b => { if (b !== enfocado) b.classList.remove("elegido-tv"); }); enfocado?.classList.add("elegido-tv");
    document.body.classList.toggle("elige-fin", l.includes(document.getElementById("empezar")));
    const firma = fase + queElige(l); if (firma !== firmaMenu) { firmaMenu = firma; difundir(); }
  }
  const hayPad = () => [...(navigator.getGamepads?.() ?? [])].some(p => p && p.connected);
  setInterval(pintarMenu, 200);
  function enMenu(b) {
    const l = opciones(); if (!l.length) return;
    if (!l.includes(enfocado)) enfocado = l[0];
    if (b === "x" || b === "start") { sonar("clic"); enfocado.click(); }
    else if (b === "o") { const o = l.find(x => x.dataset.f === "o"); if (o) { sonar("clic"); o.click(); } }
    else { enfocado = l[(l.indexOf(enfocado) + (b === "aba" || b === "der" ? 1 : l.length - 1)) % l.length]; }
    pintarMenu();
  }

  /** Al volver al lobby: se van los que se desconectaron durante la partida. */
  function limpiarDesconectados() { [...jugadores.values()].filter(j => j.desconectado).forEach(borrar); }

  function difundir() {
    const datos = Object.assign({
      juego, fase, sala, personajes: disponibles(),
      jugadores: [...jugadores.values()].map(j => ({ id: j.id, cuenta: j.cuenta || null, nombre: j.nombre, personaje: j.personaje, n: j.n, color: j.color.base, bot: j.bot, estado: j.estado, desconectado: j.desconectado,
        poderes: poderesDe(j, juego),
        ...(juego === "cuarto" || juego === "piso" ? { acciones: flechasDe(j) } : {}) })),
      anfitrionId: anfitrionId(), revancha: hayRevancha(), elige: CON_MANDO ? queElige() : 0, pausa: pausaDesde !== null, faltan: nombresAusentes(), ...(copa ? { copa: copa.info() } : {}),
    }, extra());
    canal.enviar("estado", datos);
    volverAlTablero(datos);
  }
  // ALV Tablero (18 dic 2026): al terminar, la TV vuelve sola a la sala de ALV. Si este aparato también es el mando
  // (?tactil=1, sin Pantalla), guarda el podio como el celular y vuelve a la sala, no a la TV.
  let volviendo = null;
  function volverAlTablero(d) {
    if (!TABLERO || d.fase !== "fin" || !Array.isArray(d.ranking) || volviendo) return;
    const tactil = q.get("tactil") === "1" || (SERIE && !!SOLO) || llevaSerie();
    if (tactil) guardarRegreso(localStorage, { partida: TABLERO.partida, ronda: TABLERO.ronda, ranking: d.ranking, jugadores: d.jugadores });
    volviendo = setTimeout(() => aSala(tactil ? "sala" : "tv"), 10000);
  }
  setInterval(difundir, 2000);

  // ALV PARTY: con ?jugadores=N la TV empieza sola cuando entraron N y todos cargaron (sin que nadie toque «¡Empezar!»).
  const esperados = SOLO ? 0 : Math.min(MAX_JUGADORES, Number(q.get("jugadores")) || 0);
  let autoHecho = false;
  // Jugando solo empieza en cuanto cargan todos, también en cada «Revancha».
  const solo = SOLO ? crearSolo({ juego, nivel: SOLO, jugadores, alSalir: SERIE ? () => aSala("sala") : salirAAlv }) : null;
  // En el torneo cada juego se juega una vez: sin «Revancha».
  if (solo && SERIE) document.head.appendChild(Object.assign(document.createElement("style"), { textContent: ".so-fila .so-b.si{display:none}" }));
  if (copa) {
    listo.then(() => copa.locales().forEach(p => locales && locales.entrar(p.id, p.nombre, p.personaje)), () => {});
    setInterval(() => {
      if (fase !== "lobby") return;
      const yo = jugadores.get(YO), n = SOLO ? (rivalesPuestos && yo ? Math.max(2, jugadores.size) : 99) : esperados + Math.min(7, Number(q.get("bots")) || 0);
      copa.carga(sinPersonajes ? "No cargaron los personajes. Revisa tu conexión y vuelve a intentar." : SOLO && yo && yo.estado === "error" ? "No cargó tu personaje. Sal y vuelve a intentar." : "", n);
      const b = document.getElementById("empezar");
      if (copa.puede(n) && b && !b.disabled) b.click();
    }, 250);
  } else if (solo) setInterval(() => {
    if (fase !== "lobby") return;
    const todos = [...jugadores.values()], yo = jugadores.get(YO);
    solo.carga(yo && yo.estado === "error" ? "No cargó tu personaje. Sal y vuelve a intentar." : rivalesPuestos && todos.length < 2 ? "No cargaron los rivales. Sal y vuelve a intentar." : "");
    if (!rivalesPuestos || !yo || todos.length < 2 || todos.some(j => j.estado !== "listo") || solo.leyendo()) return;
    const b = document.getElementById("empezar");
    if (b && !b.disabled) b.click();
  }, 250);
  let sinPersonajes = false;
  listo.catch(() => { sinPersonajes = true; if (solo) solo.carga("No cargaron los personajes. Revisa tu conexión y vuelve a intentar."); });
  // Viene de ALV: mientras llegan todos se ve la portada y quién falta, no el panel con el código.
  const carga = esperados > 0 && !copa ? crearCarga({ juego, jugadores, esperados, qr: () => (urlControl() ? svgQr(urlControl(), 5) : ""), alSalir: () => cerrarTodos(), alSeguir: () => { sinEsperar = true; } }) : null;
  let sinEsperar = false;
  if (carga) setInterval(() => carga.pintar(fase === "lobby" && !otraVez, sinPersonajes ? "No cargaron los personajes. Revisa la conexión y recarga esta pantalla." : ""), 300);
  if (esperados > 0 && !copa) setInterval(() => {
    if (autoHecho || fase !== "lobby") return;
    const listos = [...jugadores.values()].filter(j => !j.desconectado && j.estado === "listo").length;
    const personas = [...jugadores.values()].filter(j => !j.bot).length; // los rivales del CPU no cuentan como quien falta
    if (sinEsperar ? jugadores.size < 2 : personas < esperados) return;
    if (listos < jugadores.size || narrador?.ocupado() || carga?.leyendo()) return; // primero termina de explicar
    const b = document.getElementById("empezar");
    if (b && !b.disabled && !b.classList.contains("oculto")) { autoHecho = true; setTimeout(() => b.click(), 1500); }
  }, 500);

  // Don ALVur: explica en el lobby cuando ya entró alguien, comenta entre rondas (lo pide cada juego) y al final.
  const narrador = juego === "fisico" ? null : crearNarrador({ juego, escena, catalogo: listo, nombreDe: id => jugadores.get(id)?.nombre || "Jugador", explicado: !!solo, yo: SOLO ? YO : null });
  if (narrador) setInterval(() => {
    if (fase !== "lobby" || !jugadores.size || [...jugadores.values()].some(j => j.estado === "cargando")) return;
    narrador.preparar(); if (!SOLO && !copa) narrador.regla();
  }, 700);

  // Controles de Xbox y teclado de esta computadora (mandos-locales.js): entran como un celular más.
  const locales = juego === "fisico" ? null : crearMandosLocales({
    juego, jugadores, ahora, solo, copa,
    entregar: (id, tipo, d) => alLlegar({ de: id, tipo, d }),
    estado: () => Object.assign({ fase }, extra()),
    /** Al terminar: ✕ es la revancha y ○ sale (con un respiro, para no contar el último golpe). */
    alFinal: b => { if (SOLO || !hayRevancha()) return false; if (Date.now() - finDesde > 2000) { if (b === "a" || b === "start") revancha(); else if (b === "b") cerrarTodos(); } return true; },
    // En el lobby y en la pausa hay opciones a la vista; al terminar mandan `solo`, `copa` y `alFinal`.
    menu: { hay: () => (pausaDesde !== null || fase === "lobby") && opciones().length > 0, ir: enMenu },
    dosPoderes: id => poderesDe(jugadores.get(id) || {}, juego).length > 1, acciones: id => flechasDe(jugadores.get(id)),
    alEmpezar: () => { const b = document.getElementById("empezar"); if (b && !b.disabled && !b.classList.contains("oculto")) b.click(); },
  });
  { const caja = document.getElementById("sala"); if (caja && locales) { const a = document.createElement("small"); a.className = "locales"; a.textContent = locales.ayuda; caja.appendChild(a); } }
  // Un celular que no da señales en 15 s se va (en pestañas no hay quien avise; con WebSocket avisa el servidor).
  setInterval(() => { const t = Date.now(); jugadores.forEach(j => { if (!j.bot && !j.desconectado && t - j.visto > (enJuego() && !SOLO ? SIN_SENAL_JUEGO_MS : SIN_SENAL_MS)) quitar(j.id); }); }, 1000);

  const v = new THREE.Vector3();
  let medidas = 0;
  function etiquetas() {
    const w = innerWidth, h = innerHeight, cajas = [], dueños = [], medir = performance.now() > medidas;
    if (medir) medidas = performance.now() + 400;
    jugadores.forEach(j => {
      if (!j.figura) { j.etiqueta.style.display = "none"; return; }
      const o = j.figura.obj;
      v.set(o.position.x, o.position.y + (j.alto || (j.alto = j.figura.alto())) + 0.22, o.position.z).project(escena.camera);
      j.etiqueta.style.display = v.z < 1 ? "" : "none";
      if (medir || !j.caja) j.caja = { w: j.etiqueta.offsetWidth, h: j.etiqueta.offsetHeight };
      // Nunca se sale de lado: si la figura está en la orilla, la placa se queda completa a la vista.
      const lado = Math.min(w / 2, j.caja.w / 2 + 6), x = Math.max(lado, Math.min(w - lado, ((v.x + 1) / 2) * w));
      j.etiqueta.style.left = x + "px";
      // Nunca encima del título (Codex O9): la etiqueta baja hasta debajo de la franja de arriba.
      const y = Math.max(typeof topeEtiquetas === "function" ? topeEtiquetas() : topeEtiquetas, ((1 - v.y) / 2) * h);
      if (v.z < 1) { cajas.push({ x, y, ...j.caja }); dueños.push(j); }
      if (j.aro) { j.aro.position.x = o.position.x; j.aro.position.z = o.position.z; j.aro.scale.setScalar(Math.max(0.9, (j.figura.ancho() || 1) * 0.75)); }
    });
    camara.separarPlacas(cajas).forEach((y, i) => { dueños[i].etiqueta.style.top = y + "px"; });
  }

  /** Letrero que salta sobre un jugador («¡PUM!», «¡Salvado!»). */
  function pop(j, texto, color, ms = 950) {
    if (!j || !j.figura) return;
    const o = j.figura.obj;
    v.set(o.position.x, o.position.y + (j.alto || 2.6) * 0.75, o.position.z).project(escena.camera);
    const p = document.createElement("div");
    p.className = "pop"; p.textContent = texto; p.style.color = color || "#ffcf2e";
    p.style.left = ((v.x + 1) / 2) * innerWidth + "px"; p.style.top = Math.max(150, ((1 - v.y) / 2) * innerHeight) + "px";
    p.style.animationDuration = ms + "ms"; capa.appendChild(p); setTimeout(() => p.remove(), ms);
  }

  // Enlace del control y aviso de la red simulada.
  const control = new URL("control.html", location.href);
  control.search = new URLSearchParams({ sala, ...(q.get("lat") ? { lat: q.get("lat") } : {}), ...(q.get("jit") ? { jit: q.get("jit") } : {}) }).toString();
  const a = document.getElementById("abrir"); if (a) { if (import.meta.env.DEV) { a.href = control.href; a.hidden = false; } else a.remove(); } // solo sirve al desarrollar
  const c = document.getElementById("codigo"); if (c) c.textContent = sala;
  const red = document.getElementById("red");
  if (red && (q.get("lat") || q.get("jit"))) red.textContent = `red simulada: ${q.get("lat") || 0} ms ± ${q.get("jit") || 0}`;

  return {
    sala, jugadores, canal, listo, unir, ponerRivales, quitar, anfitrionId,
    esAnfitrion: j => !!j && j.id === anfitrionId(), difundir, etiquetas, pop, disponibles, limpiarDesconectados, control: control.href,
    /** Todos cargaron su personaje (para dejar empezar; Codex O7). */
    todosListos: () => jugadores.size > 0 && [...jugadores.values()].every(j => j.estado === "listo" && !j.desconectado),
    get fase() { return fase; }, set fase(f) { const anterior = fase; if (f !== fase) cambioDeFase(f); fase = f; if (f === "lobby") citas = []; if (f === "lobby" || f === "fin") olvidarAvance(); if (copa) copa.fase(f, () => extra().ranking); else if (solo) solo.fase(f, () => extra().ranking); if (narrador) narrador.fase(f, () => extra().ranking); if (f === "fin" && anterior !== "fin") registrarSerie(extra().ranking); if (!enJuego()) pausar(false); pintarPausa(); difundir(); },
    /** Cámara y efectos: impacto y mirar en los momentos clave, celebrar al terminar (ver arriba). */
    fx, entrar: () => camara.entrar(director), mirar, impacto, quejarse, polvo, celebrar, tabla, altoTorre, soltarCamara: () => camara.soltar(director), sacudir: f => camara.golpear(director, f), enPartida: () => fase !== "lobby",
    get pausada() { return pausaDesde !== null; }, pausar,
    /** Don ALVur (o null en Físico): ronda(ranking, hecho, ms) entre rondas. */
    narrador,
    set extra(f) { extra = f; },
    guardarAvance, retomar, transformar,
    catalogo: () => catalogo,
  };
}
