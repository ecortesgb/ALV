// Mandos en la misma computadora (Elías, 28 nov 2026): controles de Xbox conectados y el teclado.
// Cada control (o lado del teclado) es un jugador más. Manda exactamente lo mismo que un celular (control.js) y entra
// por la misma puerta (`alLlegar` de tv-comun.js), así que la TV lo valida y lo juzga igual: nunca decide nada aparte.
// Con el reloj de la TV no hace falta sincronizar: la hora de cada toque es `ahora()`.
//
// Control estándar: A salta/corre/abre, ○ golpea/dispara, X patea y △ usa poder.
// L1 apunta a un rival (otra vez, al siguiente; sostenido, a nadie), R1 sostenido cubre, L2 es el segundo poder, R2 agarra, la cruceta hace gestos, SELECT abre los movimientos y Start abre pausa o el botón visible del lobby.
// △ sostenido también es el segundo poder. Quien juega con su perfil usa los botones como los puso en Configuración → Mando.
// Teclado 1: WASD, Espacio (A), F (○), Q (X), E (△), C (L1), R (R1), V (agarre), G (L2), I/J/L/K (gestos). Teclado 2: flechas, L (A), K (○), I (X), N (△), U (L1), O (R1), M (agarre), H (L2), 8/4/6/5 (gestos).
// En Martillazo, WASD o las flechas siguen formando la cruz de figuras.

import { conBotones, cruzDeBotones } from "./simbolos.js";
import { conControl, enOrden } from "/src/app/controlFisico.ts";
import { ajustesMando } from "/src/app/mandoAjustes.ts";
import { delMenu, enElJuego } from "/src/personajes/minijuegos/controlJuego.ts";
import { crearRueda } from "./rueda-mj.js";

/** Teclas de cada lado del teclado (KeyboardEvent.code). */
const TECLADOS = [
  { id: "pc-tecla1", nombre: "Teclado 1", arriba: "KeyW", abajo: "KeyS", izq: "KeyA", der: "KeyD", arribaGesto: "KeyI", abajoGesto: "KeyK", izqGesto: "KeyJ", derGesto: "KeyL", a: "Space", b: "KeyF", x: "KeyQ", y: "KeyE", lb: "KeyC", rb: "KeyR", agarrar: "KeyV", lt: "KeyG" },
  { id: "pc-tecla2", nombre: "Teclado 2", arriba: "ArrowUp", abajo: "ArrowDown", izq: "ArrowLeft", der: "ArrowRight", arribaGesto: "Digit8", abajoGesto: "Digit5", izqGesto: "Digit4", derGesto: "Digit6", a: "KeyL", b: "KeyK", x: "KeyI", y: "KeyN", lb: "KeyU", rb: "KeyO", agarrar: "KeyM", lt: "KeyH" },
];
/** Botones del mando estándar (Gamepad API, mapping "standard"). */
const PAD = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, sel: 8, start: 9, arriba: 12, abajo: 13, izq: 14, der: 15 };
/** Juegos de un botón: se aceptan A y ○; el de la acción adecuada se prioriza. */
const UN_BOTON = new Set(["bala", "desenfunda", "paracaidas"]);
/** Juegos de palanca: el cuarto (y ALVacío) y Piso falso. */
const CON_PALANCA = new Set(["cuarto", "plataforma", "piso"]);
/** Martillazo: cuenta cuál de los cuatro botones se aprieta; las direcciones valen como la cruz de botones. */
const CRUZ = { a: "a", b: "b", x: "x", y: "y", abajo: "a", der: "b", izq: "x", arriba: "y" };
/** Acciones de combate; la TV decide si el personaje tiene el poder. */
const BOTON_CUARTO = { a: "saltar", b: "golpe", x: "patada", y: "poder", lb: "fijar", lt: "poder2" };
/** Las flechas: arriba festejo, derecha saludo, abajo derrota, izquierda baile (acciones.ts). */
const FLECHA = { arriba: "arr", der: "der", abajo: "aba", izq: "izq" };
/** Tocar hace una cosa y sostener otra: lo mismo que en el celular (alSostener de control.js). */
const SOSTEN_MS = 350;
const BOTONES = ["a", "b", "x", "y", "lb", "rb", "lt", "rt", "sel", "start", "arriba", "abajo", "izq", "der"];
const UN_BOTON_PRIORIDAD = { bala: "a", desenfunda: "b", paracaidas: "a" };

