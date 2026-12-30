// El tutorial de la carga de Arena: cuatro pasos, un consejo y Saltar. Quien lleva la partida espera a que se alcance a leer
// la primera vez de la sesión; después empieza en cuanto carga.
import { CONSEJOS_CARGA, PASOS_CARGA } from "/src/content/arenaDibujos.ts";
import "./arena-carga.css";

const VISTA = "alv-arena-vio-carga", LEER_MS = 10000;

/** @param {{ chapa: (b: string, tecla: string) => HTMLElement, dedo: boolean, alSaltar: () => void }} o */
export function crearTutorial(o) {
  const el = (t, texto) => { const e = document.createElement(t); if (texto) e.textContent = texto; return e; };
  let visto = false; try { visto = !!sessionStorage.getItem(VISTA); sessionStorage.setItem(VISTA, "1"); } catch { /* sin almacenamiento */ }
  let hasta = visto ? 0 : Date.now() + LEER_MS;
  const caja = el("div"), pasos = el("ol"), consejo = el("p"), saltar = el("button", "Saltar");
  caja.id = "carga-tutorial"; saltar.id = "carga-saltar"; saltar.type = "button"; saltar.hidden = true;
  saltar.onclick = () => { hasta = 0; o.alSaltar(); };
  consejo.append(el("b", "Consejo: "), CONSEJOS_CARGA[Math.floor(Math.random() * CONSEJOS_CARGA.length)]);
  caja.append(pasos, consejo, saltar);
  const pinta = () => pasos.replaceChildren(...PASOS_CARGA.map((p, i) => {
    const li = el("li"), img = el("img"), t = el("b", p.titulo); li.style.setProperty("--i", i); img.alt = ""; img.src = p.dibujo;
    if (p.boton) t.append(o.dedo ? el("i", p.dedo) : o.chapa(p.boton, p.tecla));
    li.append(img, t, el("span", p.texto)); return li;
  }));
  pinta();
  return { caja, pinta, /** Lo que falta por leer. */ falta: () => Math.max(0, hasta - Date.now()), /** Solo quien empieza la partida puede saltarlo. */ ofrece: si => { saltar.hidden = !si; } };
}
