// Control del celular (prototipo de Mini-Juegos y cuarto de Físico, zona aparte).
// Mide el reloj de la TV (ping/pong) y manda cada toque con su hora ya traducida al reloj de la TV.
import { completaActiva, completaPosible, ponerCompleta, quitarCompleta, recordarCompleta } from "/src/app/pantallaCompleta.ts";
import { salirDelMarco } from "/src/app/marco.ts";
import { abrirCanal, abrirCanalNube, abrirCanalWs, conDirecto, idDeLlave, ahora as ahoraPc, deLaTv, redDeUrl, urlSala, SERVIDOR } from "/src/personajes/minijuegos/canal.ts";
import { cliente } from "/src/servicios/cliente.ts";
import { fuentePrivada } from "/src/servicios/personajesPrivados.ts";
import { miCuenta, reportarXp, resultadosXp, salaDondeMando } from "/src/personajes/minijuegos/xpSala.ts";
import { estimar, muestra, relojListo, MAX_INCERTIDUMBRE } from "/src/personajes/minijuegos/reloj.ts";
import { ASPECTO_SAGA, nombreSaga, porPersonaje, tarjetas } from "/src/personajes/galeriaDatos.ts";
import { guardarRegreso } from "/src/personajes/minijuegos/regresoTablero.ts";
import { puedePulsar } from "/src/pantallas/mando/palanca.ts";
import { ajustesMando, alCambiarMando, BOTONES_MANDO, srcLogo } from "/src/app/mandoAjustes.ts";
import "/src/pantallas/mando/mando-consola.css";
import "./control.css";

