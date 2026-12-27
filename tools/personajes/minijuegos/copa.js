// Copa ALV en la TV (Elías, 24 dic 2026): ?copa=bala,piso,…&paso=0. Antes de cada juego sale una tarjeta con cómo se
// juega; al terminar, la tabla con torres de ladrillos, y de ahí se abre el siguiente en la misma sala. Los celulares no
// cambian de página: siguen a la TV. Los puntos viven en este navegador (sessionStorage) y las reglas en src/content/copa.ts.
import { anotarCopa, copaNueva, elegirCopa, leerCopa, listoParaEmpezar, LEER_MS, tablaCopa } from "/src/content/copa.ts";
import { copaValida, miniDe } from "/src/content/party.ts";
import { colorJugador } from "/src/app/colorJugador.ts";
import { cliente } from "/src/servicios/cliente.ts";
import { reportarSolo, textoXpSolo } from "/src/personajes/minijuegos/xpSolo.ts";
import { YO } from "./solo.js";
import { callarVoz, explicando, explicar, renglon } from "./narrador.js";
import "./solo.css";
import "./copa.css";

const q = new URLSearchParams(location.search);
/** Los juegos y en cuál vamos, o null si no es una Copa. */
export const COPA = (() => {
  const juegos = (q.get("copa") || "").split(","), paso = Number(q.get("paso"));
  if (!copaValida(juegos, juegos[0]) || !Number.isInteger(paso) || paso < 0 || paso >= juegos.length || q.get("tablero")) return null;
  return location.pathname.endsWith("/" + miniDe(juegos[paso]).tv) ? { juegos, paso } : null;
})();
/** En grupo la Copa sigue sola: lo que se ve la tabla antes de abrir el siguiente juego. */
const SIGUE_S = 15;

