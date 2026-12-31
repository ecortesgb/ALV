// La carga de Arena, como la de los demás juegos: la portada del mapa a un lado y, al otro, las reglas, los botones, Don ALVur
// y el resumen de la partida (la portada y las reglas ya vienen escritas en arena.html). Quien lleva la partida espera a que se
// alcance a leer la primera vez de la sesión; después empieza en cuanto carga.
import { EXPLICACIONES_POR_GRABAR } from "/src/content/narradorVoz.ts";
import { leerNarrador } from "/src/app/narrador.ts";

const VISTA = "alv-arena-vio-carga", LEER_MS = 10000;
/** Botón del control, tecla, cómo se llama el de la pantalla táctil y qué hace. */
const BOTONES = [["arriba", "WASD", "Palanca", "Muévete"], ["rt", "Clic", "Fuego", "Dispara"], ["a", "a", "Salta", "Salta"], ["x", "E", "Abrir", "Abre o recarga"], ["y", "Rueda", "Arma", "Cambia de arma"], ["r3", "B", "Poder", "Tu poder"]];

/** @param {{ chapa: (b: string, tecla: string) => HTMLElement, dedo: () => boolean, alSaltar: () => void }} o */
export function crearTutorial(o) {
  const el = (t, texto) => { const e = document.createElement(t); if (texto) e.textContent = texto; return e; }, $ = id => document.getElementById(id);
  let visto = false; try { visto = !!sessionStorage.getItem(VISTA); sessionStorage.setItem(VISTA, "1"); } catch { /* sin almacenamiento */ }
  let hasta = visto ? 0 : Date.now() + LEER_MS;
  const saltar = $("carga-saltar");
  saltar.onclick = () => { hasta = 0; o.alSaltar(); };
  if (leerNarrador() !== "apagado") $("carga-alvur").replaceChildren(el("b", "Don ALVur"), " ", EXPLICACIONES_POR_GRABAR.arena);
  const pinta = () => $("carga-botones").replaceChildren(...BOTONES.map(([b, tecla, dedo, hace]) => {
    const s = el("span"); s.className = "cj-b"; s.append(o.dedo() ? el("i", dedo) : o.chapa(b, tecla), el("b", hace)); return s;
  }));
  return { pinta, /** Lo que falta por leer. */ falta: () => Math.max(0, hasta - Date.now()), /** Solo quien empieza la partida puede saltarlo. */ ofrece: si => { saltar.hidden = !si; } };
}