const q = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
// El dedo dispara al bajar; el clic que llega al soltar no repite la acción.
const pulsados = new Map(), ultimosToques = new WeakMap();
let clicDeToque = false;
const controlTocado = e => e.target instanceof Element && !e.target.closest("#grid") ? e.target.closest("button, .gajo, .centro") : null;
function soltarBotones(e) {
  for (const [b, id] of pulsados) if (!e || id === e.pointerId) { b.classList.remove("toca"); pulsados.delete(b); }
}
document.addEventListener("pointerdown", e => {
  const b = controlTocado(e); if (!b || b.disabled) return;
  const t = performance.now(), continuo = b.dataset?.b === "saltar" && ultimo?.juego === "alto";
  if (!puedePulsar(pulsados.get(b) ?? null, t, continuo ? -Infinity : ultimosToques.get(b) ?? -Infinity)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  e.preventDefault(); pulsados.set(b, e.pointerId); ultimosToques.set(b, t); b.classList.add("toca");
  try { b.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
  if (typeof b.onclick === "function") { clicDeToque = true; try { b.click(); } finally { clicDeToque = false; } }
}, true);
document.addEventListener("click", e => {
  const b = controlTocado(e); if (!b || clicDeToque) return;
  if (e.detail !== 0 || !puedePulsar(pulsados.get(b) ?? null, performance.now(), ultimosToques.get(b) ?? -Infinity)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  ultimosToques.set(b, performance.now());
}, true);
for (const tipo of ["pointerup", "pointercancel", "lostpointercapture"]) addEventListener(tipo, soltarBotones);
addEventListener("blur", () => soltarBotones()); addEventListener("pagehide", () => soltarBotones());
document.addEventListener("visibilitychange", () => { if (document.hidden) soltarBotones(); });
// Con el dedo sostenido, el navegador no abre su menú de copiar.
addEventListener("contextmenu", e => { if (!(e.target instanceof Element && e.target.closest("input, textarea"))) e.preventDefault(); });
// Las fotos de las tarjetas: del servidor privado en la misma máquina que sirvió la página (en la casa, la PC).
// Modo Fiesta: personajes de la laptop en /privados-fiesta/ (sin internet no hay entrega privada ni 4193).
const FIESTA = import.meta.env.VITE_ALV_FIESTA === "1";
const FUENTE = (q.get("fuente") || (FIESTA ? `${location.origin}/privados-fiesta/` : `http://${location.hostname}:4193/`)).replace(/\/?$/, "/");
const PESTANAS = q.get("canal") === "pestanas";
const CANAL = q.get("canal") || (import.meta.env.DEV ? "" : "nube");
// ALV Tablero (18 dic 2026): el minijuego cierra una ronda del tablero. Sin XP propia (la da el tablero al final); al terminar,
// cada celular guarda el podio en su navegador (el del anfitrión de ALV lo manda al motor) y vuelve a la sala de ALV.
const TABLERO = (() => {
  const partida = q.get("tablero") || "", ronda = Number(q.get("ronda")), codigo = q.get("codigo") || "";
  return /^[A-Za-z0-9-]{1,80}$/.test(partida) && Number.isInteger(ronda) && ronda >= 1 && /^[A-Z0-9]{6}$/.test(codigo) ? { partida, ronda, codigo } : null;
})();
function finTablero(d) {
  if (!TABLERO || d.fase !== "fin" || !Array.isArray(d.ranking)) { $("volver-tablero").classList.add("oculto"); return; }
  guardarRegreso(localStorage, { partida: TABLERO.partida, ronda: TABLERO.ronda, ranking: d.ranking, jugadores: Array.isArray(d.jugadores) ? d.jugadores : [] });
  if (TABLERO.partida.startsWith("serie-")) $("volver-tablero").textContent = "Volver al torneo";
  $("volver-tablero").classList.remove("oculto");
}
// El juego en el que va este celular: ALV lo ofrece al volver a abrirse (src/app/volverJuego.ts).
let saliendo = false, pausable = false, soyAnfitrion = false;
const CLAVE_VUELTA = "alv-juego-vuelta"; let anotado = 0;
const anotarVuelta = () => { if (Date.now() - anotado < 5000) return; anotado = Date.now(); try { localStorage.setItem(CLAVE_VUELTA, JSON.stringify({ url: location.href, t: anotado })); } catch { /* sin almacenamiento */ } };
const borrarVuelta = () => { anotado = 0; try { localStorage.removeItem(CLAVE_VUELTA); } catch { /* sin almacenamiento */ } };
// Escaneó el código de la pantalla a media partida: regresa con el mismo jugador con el que iba.
if (!q.get("nombre")) try {
  const x = JSON.parse(localStorage.getItem(CLAVE_VUELTA) || "null"), u = x && typeof x.url === "string" ? new URL(x.url) : null;
  if (u && u.origin === location.origin && u.pathname === location.pathname && u.searchParams.get("nombre") && u.searchParams.get("sala") === q.get("sala") && Date.now() - x.t < 1800000) location.replace(u.href);
} catch { /* sin almacenamiento */ }
const sala = (q.get("sala") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
// Quién soy: con WebSocket lo dice el servidor al conectar, a partir de una llave secreta que solo guarda este
// navegador (al recargar conserva su lugar y sus puntos; nadie más la conoce).
let yo = "";
const llave = (() => {
  const k = "alv-mj-llave-" + sala + "-" + (q.get("nombre") || ""); // con el nombre: en la mesa los iframes comparten el almacenamiento
  const nueva = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
  // En este aparato y no solo en esta pestaña: si se cierra ALV a media partida, al volver sigue siendo el mismo jugador.
  try {
    let v = localStorage.getItem(k) || sessionStorage.getItem(k);
    if (!v) { v = nueva(); Object.keys(localStorage).filter(x => x.startsWith("alv-mj-llave-") && !x.startsWith("alv-mj-llave-" + sala + "-")).forEach(x => localStorage.removeItem(x)); }
    localStorage.setItem(k, v); return v;
  } catch { return nueva(); }
})();
if (PESTANAS) yo = q.get("nombre") ? idDeLlave(llave) : "c" + Math.random().toString(36).slice(2, 9); // con nombre, regresa a su lugar como en la nube
// ?desfase=ms: simula que el reloj de este celular está corrido (prueba de Codex O4: otro aparato, otra hora).
const DESFASE = Number(q.get("desfase")) || 0;
const ahora = () => ahoraPc() + DESFASE;
// Nombres de las tarjetas: del índice del servidor de personajes. Qué personajes se pueden elegir lo dice la TV.
const NOMBRES = {};
// XP desde la sala de ALV (049): cada celular manda su cuenta en «hola»; el del anfitrión de la sala reporta el podio.
let cuenta = null;
let cuentaLista = !NUBE_XP();
const listaCuenta = NUBE_XP() ? miCuenta(cliente).then(c => { cuenta = c; cuentaLista = true; return c; }) : Promise.resolve(null);
function NUBE_XP() { return !!cliente && (q.get("canal") || (import.meta.env.DEV ? "" : "nube")) === "nube"; }
const reportadas = new Set();
async function darXp(d) {
  if (TABLERO && !TABLERO.partida.startsWith("serie-")) return; // dentro del tablero la XP la da el tablero al final (sin contar doble); en un torneo, la de siempre
  const clave = `alv-mj-xp-${d.sala}-${d.pid}`;
  if (!d.pid || reportadas.has(clave)) return;
  reportadas.add(clave);
  try { if (sessionStorage.getItem(clave)) return; } catch { /* sin almacenamiento */ }
  await listaCuenta;
  if (!cuenta) return; // sin sesión de ALV: sin XP
  // Solo reporta el celular del anfitrión de la sala de ALV (puede no ser el primero de la fila).
  const evento = await salaDondeMando(cliente, cuenta);
  if (!evento) return; // no soy anfitrión de una sala abierta de ALV: sin XP
  const r = resultadosXp(d.ranking, d.jugadores);
  if (!r) return;
  if (await reportarXp(cliente, evento, d.juego, r)) {
    try { sessionStorage.setItem(clave, "1"); } catch { /* sin almacenamiento */ }
    diag("XP guardada en la sala");
  }
}
/** Sin índice (en la nube): «iron-man» → «Iron Man». */
const legible = id => String(id).split(/[-_]+/).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(" ").slice(0, 30);
let personajes = [], elegido = q.get("personaje") || null, dentro = false, ultimo = null, miJ = null;
// En la nube el celular no lee el índice privado: los nombres y la lista los manda la TV.
// En la nube, las fotos y los nombres salen de la entrega privada, igual que en la TV y el HUB (sesión de ALV en este
// celular). Sin sesión o sin permiso quedan solo los nombres que manda la TV.
const EN_NUBE = CANAL === "nube" && !q.get("fuente") && !FIESTA;
const FOTOS = {};
const fuenteFotos = EN_NUBE
  ? (cliente ? fuentePrivada({ cliente, base: new URL("../../../", location.href).href }).catch(() => null) : Promise.resolve(null))
  : Promise.resolve(FUENTE);
fuenteFotos.then(f => (f ? fetch(f + "indice.json").then(r => (r.ok ? r.json() : null)).then(j => ({ j, f })) : null)).then(x => {
  const j = x && x.j;
  const lista = ((j && j.personajes) || []).filter(p => p && p.ficha && !p.prueba && p.ficha.juego);
  lista.forEach(p => {
    NOMBRES[p.id] = String(p.ficha.nombre || p.id).slice(0, 30);
    const foto = p.ficha.fotos && typeof p.ficha.fotos.tarjeta === "string" ? p.ficha.fotos.tarjeta : `${p.id}-tarjeta.webp`;
    try { FOTOS[p.id] = new URL(foto, new URL(p.ruta || `catalogo/${p.id}/`, x.f)).href; } catch { /* sin foto */ }
  });
  try { FICHAS = new Map(lista.map(p => [p.id, { ficha: p.ficha, base: new URL(p.ruta || `catalogo/${p.id}/`, x.f).href }])); } catch { /* sin sagas: queda la lista corrida */ }
  if (!personajes.length) personajes = lista.map(p => p.id).sort((a, b) => NOMBRES[a].localeCompare(NOMBRES[b], "es"));
  irAElegido(); pintarGrid();
}).catch(() => { /* sin índice: quedan los ids que mande la TV */ });
const fallidos = new Set(); // personajes que no cargaron en la TV (se ven grises; se pueden reintentar)
const muestras = [];
let reloj = null;

$("sala-txt").textContent = sala ? `Sala ${sala}` : "Sin sala: abre esta página desde la TV";
$("nombre").value = q.get("nombre") || "";

// La pantalla dejó de contestar: se dice y se intenta volver, sin perder el lugar.
let vistaTv = 0, perdida = false;
function buscarTv(si) { perdida = si; $("perdida").classList.toggle("oculto", !si); }
$("perdida-otra").onclick = () => location.reload(); $("perdida-salir").onclick = () => salirAAlv();
setInterval(() => {
  if (!dentro || !vistaTv || document.hidden || saliendo) return;
  const calla = Date.now() - vistaTv; if (calla < 6000) return;
  buscarTv(true);
  // Una sola recarga automática por minuto: abre la conexión desde cero.
  if (calla > 14000 && !PESTANAS) try { if (Date.now() - Number(sessionStorage.getItem("alv-mj-recarga") || 0) > 60000) { sessionStorage.setItem("alv-mj-recarga", String(Date.now())); location.reload(); } } catch { /* sin almacenamiento */ }
}, 1000);
const oyentes = []; // solo para las pruebas automáticas (__control.oir)
const alLlegar = m => {
  if (m.de === SERVIDOR) { if (m.tipo === "bienvenida" && typeof m.d.yo === "string") yo = m.d.yo; return; }
  if (!deLaTv(m)) return; // el celular solo le cree a la TV (Codex O3)
  vistaTv = Date.now(); if (perdida) buscarTv(false);
  oyentes.forEach(f => { try { f(m); } catch { /* prueba */ } });
  if (m.tipo === "pong" && m.d.para === yo) {
    const s = muestra(Number(m.d.t0), Number(m.d.t), ahora());
    if (s) { muestras.push(s); if (muestras.length > 40) muestras.shift(); reloj = estimar(muestras); }
  } else if (m.tipo === "estado") estado(m.d);
  else if (m.tipo === "eco" && m.d.para === yo) diag(m.d.ok ? `toque aceptado · llegó ${m.d.atraso} ms después` : `toque rechazado (${m.d.motivo || "?"})`);
  else if (m.tipo === "evento") evento(m.d);
  else if (m.tipo === "cierra") salirAAlv();
  else if (m.tipo === "secreto" && m.d.para === yo && typeof m.d.palabra === "string") $("secreta").textContent = m.d.palabra.slice(0, 40);
  else if (m.tipo === "lleno" && m.d.para === yo) $("estado").textContent = "La sala está llena o ya empezó";
};
const NUBE = CANAL === "nube" && !!cliente;
if (NUBE) yo = idDeLlave(llave);
function cambioConexion(abierto) {
  if (!abierto) { miJ = null; return; }
  // El callback puede ejecutarse al crear el canal: esperar a que termine de inicializarse.
  setTimeout(() => { if (dentro) anunciarme(); }, 0);
}
const alWifi = ids => { $("sala-txt").textContent = `Sala ${sala}${ids.length ? " · wifi directo" : ""}`; };
const canal = PESTANAS && q.get("directo") !== "si" ? abrirCanal(sala, yo, alLlegar, redDeUrl(q))
  : PESTANAS ? conDirecto(f => abrirCanal(sala, yo, f, redDeUrl(q)), yo, alLlegar, alWifi)
  : NUBE ? conDirecto(f => abrirCanalNube(cliente, sala, yo, f, redDeUrl(q), abierto => {
    cambioConexion(abierto);
    if (!abierto) $("estado").textContent = "Sin conexión: reintentando…";
    else if (/conexión|reintentando/.test($("estado").textContent)) $("estado").textContent = "";
  }), yo, alLlegar, alWifi)
  : abrirCanalWs(urlSala(q, sala, "cel", llave), alLlegar, redDeUrl(q), (abierto, motivo) => {
    cambioConexion(abierto);
    if (!abierto) $("estado").textContent = motivo === "abriste otra vez" ? "Abriste este control en otra pestaña" : "Sin conexión con la PC: reintentando…";
    else if (/conexión|reintentando/.test($("estado").textContent)) $("estado").textContent = "";
  });

// Reloj: rápido al principio, luego cada 2 s.
let pings = 0;
const dormido = () => document.hidden && !PESTANAS; // en segundo plano no juega: la pantalla lo espera
(function pingear() { if (!dormido()) canal.enviar("ping", { t0: ahora() }); pings++; setTimeout(pingear, pings < 12 ? 250 : 2000); })();

// Cuadrícula por páginas (no hay scroll): caben las filas que entren en la pantalla; se pasa con ‹ › o deslizando.
let pagina = 0, porPagina = 9;
// Saga → personaje → traje (Elías, 27 dic 2026), como en la app. Sin fichas (o al buscar) queda la lista corrida.
let saga = null, FICHAS = new Map(), gente = [], genteDe = "";
function armarGente() {
  const firma = FICHAS.size + ":" + personajes.join();
  if (firma === genteDe) return; genteDe = firma;
  try { gente = porPersonaje(tarjetas(FICHAS, { conBorradores: true }).filter(t => personajes.includes(t.id))); } catch { gente = []; }
}
const quienEs = id => gente.find(p => p.trajes.some(x => x.t.id === id));
const LOGO = id => new URL(`../../../arte/tienda/sagas/${id}.webp`, location.href).href;
function losaSaga(id, suyos) {
  const c = document.createElement("button"), n = document.createElement("span"), l = document.createElement("img"), cara = document.createElement("img");
  c.className = "saga"; c.style.setProperty("--sg", ASPECTO_SAGA[id]?.color || "#6a49b8"); c.setAttribute("aria-label", `${nombreSaga(id)}, ${suyos.length} personajes`);
  cara.className = "saga-cara"; cara.alt = ""; const q = suyos.find(p => p.id === ASPECTO_SAGA[id]?.cara) || suyos[0]; if (q.cara.foto) cara.src = q.cara.foto; cara.onerror = () => cara.remove();
  n.className = "saga-logo"; l.alt = nombreSaga(id); l.src = LOGO(id); l.onerror = () => { n.textContent = nombreSaga(id); };
  if (id === "otros") n.textContent = "Otros"; else n.append(l);
  c.append(cara, n); c.onclick = () => { saga = id; pagina = 0; pintarGrid(); }; return c;
}
function pintarTrajes() {
  const caja = $("trajes"), q = saga || $("buscar").value.trim() ? quienEs(elegido) : null, varios = q && q.trajes.length > 1 && (!saga || q.cara.saga === saga);
  caja.classList.toggle("oculto", !varios); caja.replaceChildren(...(varios ? q.trajes.map(({ t, texto }) => {
    const b = document.createElement("button"), i = document.createElement("img"), s = document.createElement("span"); b.className = "traje" + (t.id === elegido ? " si" : ""); b.setAttribute("aria-pressed", String(t.id === elegido));
    i.alt = ""; if (t.foto) i.src = t.foto; s.textContent = texto; b.append(i, s); b.onclick = () => { elegido = t.id; pintarGrid(); }; return b;
  }) : []));
}
const filtrados = () => {
  const t = $("buscar").value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (!t && saga) return gente.filter(p => p.cara.saga === saga).map(p => (p.trajes.some(x => x.t.id === elegido) ? elegido : p.id));
  if (!t) return personajes;
  return personajes.filter(id => (NOMBRES[id] || id).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(t));
};
function medir() {
  const g = $("grid"), ancho = g.clientWidth, alto = g.clientHeight, hueco = 8;
  if (!ancho || !alto) return;
  const altoCarta = ((ancho - 2 * hueco) / 3) * 5 / 4;
  porPagina = 3 * Math.max(1, Math.floor((alto + hueco) / (altoCarta + hueco)));
}
function irAElegido() { const i = filtrados().indexOf(elegido); if (i >= 0) pagina = Math.floor(i / porPagina); }
function pintarGrid() {
  armarGente(); const sagas = [...new Set(gente.map(p => p.cara.saga))], enSagas = !saga && !$("buscar").value.trim() && sagas.length > 1;
  $("sagas").classList.toggle("oculto", !saga); $("que-elige").textContent = enSagas ? "Escoge una saga" : saga ? nombreSaga(saga) : "Elige tu personaje";
  $("grid").classList.toggle("de-sagas", enSagas); pintarTrajes();
  if (enSagas) { $("grid").replaceChildren(...sagas.map(s => losaSaga(s, gente.filter(p => p.cara.saga === s)))); $("pag").textContent = "1/1"; $("ant").disabled = $("sig").disabled = true; return; }
  medir();
  const g = $("grid"), lista = filtrados(), paginas = Math.max(1, Math.ceil(lista.length / porPagina));
  pagina = Math.min(Math.max(0, pagina), paginas - 1);
  g.innerHTML = "";
  lista.slice(pagina * porPagina, (pagina + 1) * porPagina).forEach(id => {
    const c = document.createElement("button");
    c.className = "carta" + (id === elegido ? " si" : "") + (fallidos.has(id) ? " fallo" : "");
    const img = document.createElement("img");
    img.alt = ""; const foto = FOTOS[id] || (EN_NUBE ? "" : `${FUENTE}catalogo/${id}/${id}-tarjeta.webp`); if (foto) img.src = foto;
    img.onerror = () => { img.style.visibility = "hidden"; }; // sin foto, queda el nombre
    const nombre = document.createElement("span");
    nombre.textContent = (saga && quienEs(id)?.nombre) || NOMBRES[id] || legible(id);
    c.append(img, nombre);
    c.onclick = () => { if (deslizo) return; elegido = id; pintarGrid(); };
    g.appendChild(c);
  });
  if (!lista.length) g.innerHTML = '<div class="suave" style="grid-column:1/-1;text-align:center;padding:20px 0">Nadie con ese nombre</div>';
  $("pag").textContent = `${pagina + 1}/${paginas}`;
  $("ant").disabled = pagina === 0; $("sig").disabled = pagina >= paginas - 1;
}
$("sagas").onclick = () => { saga = null; pagina = 0; pintarGrid(); };
$("ant").onclick = () => { pagina--; pintarGrid(); };
$("sig").onclick = () => { pagina++; pintarGrid(); };
$("buscar").oninput = () => { pagina = 0; pintarGrid(); };
let x0 = null, deslizo = false;
$("grid").addEventListener("pointerdown", e => { x0 = e.clientX; deslizo = false; });
$("grid").addEventListener("pointerup", e => {
  if (x0 === null) return;
  const dx = e.clientX - x0; x0 = null;
  if (Math.abs(dx) < 40) return;
  deslizo = true; setTimeout(() => { deslizo = false; }, 0); // que el toque no elija la tarjeta de abajo
  pagina += dx < 0 ? 1 : -1; pintarGrid();
});
addEventListener("resize", () => { if (!dentro) { irAElegido(); pintarGrid(); } });
pintarGrid();
function entrar() {
  if (!sala) return;
  if (!elegido && !personajes.length) { setTimeout(entrar, 300); return; } // todavía no llega la lista de la TV
  if (!elegido) elegido = personajes[Math.floor(Math.random() * personajes.length)];
  if (!PESTANAS && !yo) { setTimeout(entrar, 300); return; } // todavía no llega la bienvenida del servidor
  if (!cuentaLista) { setTimeout(entrar, 200); return; } // primero saber mi cuenta de ALV (XP desde la sala)
  canal.enviar("hola", { nombre: $("nombre").value.trim() || "Jugador", personaje: elegido, ...(cuenta ? { cuenta } : {}), ...(q.get("manda") === "1" ? { manda: true } : {}) });
  dentro = true;
  $("unirse").classList.add("oculto");
  if ($("unirse").dataset.reintento) { fallidos.delete(elegido); $("estado").textContent = "Cargando tu personaje en la TV…"; }
}
$("entrar").onclick = entrar;
if (q.get("entrar") === "1") {
  setTimeout(entrar, 300);
  // Mientras la pantalla abre el juego, el celular sigue siendo el mando y lo dice en su letrero (Elías, 26 dic 2026).
  setTimeout(() => { $("unirse").classList.add("oculto"); verEspera("Abriendo el juego…", "Mira la pantalla"); document.documentElement.classList.add("listo"); }, 0);
  setTimeout(() => { if (!ultimo) verEspera("La pantalla tarda", "Revisa que siga en ALV"); }, 15000);
}
// Sigue diciendo «aquí estoy» (si la TV se recarga, vuelve a entrar).
function anunciarme() { canal.enviar("hola", { nombre: $("nombre").value.trim() || "Jugador", personaje: elegido, ...(cuenta ? { cuenta } : {}), ...(q.get("manda") === "1" ? { manda: true } : {}) }); }
setInterval(() => { if (dentro && miJ === null && !dormido()) anunciarme(); }, 1500);
document.addEventListener("visibilitychange", () => {
  if (!dentro) return;
  if (!document.hidden) { vistaTv = Date.now(); anunciarme(); } else if (dormido() && pausable) canal.enviar("adios"); // la pantalla pausa enseguida
});
addEventListener("pagehide", () => canal.enviar("adios"));
addEventListener("pageshow", e => { if (e.persisted) location.reload(); }); // regresó con «atrás»: las conexiones viejas ya no sirven

// La pantalla del celular no se apaga a media partida (al apagarse se cortaba la conexión).
let cerrojo = null;
async function despierta() { if (document.hidden || cerrojo || !("wakeLock" in navigator)) return; try { cerrojo = await navigator.wakeLock.request("screen"); cerrojo.addEventListener("release", () => { cerrojo = null; }); } catch { cerrojo = null; } }
void despierta(); document.addEventListener("visibilitychange", () => void despierta()); addEventListener("pointerdown", () => void despierta());

// El gesto de «atrás» se confundía con mover la palanca y sacaba del juego: ahora abre el menú.
let guardia = false;
const cuidar = () => { if (!guardia) { guardia = true; history.pushState({ alvJuego: 1 }, ""); } };
addEventListener("pointerup", cuidar);
addEventListener("popstate", () => { if (saliendo) return; guardia = false; if (!dentro) { salirAAlv(); return; } $("menu-b").click(); });

/** Copa ALV: cómo va este jugador y qué dice el botón del anfitrión. */
function textoCopa(d, corto = false) {
  const p = d.copa && Array.isArray(d.copa.puestos) ? d.copa.puestos.find(x => x.id === yo) : null;
  return p && corto ? `${Number(p.lugar)}.º · ${Number(p.total)} pts (+${Number(p.gano)})` : p ? `Copa ALV: ${Number(p.lugar)}.º con ${Number(p.total)} puntos (+${Number(p.gano)})` : "";
}
const copaBoton = d => (!d.copa ? "" : !d.copa.abierta ? "Ver la tabla" : d.copa.doble ? "Otra Copa" : "Siguiente juego");
/** Juegos que se manejan con la palanca. */
const CON_PALANCA = new Set(["cuarto", "piso"]);
/** La TV pasó a otro juego sin que este celular cambiara de página (Copa ALV): se guarda el mando del anterior. */
let recarga = 0; // cuándo queda listo mi poder
let juegoVisto = null;
function otroJuego(juego) {
  if (juegoVisto !== null) { soltarCarrera(); soltarTodo(); dejarEspera(); mandoVisto = false; disparoEnviado = ""; misMovs = []; aviso = null; $("mando").classList.add("oculto"); $("estado").textContent = ""; }
  juegoVisto = juego;
}
function estado(d) {
  ultimo = d;
  if (Array.isArray(d.personajes) && d.personajes.length && d.personajes.join() !== personajes.join()) {
    personajes = d.personajes.filter(id => typeof id === "string").slice(0, 300);
    if (!dentro) { irAElegido(); pintarGrid(); }
  }
  const lista = Array.isArray(d.jugadores) ? d.jugadores : [];
  const j = lista.find(x => x.id === yo);
  if (j && !dentro) { dentro = true; elegido = j.personaje || elegido; $("unirse").classList.add("oculto"); }
  if (d.juego !== juegoVisto) otroJuego(d.juego);
  pid = typeof d.pid === "string" ? d.pid : "";
  miJ = j ? j.n : null;
  if (!dentro) return;
  if (!j) { if (enEspera) verEspera("Entrando…", "Mira la pantalla"); else $("estado").textContent = "Entrando…"; return; }
  document.documentElement.style.setProperty("--yo", j.color);
  $("chip").textContent = `P${j.n + 1} ${j.nombre}`; $("chip").classList.remove("oculto");
  $("titulo").textContent = d.copa && typeof d.copa.nombre === "string" ? d.copa.nombre.slice(0, 24) : d.juego === "piso" ? "Piso falso" : d.juego === "paracaidas" ? "Paracaídas" : d.juego === "alto" ? "Centinelas" : d.juego === "martillazo" ? "Digno" : d.juego === "desenfunda" ? "¡Desenfunda!" : d.juego === "bala" ? "Esquiva la bala" : d.ronda ? "ALVacío" : "El cuarto";
  document.title = $("titulo").textContent + " · control";
  // El anfitrión lo asigna el servidor de sala y la TV lo repite en el estado.
  const anfitrion = d.anfitrionId === yo;
  $("p-nombre").textContent = j.nombre;
  if (d.fase === "fin" && !d.copa) borrarVuelta(); else anotarVuelta();
  menuPartida(d, anfitrion);
  // Su personaje no cargó en la TV (Codex O7): se queda el aviso y vuelve el selector para elegir otro o reintentar.
  if (j.estado === "error") return pedirOtro(j.personaje);
  if ($("unirse").dataset.reintento) { delete $("unirse").dataset.reintento; $("unirse").classList.add("oculto"); }
  // En pausa y al terminar el celular sigue siendo el mando: las opciones están en la pantalla (Elías, 26 dic 2026).
  if (d.pausa && pausable) { soltarCarrera(); verEspera("Pausa", textoPausa(d, anfitrion)); return elegirEnPantalla(d, anfitrion); }
  if (d.fase !== "juego" && d.fase !== "cuenta" && d.elige) {
    if (d.fase === "fin" && Array.isArray(d.ranking)) void darXp(d);
    finTablero(d); soltarCarrera();
    verEspera(d.fase === "fin" ? textoFinal(d) : "Mira la pantalla", anfitrion ? "Elige en la pantalla" : d.fase === "fin" ? "El anfitrión elige" : j.nombre);
    return elegirEnPantalla(d, anfitrion);
  }
  elegirEnPantalla(null);
  if (CON_PALANCA.has(d.juego)) {
    if ($("estado").textContent === "Entrando…") $("estado").textContent = "";
    // Nombre de los poderes: tocar triángulo saca el primero y sostenerlo, el segundo (la TV los manda).
    const pod = Array.isArray(j.poderes) ? j.poderes.filter(x => typeof x === "string").map(x => x.slice(0, 22)) : [];
    // En vuelo la equis sube y el círculo baja; el poder de vuelo aterriza.
    const vuela = Array.isArray(d.vuelan) && d.vuelan.includes(yo);
    const volar = t => (vuela && /^(Volar|Levitar)$/.test(t) ? "Aterrizar" : t);
    $("rt-txt").textContent = volar(pod[0] || "Poder");
    hayDos = !!pod[1] && d.juego !== "piso";
    const fijo = d.fijados?.[yo]; apunta = typeof fijo === "string"; carga = Array.isArray(d.cargan) && d.cargan.includes(yo);
    $("p-nombre").textContent = apunta ? `Apuntas a ${d.jugadores?.find(x => x.id === fijo)?.nombre || "tu rival"}` : miNombre();
    rotular("palanca");
    document.querySelector(".boton-saltar small").textContent = vuela ? "Sube" : "Salta";
    document.querySelector(".boton-golpe small").textContent = vuela ? "Baja" : "Golpe";
    $("boton-patada").classList.toggle("apagado", d.juego === "piso");
    // Cuánto falta para el siguiente poder (ALVacío): los dos botones se llenan solos; se corrige con cada aviso de la TV.
    const [falta, total] = Array.isArray(d.recargas?.[yo]) ? d.recargas[yo].map(Number) : [0, 0];
    if (!(falta > 0 && total > 0)) recarga = 0;
    else if (Math.abs(Date.now() + falta - recarga) > 400) {
      recarga = Date.now() + falta;
      document.querySelectorAll('.pad-b[data-b="poder"]').forEach(b => { b.getAnimations().forEach(x => x.id === "recarga" && x.cancel());
        b.animate([{ opacity: 0.3 }, { opacity: 0.65, offset: 0.98 }, { opacity: 1 }], { id: "recarga", duration: total, delay: falta - total }); });
    }
    $("zafate").classList.toggle("oculto", !(Array.isArray(d.atrapados) && d.atrapados.includes(yo)));
    const movs = Array.isArray(j.movs) ? j.movs.filter(m => m && typeof m.id === "string" && typeof m.nombre === "string").slice(0, 24) : [];
    ["poder"].forEach(b => document.querySelector(`.pad-b[data-b="${b}"]`).classList.toggle("apagado", d.juego === "piso"));
    if (movs.map(m => m.id).join() !== misMovs.map(m => m.id).join()) { misMovs = movs; rueda.pintar(); }
    finTablero(d);
    barraPartida(d, anfitrion);
    if (d.fase === "fin" && Array.isArray(d.ranking)) void darXp(d);
    return verMando();
  }
  if (d.juego === "fisico") { dejarEspera(); return verFisico(d, j); }
  // Los demás se juegan con el mismo mando: solo sirven los botones de ese juego (Elías, 26 dic 2026). Solo la TV juzga.
  if (d.fase !== "cuenta" && d.fase !== "juego") {
    soltarCarrera(); $("estado").textContent = "";
    if (d.fase === "fin" && Array.isArray(d.ranking)) void darXp(d);
    finTablero(d);
    verEspera(d.fase === "fin" ? textoFinal(d) : "Mira la pantalla", j.nombre);
    botonInicio(d, anfitrion, d.fase === "fin", d.fase === "lobby" && !d.puedeEmpezar);
    return;
  }
  if (d.juego === "alto" && d.fase !== "juego") soltarCarrera();
  $("estado").textContent = "";
  verMando(); rotular(d.juego); botonInicio(d, anfitrion, false, false); pintarSimple();
}
const textoFinal = d => { const l = d.ranking?.find(x => x.id === yo); return textoCopa(d, true) || (l ? (l.lugar === 1 ? "¡Ganaste!" : `Quedaste en ${l.lugar}° lugar`) : "Fin de la partida"); };
function textoPausa(d, anfitrion) {
  const faltan = Array.isArray(d.faltan) ? d.faltan.filter(x => typeof x === "string").map(x => x.slice(0, 16)).slice(0, 14) : [];
  return faltan.length ? `Se desconectó ${faltan.join(", ")}` : anfitrion ? "Elige en la pantalla" : "El anfitrión reanuda";
}
function pedirOtro(fallo) {
  if (fallo) fallidos.add(fallo);
  if (elegido === fallo) elegido = null;
  $("mando").classList.add("oculto");
  dejarEspera(); mandoVisto = false;
  const u = $("unirse");
  if (!u.dataset.reintento) { u.dataset.reintento = "1"; pintarGrid(); }
  u.classList.remove("oculto");
  $("entrar").textContent = "Usar este";
  $("estado").textContent = "Tu personaje no cargó en la TV: elige otro (o el mismo para reintentar)";
}
// ---------- Lo que hace cada botón del mando en cada juego ----------
const DE_PALANCA = { patada: "Patada", golpe: "Golpe", saltar: "Salta", fijar: "Apuntar", cubrir: "Cubrirse", movs: "Movimientos" };
/** Juegos sin palanca: el botón que sirve y qué dice. En Digno son los cuatro símbolos, que salen dibujados en la pantalla. */
const SIMPLES = { bala: { saltar: "Salta" }, alto: { saltar: "Corre" }, paracaidas: { saltar: "Abre" }, desenfunda: { golpe: "Dispara" }, martillazo: {} };
const SIMBOLO = { x: "a", o: "b", c: "x", t: "y" };
const botones = () => [...document.querySelectorAll(".pad-b")].filter(b => b.dataset.b !== "pausa");
const enMenus = b => ajustesMando().menus[b.dataset.lugar];
let rotulado = "";
/** Pone los letreros y enciende solo lo que sirve ahora: «palanca» (ALVacío y Piso falso), «elige» (opciones de la pantalla; «elige-o»: además ○ sale) o un juego. */
function rotular(modo) {
  if (modo === rotulado) return; rotulado = modo;
  const simple = SIMPLES[modo], todo = modo === "palanca";
  $("mando").classList.toggle("simple", !!simple); const elige = modo === "elige" || modo === "elige-o", sale = modo === "elige-o"; $("mando").classList.toggle("elige", elige);
  botones().forEach(b => {
    const f = enMenus(b), dice = todo ? DE_PALANCA[b.dataset.b] : elige ? (f === "x" ? "Elegir" : f === "o" && sale ? "Salir" : "") : simple?.[b.dataset.b] || "";
    b.classList.toggle("sirve", elige ? f === "x" || f === "o" && sale : !!simple && (modo === "martillazo" ? !!SIMBOLO[b.dataset.lugar] : !!dice));
    if (dice !== undefined) b.querySelector("small").textContent = dice;
  });
}
/** Las opciones están en la pantalla: palanca o flechas para moverse, ✕ elige. Solo el mando del anfitrión. */
let eligiendo = false;
function elegirEnPantalla(d, anfitrion) {
  eligiendo = !!d?.elige && anfitrion;
  if (d) rotular(eligiendo ? d.elige === 2 ? "elige-o" : "elige" : "nada");
  if (!d) return;
  $("pini").classList.add("oculto"); $("pausa-rot").textContent = eligiendo ? "Elegir" : "Menú"; $("pausa-mando").classList.toggle("ya", eligiendo);
}
const mandarMenu = b => { canal.enviar("menu", { b }); vibrar(8); };

/** Un letrero corto en el mando («¡Perfecto!», «¡PUM!»), encima de lo que dice el juego. */
let aviso = null;
function decir(texto, color = "", ms = 1100) { aviso = { texto, color, hasta: performance.now() + ms }; pintarSimple(); }
function evento(d) {
  const juego = ultimo?.juego, mio = d.id === yo, duele = [80, 40, 120];
  if (juego !== "bala" && d.pid !== pid) return;
  if (juego === "paracaidas") {
    if (mio && d.tipo === "estrella") { vibrar(duele); decir("¡Te estrellaste!", "#c8102e"); }
    if (mio && d.tipo === "aterriza") vibrar(20);
  } else if (juego === "alto") { if (mio && d.tipo === "atrapado") { vibrar(duele); decir("¡Te atraparon!", "#c8102e", 1600); } }
  else if (juego === "martillazo") {
    if (d.tipo !== "juicio" || !mio || !DICE[d.calidad]) return;
    decir(...DICE[d.calidad]); vibrar(d.calidad === "perfecto" ? [20, 30, 20] : d.gana ? 20 : [80, 40, 80]);
  } else if (juego === "desenfunda") {
    if (d.tipo === "adelantado" && mio) { vibrar(duele); decir("¡Adelantado!", "#c8102e", 1600); }
    if (d.tipo === "gana" && Array.isArray(d.ids) && d.ids.includes(yo)) { vibrar(60); decir("¡Ganaste la ronda!", "#0a7d33", 1600); }
  } else if (juego === "bala") {
    if (d.tipo === "golpe" && mio) { vibrar(duele); decir("¡PUM!", "#c8102e", 1600); }
    if (d.tipo === "salvado" && mio) { vibrar(20); decir("¡Salvado!", "#0a7d33", 700); }
  }
}
const vibrar = p => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* sin vibración */ } };
const horaTv = () => ahora() + reloj.offset;
let pid = "";
let disparoEnviado = "";
let carrera = null;
function textoAlto() {
  if ((ultimo?.atrapados || []).includes(yo)) return "¡Te atraparon!";
  return ultimo?.fase === "cuenta" ? "Prepárate" : "Sostén para correr";
}
function mandarCarrera(a) {
  if (carrera && reloj) canal.enviar("corre", { pid: carrera.pid, a, s: horaTv(), inc: Math.round(reloj.incertidumbre) });
}
function soltarCarrera(e) {
  if (!carrera || e?.pointerId !== undefined && e.pointerId !== carrera.dedo) return;
  mandarCarrera("suelta"); carrera = null;
}
setInterval(() => { if (carrera) mandarCarrera("latido"); }, 250);
document.querySelectorAll(".pad-b").forEach(b => b.addEventListener("lostpointercapture", soltarCarrera));
addEventListener("pointerup", soltarCarrera);
addEventListener("pointercancel", soltarCarrera);
addEventListener("blur", () => soltarCarrera());
addEventListener("pagehide", () => soltarCarrera());
document.addEventListener("visibilitychange", () => { if (document.hidden) soltarCarrera(); });
// Colores sobre el fondo claro del mando.
const DICE = { perfecto: ["¡Perfecto!", "#0a7d33"], bien: ["¡Bien!", "#0a7d33"], justo: ["Apenas", "#9a5200"], aguanta: ["¡Aguantaste!", "#0a7d33"], mal: ["Otro botón", "#c8102e"], pronto: ["A destiempo", "#c8102e"], nada: ["Se te fue", "#3d4372"], trampa: ["¡Era trampa!", "#c8102e"] };
function textoParacaidas() {
  if ((ultimo?.estrellados || []).includes(yo)) return "¡Te estrellaste!";
  if ((ultimo?.tocados || []).includes(yo) || disparoEnviado === pid && pid) return "Ya abriste";
  if (!ultimo?.activa) return "Espera la ronda";
  return "Abre lo más tarde";
}
function textoDisparo() {
  if ((ultimo?.adelantados || []).includes(yo)) return "¡Adelantado!";
  if ((ultimo?.tocados || []).includes(yo) || disparoEnviado === pid && pid) return "Ya disparaste";
  if (!ultimo?.activa) return "Espera la ronda";
  return "Espera el ¡YA!";
}
/** Sin reloj confiable no se juega (Codex O4): el botón dice «Sincronizando…» y no manda nada. */
const sincronizado = () => relojListo(reloj) && reloj.incertidumbre <= MAX_INCERTIDUMBRE;
/** Ya no cuenta lo que apriete: lo tumbaron, ya disparó o la ronda no ha empezado. */
function sinTurno() {
  const d = ultimo, en = l => Array.isArray(l) && l.includes(yo);
  if (!d || !pid) return true;
  if (d.juego === "alto") return d.fase !== "juego";
  if (d.juego === "martillazo") return !d.activa;
  if (d.juego === "bala") return Array.isArray(d.vivos) && !en(d.vivos);
  return !d.activa || disparoEnviado === pid || en(d.tocados) || en(d.adelantados) || en(d.estrellados);
}
function textoSimple() {
  if (!sincronizado()) return "Conectando con la pantalla…";
  const juego = ultimo?.juego;
  return juego === "alto" ? textoAlto() : juego === "paracaidas" ? textoParacaidas() : juego === "desenfunda" ? textoDisparo() : juego === "martillazo" ? "Aprieta el que salga" : sinTurno() ? "Te tumbaron" : "Salta la bala";
}
function pintarSimple() {
  if (enEspera || !SIMPLES[ultimo?.juego]) return;
  const vale = aviso && performance.now() < aviso.hasta;
  $("ptxt").textContent = vale ? aviso.texto : textoSimple(); $("ptxt").style.color = vale ? aviso.color : "";
  $("mando").classList.toggle("sin-turno", sinTurno() || !sincronizado());
}
setInterval(pintarSimple, 300);
/** Un toque en los juegos sin palanca: se manda al bajar el dedo, con su hora. */
function tocarSimple(b, e) {
  if (!b.classList.contains("sirve") || !sincronizado() || sinTurno()) return;
  if (ultimo.juego === "alto") { if (!carrera) { carrera = { pid, dedo: e.pointerId }; mandarCarrera("aprieta"); vibrar(12); } return; }
  const s = horaTv(), inc = Math.round(reloj.incertidumbre);
  if (ultimo.juego === "martillazo") canal.enviar("salto", { pid, s, inc, b: SIMBOLO[b.dataset.lugar] });
  else { if (ultimo.juego !== "bala") disparoEnviado = pid; canal.enviar("salto", { pid, s, inc }); }
  destello(b); vibrar(12); pintarSimple();
}

// ---------- Mando del cuarto: palanca y botones ----------
// Las palancas son fijas. El mando siempre va acostado: con el celular parado se dibuja girado y el dedo se lee girado.
let cubre = false, sosten = 0, hayDos = false, apunta = false, carga = false; // escudo, botón sostenido, segundo poder, rival fijado y si trae a alguien
let palanca = { x: 0, z: 0 }, dedo = null, mandoVisto = false, girado = false, enEspera = false;
/** El mando mientras no se juega: START y el botón ALV sirven; lo demás se apaga y no manda nada. */
function verEspera(titulo, nota) {
  if (!enEspera) {
    enEspera = true; if (mandoVisto) soltarTodo(); mandoVisto = false;
    ["unirse", "pmodo", "pescena", "pequipo", "pini"].forEach(id => $(id).classList.add("oculto"));
    $("mando").classList.add("en-espera"); $("mando").classList.remove("oculto", "rueda-abierta", "sin-turno"); $("ptxt").style.color = ""; $("zafate").classList.add("oculto"); $("pausa-rot").textContent = "Menú"; $("pausa-mando").classList.remove("ya"); acomodar();
  }
  $("ptxt").textContent = titulo; $("p-nombre").textContent = nota || "";
}
function dejarEspera() { if (!enEspera) return; enEspera = false; $("mando").classList.remove("en-espera"); $("mando").classList.add("oculto"); }
const miNombre = () => ultimo?.jugadores?.find(x => x.id === yo)?.nombre || "";
function verMando() {
  if (mandoVisto) return;
  dejarEspera(); mandoVisto = true;
  $("unirse").classList.add("oculto"); $("p-nombre").textContent = miNombre();
  $("mando").classList.remove("oculto");
  acomodar();
}
function acomodar() { girado = innerHeight > innerWidth; $("mando").classList.toggle("girado", girado); }
addEventListener("resize", acomodar);
addEventListener("orientationchange", () => setTimeout(acomodar, 200));
acomodar();
/** Hacia dónde va el dedo desde el centro de su palanca, entre -1 y 1; mueve la bolita de paso. */
function vector(e, zona, bolita, R) {
  const r = zona.getBoundingClientRect(), px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2;
  let dx = girado ? py : px, dy = girado ? -px : py;
  const l = Math.hypot(dx, dy);
  if (l > R) { dx *= R / l; dy *= R / l; }
  bolita.style.transform = `translate(${dx * .4}px,${dy * .4}px)`;
  return { x: +(dx / R).toFixed(2), z: +(dy / R).toFixed(2) }; // abajo en el mando = hacia la cámara (+z)
}
/** Al ocultar la página (otra app, pantalla apagada) se suelta todo (Codex O5). */
function soltarTodo() {
  dedo = null; palanca = { x: 0, z: 0 }; cubre = false; clearTimeout(sosten); $("bolita").style.transform = "";
  agarreDedo = null; direccionAgarre = { x: 0, z: 0 }; $("bolita-derecha").style.transform = "";
  if (mandoVisto) canal.enviar("mando", palanca);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) soltarTodo(); });