const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; };
const trazo = d => `<svg viewBox="0 0 24 24" fill="none" stroke-width="4" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const EQUIS = trazo('<path stroke="#1f63e0" d="M5 5l14 14M19 5L5 19"/>'), CIRCULO = trazo('<circle stroke="#d8262f" cx="12" cy="12" r="8"/>');
const arte = r => new URL("../../../arte/" + r, location.href).href;

/**
 * @param {{ sala: string, jugadores: Map<string, any>, nivel: string | null, alSalir: () => void, foto: (personaje: string) => string, alCambiar: () => void }} o
 *   nivel: jugando solo, el de los rivales.
 */
export function crearCopa(o) {
  const { juegos, paso } = COPA, clave = "alv-copa-" + o.sala, m = miniDe(juegos[paso]), ultimo = paso === juegos.length - 1;
  let c = copaNueva(juegos);
  if (paso > 0) { // al recargar la página, este juego se vuelve a jugar
    let guardado = null; try { guardado = leerCopa(sessionStorage.getItem(clave), juegos); } catch { /* sin almacenamiento */ }
    c = guardado || c; const puntos = c.puntos.slice(0, paso); while (puntos.length < paso) puntos.push({});
    c = { juegos: c.juegos, puntos, gente: c.gente };
  }
  document.body.classList.add("copa");
  if (!document.querySelector('link[href*="Barlow:wght"]')) {
    const l = el("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,800&family=Barlow:wght@600;700&display=swap"; document.head.append(l);
  }
  const botonDe = (clase, texto, glifo, fn) => { const b = el("button", "so-b" + clase); b.type = "button"; if (glifo && o.nivel) b.innerHTML = glifo; b.append(el("span", "", texto)); b.onclick = fn; return b; };
  const marcas = () => { const d = el("div", "co-marcas"); d.setAttribute("aria-hidden", "true"); juegos.forEach((id, i) => { const x = el("i", i < c.puntos.length ? "ya" : i === paso ? "va" : ""); x.style.setProperty("--c", miniDe(id).color); d.append(x); }); return d; };

  // ---------- Antes del juego ----------
  let desde = performance.now(), saltar = false, siguiendo = false;
  const carta = el("section", "co-carta"); carta.setAttribute("role", "dialog"); carta.setAttribute("aria-modal", "true"); carta.setAttribute("aria-label", `Copa ALV, juego ${paso + 1} de ${juegos.length}: ${m.nombre}`);
  carta.style.setProperty("--c", m.color);
  const foto = el("img", "co-portada"), txt = el("div", "co-txt"), lista = el("ol"), quienes = el("div", "so-caras"), nota = el("p", "co-nota", "");
  foto.src = arte(m.portada); foto.alt = ""; nota.setAttribute("role", "status");
  const cab = el("p", "co-paso", `Copa ALV · Juego ${paso + 1} de ${juegos.length}`);
  m.tutorial.forEach(t => lista.append(el("li", "", t)));
  const fila = el("div", "so-fila"), listo = botonDe(" si", "¡Listo!", EQUIS, () => { saltar = true; pintarListo(); });
  fila.append(listo, botonDe("", "Salir", null, o.alSalir));
  txt.append(cab, marcas(), el("h1", "", m.nombre)); if (ultimo) txt.append(el("p", "co-doble", "¡El último vale doble!"));
  txt.append(lista, quienes, nota, fila); carta.append(foto, txt); document.body.append(carta);
  const pintarListo = () => { if (saltar) callarVoz(); listo.disabled = saltar; listo.lastChild.textContent = saltar ? "Esperando…" : "¡Listo!"; };

  // Don ALVur explica la Copa al empezar y cada juego la primera vez; la partida lo espera, salvo que digan «¡Listo!».
  const clavesVoz = [...(paso === 0 ? ["copa"] : []), m.id === "plataforma" ? "cuarto" : m.id];
  const siguienteVoz = () => { while (clavesVoz.length && !saltar && !carta.classList.contains("ido")) { if (explicando()) return; if (explicar(clavesVoz.shift())) return; } clearInterval(relojVoz); };
  const relojVoz = setInterval(siguienteVoz, 400); siguienteVoz();

  // ---------- Después del juego ----------
  let tabla = null, abierta = 0, reloj = null, plazo = null;
  const guardar = () => { try { sessionStorage.setItem(clave, JSON.stringify(c)); } catch { /* sin almacenamiento */ } };
  function anotar(ranking) {
    c = anotarCopa(c, paso, [...o.jugadores.values()].map(j => ({ id: j.id, nombre: j.nombre, personaje: j.personaje || "", n: j.n, bot: !!j.bot })), ranking);
    guardar();
  }
  function siguiente() {
    if (siguiendo) return; siguiendo = true; clearInterval(reloj);
    const lista = ultimo ? elegirCopa(juegos.length) : juegos, va = ultimo ? 0 : paso + 1, u = new URL(miniDe(lista[va]).tv, location.href), p = new URLSearchParams(location.search);
    p.set("sala", o.sala); p.set("copa", lista.join(",")); p.set("paso", String(va)); p.set("modalidad", "solos");
    if (!o.nivel) p.set("jugadores", String(Math.max(1, [...o.jugadores.values()].filter(j => !j.bot && !j.desconectado).length)));
    u.search = p.toString(); location.replace(u.href); // sin dejar rastro: «Salir» regresa a ALV
  }
  function mostrar(ranking) {
    if (tabla) return;
    anotar(ranking);
    const filas = tablaCopa(c), tope = Math.max(1, filas[0]?.total || 1), parado = innerHeight > innerWidth;
    tabla = el("section", "co-tabla" + (ultimo ? " final" : "")); abierta = performance.now();
    tabla.setAttribute("role", "dialog"); tabla.setAttribute("aria-modal", "true"); tabla.setAttribute("aria-label", "Tabla de la Copa");
    document.body.classList.add("acabo");
    const primeros = filas.filter(f => f.lugar === 1), torres = el("div", "co-torres" + (parado && filas.length > 4 ? " filas" : ""));
    const titulo = !ultimo ? "Así va la Copa" : primeros.length > 1 ? "¡Copa empatada!" : o.nivel && primeros[0]?.id === YO ? "¡Ganaste la Copa!" : `¡${primeros[0]?.nombre} gana la Copa!`;
    // La tabla de las torres va del primero al último; en el final, el campeón al centro.
    const orden = ultimo && !torres.classList.contains("filas") ? filas.reduce((l, f, i) => (i % 2 ? [...l, f] : [f, ...l]), []) : filas;
    orden.forEach((f, i) => {
      const color = colorJugador(f.n), col = el("div", "co-col" + (f.lugar === 1 ? " uno" : "") + (f.id === YO && o.nivel ? " yo" : ""));
      col.style.setProperty("--c", color.base); col.style.setProperty("--t", color.texto); col.style.setProperty("--i", String(i));
      col.style.setProperty("--h", ((f.total - f.gano) / tope).toFixed(3));
      const im = el("img"); im.alt = ""; im.onerror = () => { im.style.visibility = "hidden"; }; const src = o.foto(f.personaje); if (src) im.src = src; else im.style.visibility = "hidden";
      const torre = el("div", "co-torre"), tot = el("b", "", String(f.total - f.gano));
      torre.append(tot); col.append(im, torre, el("span", "co-nombre", f.nombre), el("em", f.gano ? "" : "cero", `+${f.gano}`), el("i", "co-lugar", `${f.lugar}.º`)); torres.append(col);
      setTimeout(() => { col.style.setProperty("--h", (f.total / tope).toFixed(3)); tot.textContent = String(f.total); }, 650 + i * 90);
    });
    const pie = el("div", "co-pie"), xp = el("p", "so-xp"); xp.setAttribute("role", "status");
    const f2 = el("div", "so-fila"), sig = botonDe(" si", ultimo ? "Otra Copa" : `Sigue: ${miniDe(juegos[paso + 1]).nombre}`, EQUIS, siguiente);
    const sale = botonDe("", "Salir", CIRCULO, o.alSalir); sale.dataset.f = "o"; f2.append(sig, sale);
    tabla.append(el("p", "co-paso", `Copa ALV · ${m.nombre} · ${paso + 1} de ${juegos.length}`), marcas(), el("h1", "", titulo), torres, pie); pie.append(xp, f2);
    if (ultimo) { const dice = renglon(primeros.length > 1 ? "empate" : o.nivel && primeros[0]?.id === YO ? "copa-tu" : "copa", { nombre: primeros[0]?.nombre }); if (dice) torres.before(dice); }
    document.body.append(tabla);
    if (o.nivel) {
      const yo = ranking.find(l => l.id === YO); xp.textContent = "Guardando tu XP…";
      if (yo) reportarSolo(cliente, { juegoTv: juegos[paso], nivel: o.nivel, lugar: yo.lugar, rivales: ranking.length - 1 })
        .then(r => { xp.textContent = textoXpSolo(r); xp.classList.toggle("gano", r.tipo === "ganada"); });
    } else {
      xp.remove();
      if (!ultimo) { let s = SIGUE_S; const cuenta = el("small", "co-cuenta", String(s)); sig.append(cuenta); reloj = setInterval(() => { cuenta.textContent = String(--s); if (s <= 0) siguiente(); }, 1000); }
    }
    o.alCambiar();
  }

  let rankingDe = () => null, enFin = false;
  return {
    /** El lugar de alguien en la fila (y su color) es el mismo toda la Copa. */
    lugarDe: id => c.gente[id]?.n, apartados: () => new Set(Object.values(c.gente).map(p => p.n)),
    /** Los mismos rivales del primer juego, o null si apenas empieza. */
    rivales: () => { const b = Object.values(c.gente).filter(p => p.bot).sort((x, y) => x.id.localeCompare(y.id)); return b.length ? b.map(p => p.personaje) : null; },
    /** Teclados y controles de esta computadora que ya jugaban: vuelven a entrar solos. */
    locales: () => Object.values(c.gente).filter(p => p.id.startsWith("pc-") && p.id !== YO),
    carga(problema, esperados) {
      quienes.replaceChildren(...[...o.jugadores.values()].map(j => el("span", j.estado === "listo" ? "listo" : "", j.nombre)));
      const faltan = esperados < 90 ? esperados - o.jugadores.size : 0;
      nota.textContent = problema || (!o.jugadores.size ? "Cargando personajes…" : faltan > 0 ? `Falta${faltan > 1 ? "n" : ""} ${faltan} por entrar${o.nivel ? "" : ` · Sala ${o.sala}`}` : [...o.jugadores.values()].some(j => j.estado === "cargando") ? "Cargando personajes…" : "Todos listos");
    },
    /** ¿Ya puede empezar? */
    puede(esperados) {
      if (!saltar && (explicando() || clavesVoz.length)) return false;
      const todos = [...o.jugadores.values()];
      return listoParaEmpezar({ ms: performance.now() - desde, esperados, listos: todos.filter(j => j.estado === "listo" && !j.desconectado).length, cargando: todos.filter(j => j.estado === "cargando").length, saltar });
    },
    fase(f, ranking) {
      carta.classList.toggle("ido", f !== "lobby"); clearTimeout(plazo); enFin = f === "fin"; rankingDe = ranking;
      // Primero se ve el festejo del juego; luego la tabla.
      if (enFin) plazo = setTimeout(() => { const r = ranking(); if (Array.isArray(r)) mostrar(r); }, o.nivel ? 2800 : 5000);
    },
    /** El anfitrión pidió seguir desde su celular (o Enter/Start en esta computadora). */
    seguir() {
      if (tabla) { if (performance.now() - abierta > 700) siguiente(); return; }
      const r = enFin && rankingDe(); if (Array.isArray(r)) { clearTimeout(plazo); mostrar(r); }
    },
    /** Teclado y controles. En grupo solo Start/Enter: con ✕ y ○ podría cortarle a todos quien sea. Devuelve si lo usó. */
    boton(b) {
      if (!carta.classList.contains("ido")) { if (b === "start" || (o.nivel && b === "a")) { if (performance.now() - desde > 500) { saltar = true; pintarListo(); } return true; } return false; }
      if (!enFin) return false;
      if (b === "start" || (o.nivel && b === "a")) this.seguir(); else if (o.nivel && b === "b" && tabla && performance.now() - abierta > 700) o.alSalir();
      return true;
    },
    /** Lo que ven los celulares. */
    info: () => ({ paso, total: juegos.length, nombre: m.nombre, doble: ultimo, abierta: !!tabla, puestos: tabla ? tablaCopa(c).map(f => ({ id: f.id, lugar: f.lugar, total: f.total, gano: f.gano })) : [] }),
    leerMs: LEER_MS,
  };
}
