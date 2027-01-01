// Cuando ya no juegas o se acaba la partida: a quién miras, el relevo, la lista de jugadores y la revancha.
// Las reglas están en src/personajes/minijuegos/arena-final.ts; aquí van la pantalla y los mensajes.
import "./arena-final.css";
import { aQuienVer, conductor, cuerpoDe, esCpu, puedeRelevar, relevar, revancha, REVANCHA } from "/src/personajes/minijuegos/arena-final.ts";

const nodo = (tag, props, ...h) => { const e = Object.assign(document.createElement(tag), props); e.append(...h); return e; };
const pon = (el, t) => { if (el.textContent !== t) el.textContent = t; };

/** `o`: lo de arena.js, leído al momento (getters). */
export function crearFinal(o) {
  const conduce = new Map(), esperas = new Map(), si = new Set();
  let elegido = null, resuelto = false, saliendo = null, lista = null;

  const quien = cuerpo => conductor(conduce, cuerpo), cuerpo = q => cuerpoDe(conduce, q);
  const ficha = id => o.gente.find(g => g.id === id);
  const nombre = id => ficha(quien(id))?.nombre || "";
  const conectado = id => id === o.TV || performance.now() - (o.pings.get(id) || 0) < 4000;
  const personas = () => o.gente.filter(g => !esCpu(g.id) && conectado(g.id)).map(g => g.id);
  const defensa = () => o.reglas.modo === "defensa", equipo = id => defensa() ? 0 : (o.tam > 1 ? ficha(id)?.equipo : id);
  const yoEnVista = () => o.vista?.j.find(j => j.id === o.yo);
  const aliado = j => o.tam > 1 && !!yoEnVista() && equipo(j.id) === equipo(o.yo);
  /** ¿Puedo pasarme al cuerpo de `j`? Sin contar la espera: para eso está `falta`. */
  const relevable = (j, hasta = 0) => {
    const y = yoEnVista(), v = o.vista; if (!y || !j) return false;
    const puesto = u => ({ id: u.id, equipo: equipo(u.id), vivo: u.vivo, noq: u.no > 0, enNave: u.ca === 1, enAire: !!u.ca });
    return puedeRelevar({ relevo: o.reglas.relevo, fase: v.fase, t: v.t }, puesto(y), puesto(j), quien(j.id), hasta);
  };
  const falta = () => (yoEnVista()?.vivo ? Math.max(0, Math.ceil(((esperas.get(o.miId) || 0) - o.vista.t) / 1000)) : 0);

  // ---------- Pedidos ----------
  function hazRelevo(q, destino) { if (o.arena && relevar(o.arena, conduce, esperas, q, destino)) o.cambioCuerpo(); }
  const pideRelevo = a => { if (o.manda) hazRelevo(o.miId, a); else o.canal?.enviar("relevo", { a }); };
  const pideRevancha = () => { si.add(o.miId); if (!o.manda) o.canal?.enviar("revancha", {}); };
  const juego = () => o.gente.some(g => g.id === o.miId);

  // ---------- Mientras miras ----------
  const mirando = () => { const v = o.vista, y = yoEnVista(); return !o.transmite && o.fase !== "menu" && v?.fase === "juego" && (!y || !y.vivo) && performance.now() - o.cayo > 2300; };
  const candidatos = () => aQuienVer(o.vista.j, aliado);
  function mira(d) {
    const l = candidatos(); if (l.length < 2) return;
    const i = l.findIndex(j => j.id === o.sigue?.id); elegido = l[(i + d + l.length) % l.length].id; o.nota(700, 0.04, 0.05);
  }
  const nombreVisto = nodo("b"), datoVisto = nodo("span"), botonRelevo = nodo("button", { onclick: () => pideRelevo(o.sigue?.id) }), botonOtra = nodo("button", { className: "si", onclick: pideRevancha }), estadoMira = nodo("p"), pista = nodo("small");
  const caja = nodo("section", { id: "final-mira", hidden: true, className: "final-ui" },
    nodo("div", { className: "fila" }, nodo("button", { textContent: "◀", ariaLabel: "Ver al anterior", onclick: () => mira(-1) }), nodo("div", { className: "quien" }, nombreVisto, datoVisto), nodo("button", { textContent: "▶", ariaLabel: "Ver al siguiente", onclick: () => mira(1) })),
    nodo("div", { className: "fila" }, botonRelevo, botonOtra), estadoMira, pista);
  const nave = nodo("section", { id: "final-lista", hidden: true });
  document.body.append(caja, nave);

  // ---------- Revancha ----------
  const textoRevancha = () => {
    const v = o.vista, p = personas(), l = o.manda ? p : o.gente.filter(g => !esCpu(g.id)).map(g => g.id), seg = v?.fase === "fin" ? Math.max(0, Math.ceil((REVANCHA.plazo - (v.t - v.desde)) / 1000)) : null;
    if (!si.size && seg === null) return "";
    return `Revancha: ${l.map(id => `${ficha(id)?.nombre} ${si.has(id) ? "✓" : "…"}`).join(" · ")}${seg === null ? "" : ` · ${seg} s`}`;
  };
  /** Los botones del final: revancha para quien juega, y salir para todos. */
  function pieFinal(salir) {
    const pie = nodo("div", { className: "fila" });
    if (juego() && !o.transmite) pie.append(nodo("button", { id: "revancha", textContent: si.has(o.miId) ? "Listo ✓" : "Revancha", className: "si", onclick: pideRevancha }));
    pie.append(nodo("button", { textContent: o.alv ? "Salir al lobby" : "Salir", onclick: salir }));
    return [nodo("p", { id: "final-quien" }), pie];
  }
  /** Solo quien lleva la partida: empieza la revancha o cierra. */
  function pasoHost() {
    const a = o.arena; if (resuelto || !a || a.fase !== "fin" || o.fondo) return;
    const jefes = [!o.transmite && juego() ? o.miId : null, o.jefe].filter(Boolean), p = personas(), que = revancha(p, si, jefes, a.t - a.desde);
    if (que === "espera") return; resuelto = true;
    if (que === "cierra") return o.cierra(p.length && si.size ? "Quien llevaba la partida no quiso otra" : "No hubo revancha");
    for (const id of p) if (!si.has(id)) o.canal?.enviar("fuera", { para: id });
    o.revancha(p.filter(id => si.has(id)));
  }

  // ---------- Lista de jugadores ----------
  const total = () => { const n = o.vista.j.filter(j => !esCpu(quien(j.id))).length, c = o.vista.j.length - n; return `${o.vista.j.length} en la partida · ${n} ${n === 1 ? "persona" : "personas"} · ${c} CPU`; };
  const ordenados = () => [...o.vista.j].sort((a, b) => (o.tam > 1 ? equipo(a.id) - equipo(b.id) : 0) || esCpu(quien(a.id)) - esCpu(quien(b.id)));
  function renglon(j) {
    const li = nodo("li", { className: j.vivo ? "" : "fuera" }, o.retrato(j.id), nodo("span", { textContent: nombre(j.id) + (j.id === o.yo ? " (tú)" : "") }), nodo("em", { textContent: (esCpu(quien(j.id)) ? "CPU" : "Persona") + (o.tam > 1 && !defensa() ? ` · ${o.nombreEquipo(equipo(j.id))}` : "") }));
    li.style.setProperty("--c", ficha(j.id)?.color || "#fff"); return li;
  }
  const firma = () => `${o.vista.j.map(j => `${j.id}:${quien(j.id)}:${+j.vivo}:${+relevable(j, -1)}`).join()}|${o.yo}|${o.gente.length}`;
  function armaCeja(cuerpoPanel) {
    let vista = "", botones = [];
    const pinta = () => {
      if (!o.vista) return; const f = firma();
      if (f !== vista) {
        vista = f; botones = [];
        const lis = ordenados().map(j => { const li = renglon(j); if (relevable(j, -1)) { const b = nodo("button", { onclick: () => { if (!falta()) { pideRelevo(j.id); o.cierraPanel(); } } }); botones.push(b); li.append(b); } return li; });
        cuerpoPanel.replaceChildren(nodo("p", { textContent: total() }), nodo("ul", {}, ...lis), nodo("button", { textContent: "Cerrar", onclick: o.cierraPanel }));
      }
      const s = falta(), vivo = yoEnVista()?.vivo;
      for (const b of botones) { pon(b, s ? `Cambiar en ${s} s` : vivo ? "Cambiar" : "Tomar su lugar"); b.setAttribute("aria-disabled", !!s); }
    };
    lista = pinta; pinta();
  }

  return {
    conduce, quien, cuerpo, nombre, conectado, mira, mirando,
    limpia() { conduce.clear(); esperas.clear(); si.clear(); elegido = null; resuelto = false; saliendo?.remove(); saliendo = null; caja.hidden = nave.hidden = true; nave.dataset.f = ""; },
    /** Se cayó una conexión: deja de contar. */
    seFue(id) { si.delete(id); o.pings.delete(id); },
    /** Lo que viaja con el estado. */
    datos: () => (conduce.size || si.size || esperas.size ? { r: [...conduce], s: [...si], e: [...esperas] } : undefined),
    llega(d) {
      conduce.clear(); esperas.clear(); si.clear();
      for (const [c, q] of d?.r || []) conduce.set(c, q); for (const q of d?.s || []) si.add(q); for (const [q, t] of d?.e || []) esperas.set(q, t);
      o.cambioCuerpo();
    },
    /** Mensajes que le llegan a quien lleva la partida. */
    recibe(m) {
      if (m.tipo === "relevo") hazRelevo(m.de, m.d?.a);
      else if (m.tipo === "revancha") { if (ficha(m.de) && !esCpu(m.de)) si.add(m.de); }
      else return false;
      return true;
    },
    pasoHost, pieFinal,
    aQuienSigo(vista, y, sigue) {
      const l = aQuienVer(vista.j, j => o.tam > 1 && !!y && equipo(j.id) === equipo(o.yo));
      return l.find(j => j.id === elegido) || l.find(j => j.id === sigue?.id) || l.find(j => !j.no) || l[0];
    },
    /** Cuadro por cuadro. */
    paso(v) {
      const miro = mirando(), j = miro && v.j.find(u => u.id === o.sigue?.id);
      if (miro && caja.hidden) document.exitPointerLock?.();
      caja.hidden = !miro;
      if (miro) {
        pon(nombreVisto, j ? nombre(j.id) : ""); pon(datoVisto, j ? (j.no ? "Noqueado" : `Vida ${j.vida}${j.escudo ? ` · Escudo ${j.escudo}` : ""} · ${o.armaDe(j)}`) : "");
        botonRelevo.hidden = !j || !relevable(j); pon(botonRelevo, "Tomar su lugar");
        botonOtra.hidden = !juego(); pon(botonOtra, si.has(o.miId) ? "Listo ✓" : "Revancha");
        pon(estadoMira, juego() ? textoRevancha() : "Entras en la siguiente");
        pon(pista, o.conMando ? `Cruceta: cambiar · ${botonRelevo.hidden ? "" : "X: tomar su lugar · "}Y: revancha` : document.body.classList.contains("dedo") ? "" : `Flechas: cambiar · ${botonRelevo.hidden ? "" : "E: tomar su lugar · "}R: revancha`);
      }
      const enNave = !o.transmite && (v.fase === "cuenta" || (v.fase === "juego" && yoEnVista()?.ca === 1));
      if (enNave) { const f = firma(); if (nave.dataset.f !== f) { nave.dataset.f = f; nave.replaceChildren(nodo("p", { textContent: total() }), nodo("ul", {}, ...ordenados().map(renglon))); } }
      nave.hidden = !enNave;
      if (v.fase === "fin") { const p = document.getElementById("final-quien"), b = document.getElementById("revancha"); if (p) pon(p, textoRevancha()); if (b) pon(b, si.has(o.miId) ? "Listo ✓" : "Revancha"); }
    },
    /** Teclado; true si ya se usó. */
    tecla(code) {
      if (o.finVisto) { const d = { ArrowUp: "arr", ArrowDown: "aba", ArrowLeft: "izq", ArrowRight: "der" }[code]; if (d) o.mueveFoco(d); else if (code === "Enter") o.foco()?.click(); return !!d || code === "Enter"; }
      if (!mirando()) return false;
      if (code === "ArrowLeft" || code === "KeyA") mira(-1); else if (code === "ArrowRight" || code === "KeyD") mira(1); else if (code === "KeyE") { if (!botonRelevo.hidden) botonRelevo.click(); } else if (code === "KeyR") { if (juego()) pideRevancha(); } else return false;
      return true;
    },
    /** Control: `b` es la acción del juego y `f` el botón físico. */
    boton(b, f) {
      if (!mirando()) return false;
      if (f === "izq") mira(-1); else if (f === "der") mira(1); else if (b === "x") { if (!botonRelevo.hidden) botonRelevo.click(); } else if (b === "y") { if (juego()) pideRevancha(); } else return false;
      return true;
    },
    ceja(panel) {
      panel.ceja("jugadores", "Jugadores", { entra: armaCeja, sale: () => { lista = null; }, paso: () => lista?.() });
      // En el celular no hay tecla ni SELECT: se abre tocando cuántos quedan.
      const v = o.$("vivos"); v.style.pointerEvents = "auto"; v.onclick = () => o.abrePanel("jugadores");
    },
    /** La partida se cierra: se avisa un momento y se sale. */
    cerrada(aviso) {
      if (saliendo) return; saliendo = nodo("div", { id: "final-aviso", role: "alert", textContent: aviso }); document.body.append(saliendo); setTimeout(o.salir, 2500);
    },
  };
}