addEventListener("pagehide", soltarTodo);
addEventListener("blur", soltarTodo);
const zona = $("zona");
zona.addEventListener("pointerdown", e => {
  if (dedo !== null) return;
  e.preventDefault(); dedo = e.pointerId; try { zona.setPointerCapture(dedo); } catch { /* sin captura */ }
  mover(e);
});
zona.addEventListener("pointermove", e => { if (e.pointerId === dedo) mover(e); });
const soltar = e => {
  if (e.pointerId !== dedo) return;
  dedo = null; palanca = { x: 0, z: 0 }; haciaMenu = null; $("bolita").style.transform = ""; mandarPalanca(true);
};
zona.addEventListener("pointerup", soltar); zona.addEventListener("pointercancel", soltar);
zona.addEventListener("lostpointercapture", soltar);
addEventListener("pointerup", soltar); addEventListener("pointercancel", soltar);
let haciaMenu = null, repite = 0;
function mover(e) { palanca = vector(e, zona, $("bolita"), 60); if (eligiendo) menuConPalanca(); else mandarPalanca(); }
/** En las opciones de la pantalla la palanca avanza de una en una; sostenida, repite. */
function menuConPalanca() {
  const { x, z } = palanca, va = Math.hypot(x, z) < .5 ? null : Math.abs(x) > Math.abs(z) ? (x > 0 ? "der" : "izq") : z > 0 ? "aba" : "arr", t = performance.now();
  if (!va) { haciaMenu = null; return; }
  if (va === haciaMenu && t - repite < 450) return;
  haciaMenu = va; repite = t; mandarMenu(va);
}
let ultimoEnvio = 0, ultimaPalanca = "";
function mandarPalanca(ya) {
  if (enEspera || !CON_PALANCA.has(ultimo?.juego)) return;
  const t = performance.now(), firma = palanca.x + "," + palanca.z + cubre;
  if (!ya && (t - ultimoEnvio < 50 || firma === ultimaPalanca)) return;
  ultimoEnvio = t; ultimaPalanca = firma;
  canal.enviar("mando", cubre ? { ...palanca, c: 1 } : palanca);
}
// Reenvío cada 200 ms: la TV suelta la palanca si pasan 500 ms sin noticias.
setInterval(() => { if (mandoVisto && !document.hidden) { ultimaPalanca = ""; mandarPalanca(true); } }, 200);
let agarreDedo = null, direccionAgarre = { x: 0, z: 0 }, elige = null; // elige: con rival fijado la palanca derecha escoge a cuál; un toque lo agarra
const zonaDerecha = $("zona-derecha");
function vectorAgarre(e, enviar = false) {
  direccionAgarre = vector(e, zonaDerecha, $("bolita-derecha"), 48);
  if (elige) {
    const { x, z } = direccionAgarre, l = Math.hypot(x, z);
    if (l > 0.5 && (!elige.movio || Math.hypot(x / l - elige.x, z / l - elige.z) > 0.45)) { elige = { movio: true, x: x / l, z: z / l }; canal.enviar("boton", { b: "fijar", x, z }); vibrar(6); }
  } else if (enviar) canal.enviar("boton", { b: "agarrar", ...direccionAgarre });
}
zonaDerecha.addEventListener("pointerdown", e => {
  if (agarreDedo !== null) return;
  e.preventDefault(); agarreDedo = e.pointerId; elige = apunta && !carga ? { movio: false, x: 0, z: 0 } : null;
  try { zonaDerecha.setPointerCapture(agarreDedo); } catch { /* sin captura */ }
  vectorAgarre(e, true); vibrar(8);
});
zonaDerecha.addEventListener("pointermove", e => { if (e.pointerId === agarreDedo) vectorAgarre(e); });
const soltarAgarre = e => {
  if (e.pointerId !== agarreDedo) return;
  if (!elige) canal.enviar("boton", { b: "agarrar", ...direccionAgarre }); else if (!elige.movio) canal.enviar("boton", { b: "agarrar", x: 0, z: 0 });
  agarreDedo = null; elige = null; $("bolita-derecha").style.transform = "";
};
zonaDerecha.addEventListener("pointerup", soltarAgarre);
zonaDerecha.addEventListener("pointercancel", soltarAgarre);
zonaDerecha.addEventListener("lostpointercapture", soltarAgarre);

