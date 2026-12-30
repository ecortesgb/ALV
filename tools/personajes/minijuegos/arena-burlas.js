// Círculo de burlas: ocho gestos de la ficha de tu personaje. Los ven todos; se cortan al moverte o recibir daño.
import "./arena-final.css";

/** En orden; las últimas solo entran si a la ficha le falta alguna de las primeras. */
export const BURLAS = ["base-bailar", "base-bailar2", "base-bailar3", "base-burla", "base-burla2", "base-burla3", "gestos-festejo", "gestos-festejo2", "base-nervios", "gestos-deslizarse", "base-voltereta", "gestos-sigilo"];
export const SEGUNDOS = 4;

/** `lista()`: los movimientos de mi personaje; `puede()`: si ahora se puede; `elige(id)`. */
export function crearBurlas({ lista, puede, elige, nota, avisa }) {
  const caja = Object.assign(document.createElement("div"), { id: "burlas", hidden: true, className: "final-ui" });
  document.body.append(caja);
  let l = [], sel = -1, x = 0, y = 0;
  const pinta = () => caja.querySelectorAll("button").forEach((b, i) => b.classList.toggle("va", i === sel));
  function cierra(toma) {
    if (caja.hidden) return; caja.hidden = true;
    if (toma && l[sel] && puede()) elige(l[sel].id);
  }
  function abre() {
    if (!puede()) return false;
    const movs = lista(); l = BURLAS.map(id => movs.find(m => m.id === id)).filter(Boolean).slice(0, 8);
    if (!l.length) { avisa("Este personaje no tiene burlas"); return false; }
    sel = -1; x = y = 0; document.exitPointerLock?.();
    caja.replaceChildren(...l.map((m, i) => {
      const b = document.createElement("button"), a = i / l.length * Math.PI * 2;
      b.style.setProperty("--x", Math.sin(a).toFixed(3)); b.style.setProperty("--y", (-Math.cos(a)).toFixed(3));
      b.append(Object.assign(document.createElement("small"), { textContent: i + 1 }), m.nombre);
      b.onclick = () => { sel = i; cierra(true); };
      return b;
    }), Object.assign(document.createElement("p"), { textContent: "Burlas" }));
    caja.hidden = false; return true;
  }
  /** Palanca derecha: de -1 a 1. */
  function apunta(px, py) {
    if (Math.hypot(px, py) < 0.45) return;
    const a = Math.atan2(px, -py), i = (Math.round(a / (Math.PI * 2) * l.length) + l.length) % l.length;
    if (i !== sel) { sel = i; nota(700, 0.04, 0.05); pinta(); }
  }
  return {
    abre, cierra, apunta, get abierta() { return !caja.hidden; },
    /** El ratón capturado no tiene flecha: se va empujando hacia la burla. */
    mueve(dx, dy) { const k = Math.max(1, Math.hypot(x + dx / 70, y + dy / 70)); x = (x + dx / 70) / k; y = (y + dy / 70) / k; apunta(x, y); },
    tecla(code) {
      if (caja.hidden) return code === "KeyH" && abre();
      if (code === "KeyH" || code === "Enter") cierra(true);
      else if (code === "Escape") cierra(false);
      else if (/^Digit[1-8]$/.test(code)) { sel = Number(code[5]) - 1; cierra(true); }
      else return false;
      return true;
    },
  };
}
