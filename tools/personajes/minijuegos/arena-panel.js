// Panel de la Arena con cejas (Mapa, Mochila, Jugadores…): se abre a media partida y la partida sigue para todos.
// Cada parte del juego agrega la suya con `ceja()`; aquí solo se abre, se cierra y se cambia de una a otra.
export function crearPanel({ caja, alCambiar }) {
  const cejas = [], barra = caja.querySelector("#panel-cejas"), cuerpo = caja.querySelector("#panel-cuerpo"); let actual = null;
  const ORDEN = ["mapa", "mochila", "jugadores", "perfil", "controles", "sonido"];
  const pinta = () => barra.replaceChildren(Object.assign(document.createElement("small"), { textContent: "La partida sigue" }), ...cejas.map(c => { const b = document.createElement("button"); b.textContent = c.nombre; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", c === actual); b.tabIndex = -1; b.onclick = () => abre(c.id); return b; }));
  function abre(id) {
    const c = cejas.find(x => x.id === id) ?? cejas[0]; if (!c) return false; if (actual !== c) { actual?.sale?.(); actual = c; cuerpo.replaceChildren(); cuerpo.dataset.ceja = c.id; c.entra(cuerpo); }
    caja.hidden = false; pinta(); alCambiar(true); return true;
  }
  return {
    /** `entra(cuerpo)` arma el contenido; `sale()` lo suelta; `paso(dt)` corre en cada cuadro; `mando(boton)` recibe a, b, x, y, lt, rt, l3, r3, flechas y teclas, y regresa true si lo usó. */
    ceja(id, nombre, { entra, sale, paso, mando }) { cejas.push({ id, nombre, entra, sale, paso, mando }); cejas.sort((a, b) => ORDEN.indexOf(a.id) - ORDEN.indexOf(b.id)); },
    abre, get abierto() { return !!actual; }, get cual() { return actual?.id ?? null; },
    cierra() { if (!actual) return; actual.sale?.(); actual = null; caja.hidden = true; cuerpo.replaceChildren(); alCambiar(false); },
    mueve(d) { if (actual) abre(cejas[(cejas.indexOf(actual) + d + cejas.length) % cejas.length].id); },
    mando: b => !!actual?.mando?.(b), paso(dt) { actual?.paso?.(dt); },
  };
}