// ---------- Cada función, en el botón que eligió quien juega (Configuración → Mando) ----------
const TRAZO = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const CARA = { x: TRAZO('<path d="M5 5l14 14M19 5L5 19"/>'), o: TRAZO('<circle cx="12" cy="12" r="8"/>'), c: TRAZO('<rect x="4.5" y="4.5" width="15" height="15"/>'), t: TRAZO('<path d="M12 4l9 15.5H3z"/>'), l1: "<b>L1</b>", r1: "<b>R1</b>",
  sel: TRAZO('<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" d="M4 4h11v11H4zM9 19h11V8"/>'), start: TRAZO('<path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16"/>') };
const EN_MEDIO = new Set(["sel", "start"]), ARRIBA = new Set(["l1", "r1"]);
function colocar() {
  const a = ajustesMando();
  for (const lugar of BOTONES_MANDO) {
    const b = document.querySelector(`.pad-b[data-b="${a.juego[lugar]}"]`); if (!b) continue;
    BOTONES_MANDO.forEach(k => b.classList.remove("l-" + k)); b.classList.add("l-" + lugar);
    b.dataset.lugar = lugar; b.querySelector(".cara").innerHTML = CARA[lugar];
    (EN_MEDIO.has(lugar) ? $("centro") : ARRIBA.has(lugar) ? $("cuerpo") : $("lado-der")).append(b);
  }
  $(a.zurdo ? "lado-der" : "lado-izq").prepend(zona); $(a.zurdo ? "lado-izq" : "lado-der").prepend(zonaDerecha);
  $("logo-img").src = srcLogo(a.logo);
}
colocar(); alCambiarMando(() => { const modo = rotulado; colocar(); rotulado = ""; if (modo) rotular(modo); });
const destello = b => { b.classList.add("toca"); setTimeout(() => { if (!(cubre && b.dataset.b === "cubrir")) b.classList.remove("toca"); }, 110); };
const abiertaRueda = () => $("mando").classList.contains("rueda-abierta");
document.querySelectorAll(".pad-b, #zafate").forEach(b => b.addEventListener("pointerdown", e => {
  e.preventDefault();
  if (eligiendo) { const f = b.dataset.b === "pausa" ? "start" : enMenus(b); if (f === "start" || (f === "x" || f === "o") && b.classList.contains("sirve")) { destello(b); mandarMenu(f); } return; }
  if (!enEspera && SIMPLES[ultimo?.juego] && b.dataset.b !== "pausa") return tocarSimple(b, e);
  destello(b);
  if (!enEspera && b.id !== "zafate" && (abiertaRueda() || b.dataset.b === "movs")) return enRueda(b);
  if (b.dataset.b === "pausa") return empezarOPausar();
  if (enEspera) return;
  if (b.classList.contains("apagado")) return;
  vibrar(10);
  const cual = b.dataset.b;
  if (cual === "cubrir") { try { b.setPointerCapture(e.pointerId); } catch { /* sin captura */ } cubre = true; b.classList.add("toca"); return mandarPalanca(true); }
  if (cual === "poder" && hayDos) return alSostener(b, () => canal.enviar("boton", { b: "poder" }), () => canal.enviar("boton", { b: "poder2" }));
  canal.enviar("boton", { b: cual });
  if (cual === "fijar") alSostener(b, () => {}, () => canal.enviar("boton", { b: "nofijar" }));
}));
{ const b = document.querySelector('.pad-b[data-b="cubrir"]'), baja = () => { b.classList.remove("toca"); if (!cubre) return; cubre = false; mandarPalanca(true); };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(t => b.addEventListener(t, baja)); }
/** Tocar hace una cosa y sostener otra. */
function alSostener(b, toca, sostiene) {
  clearTimeout(sosten);
  const fin = () => { ["pointerup", "pointercancel"].forEach(t => removeEventListener(t, fin)); if (sosten) { clearTimeout(sosten); sosten = 0; toca(); } };
  sosten = setTimeout(() => { sosten = 0; vibrar(20); sostiene(); }, 350);
  ["pointerup", "pointercancel"].forEach(t => addEventListener(t, fin));
}
/** Con el círculo abierto los botones lo manejan, igual que en los menús. */
function enRueda(b) {
  const f = ajustesMando().menus[b.dataset.lugar]; vibrar(6);
  if (!abiertaRueda()) { rueda.apuntar(null); $("mando").classList.add("rueda-abierta"); }
  else if (b.dataset.b === "movs" || f === "o" || f === "sel" || f === "start") $("mando").classList.remove("rueda-abierta");
  else if (f === "x") rueda.hacer(); else if (f === "c") rueda.repetir();
  else if (f === "l1") rueda.pasar(-1); else if (f === "r1") rueda.pasar(1);
}
/** START: el anfitrión empieza (o vuelve a empezar) y en la partida pausa; los demás abren el menú. */
function empezarOPausar() {
  if (!$("pini").classList.contains("oculto")) { if (!$("pini").disabled) $("pini").click(); }
  else if (!$("m-pausa").classList.contains("oculto")) $("m-pausa").click(); else $("menu-b").click();
}
$("logo-alv").onclick = () => $("menu-b").click();
// Las flechas: gestos rápidos; con el círculo abierto, eligen el movimiento de ese lado.
const HACIA = { saludo: "arr", festejo: "izq", especial: "der", derrota: "aba" };
const LADO = { festejo: 0, saludo: 1, especial: 2, derrota: 3 };
document.querySelectorAll(".pad-cruz [data-gesto]").forEach(b => b.addEventListener("pointerdown", e => {
  e.preventDefault(); if (eligiendo) { destello(b); mandarMenu(HACIA[b.dataset.gesto]); return; }
  if (enEspera || SIMPLES[ultimo?.juego]) return; destello(b); vibrar(8);
  if (abiertaRueda()) rueda.apuntar(LADO[b.dataset.gesto]); else canal.enviar("gesto", { g: b.dataset.gesto });
}));

