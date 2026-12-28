// Cómo se juega: qué botón hace qué y las reglas, igual en la carga jugando solo, con más gente y en la cuenta 3, 2, 1
// (Elías, 27 dic 2026: la carga no decía nada del juego que sigue ni qué botón presionar).
import { MINIJUEGOS } from "/src/content/party.ts";
import { fichaBoton } from "./simbolos.js";
import { callarVoz, explicando } from "./narrador.js";
import "./como.css";

const ID = { "alto-total": "alto", cuarto: "plataforma" }, VISTAS = "alv-vio-reglas";
export const fichaDe = juego => MINIJUEGOS.find(m => m.id === (ID[juego] || juego));
/** Los textos de party.ts son nuestros, nunca de jugadores: se pueden armar como HTML. */
const conFichas = t => t.replace(/\{([xoct])\}/g, (_, b) => fichaBoton(b));
const boton = ([b, hace]) => `<span class="cj-b">${b === "libre" ? "" : `<i style="background-image:var(--btn-${b}-img)"></i>`}<b>${hace}</b></span>`;

/** Los botones del juego con lo que hace cada uno. */
export function botonesDe(juego) {
  const m = fichaDe(juego), e = document.createElement("div"); e.className = "cj-botones";
  if (m) e.innerHTML = m.acciones.map(boton).join("");
  return e;
}
export function reglasDe(juego) {
  const m = fichaDe(juego), e = document.createElement("ol"); e.className = "cj-reglas";
  if (m) e.innerHTML = m.tutorial.map(t => `<li><span>${conFichas(t)}</span></li>`).join("");
  return e;
}

/** La primera vez de cada juego se dejan unos segundos para leer; después empieza en cuanto carga. */
export function tiempoDeLeer(juego, ms = 9000) {
  let visto = []; try { visto = (sessionStorage.getItem(VISTAS) || "").split(",").filter(Boolean); } catch { /* sin almacenamiento */ }
  let hasta = visto.includes(juego) ? 0 : Date.now() + ms;
  try { sessionStorage.setItem(VISTAS, [...new Set([...visto, juego])].join(",")); } catch { /* sin almacenamiento */ }
  return { leyendo: () => explicando() || Date.now() < hasta, saltar: () => { hasta = 0; callarVoz(); } };
}

/** En la cuenta 3, 2, 1 los botones salen otra vez, grandes y abajo, hasta que empieza. */
export function pistaDeBotones(juego) {
  const e = botonesDe(juego); e.classList.add("cj-pista"); document.body.append(e);
}
