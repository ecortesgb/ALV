// Lo que se ve en la pantalla mientras carga un minijuego que viene de ALV (Elías, 26 dic 2026: salía el panel de prueba con
// el código y no se entendía). La portada, quién ya llegó y quién sigue cargando; el código solo si alguien no aparece.
import { botonesDe, fichaDe, reglasDe, tiempoDeLeer } from "./como.js";
import { renglonRegla } from "./narrador.js";
import "./carga-tv.css";

const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; };
/** Lo que se espera a un celular antes de enseñar el código para entrar. */
const PACIENCIA_MS = 15000;

/** @param {{ juego: string, jugadores: Map<string, any>, esperados: number, qr: () => string, alSalir: () => void, alSeguir: () => void }} o */
export function crearCarga(o) {
  const m = fichaDe(o.juego), lectura = tiempoDeLeer(o.juego);
  const velo = el("section", "carga-tv pared"), txt = el("div", "ca-txt"), nota = el("p", "ca-nota"), gente = el("div", "ca-gente"), qr = el("div", "ca-qr oculto"), fila = el("div", "ca-fila oculto");
  nota.setAttribute("role", "status");
  if (m) { const f = el("img", "ca-portada"); f.src = new URL("../../../arte/" + m.portada, location.href).href; f.alt = ""; f.onerror = () => f.remove(); velo.append(f); }
  const yaSe = el("button", "pl ya oculto", "Empezar"), sigue = el("button", "pl ya", "Empezar sin esperar"), sale = el("button", "pl", "Salir");
  yaSe.type = sigue.type = sale.type = "button"; yaSe.dataset.f = sigue.dataset.f = "x"; yaSe.onclick = lectura.saltar; sale.dataset.f = "o"; sigue.onclick = o.alSeguir; sale.onclick = o.alSalir; fila.append(yaSe, sigue, sale);
  txt.append(el("h1", "", m?.nombre || "Cargando"), botonesDe(o.juego), reglasDe(o.juego), nota, gente, fila); renglonRegla(o.juego); // solo su voz: las reglas ya están escritas
  velo.append(txt, qr); document.body.append(velo);
  document.body.classList.add("cargando-tv");
  let desde = Date.now(), firma = "", puesto = true;
  return {
    leyendo: lectura.leyendo,
    /** @param {boolean} ver @param {string} problema */
    pintar(ver, problema) {
      if (ver !== puesto) { puesto = ver; desde = Date.now(); velo.classList.toggle("ido", !ver); document.body.classList.toggle("cargando-tv", ver); }
      if (!ver) return;
      const todos = [...o.jugadores.values()], personas = todos.filter(j => !j.bot), faltan = Math.max(0, o.esperados - personas.length), tarde = faltan > 0 && Date.now() - desde > PACIENCIA_MS;
      const texto = problema || (faltan ? (tarde ? `Falta${faltan > 1 ? "n" : ""} ${faltan} celular${faltan > 1 ? "es" : ""}. Escanea el código para entrar.` : "Conectando los celulares…") : todos.every(j => j.estado === "listo") ? "¡Todos listos!" : "Cargando los personajes…");
      if (nota.textContent !== texto) nota.textContent = texto;
      const f = todos.map(j => j.id + j.estado + j.nombre).join() + faltan;
      if (f !== firma) {
        firma = f;
        gente.replaceChildren(...todos.map(j => { const s = el("span", j.estado === "listo" ? "listo" : "", j.nombre); s.style.setProperty("--c", j.color.base); return s; }), ...Array.from({ length: faltan }, () => el("span", "falta", "Conectando…")));
      }
      const cod = tarde ? o.qr() : ""; qr.classList.toggle("oculto", !cod); if (cod && !qr.firstChild) qr.innerHTML = cod; // SVG generado aquí, sin texto de jugadores
      // Ya llegaron todos y Don ALVur sigue explicando: quien ya lo sabe se lo salta con el mando.
      const explica = !tarde && !problema && !faltan && todos.every(j => j.estado === "listo") && lectura.leyendo();
      fila.classList.toggle("oculto", !tarde && !problema && !explica); yaSe.classList.toggle("oculto", !explica); sale.classList.toggle("oculto", explica); sigue.classList.toggle("oculto", explica || todos.length < 2);
    },
  };
}