// ---------- Rueda de animaciones del mando (Elías, 27 nov) ----------
// Al centro y siempre visible. Mismos gajos, colores e íconos que la rueda del HUB: izquierda Saludar, arriba Ganar,
// derecha Especial, abajo Perder. Cada gajo manda «gesto» y la TV del cuarto pone la animación.
// 2ª página en adelante (Elías, 27 nov: sets de movimientos): bailes, burlas, combos... de su personaje, de 4 en 4. Tocar el
// centro cambia de página. La TV manda la lista (movs) y revisa que el personaje tenga el que se pide.
let misMovs = [];
const rueda = (function armarRueda() {
  const NS = "http://www.w3.org/2000/svg", ICONOS = "../../../arte/ui/gestos/";
  const R0 = 34, R1 = 96, HUECO = 3, ANG = [180, 270, 0, 90];
  const GESTOS = [
    { g: "saludo", txt: "Saludar", c1: "#9be04a", img: "gesto-saludar.webp" },
    { g: "festejo", txt: "Ganar", c1: "#ffd84a", img: "gesto-victoria.webp" },
    { g: "especial", txt: "Especial", c1: "#ff9a3a", img: "gesto-especial.webp" },
    { g: "derrota", txt: "Perder", c1: "#4f86e8", img: "gesto-derrota.webp" },
  ];
  const el = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };
  const p = (a, r) => { const t = (a * Math.PI) / 180; return `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`; };
  const gajo = (a0, a1) => `M ${p(a0, R1)} A ${R1} ${R1} 0 0 1 ${p(a1, R1)} L ${p(a1, R0)} A ${R0} ${R0} 0 0 0 ${p(a0, R0)} Z`;
  const svg = el("svg", { viewBox: "-100 -100 200 200" });
  const logo = el("image", { href: ICONOS + "centro-logo-alv.webp", x: -40, y: -29, width: 80, height: 59, class: "logo" });
  const nombre = el("text", { y: 6, class: "nombre" });
  const pagina = el("text", { y: 6, class: "nombre" });
  let quitar = 0, pag = 0, puesto = null, ultimo = null;
  const gajos = ANG.map((a, i) => {
    const t = (a * Math.PI) / 180, cx = 66 * Math.cos(t), cy = 66 * Math.sin(t);
    const g = el("g", { class: "gajo", role: "menuitem",
      style: `--c1:${GESTOS[i].c1};--dx:${(Math.cos(t) * 6).toFixed(1)}px;--dy:${(Math.sin(t) * 6).toFixed(1)}px` });
    const img = el("image", { x: cx - 29, y: cy - 29, width: 58, height: 58 });
    const txt = el("text", { x: cx, y: cy + 4, class: "mov" });
    g.append(el("path", { d: gajo(a - 45 + HUECO / 2, a + 45 - HUECO / 2), class: "forma" }), img, txt);
    const item = { g, img, txt, que: null };
    item.hacer = () => {
      if (!item.que) return;
      ultimo = item.que;
      if (item.que.g) canal.enviar("gesto", { g: item.que.g }); else canal.enviar("mov", { m: item.que.id });
      vibrar(10);
      svg.querySelectorAll(".gajo.on").forEach(o => o.classList.remove("on"));
      g.classList.add("on");
      nombre.textContent = item.que.txt || item.que.nombre; logo.style.display = "none"; pagina.style.display = "none";
      clearTimeout(quitar);
      quitar = setTimeout(() => { g.classList.remove("on"); nombre.textContent = ""; pintarCentro(); $("mando").classList.remove("rueda-abierta"); }, 700);
    };
    g.addEventListener("pointerdown", e => { e.preventDefault(); item.hacer(); });
    svg.append(g);
    return item;
  });
  const paginas = () => 1 + Math.ceil(misMovs.length / 4);
  function pintarCentro() { logo.style.display = pag ? "none" : ""; pagina.style.display = pag ? "" : "none"; pagina.textContent = `${pag + 1}/${paginas()}`; }
  function pintar() {
    if (pag >= paginas()) pag = 0;
    const lista = pag ? misMovs.slice((pag - 1) * 4, pag * 4) : GESTOS;
    gajos.forEach((it, i) => {
      const x = lista[i] || null;
      it.que = x;
      it.g.style.opacity = x ? "" : "0.35";
      it.g.setAttribute("aria-label", x ? x.txt || x.nombre : "");
      if (x && x.img) { it.img.setAttribute("href", ICONOS + x.img); it.img.style.display = ""; it.txt.textContent = ""; }
      else { it.img.style.display = "none"; it.txt.textContent = x ? String(x.nombre).slice(0, 14) : ""; }
    });
    pintarCentro();
  }
  const centro = el("circle", { r: R0 - 3, class: "centro" });
  centro.addEventListener("pointerdown", e => { e.preventDefault(); pasar(1); vibrar(6); });
  /** Las flechas marcan un gajo y la equis lo hace. */
  function apuntar(i) {
    clearTimeout(quitar); puesto = i !== null && gajos[i].que ? i : null;
    gajos.forEach((it, k) => it.g.classList.toggle("on", k === puesto));
    const q = puesto === null ? null : gajos[puesto].que; nombre.textContent = q ? String(q.txt || q.nombre).slice(0, 12) : "";
    if (q) { logo.style.display = "none"; pagina.style.display = "none"; } else pintarCentro();
  }
  function pasar(n) { if (paginas() < 2) return; pag = (pag + n + paginas()) % paginas(); pintar(); apuntar(null); }
  const hacer = () => { if (puesto !== null) gajos[puesto].hacer(); };
  function repetir() { if (!ultimo) return; if (ultimo.g) canal.enviar("gesto", { g: ultimo.g }); else canal.enviar("mov", { m: ultimo.id }); $("mando").classList.remove("rueda-abierta"); }
  svg.append(centro, logo, nombre, pagina);
  $("rueda").append(svg);
  pintar();
  return { pintar, apuntar, pasar, hacer, repetir };
})();

