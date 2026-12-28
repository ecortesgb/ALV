// Jugar solo contra rivales del juego (Elías, 24 dic 2026). Lo que la TV hace distinto con ?solo=facil|normal|dificil:
// no hay sala ni código, empieza sola cuando cargan los personajes, los botones van en la pantalla y al final sale la
// tarjeta con tu lugar, la XP que dio el servidor y «Revancha». Las reglas y el juicio son los mismos de siempre.
import { fichaBoton } from "./simbolos.js";
import { cliente } from "/src/servicios/cliente.ts";
import { reportarSolo, textoXpSolo } from "/src/personajes/minijuegos/xpSolo.ts";
import { renglon, renglonRegla } from "./narrador.js";
import { botonesDe, fichaDe, reglasDe, tiempoDeLeer } from "./como.js";
import { deTu, momentosDelFin } from "/src/content/narrador.ts";
import "./solo.css";

export const YO = "pc-tactil";
const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; };
const EQUIS = fichaBoton("x"), CIRCULO = fichaBoton("o");
const TITULO = ["¡Ganaste!", "¡Segundo lugar!", "Tercer lugar", "Cuarto lugar"];

/** @param {{ juego: string, nivel: string, jugadores: Map<string, any>, alSalir: () => void }} o */
export function crearSolo(o) {
  document.body.classList.add("solo", "solo-" + o.juego);
  const letra = el("link"); letra.rel = "stylesheet";
  letra.href = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@1,800&family=Barlow:wght@600;700&display=swap";
  document.head.append(letra);

  const velo = el("div", "so-velo"), caras = el("div", "so-caras"), nota = el("p", "", "");
  velo.setAttribute("role", "status");
  const salirVelo = el("button", "so-b", "Salir"); salirVelo.type = "button"; salirVelo.onclick = o.alSalir;
  const ficha = fichaDe(o.juego), lectura = tiempoDeLeer(o.juego);
  velo.append(el("b", "", ficha?.nombre || "Llegan tus rivales"), botonesDe(o.juego), reglasDe(o.juego), caras, nota, el("p", "so-gira", "Gira el celular para ver el juego más grande."), salirVelo);
  // La portada del juego, como en la carga de los demás.
  if (ficha) { const f = el("img", "so-portada"); f.alt = ficha.nombre; f.src = new URL("../../../arte/" + ficha.portada, location.href).href; f.onerror = () => f.remove(); velo.prepend(f); }
  document.body.append(velo);
  renglonRegla(o.juego); // solo su voz: las reglas ya están escritas
  // Mientras explica o se lee se puede empezar sin esperar.
  const yaSe = el("button", "so-b si"); yaSe.type = "button"; yaSe.innerHTML = EQUIS + "Empezar"; yaSe.hidden = true; yaSe.onclick = lectura.saltar; const acciones = el("div", "so-acciones"); acciones.append(yaSe, salirVelo); velo.append(acciones);

  let fin = null, desde = 0, plazo = null;
  const volver = () => {
    if (!fin) return;
    fin.remove(); fin = null; document.body.classList.remove("acabo");
    const b = document.getElementById("empezar"); // el mismo de la TV
    if (b) { b.disabled = false; b.click(); }
  };
  function tarjeta(ranking) {
    const yo = ranking.find(l => l.id === YO); if (!yo) return;
    fin = el("section", "so-fin"); fin.setAttribute("aria-label", "Resultado"); desde = performance.now();
    document.body.classList.add("acabo");
    // El podio ya dice quién quedó dónde (Elías, 27 dic: la tabla tapaba a los personajes); la lista solo sale si a alguien no le cargó su figura.
    const lista = el("ol"); lista.hidden = ranking.every(l => o.jugadores.get(l.id)?.figura);
    [...ranking].sort((a, b) => a.lugar - b.lugar).forEach(l => {
      const j = o.jugadores.get(l.id); if (!j) return;
      const li = el("li", l.id === YO ? "yo" : ""); li.style.setProperty("--c", j.color.base);
      li.append(el("i", "", `${l.lugar}.º`), el("span", "", j.nombre)); lista.append(li);
    });
    const empate = !document.body.classList.contains("por-bandos") && ranking.filter(l => l.lugar === yo.lugar).length > 1;
    const xp = el("p", "so-xp", "Guardando tu XP…"); xp.setAttribute("role", "status");
    const fila = el("div", "so-fila"), otra = el("button", "so-b si"), sale = el("button", "so-b");
    otra.type = sale.type = "button"; otra.innerHTML = EQUIS + "Revancha"; sale.innerHTML = CIRCULO + "Salir";
    otra.onclick = volver; sale.onclick = o.alSalir;
    fila.append(otra, sale);
    fin.append(el("h2", "", empate && yo.lugar === 1 ? "¡Empate!" : TITULO[yo.lugar - 1] || `Lugar ${yo.lugar}`), lista, xp, fila);
    const [m] = innerWidth <= 700 || innerHeight <= 480 ? momentosDelFin(ranking) : []; // en celular su frase va aquí
    const dice = m && renglon(m.id === YO ? deTu(m.momento) : m.momento, { nombre: m.id ? o.jugadores.get(m.id)?.nombre : undefined }); if (dice) xp.before(dice);
    document.body.append(fin);
    reportarSolo(cliente, { juegoTv: o.juego, nivel: o.nivel, lugar: yo.lugar, rivales: ranking.length - 1 })
      .then(r => { xp.textContent = textoXpSolo(r); xp.classList.toggle("gano", r.tipo === "ganada"); });
  }

  return {
    /** Quién va llegando, mientras cargan. */
    carga(problema) {
      caras.replaceChildren(...[...o.jugadores.values()].filter(j => j.id !== YO).map(j => el("span", j.estado === "listo" ? "listo" : "", j.nombre)));
      const todos = [...o.jugadores.values()], cargados = todos.length > 1 && todos.every(j => j.estado === "listo");
      yaSe.hidden = !cargados || !lectura.leyendo() || !!problema;
      nota.textContent = problema || (cargados ? "¡Todos listos!" : o.jugadores.size ? "Preparando la partida…" : "Buscando personajes…");
    },
    leyendo: lectura.leyendo,
    fase(f, ranking) {
      if (f !== "lobby") velo.classList.add("ido");
      clearTimeout(plazo);
      // Primero se ve el festejo; luego la tarjeta.
      if (f === "fin") plazo = setTimeout(() => { const r = ranking(); if (Array.isArray(r) && !fin) tarjeta(r); }, 1500);
    },
    /** Botón del control o del teclado: con la tarjeta puesta, ✕ repite y ○ sale. Devuelve si lo usó. */
    boton(b) {
      if (!fin && !velo.classList.contains("ido") && lectura.leyendo() && (b === "a" || b === "start")) { if (!yaSe.hidden) lectura.saltar(); return true; }
      if (!fin) return false;
      if (performance.now() - desde > 500) { if (b === "a" || b === "start") volver(); else if (b === "b") o.alSalir(); }
      return true;
    },
    /** Ya se usó el teclado o un control: los botones de la pantalla sobran. */
    conTeclas() { document.body.classList.add("con-teclas"); },
  };
}
