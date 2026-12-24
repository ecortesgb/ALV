// Franjas inclinadas que tapan la pantalla mientras la portada se cambia por el menú (Elías, 24 dic 2026). Viven fuera de
// React para no desaparecer cuando App cambia de pantalla.
import { movimientoReducido } from "../../app/preferencias";

const TAPA = 380, SALE = 520;
/** Tapa la pantalla, corre `cambio` cuando ya no se ve nada y se quita. */
export function telon(cambio: () => void): void {
  if (movimientoReducido() || document.hidden) { cambio(); return; }
  const d = document.createElement("div");
  d.className = "ini-telon"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = "<i></i><i></i><i></i>";
  document.body.appendChild(d);
  setTimeout(() => { cambio(); d.classList.add("fuera"); setTimeout(() => d.remove(), SALE); }, TAPA);
}