// ---------- ALVacío (cuarto): barra del anfitrión y estado de la partida ----------
let modoElegido = null, escenaElegida = null;
const MODOS = { solos: "Solos", equipos: "Equipos", parejas: "Parejas" }, BANDOS = [["Rojo", "#ff4d4d"], ["Azul", "#3d8bff"], ["Verde", "#3cc95a"], ["Amarillo", "#ffc400"], ["Morado", "#a15cff"], ["Rosa", "#ff6fb5"], ["Turquesa", "#1fc7c1"]];
const ESCENAS = { mezcla: "Mezcla", azotea: "Azotea", ring: "Ring", rascacielos: "Rascacielos", avion: "Avión", alberca: "Alberca", feria: "Feria", volcan: "Volcán", barco: "Barco", tren: "Tren" };
const sigue = (o, v) => { const k = Object.keys(o); return k[(k.indexOf(v) + 1) % k.length]; };
/** START dice y hace lo que toca en este momento: empezar, revancha, volver al tablero, pausar o abrir el menú. */
function botonInicio(d, anfitrion, fin, cargando) {
  const enJuego = d.fase === "juego" || d.fase === "cuenta", vuelve = fin && !!TABLERO, inicia = vuelve || anfitrion && !enJuego;
  $("pini").classList.toggle("oculto", !inicia);
  $("pini").dataset.va = vuelve ? "tablero" : fin ? "otra" : "empezar";
  $("pini").disabled = inicia && cargando;
  $("pini").textContent = vuelve ? $("volver-tablero").textContent : fin ? copaBoton(d) || "Revancha" : "¡Empezar!";
  $("pausa-rot").textContent = !inicia ? (anfitrion && enJuego ? "Pausa" : "Menú") : cargando ? "Cargando…" : $("pini").textContent;
  $("pausa-mando").classList.toggle("ya", inicia && !cargando); $("pausa-mando").setAttribute("aria-label", $("pausa-rot").textContent);
}
function barraPartida(d, anfitrion) {
  const modo = modoElegido || (MODOS[d.modalidad] ? d.modalidad : "solos");
  const enJuego = d.fase === "juego", fin = d.fase === "fin";
  const piso = d.juego === "piso";
  $("pmodo").classList.toggle("oculto", !anfitrion || enJuego || fin || piso || !!d.copa);
  $("pmodo").textContent = MODOS[modo];
  // Escenario (anfitrión) y con qué equipo va cada quien, antes de empezar.
  const esc = escenaElegida || (ESCENAS[d.escenario] ? d.escenario : "mezcla");
  $("pescena").classList.toggle("oculto", !anfitrion || enJuego || fin || piso || !!d.copa); $("pescena").textContent = ESCENAS[esc];
  const n = modo === "parejas" ? (d.modalidad === modo && d.bandos) || 4 : 2, mio = d.pedidos && Number.isInteger(d.pedidos[yo]) ? d.pedidos[yo] : null;
  $("pequipo").classList.toggle("oculto", enJuego || fin || piso || !!d.copa || (anfitrion ? modo : d.modalidad) === "solos");
  $("pequipo").textContent = mio === null ? "Mi equipo: el que sea" : `Equipo ${BANDOS[mio][0]}`; $("pequipo").style.background = mio === null ? "" : BANDOS[mio][1];
  $("pequipo").onclick = () => { canal.enviar("equipo", { e: mio === null ? 0 : (mio + 1) % n }); vibrar(10); };
  botonInicio(d, anfitrion, fin, piso && !fin && !d.puedeEmpezar);
  let t = "";
  if (piso && enJuego) {
    const vivo = Array.isArray(d.vivos) && d.vivos.includes(yo);
    t = `Ronda ${Math.max(1, Number(d.ronda) || 1)} · ${!vivo ? "caíste, mira la TV" : typeof d.color === "string" ? `¡${d.color.slice(0, 12)}!` : "espera el color"}`;
  } else if (enJuego && typeof d.ronda === "number") {
    const vivo = Array.isArray(d.vivos) && d.vivos.includes(yo), pts = (d.puntos && d.puntos[yo]) || 0;
    const eq = d.equipo && d.equipo[yo] !== undefined ? (`${(BANDOS[d.equipo[yo]] || BANDOS[0])[0]} · `) : "";
    t = `${eq}Ronda ${d.ronda}/${d.rondas} · ${vivo ? "¡en pie!" : "fuera"} · ${pts} pts`;
  } else if (fin && Array.isArray(d.ranking)) {
    const l = d.ranking.find(x => x.id === yo);
    t = textoCopa(d, true) || (l ? (l.lugar === 1 ? "¡Ganaste!" : `Quedaste en ${l.lugar}° lugar`) : "Fin");
  }
  $("ptxt").textContent = t || (fin || enJuego ? "" : "Mira la pantalla");
}
$("pmodo").onclick = () => { modoElegido = sigue(MODOS, modoElegido || Object.keys(MODOS).find(k => MODOS[k] === $("pmodo").textContent)); $("pmodo").textContent = MODOS[modoElegido]; };
$("pescena").onclick = () => { escenaElegida = sigue(ESCENAS, escenaElegida || Object.keys(ESCENAS).find(k => ESCENAS[k] === $("pescena").textContent)); $("pescena").textContent = ESCENAS[escenaElegida]; };
$("pini").onclick = () => {
  if ($("pini").dataset.va === "tablero") $("volver-tablero").click();
  else if ($("pini").dataset.va === "otra") canal.enviar("otra");
  else if (!CON_PALANCA.has(ultimo?.juego)) canal.enviar("empezar");
  else canal.enviar("empezar", { modalidad: ultimo?.copa ? "solos" : Object.keys(MODOS).find(k => MODOS[k] === $("pmodo").textContent) || "solos", ...(ultimo?.juego === "cuarto" && !ultimo.copa ? { escenario: Object.keys(ESCENAS).find(k => ESCENAS[k] === $("pescena").textContent) || "mezcla" } : {}) });
  vibrar(15);
};

