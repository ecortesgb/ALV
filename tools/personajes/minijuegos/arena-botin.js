// Lo que se ve del botín: la ceja «Mochila» del panel, los cartuchos tirados y los suministros que bajan.
// Las reglas están en src/personajes/minijuegos/arena-botin.ts.
import { ARMAS, LISTA_ARMAS } from "/src/personajes/minijuegos/arena.ts";
import { BOTIQUIN, CARTUCHOS, CON_CARTUCHO, HACE, RAREZAS } from "/src/personajes/minijuegos/arena-botin.ts";
import { esHeroe, HEROE } from "/src/personajes/minijuegos/arena-heroe.ts";
const T = window.THREE, COLUMNAS = 4, GUARDADOS = 12;
const nuevo = (tag, clase, texto) => Object.assign(document.createElement(tag), { ...(clase && { className: clase }), ...(texto !== undefined && { textContent: texto }) });
const QUE = { pistola: "Tiro a tiro, para media distancia.", escopeta: "De cerca pega muy fuerte.", fusil: "Tira seguido.", precision: "Un tiro fuerte desde lejos.", batarang: "Corrige hacia el rival y le corta lo que hace.", pym: "Encoge; apuntando, agranda." };

/** `yo()`: mi jugador en la última vista. `pide(hace, obj)` lo manda a las reglas. `foto(i)` y `nombre(i)`: como en la rueda. */
export function crearBotin({ scene, cajitas, panel, yo, pide, foto, nombre, cierra }) {
  let caja = null, cual = 0, clave = "", celdas = [], acciones = [];
  const paquetes = new Map(), verde = new T.MeshStandardMaterial({ color: 0x4e6b3a, roughness: 0.4 }), oro = new T.MeshStandardMaterial({ color: 0xf6b91c, roughness: 0.3, metalness: 0.6 });
  const base = new T.BoxGeometry(0.6, 0.34, 0.4), bala = new T.CylinderGeometry(0.06, 0.06, 0.28, 8);

  // Lo que traigo, en el orden en que se ve: 12 guardados (armas, cartuchos y botiquines) y abajo los lugares rápidos.
  function cosas(y) {
    const m = y.mo || { r: [], g: [], b: [], q: [] };
    const arma = (i, rapido) => ({ obj: i, arma: LISTA_ARMAS[i], rapido, nombre: nombre(i), rareza: m.q[i] || 0, cant: m.b[i] });
    const guardadas = [...m.g.map(i => arma(i, false)), ...CON_CARTUCHO.flatMap((a, k) => (m.r[k] > 0 ? [{ obj: CARTUCHOS + k, nombre: `Cartuchos de ${ARMAS[a].nombre.toLowerCase()}`, cant: m.r[k], rareza: 0 }] : [])), ...(y.bot ? [{ obj: BOTIQUIN, nombre: "Botiquín", cant: y.bot, rareza: 0 }] : [])];
    while (guardadas.length < GUARDADOS) guardadas.push(null);
    return [...guardadas, ...[...y.armas].sort((a, b) => a - b).map(i => arma(i, true))];
  }
  function usa(hace) {
    const c = celdas[cual]; if (!c) return;
    if (c.obj >= CARTUCHOS && hace !== HACE.tirar) return;
    if (c.obj === BOTIQUIN && hace === HACE.rapido) return;
    pide(hace, c.obj); if (hace === HACE.usar) cierra();
  }
  function celda(c, i) {
    const b = nuevo("button", "celda"); b.role = "option"; b.tabIndex = -1; b.setAttribute("aria-selected", i === cual); b.onclick = () => { cual = i; pinta(); };
    if (!c) { b.classList.add("libre"); b.setAttribute("aria-label", "Lugar libre"); return b; }
    b.style.setProperty("--r", RAREZAS[c.rareza].color); b.setAttribute("aria-label", c.nombre);
    if (c.arma) { const f = new Image(); f.src = foto(c.obj); f.alt = ""; b.append(f); } else b.append(nuevo("span", "", c.obj === BOTIQUIN ? "Botiquín" : ARMAS[CON_CARTUCHO[c.obj - CARTUCHOS]].nombre));
    if (!c.arma || (c.arma !== "pistola" && esHeroe(c.arma))) b.append(nuevo("b", "", c.cant));
    return b;
  }
  function pinta() {
    if (!caja) return; const y = yo(); if (!y) return; celdas = cosas(y); cual = Math.max(0, Math.min(cual, celdas.length - 1));
    const rejilla = nuevo("div", "rejilla"), rapidos = nuevo("div", "rapidos"), ficha = nuevo("div", "ficha"), c = celdas[cual];
    celdas.forEach((x, i) => (i < GUARDADOS ? rejilla : rapidos).append(celda(x, i)));
    acciones = [];
    if (c) {
      const t = nuevo("h3", "", c.nombre); t.style.color = RAREZAS[c.rareza].color; ficha.append(t);
      if (c.arma) ficha.append(nuevo("p", "rar", RAREZAS[c.rareza].nombre + (ARMAS[c.arma].recargaMs ? ` · ${c.cant}/${ARMAS[c.arma].cargador} en el cargador` : ` · ${c.cant} usos`)));
      else ficha.append(nuevo("p", "rar", `Traes ${c.cant}`));
      ficha.append(nuevo("p", "", c.arma ? HEROE[c.arma]?.que || QUE[c.arma] : c.obj === BOTIQUIN ? "Cura 50 de vida." : "Se usan solos al recargar."));
      const boton = (texto, tecla, hace) => { const b = nuevo("button", "", texto); b.onclick = () => usa(hace); b.append(nuevo("kbd", "", tecla)); ficha.append(b); acciones.push(hace); };
      if (c.obj < CARTUCHOS) boton("Usar", "Enter · A", HACE.usar);
      if (c.arma && c.arma !== "pistola") boton(c.rapido ? "Guardar" : "A lugar rápido", "R · Y", HACE.rapido);
      if (c.arma !== "pistola" && !(c.arma && HEROE[c.arma]?.dueno.includes(y.personaje))) boton("Tirar", "Supr · X", HACE.tirar);
    } else ficha.append(nuevo("p", "", "Lugar libre."));
    const sale = nuevo("button", "sale", "Cerrar"); sale.onclick = cierra; ficha.append(sale);
    const izq = nuevo("div", "lado"); izq.append(rejilla, nuevo("p", "titulo", "Lugares rápidos"), rapidos);
    caja.replaceChildren(izq, ficha);
  }
  const PASOS = { izq: -1, der: 1, arriba: -COLUMNAS, abajo: COLUMNAS, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNAS, ArrowDown: COLUMNAS };
  const BOTONES = { a: HACE.usar, Enter: HACE.usar, x: HACE.tirar, Delete: HACE.tirar, Backspace: HACE.tirar, y: HACE.rapido, KeyR: HACE.rapido };
  panel.ceja("mochila", "Mochila", {
    entra(el) { caja = el; clave = ""; pinta(); },
    sale() { caja = null; },
    paso() { const y = yo(), k = y && JSON.stringify([y.mo, y.armas, y.bot]); if (k !== clave) { clave = k; pinta(); } },
    mando(b) {
      if (b in PASOS) { cual = (cual + PASOS[b] + celdas.length) % celdas.length; pinta(); return true; }
      if (b in BOTONES) { if (acciones.includes(BOTONES[b])) usa(BOTONES[b]); return true; }
      return false;
    },
  });

  return {
    /** Cartuchos tirados `[id, x, y, z]`. */
    paquetes(lista, t) {
      for (const [id, g] of paquetes) if (!lista.some(p => p[0] === id)) { scene.remove(g); paquetes.delete(id); }
      for (const [id, x, y, z] of lista) {
        let g = paquetes.get(id);
        if (!g) { g = new T.Group(); g.add(new T.Mesh(base, verde)); for (let i = 0; i < 4; i++) { const m = new T.Mesh(bala, oro); m.position.set(-0.18 + i * 0.12, 0.27, 0); g.add(m); } scene.add(g); paquetes.set(id, g); }
        g.position.set(x, y + 0.45 + Math.sin(t / 380 + id) * 0.08, z); g.rotation.y = t / 900;
      }
    },
    /** Suministros (se agregan al vuelo y bajan) y el avance de la bóveda. `cofres` son los lugares que usa la pantalla. */
    cofres(vista, cofres) {
      for (const [i, x, y, z, falta] of vista.su || []) {
        if (cajitas.lista[i]) continue; cofres[i] = { x, y, z }; cajitas.agrega({ x, y, z, tipo: "suministros" }); if (falta > 0) cajitas.cae(i, falta * 7);
      }
      const [i, k] = vista.bo || [-1, 0]; if (i >= 0) cajitas.avance(i, k);
    },
    limpia() { paquetes.forEach(g => scene.remove(g)); paquetes.clear(); },
  };
}

/** Un arma de héroe muy usada se ve oscurecida. */
const gastados = new Map();
export function gasta(arma, id, balas) {
  if (!esHeroe(id) || arma.userData.gastado || balas > HEROE[id].usos * 0.3) return;
  arma.userData.gastado = true;
  arma.traverse(o => { if (!o.isMesh) return; let m = gastados.get(o.material); if (!m) { m = o.material.clone(); m.color?.multiplyScalar(0.45); m.roughness = 0.9; gastados.set(o.material, m); } o.material = m; });
}