/**
 * @param {{ juego: string, entregar: (id: string, tipo: string, d: object) => void, estado: () => object,
 *   jugadores: Map<string, any>, ahora: () => number, alEmpezar: () => void,
 *   menu: { hay: () => boolean, ir: (b: string) => void }, dosPoderes: (id: string) => boolean, acciones: (id: string) => import("/src/personajes/acciones.ts").Acciones,
 *   solo?: { boton: (b: string) => boolean, conTeclas: () => void } | null }} o  — solo: teclado, control y pantalla son la misma persona
 */
export function crearMandosLocales(o) {
  const YO = "pc-tactil", teclados = o.solo ? TECLADOS.map(t => Object.assign({}, t, { id: YO })) : TECLADOS;
  // Quien eligió «control de Xbox» en ALV juega con él como sí mismo; los demás controles entran como jugadores aparte.
  const mio = !o.solo && new URLSearchParams(location.search).get("tactil") === "1" && conControl();
  const n = new Map(); // id → último número de secuencia
  const mandar = (id, tipo, d = {}) => { const k = (n.get(id) || 0) + 1; n.set(id, k); o.entregar(id, tipo, Object.assign({}, d, { n: k })); };
  const dentro = id => o.jugadores.has(id);
  // Estado de cada mando: botones apretados (para detectar el toque), palanca y carrera de Alto total.
  const vivos = new Map(); // id → { antes: Set, palanca: "x,z", corre: pid|null }
  const de = id => { if (!vivos.has(id)) vivos.set(id, { antes: new Set(), palanca: "0,0", corre: null, ultimaPalanca: 0, agarre: false, agarreX: 0, agarreZ: 0 }); return vivos.get(id); };

  function entrar(id, nombre, personaje = "") {
    if (dentro(id)) return;
    mandar(id, "hola", { nombre, personaje });
  }

  /** Un botón se acaba de apretar. */
  function toque(id, nombre, boton) {
    if (o.copa && o.copa.boton(boton)) return;
    if (o.solo && o.solo.boton(boton)) return;
    if (dentro(id) && o.alFinal && o.alFinal(boton)) return;
    if (!dentro(id)) { if (boton === "a") entrar(id, nombre); return; }
    const e = o.estado();
    if (boton === "start") {
      if (e.fase !== "lobby" && e.fase !== "fin") mandar(id, "pausa", { si: !e.pausa });
      else o.alEmpezar();
      return;
    }
    if (e.pausa && boton === "a") { mandar(id, "pausa", { si: false }); return; } // el letrero de pausa enseña A en «Reanudar»
    if (o.juego === "martillazo") {
      if (CRUZ[boton] && e.pid && e.fase === "juego") mandar(id, "salto", { pid: e.pid, s: o.ahora(), inc: 0, b: CRUZ[boton] });
      return;
    }
    if (CON_PALANCA.has(o.juego) && FLECHA[boton]) {
      if (id === YO) { hacerRueda().flecha(FLECHA[boton], caja.hidden); return; }
      const x = o.acciones(id)[FLECHA[boton]][0]; if (x) mandar(id, x.g ? "gesto" : "mov", x.g ? { g: x.g } : { m: x.id }); // un control de más: el principal de cada flecha
      return;
    }
    if (CON_PALANCA.has(o.juego) && (boton === "agarrar" || boton === "rt")) {
      if (e.fijados?.[id]) { mandar(id, "boton", { b: "agarrar", x: 0, z: 0 }); return; } // al que tiene en la mira
      const s = de(id), l = Math.hypot(s.palancaX || 0, s.palancaZ || 0);
      mandar(id, "boton", { b: "agarrar", x: l ? +(s.palancaX / l).toFixed(2) : 0, z: l ? +(s.palancaZ / l).toFixed(2) : -1 });
      return;
    }
    if (!BOTONES.includes(boton)) return;
    if (UN_BOTON.has(o.juego)) {
      const principal = UN_BOTON_PRIORIDAD[o.juego];
      if ((boton !== "a" && boton !== "b") || !e.pid || e.fase !== "juego" && e.fase !== "cuenta") return;
      // Desenfunda y Paracaídas: un solo toque por intento, como el celular.
      if (o.juego !== "bala") { const s = de(id); if (!e.activa || s.tocado === e.pid) return; s.tocado = e.pid; }
      // Con A y ○ simultáneos se conserva la figura principal de cada juego.
      if (de(id).botonPrincipal && boton !== principal) return;
      de(id).botonPrincipal = boton;
      setTimeout(() => { const s = de(id); if (s.botonPrincipal === boton) s.botonPrincipal = null; }, 0);
      mandar(id, "salto", { pid: e.pid, s: o.ahora(), inc: 0 });
      return;
    }
    if (CON_PALANCA.has(o.juego)) { const b = BOTON_CUARTO[boton]; if (b) mandar(id, "boton", { b }); }
  }

  /** Cada cuadro: palanca (cuarto) y carrera (Alto total, se mantiene apretado). */
  function sostener(id, apretados, x, z) {
    if (!dentro(id)) return;
    const s = de(id), e = o.estado();
    if (o.juego === "alto") {
      const corre = apretados.has("a") || apretados.has("b");
      if (corre && !s.corre && e.fase === "juego" && e.pid) { s.corre = e.pid; mandar(id, "corre", { pid: s.corre, a: "aprieta", s: o.ahora(), inc: 0 }); s.latido = o.ahora(); }
      else if (!corre && s.corre) { mandar(id, "corre", { pid: s.corre, a: "suelta", s: o.ahora(), inc: 0 }); s.corre = null; }
      else if (s.corre && o.ahora() - s.latido > 250) { mandar(id, "corre", { pid: s.corre, a: "latido", s: o.ahora(), inc: 0 }); s.latido = o.ahora(); }
      return;
    }
    if (CON_PALANCA.has(o.juego)) {
      const cubre = apretados.has("rb"), firma = x.toFixed(2) + "," + z.toFixed(2) + cubre, t = performance.now();
      // Como el celular: al cambiar (máx. cada 50 ms) y cada 200 ms aunque no cambie (la TV suelta a los 500 ms).
      if ((firma !== s.palanca && t - s.ultimaPalanca > 50) || t - s.ultimaPalanca > 200) {
        s.palanca = firma; s.ultimaPalanca = t;
        mandar(id, "mando", { x: +x.toFixed(2), z: +z.toFixed(2), ...(cubre ? { c: 1 } : {}) });
      }
      s.palancaX = x; s.palancaZ = z;
      if (!apretados.has("lb")) s.apuntaDesde = 0;
      else if (!s.apuntaDesde) s.apuntaDesde = t;
      else if (s.apuntaDesde > 0 && t - s.apuntaDesde > SOSTEN_MS) { s.apuntaDesde = -1; mandar(id, "boton", { b: "nofijar" }); }
      // El stick derecho agarra en la dirección marcada. Un cambio de rumbo durante
      // el agarre vuelve a mandar la acción para que la TV pueda lanzar hacia ahí.
      const dx = Number.isFinite(s.derechaX) ? s.derechaX : 0, dz = Number.isFinite(s.derechaZ) ? s.derechaZ : 0;
      const dl = Math.hypot(dx, dz);
      if (dl >= 0.55) {
        const gx = +(dx / dl).toFixed(2), gz = +(dz / dl).toFixed(2);
        if (e.fijados?.[id] && !e.cargan?.includes(id) && !s.agarre) { // con rival fijado, escoge a cuál
          if (!s.elige || Math.hypot(gx - s.elige.x, gz - s.elige.z) > 0.45) { s.elige = { x: gx, z: gz }; mandar(id, "boton", { b: "fijar", x: gx, z: gz }); }
          return;
        }
        if (s.elige) return; // soltó la mira a media elección: que no agarre por accidente
        if (!s.agarre || Math.hypot(gx - s.agarreX, gz - s.agarreZ) > 0.45) {
          mandar(id, "boton", { b: "agarrar", x: gx, z: gz });
          s.agarreX = gx; s.agarreZ = gz;
        }
        s.agarre = true;
      } else if (s.elige) s.elige = null;
      else if (s.agarre) {
        mandar(id, "boton", { b: "agarrar", x: s.agarreX, z: s.agarreZ });
        s.agarre = false;
      }
    }
  }

  // Jugando solo, lo que se apriete en el teclado, el control o la pantalla se junta en un solo mando.
  let junto = { ap: new Set(), x: 0, z: 0 }, tactilAhora = null;
  const aportar = (id, ap, x, z) => {
    if (!o.solo && !(mio && id === YO)) { sostener(id, ap, x, z); return; }
    ap.forEach(b => junto.ap.add(b));
    if (Math.hypot(x, z) > Math.hypot(junto.x, junto.z)) { junto.x = x; junto.z = z; }
  };

  // ---------- Teclado ----------
  const teclas = new Set();
  addEventListener("keydown", ev => {
    if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    if (ev.repeat) return;
    if (ev.code === "Escape" || ev.code === "KeyP") {
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (!o.solo && o.jugadores.has(teclados[0].id)) toque(teclados[0].id, teclados[0].nombre, "start");
      return;
    }
    teclas.add(ev.code);
    if (ev.code === "Enter") { if (ev.target && ev.target.tagName === "BUTTON") return; if (o.copa && o.copa.boton("start")) return; if (o.solo) o.solo.boton("start"); else { const e = o.estado(); if (e.fase !== "lobby" && e.fase !== "fin") toque(teclados[0].id, teclados[0].nombre, "start"); else o.alEmpezar(); } return; }
    if (o.solo && ev.target && ev.target.tagName === "BUTTON") return; // Espacio sobre un botón enfocado es de ese botón
    for (const t of teclados) {
      const gesto = o.juego === "cuarto" && Object.keys(FLECHA).find(dir => t[`${dir}Gesto`] === ev.code);
      const cruz = o.juego === "martillazo" && ["arriba", "abajo", "izq", "der"].find(k => t[k] === ev.code);
      const b = gesto ? gesto : cruz || ["a", "b", "x", "y", "lb", "rb", "lt", "agarrar"].find(k => t[k] === ev.code);
      if (b) { ev.preventDefault(); if (o.solo) o.solo.conTeclas(); toque(t.id, t.nombre, b); }
      if ([t.arriba, t.abajo, t.izq, t.der].includes(ev.code)) ev.preventDefault();
    }
  }, true);
  addEventListener("keyup", ev => teclas.delete(ev.code));
  addEventListener("blur", () => teclas.clear());

  // ---------- Controles (Gamepad API) ----------
  const padAntes = new Map(); // índice → Set de botones apretados
  // La rueda de movimientos de quien juega con su perfil: en el celular va en el mando; aquí, en la pantalla.
  let rueda = null, caja = null, hacia = null, desde = 0;
  const cerrarRueda = () => { if (rueda && !caja.hidden) rueda.quitar(); };
  const sinRueda = () => { const e = o.estado(); return !!e.pausa || e.fase === "fin"; };
  function hacerRueda() {
    if (!rueda) {
      caja = document.createElement("div"); caja.className = "rueda en-tv"; caja.hidden = true; caja.setAttribute("role", "menu"); caja.setAttribute("aria-label", "Movimientos de tu personaje"); document.body.append(caja);
      rueda = crearRueda({ en: caja, acciones: () => o.acciones(YO), enviar: (tipo, d) => mandar(YO, tipo, d), vibrar: () => {}, abrir: () => { caja.hidden = false; }, cerrar: () => { caja.hidden = true; } });
    }
    return rueda;
  }
  function abrirRueda() {
    if (!dentro(YO) || !CON_PALANCA.has(o.juego) || sinRueda()) return;
    hacerRueda().pintar(); caja.hidden = false;
  }
  /** Un botón del control de quien juega con su perfil. `b` ya viene con sus cambios del juego; `fisico`, como está en el control. */
  function delDueno(b, fisico) {
    const m = delMenu(fisico, ajustesMando().menus);
    if (caja && !caja.hidden && !(rueda.esRapida() && !FLECHA[fisico] && b !== "sel")) { // con la rueda abierta los botones la manejan, como en el celular
      if (FLECHA[fisico]) rueda.flecha(FLECHA[fisico]);
      else if (b === "sel" || m === "sel" || m === "start") cerrarRueda();
      else if (m === "o" || m === "l1") rueda.volver(); else if (m === "x") rueda.aceptar(); else if (m === "c") rueda.repetir();
      return;
    }
    if (o.menu.hay()) { if (b === "start" || ["x", "o", "arr", "aba", "izq", "der"].includes(m)) o.menu.ir(b === "start" ? "start" : m); return; }
    if (b === "sel") return abrirRueda();
    toque(YO, "", b);
  }
  /** En las opciones de la pantalla la palanca avanza de una en una; sostenida, repite. */
  function menuConPalanca(x, z) {
    const va = Math.hypot(x, z) < .5 ? null : Math.abs(x) > Math.abs(z) ? (x > 0 ? "der" : "izq") : z > 0 ? "aba" : "arr", t = performance.now();
    if (!va) { hacia = null; return; }
    if (va === hacia && t - desde < 450) return;
    hacia = va; desde = t; o.menu.ir(va);
  }
  function cuadro() {
    // Teclado: palanca con las 4 direcciones y botones sostenidos.
    for (const t of teclados) {
      const ap = new Set(["a", "b", "lb", "rb"].filter(k => teclas.has(t[k])));
      const x = (teclas.has(t.der) ? 1 : 0) - (teclas.has(t.izq) ? 1 : 0), z = (teclas.has(t.abajo) ? 1 : 0) - (teclas.has(t.arriba) ? 1 : 0);
      const l = Math.hypot(x, z) || 1;
      aportar(t.id, ap, x / l, z / l);
    }
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].map(enOrden) : [];
    if (caja && !caja.hidden && sinRueda()) cerrarRueda();
    const primero = pads.findIndex(p => p && p.connected);
    if (mio) document.body.classList.toggle("con-control", primero >= 0); // sin control vuelven los botones de la pantalla
    pads.forEach((p, i) => {
      if (!p || !p.connected) return;
      const id = o.solo || (mio && i === primero) ? YO : "pc-control" + (i + 1), nombre = "Control " + (i + 1);
      const s = de(id), suyo = id === YO, ajustes = ajustesMando(), enMenu = suyo && o.menu.hay();
      const fisicos = new Set(BOTONES.filter(k => p.buttons[PAD[k]] && (p.buttons[PAD[k]].pressed || p.buttons[PAD[k]].value > 0.5)));
      const logico = b => suyo ? enElJuego(b, ajustes.juego, o.juego === "martillazo") : b, ap = new Set([...fisicos].map(logico));
      const antes = padAntes.get(i) || new Set(), dar = (b, fisico) => (suyo ? delDueno(b, fisico) : toque(id, nombre, b));
      for (const fisico of fisicos) {
        if (antes.has(fisico)) continue;
        if (o.solo) o.solo.conTeclas();
        const b = logico(fisico);
        // △ con dos poderes: al soltar sale el primero; sostenido, el segundo.
        if (b === "y" && o.juego === "cuarto" && !enMenu && !(suyo && caja && !caja.hidden && !rueda.esRapida()) && o.dosPoderes(id)) s.poderDesde = performance.now();
        else dar(b, fisico);
      }
      if (s.poderDesde) {
        if (!ap.has("y")) { s.poderDesde = 0; toque(id, nombre, "y"); }
        else if (performance.now() - s.poderDesde > SOSTEN_MS) { s.poderDesde = 0; toque(id, nombre, "lt"); }
      }
      padAntes.set(i, fisicos);
      // Stick izquierdo con zona muerta. En los juegos de palanca la cruceta hace gestos, así que ahí no mueve.
      const [izq, der] = suyo && ajustes.zurdo ? [2, 0] : [0, 2]; // las palancas cambian de lado, como en el celular
      let x = p.axes[izq] || 0, z = p.axes[izq + 1] || 0;
      s.derechaX = p.axes[der] || 0; s.derechaZ = p.axes[der + 1] || 0;
      if (enMenu) { menuConPalanca(x, z); aportar(id, new Set(), 0, 0); return; }
      if (Math.hypot(x, z) < 0.2) x = z = 0;
      if (!CON_PALANCA.has(o.juego) && !x && !z) { x = (ap.has("der") ? 1 : 0) - (ap.has("izq") ? 1 : 0); z = (ap.has("abajo") ? 1 : 0) - (ap.has("arriba") ? 1 : 0); }
      const l = Math.hypot(x, z);
      if (l > 1) { x /= l; z /= l; }
      aportar(id, ap, x, z);
    });
    if (o.solo || mio) {
      if (tactilAhora) tactilAhora();
      const y = junto; junto = { ap: new Set(), x: 0, z: 0 };
      sostener(YO, y.ap, y.x, y.z);
    }
    // Los de esta computadora siempre «dan señal» (no se van por falta de pings como un celular).
    o.jugadores.forEach(j => { if (j.id.startsWith("pc-")) j.visto = Date.now(); });
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);

  // ---------- Botones en la pantalla (ALV PARTY sin Pantalla: este aparato muestra el juego y también es mando) ----------
  // ?tactil=1 (lo pone el anfitrión): entra solo con su nombre y personaje, y lleva sus botones encima del juego.
  const q = new URLSearchParams(location.search);
  if (o.solo || q.get("tactil") === "1") {
    const id = YO, nombre = (q.get("nombre") || "Yo").replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, 16) || "Yo";
    const personaje = /^[a-z0-9-]{1,40}$/.test(q.get("personaje") || "") ? q.get("personaje") : "";
    const pide = setInterval(() => { if (dentro(id)) clearInterval(pide); else entrar(id, nombre, personaje); }, 1500);
    entrar(id, nombre, personaje);
    // Con el dedo sostenido, Android abre su menú de texto o de imagen y corta el toque.
    addEventListener("contextmenu", e => e.preventDefault());
    const ap = new Set(); let px = 0, pz = 0;
    const capa = document.createElement("div");
    const palanca = CON_PALANCA.has(o.juego), cruz = o.juego === "martillazo";
    capa.className = "tactil" + (palanca ? "" : cruz ? " con-cruz" : " un-boton");
    // Jugando solo, los botones dicen qué hacen.
    const VERBO = { bala: "{x} Salta", desenfunda: "{o} Dispara", paracaidas: "{x} Abre", alto: "{x} Corre", cuarto: "{x} Salta", piso: "{x} Salta" };
    const primario = UN_BOTON_PRIORIDAD[o.juego] || "a";
    const [la, lb] = o.solo ? [VERBO[o.juego] || "{x}", "{o} Golpe"] : ["{x}", "{o}"];
    capa.innerHTML = conBotones((palanca ? '<div class="t-zona"><div class="t-palanca"><i></i></div></div>' : "")
      + '<div class="t-botones' + (palanca ? " pelea" : "") + '">' + (palanca ? '<button type="button" data-b="lb">{l1} Apuntar</button><button type="button" data-b="rb">{r1} Cubrir</button><button type="button" data-b="agarrar">Agarre</button>' : "") + (o.juego === "cuarto" ? '<button type="button" data-b="y">{t} Poder</button><button type="button" data-b="x">{c} Patada</button>' : "") + (palanca ? `<button type="button" data-b="b">${lb}</button>` : "") + `<button type="button" data-b="${primario}" class="t-a">${la}</button></div>`);
    if (cruz) {
      capa.innerHTML = `<div class="cruz">${cruzDeBotones()}</div>`;
      const cabe = matchMedia("(hover:hover) and (pointer:fine)"), ver = () => { const v = !cabe.matches || !o.solo; document.body.classList.toggle("con-cruz", v); capa.hidden = !v; dispatchEvent(new Event("resize")); };
      cabe.addEventListener("change", ver); setTimeout(ver);
    }
    document.body.appendChild(capa);
    const est = document.createElement("style");
    est.textContent = `body[data-fase=fin] .tactil,.con-control .tactil{display:none!important}
.tactil{position:fixed;inset:auto 0 0 0;height:42vh;z-index:30;pointer-events:none;display:flex;justify-content:space-between;align-items:flex-end;padding:0 18px 22px}
.tactil button{pointer-events:auto;touch-action:none;width:84px;height:84px;border-radius:50%;border:4px solid #000;background:#3cb043;color:#fff;font:italic 800 34px "Barlow Condensed",sans-serif;text-transform:uppercase;box-shadow:0 5px 0 #000;margin-left:14px;opacity:.9}
.tactil button[data-b=b]{background:#e8412c;width:70px;height:70px;font-size:28px}
.tactil .t-a{width:104px;height:104px;font-size:42px}
.tactil button.on{transform:translateY(4px);box-shadow:0 1px 0 #000}
.tactil .t-zona{pointer-events:auto;touch-action:none;width:44vw;height:100%;position:relative}
.tactil .t-palanca{position:absolute;left:50%;top:60%;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;background:rgba(255,255,255,.12);border:3px solid rgba(255,255,255,.35)}
.tactil .t-palanca i{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:#fff;opacity:.85}
.tactil .t-botones{margin-left:auto;display:flex;align-items:flex-end}
.tactil .t-botones.pelea{display:grid;grid-template-columns:repeat(3,auto);gap:14px 10px;align-items:end;justify-items:stretch}
.tactil .pelea [data-b=lb]{grid-area:1/1}.tactil .pelea [data-b=rb]{grid-area:1/2}.tactil .pelea [data-b=y]{grid-area:1/3}.tactil .pelea [data-b=agarrar]{grid-area:2/1}.tactil .pelea [data-b=x]{grid-area:2/2}.tactil .pelea [data-b=b]{grid-area:2/3}.tactil .pelea [data-b=a]{grid-area:3/2/4/4}
.tactil .pelea button,.solo .tactil .pelea button{margin:0;min-width:0;width:auto;height:clamp(46px,12vh,64px);padding:0 clamp(8px,1.4vw,18px);font-size:clamp(16px,2.4vw,24px);border-radius:12px}
.solo .tactil .pelea [data-b=b]{background:var(--btn-o-c);color:var(--btn-o-t);box-shadow:0 8px 0 var(--btn-o-o)}.solo .tactil .pelea [data-b=x]{background:var(--btn-c-c);color:var(--btn-c-t);box-shadow:0 8px 0 var(--btn-c-o)}
.solo .tactil .pelea [data-b=y]{background:var(--btn-t-c);color:var(--btn-t-t);box-shadow:0 8px 0 var(--btn-t-o)}`;
    document.head.appendChild(est);
    capa.querySelectorAll("button").forEach(b => {
      b.addEventListener("pointerdown", e => { e.preventDefault(); ap.add(b.dataset.b); b.classList.add("on"); toque(id, nombre, b.dataset.b); b.setPointerCapture(e.pointerId); });
      const suelta = () => { ap.delete(b.dataset.b); b.classList.remove("on"); };
      b.addEventListener("pointerup", suelta); b.addEventListener("pointercancel", suelta); b.addEventListener("lostpointercapture", suelta);
    });
    if (palanca) {
      const zona = capa.querySelector(".t-zona"), base = capa.querySelector(".t-palanca"), bola = base.querySelector("i");
      let dedo = null;
      const mover = e => {
        const r = base.getBoundingClientRect(), R = 60;
        let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; }
        bola.style.transform = `translate(${dx}px,${dy}px)`; px = dx / R; pz = dy / R;
      };
      zona.addEventListener("pointerdown", e => { dedo = e.pointerId; zona.setPointerCapture(dedo); mover(e); });
      zona.addEventListener("pointermove", e => { if (e.pointerId === dedo) mover(e); });
      const soltar = e => { if (e.pointerId !== dedo) return; dedo = null; px = 0; pz = 0; bola.style.transform = ""; };
      zona.addEventListener("pointerup", soltar); zona.addEventListener("pointercancel", soltar);
    }
    if (o.solo) {
      tactilAhora = () => aportar(id, ap, px, pz);
      // Un solo botón: vale tocar en cualquier parte de la pantalla.
      if (!palanca && !cruz) {
        const dedos = new Set();
        addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest("button,a,.so-fin,.so-velo,.co-carta,.co-tabla,.pausa-tv")) return; dedos.add(e.pointerId); ap.add(primario); toque(id, nombre, primario); });
        const fuera = e => { if (dedos.delete(e.pointerId) && !dedos.size) ap.delete(primario); };
        addEventListener("pointerup", fuera); addEventListener("pointercancel", fuera);
      }
      const teclas = matchMedia("(hover:hover) and (pointer:fine)").matches;
      if (teclas || !palanca && !cruz) {
        const ay = document.createElement("div"); ay.className = teclas ? "so-ayuda" : "so-ayuda dedo";
        ay.textContent = conBotones(cruz ? "Flechas o WASD: ↑ {t} · ← {c} · → {o} · ↓ {x}" : !teclas ? `${o.juego === "alto" ? "Deja apretada" : "Toca"} la pantalla: ${la}` : palanca ? o.juego === "cuarto" ? "WASD: moverte · I/J/L/K: gestos · Espacio: {x} salto · F: {o} golpe · Q: {c} patada · V: agarre · E: {t} poder · G: segundo poder · C: apuntar · R: cubrirse" : "WASD o flechas: moverte · Espacio: {x} salto · F: {o} golpe" : `${o.juego === "alto" ? "Deja apretado Espacio" : "Espacio"} o clic: ${la}`);
        document.body.appendChild(ay); if (teclas) o.solo.conTeclas();
      }
    } else if (mio) tactilAhora = () => aportar(id, ap, px, pz);
    else (function tactil() { sostener(id, ap, px, pz); requestAnimationFrame(tactil); })();
  }

  /** Texto de ayuda para el panel de la sala. */
  return {
    entrar,
    ayuda: "En esta computadora: conecta un control y presiona A para entrar, o usa el teclado (Espacio o L). Enter abre pausa o empieza.",
  };
}