// ---------- Sala de Físico ----------
// Todos: gestos para animar a su personaje y el aviso para aceptar (o no) un castigo o reto de contacto.
// El anfitrión (lo dice la TV): la palabra secreta, nueva palabra, revelar, si la TV la muestra, escenario y, por jugador,
// puntos a mano, «la dijo», castigo y reto. Todo se manda como «fx» y la TV revisa que venga del anfitrión.
const fx = (a, extra) => canal.enviar("fx", Object.assign({ a }, extra || {}));
let fisicoVisto = false, ultimoFisico = null;
function verFisico(d, j) {
  ultimoFisico = d;
  if (!fisicoVisto) {
    fisicoVisto = true;
    ["unirse", "mando"].forEach(id => $(id).classList.add("oculto"));
    $("fisico").classList.remove("oculto");
    $("titulo").textContent = "Físico";
    document.querySelectorAll("[data-g]").forEach(b => b.addEventListener("pointerdown", e => { e.preventDefault(); canal.enviar("gesto", { g: b.dataset.g }); vibrar(10); }));
    $("b-ronda").onclick = () => fx("ronda", $("cat").value ? { c: $("cat").value } : {});
    $("b-revelar").onclick = () => fx(ultimoFisico && ultimoFisico.ronda && ultimoFisico.ronda.revelada ? "ocultar" : "revelar");
    $("esc").onchange = () => fx("escenario", { c: $("esc").value });
    $("consent-si").onclick = () => { canal.enviar("acepta", { si: true }); $("consent").classList.add("oculto"); };
    $("consent-no").onclick = () => { canal.enviar("acepta", { si: false }); $("consent").classList.add("oculto"); };
  }
  $("titulo").textContent = d.ronda ? "Palabra prohibida" : "Físico";
  $("estado").textContent = "";
  $("mis-pts").textContent = `${(d.puntos && d.puntos[yo]) || 0} pts`;
  const mio = (d.pendientes || []).find(p => p.id === yo);
  $("consent").classList.toggle("oculto", !mio);
  if (mio) $("consent-txt").textContent = mio.texto;
  const soy = d.anfitrionId === yo;
  $("anf").classList.toggle("oculto", !soy);
  if (!soy) return;
  if (!d.ronda) $("secreta").textContent = "Toca «Nueva palabra»";
  llenar($("cat"), [["", "Categoría al azar"], ...(d.categorias || []).map(c => [c.id, c.nombre])]);
  llenar($("esc"), (d.escenarios || []).map(x => [x, "Escenario: " + x]), d.escenario);
  // Un solo control (Codex O3): «Mostrar en la TV» / «Tapar»; después de «La dijo» queda a la vista hasta la siguiente.
  const b = $("b-revelar");
  b.textContent = d.ronda && d.ronda.revelada ? "Tapar en la TV" : "Mostrar en la TV";
  b.disabled = !d.ronda || !!d.ronda.perdio;
  // El anfitrión arbitra y no compite (F2): no aparece en la lista de puntos.
  const lista = $("lista"), filas = (d.jugadores || []).filter(x => !x.desconectado && x.id !== yo);
  if (lista.dataset.firma !== filas.map(x => x.id).join()) {
    lista.dataset.firma = filas.map(x => x.id).join();
    lista.innerHTML = "";
    filas.forEach(x => {
      const f = document.createElement("div"); f.className = "jug"; f.dataset.id = x.id;
      f.innerHTML = `<b></b><button data-n="1">+1</button><button data-n="2">+2</button><button data-n="-1">−1</button>
        <div class="sel"><button data-a="perdio">La dijo</button><select data-a="castigo"></select><select data-a="reto"></select></div>`;
      f.querySelector("b").style.color = x.color;
      f.querySelectorAll("[data-n]").forEach(b => b.onclick = () => fx("puntos", { id: x.id, n2: Number(b.dataset.n) }));
      f.querySelector('[data-a="perdio"]').onclick = () => fx("perdio", { id: x.id });
      for (const t of ["castigo", "reto"]) {
        const s = f.querySelector(`[data-a="${t}"]`);
        llenar(s, [["", t === "castigo" ? "Castigo…" : "Reto…"], ...(d[t === "castigo" ? "castigos" : "retos"] || []).map(c => [c.id, c.texto + (c.contacto ? " (pide su sí)" : "")])]);
        s.onchange = () => { if (s.value) fx(t, { id: x.id, c: s.value }); s.value = ""; };
      }
      lista.appendChild(f);
    });
  }
  filas.forEach(x => { const f = lista.querySelector(`[data-id="${x.id}"] b`); if (f) f.textContent = `${x.nombre} · ${(d.puntos && d.puntos[x.id]) || 0}`; });
}
function llenar(sel, opciones, valor) {
  const firma = JSON.stringify(opciones);
  if (sel.dataset.firma !== firma) {
    sel.dataset.firma = firma; sel.innerHTML = "";
    opciones.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); });
  }
  if (valor !== undefined && document.activeElement !== sel) sel.value = valor;
}

function diag(t) {
  $("diag").textContent = (reloj ? `reloj ±${Math.round(reloj.incertidumbre)} ms (viaje ${Math.round(reloj.rtt)} ms, ${reloj.muestras} muestras)${DESFASE ? ` · desfase simulado ${DESFASE} ms` : ""}\n` : "midiendo reloj…\n") + (t || "");
}
setInterval(() => diag(), 2000);
window.__control = { oir: f => oyentes.push(f), get yo() { return yo; }, get reloj() { return reloj; }, get ultimo() { return ultimo; } };

// ---------- Menú ☰: salir a ALV desde cualquier pantalla; el anfitrión pausa y reanuda (Elías, 27 nov) ----------
function menuPartida(d, anfitrion) {
  soyAnfitrion = anfitrion;
  pausable = d.fase === "cuenta" || d.fase === "juego";
  $("m-pausa").classList.toggle("oculto", !(anfitrion && pausable && !d.pausa));
  if (d.pausa && pausable) $("menu").classList.add("oculto");
}
function salirAAlv() {
  if (saliendo) return; saliendo = true; borrarVuelta();
  canal.enviar("adios", { va: true });
  const raiz = new URL("../../../", location.href);
  // Venía de manejar una pantalla: regresa a su sala, no al inicio (Elías, 26 dic).
  let deSala = null; try { deSala = JSON.parse(sessionStorage.getItem("alv-mando-de") || "null"); } catch { deSala = null; }
  const a = deSala && /^[A-Z0-9]{6}$/i.test(deSala.codigo) ? `#/sala/${deSala.codigo}` : null;
  if (salirDelMarco(a)) return;
  if (a) { location.replace(new URL(a, raiz).href); return; }
  let mismo = false;
  try { mismo = !!document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1; } catch { mismo = false; }
  if (mismo) history.go(guardia ? -2 : -1); else location.assign(new URL("#/inicio", raiz).href);
}
$("menu-b").onclick = () => {
  $("m-salir").textContent = soyAnfitrion ? "Terminar y volver a ALV" : pausable ? "Salir a ALV (dejas la partida)" : "Salir a ALV";
  $("menu").classList.remove("oculto");
};
$("m-cerrar").onclick = () => $("menu").classList.add("oculto");
/** El anfitrión cierra el juego para todos; si la pantalla ya no contesta, sale solo él. */
const salirDelJuego = () => { if (!soyAnfitrion) return salirAAlv(); canal.enviar("cerrar", {}); $("menu").classList.add("oculto"); setTimeout(salirAAlv, 1500); };
$("m-salir").onclick = salirDelJuego;
$("volver-tablero").onclick = () => { saliendo = true; borrarVuelta(); canal.enviar("adios", { va: true }); const a = `#/sala/${TABLERO.codigo}`; if (!salirDelMarco(a)) location.assign(new URL(a, new URL("../../../", location.href)).href); };
$("m-pausa").onclick = () => { if (soyAnfitrion) canal.enviar("pausa", { si: true }); $("menu").classList.add("oculto"); };

// Pantalla completa: al girar el celular ya no estorban las barras del navegador.
recordarCompleta(); $("completa").classList.toggle("oculto", !completaPosible());
$("m-completa").classList.toggle("oculto", !completaPosible()); $("m-completa").onclick = () => { $("menu").classList.add("oculto"); $("completa").click(); };
$("completa").onclick = () => (completaActiva() ? quitarCompleta() : void ponerCompleta());
