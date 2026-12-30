// Radar de la Arena: el mapa chico, el mapa completo del panel, las marcas del equipo y los pasos. Las reglas, en arena-radar.ts.
import { pintaCalles } from "./arena-calles-dibujo.js";
import { PISOS_PUERTO } from "/src/personajes/minijuegos/arena-zonas.ts";
import { CAJAS, CALLES, LUGARES, MAPA, MEDIO } from "/src/personajes/minijuegos/arena-mapa.ts";
import { naveEn } from "/src/personajes/minijuegos/arena.ts";
import { acomodaNombres, enRadar, haciaDonde, leeMarcas, oyePaso, pideMarca, RADAR, sinMarcas } from "/src/personajes/minijuegos/arena-radar.ts";
import { enOrden } from "/src/app/controlFisico.ts";
import { COLORES } from "./arena-mundo.js";
import { planoMexico } from "./arena-mexico.js";
import { planoValle } from "./arena-valle.js";

const T = window.THREE, TAU = Math.PI * 2, NOCHE = "#0d0e1a", MARCA = "#ff9a2e", REUNION = "#37e0ff";

/** El dibujo fijo del mapa: piso, caminos y todo lo que estorba con su sombra, para que se note el relieve. Arriba es +z y la derecha -x. */
function pintaFondo(lado) {
  const c = document.createElement("canvas"); c.width = c.height = lado; const g = c.getContext("2d"), k = lado / (2 * MEDIO);
  const r = (x, z, w, d, color) => { g.fillStyle = color; g.fillRect((MEDIO - x - w) * k, (MEDIO - z - d) * k, w * k, d * k); };
  if (MAPA === "puerto") {
    r(-MEDIO, -MEDIO, 2 * MEDIO, 2 * MEDIO, "#59626c"); r(54, -44, 46, 92, "#57a04f"); r(-100, -44, 46, 92, "#57a04f"); r(54, -100, 46, 46, "#68ab58"); r(54, 54, 46, 46, "#b08d5b"); r(-42, 56, 84, 44, "#a9a394"); r(-42, -100, 84, 40, "#8b8272"); r(-100, -100, 46, 46, "#7d848b");
    // Las calles: la vuelta alrededor del puerto, la del barrio, la del centro y la pista.
    r(47, -78, 53, 12, "#43484f"); r(-42, 69.5, 84, 6, "#43484f"); r(-78, -100, 24, 46, "#474c53");
    g.save(); g.translate(lado, lado); g.rotate(Math.PI); g.scale(k, k); g.translate(MEDIO, MEDIO); for (const [x, z, w, d, color] of PISOS_PUERTO) { g.fillStyle = color; g.fillRect(x, z, w, d); } pintaCalles(g, CALLES, null, "#43484f"); g.restore();
  } else { // México y El valle ya tienen su piso pintado (con calles y caminos): se usa el mismo, volteado.
    const img = MAPA === "mexico" ? planoMexico(1024, { nubes: () => 0 })[0].image : planoValle(1024);
    g.save(); g.translate(lado, lado); g.rotate(Math.PI); g.drawImage(img, 0, 0, lado, lado); g.restore();
  }
  for (const b of CAJAS.filter(b => b.tipo !== "auto").sort((a, b) => a.y + a.h - b.y - b.h)) {
    const alto = b.y + b.h, sombra = Math.min(7, alto * 0.45) * k, arbol = b.tipo === "arbol";
    const x = (MEDIO - b.x - b.w / 2) * k, y = (MEDIO - b.z - b.d / 2) * k, w = b.w * k, d = b.d * k, X = (MEDIO - b.x) * k, Y = (MEDIO - b.z) * k;
    const forma = (dx, color) => { g.fillStyle = color; if (arbol) { g.beginPath(); g.arc(X + dx, Y + dx, 1.9 * k, 0, TAU); g.fill(); } else g.fillRect(x + dx, y + dx, w, d); };
    forma(sombra, "rgba(8,10,20,.28)"); forma(0, arbol ? (b.color === 14 ? "#8a55c4" : MAPA === "valle" && b.color === 11 ? "#c98a24" : "#2f7a46") : COLORES[b.color]);
    forma(0, `rgba(255,255,255,${Math.max(0, Math.min(0.32, (alto - 2) / 30)).toFixed(3)})`); // más alto, más claro
    if (arbol) { g.fillStyle = "rgba(255,255,255,.2)"; g.beginPath(); g.arc(X - 0.5 * k, Y - 0.5 * k, 0.9 * k, 0, TAU); g.fill(); }
    else if (w > 3 && d > 3) { // pieza: filo claro arriba, filo oscuro abajo y sus botones
      g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.moveTo(x, y + d); g.lineTo(x, y); g.lineTo(x + w, y); g.stroke(); g.strokeStyle = "rgba(13,14,26,.6)"; g.beginPath(); g.moveTo(x, y + d); g.lineTo(x + w, y + d); g.lineTo(x + w, y); g.stroke();
      const paso = 2.4 * k, nx = Math.floor(w / paso), ny = Math.floor(d / paso);
      for (let i = 0; i < nx; i++) for (let n = 0; n < ny; n++) { const px = x + (w - nx * paso) / 2 + (i + 0.5) * paso, py = y + (d - ny * paso) / 2 + (n + 0.5) * paso; for (const [o, col] of [[1.2, "rgba(13,14,26,.3)"], [0, "rgba(255,255,255,.3)"]]) { g.fillStyle = col; g.beginPath(); g.arc(px + o, py + o, 0.6 * k, 0, TAU); g.fill(); } }
    }
  }
  return c;
}
function enGris(de) {
  const c = document.createElement("canvas"); c.width = de.width; c.height = de.height; const g = c.getContext("2d"); g.drawImage(de, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), p = im.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = Math.min(255, (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) * 1.05);
  g.putImageData(im, 0, 0); return c;
}

/**
 * `info()` da lo de este cuadro: { sigue, yo, yaw, tam, cofres, rival, oculto, enJuego, manda, gente, equipoDe }.
 * `audio()` da { ctx, ruido } o nada. `enviar(d, para)` manda un «radar» por el canal. `abre()` abre el mapa completo.
 */
export function crearRadar({ scene, camera, panel, graficos, guardado, info, audio, enviar, abre }) {
  const $ = id => document.getElementById(id), nodo = (t, props = {}, ...hijos) => { const el = Object.assign(document.createElement(t), props); el.append(...hijos); return el; };
  const fondo = pintaFondo(MEDIO > 200 ? 2048 : 1024); let gris = null, bn = guardado("alv-arena-mapa-bn") === "si";
  graficos.propio("mapa-bn", "Mapa", () => (bn ? "Blanco y negro" : "A color"), () => { bn = !bn; guardado("alv-arena-mapa-bn", bn ? "si" : "no"); });
  let vista = null, suministros = [], marcas = sinMarcas();
  const disparos = new Map(), andado = new Map(), pisadas = new Map();

  // ---------- Marcas del equipo ----------
  const equipos = new Map(); // solo en quien lleva la partida
  const claveDe = (i, id) => (i.tam > 1 ? i.equipoDe(id) : id);
  function reparte(i, clave) {
    const m = equipos.get(clave);
    for (const g of i.gente) if (!g.cpu && claveDe(i, g.id) === clave) { if (g.id === i.yo) marcas = m; else enviar({ m: m.m, r: m.r }, g.id); }
  }
  function pide(id, d) {
    const i = info(); if (!i.manda || !i.gente.some(g => g.id === id)) return;
    const clave = claveDe(i, id); equipos.set(clave, pideMarca(equipos.get(clave) || sinMarcas(), d, MEDIO)); reparte(i, clave);
  }
  const pone = d => { const i = info(); if (i.manda) pide(i.yo, d); else enviar(d); };
  // Por si un aviso se pierde en el camino, se repiten cada tanto.
  setInterval(() => { const i = info(); if (i.manda && i.enJuego) for (const clave of equipos.keys()) reparte(i, clave); }, 3000);

  // ---------- Dibujo ----------
  /** Pinta el mapa centrado en (cx, cz) del mundo, a `s` puntos por metro. `u` es el tamaño de los dibujitos. */
  function dibuja(g, W, H, cx, cz, s, u, todo, pocos = 0) {
    const i = info(), v = vista, X = x => W / 2 + (cx - x) * s, Y = z => H / 2 + (cz - z) * s;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = bn ? "#444" : "#2f6f9a"; g.fillRect(0, 0, W, H);
    g.drawImage(bn ? (gris ||= enGris(fondo)) : fondo, X(MEDIO), Y(MEDIO), 2 * MEDIO * s, 2 * MEDIO * s);
    const [zx, zz, r, x1, z1, r1] = v.zona;
    g.fillStyle = "rgba(106,40,220,.5)"; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(X(zx) + r * s, Y(zz)); g.arc(X(zx), Y(zz), Math.max(0, r * s), 0, TAU, true); g.fill("evenodd");
    g.strokeStyle = "#fff"; g.lineWidth = 4 * u; g.setLineDash([12 * u, 8 * u]); g.beginPath(); g.arc(X(x1), Y(z1), Math.max(1, r1 * s), 0, TAU); g.stroke(); g.setLineDash([]);
    const punto = (x, y, radio, color, borde = NOCHE) => { g.fillStyle = color; g.strokeStyle = borde; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(x, y, radio, 0, TAU); g.fill(); g.stroke(); };
    // Lo que queda fuera del cuadro se arrima a la orilla.
    const orilla = (x, y, m) => [Math.max(m, Math.min(W - m, x)), Math.max(m, Math.min(H - m, y))];
    i.cofres.forEach((c, n) => { if (v.cofres[n] === 1) return; const l = (bn ? 13 : 8) * u; g.fillStyle = bn ? "#ffd400" : "#ffcf2e"; g.strokeStyle = NOCHE; g.lineWidth = 2 * u; g.fillRect(X(c.x) - l / 2, Y(c.z) - l / 2, l, l); g.strokeRect(X(c.x) - l / 2, Y(c.z) - l / 2, l, l); });
    // Cajas de héroe: estrella azul. Las armas tiradas, un punto.
    for (const [, x, , z, a] of v.sueltas) {
      if (a >= 0) { punto(X(x), Y(z), 7 * u, "#8fd0ff"); continue; }
      const [ex, ey] = orilla(X(x), Y(z), 12 * u), l = 19 * u; g.beginPath();
      for (let n = 0; n < 10; n++) { const q = -Math.PI / 2 + n * Math.PI / 5, d = n % 2 ? l * 0.45 : l; g.lineTo(ex + Math.cos(q) * d, ey + Math.sin(q) * d); }
      g.closePath(); g.fillStyle = "#8fd0ff"; g.strokeStyle = NOCHE; g.lineWidth = 5 * u; g.stroke(); g.fill();
    }
    for (const a of v.au || []) if (!a[13] && a.slice(14).every(q => q < 0)) { // autos que puedes tomar
      g.save(); g.translate(X(a[3]), Y(a[5])); g.rotate(-a[6]); g.fillStyle = "#fff"; g.strokeStyle = NOCHE; g.lineWidth = 2 * u; g.beginPath(); g.rect(-4 * u, -7 * u, 8 * u, 14 * u); g.fill(); g.stroke(); g.fillStyle = NOCHE; g.fillRect(-3 * u, -3 * u, 6 * u, 3 * u); g.restore();
    }
    // Nombres sin encimarse; en la nave dejan libre la línea de la ruta.
    const ruta = todo && v.ruta, evita = [[W / 2, -H, W * 3, 2 * H], [W / 2, 2 * H, W * 3, 2 * H], [-W, H / 2, 2 * W, H * 3], [2 * W, H / 2, 2 * W, H * 3]].map(([x, y, w, h]) => ({ x, y, w, h })); // lo de fuera del cuadro también estorba
    if (ruta) for (let n = 0; n <= 40; n++) { const [a, b, c, d] = ruta; evita.push({ x: X(a + (c - a) * n / 40), y: Y(b + (d - b) * n / 40), w: 8 * u, h: 8 * u }); }
    g.font = `italic 800 ${Math.round(27 * u)}px 'Barlow Condensed',sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 6 * u; g.strokeStyle = NOCHE;
    const lista = [...LUGARES.map(l => ({ n: l.n, x: l.x, z: l.z, color: "#fff" })), ...suministros.map(p => ({ n: p.nombre, x: p.x, z: p.z, color: p.color, sube: 26 * u }))].filter(l => X(l.x) > 0 && X(l.x) < W && Y(l.z) > 0 && Y(l.z) < H).filter((l, n, t) => !pocos || l.sube || !t.slice(0, n).some(o => !o.fuera && Math.hypot(X(o.x) - X(l.x), (Y(o.z) - Y(l.z)) * 2) < pocos) || (l.fuera = true, false));
    const cajas = acomodaNombres(lista.map(l => { const w = g.measureText(l.n).width + 6 * u, [x, y] = orilla(X(l.x), Y(l.z) - (l.sube || 0), 0); return { x: Math.max(w / 2, Math.min(W - w / 2, x)), y: Math.max(14 * u, Math.min(H - 14 * u, y)), w, h: 28 * u }; }), evita);
    cajas.forEach((c, n) => { g.fillStyle = "rgba(13,14,26,.82)"; g.beginPath(); for (const [a, b] of [[-0.5, -1], [0.5, -1], [0.5, 1], [-0.5, 1]]) g.lineTo(c.x + a * c.w - b * 3 * u, c.y + b * c.h / 2); g.fill(); g.fillStyle = lista[n].color; g.fillText(lista[n].n, c.x, c.y); });
    for (const p of suministros) punto(...orilla(X(p.x), Y(p.z), 10 * u), 10 * u, p.color, "#fff");
    if (ruta) { const [a, b, c, d] = ruta, n = naveEn(ruta, v.t); g.strokeStyle = "#ffcf2e"; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)); g.stroke(); if (n.k < 1.1) punto(X(n.x), Y(n.z), 11 * u, "#ffcf2e"); }
    // Marcas y punto de reunión.
    for (const [x, z] of marcas.m) { const [a, b] = orilla(X(x), Y(z), 12 * u); g.fillStyle = MARCA; g.strokeStyle = NOCHE; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(a, b); g.arc(a, b - 18 * u, 10 * u, Math.PI * 0.75, Math.PI * 0.25); g.closePath(); g.stroke(); g.fill(); }
    if (marcas.r) { const [a, b] = orilla(X(marcas.r[0]), Y(marcas.r[1]), 14 * u); g.strokeStyle = NOCHE; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - 30 * u); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 3 * u; g.stroke(); g.fillStyle = REUNION; g.strokeStyle = NOCHE; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(a, b - 30 * u); g.lineTo(a + 20 * u, b - 23 * u); g.lineTo(a, b - 15 * u); g.closePath(); g.fill(); g.stroke(); }
    const sigue = i.sigue;
    if (i.tam > 1) for (const j of v.j) if (j.id !== sigue?.id && j.vivo && j.ca !== 1 && !i.rival(j.id)) punto(...orilla(X(j.x), Y(j.z), 9 * u), 7 * u, j.no ? "#ff5b52" : "#7df0a0");
    if (sigue && v.fase === "juego") for (const j of v.j) {
      if (!i.rival(j.id)) continue; const p = enRadar(sigue, visto(j), disparos.get(j.id), v.t); if (!p) continue;
      g.globalAlpha = 0.35 + 0.65 * p.fuerza; punto(X(p.x), Y(p.z), (bn ? 12 : 8) * u, "#ff2d20", bn ? "#fff" : NOCHE); g.globalAlpha = 1;
    }
    if (sigue) { g.save(); g.translate(X(sigue.x), Y(sigue.z)); g.rotate(-sigue.yaw); g.scale(u, u); g.fillStyle = "#fff"; g.strokeStyle = NOCHE; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -12); g.lineTo(9, 9); g.lineTo(0, 4); g.lineTo(-9, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  const visto = j => ({ x: j.x, y: j.y, z: j.z, vx: j.vx, vz: j.vz, al: j.al, ta: j.ta, ca: j.ca, vivo: j.vivo, piso: j.piso, vo: j.vo, invisible: info().oculto(j) });

  const chico = $("mapa"); chico.width = chico.height = 520; const gc = chico.getContext("2d");
  chico.onclick = () => abre();
  /** El mapa chico: en la nave y al caer, entero; en tierra, solo los alrededores. */
  function mapa(v) {
    vista = v; const { sigue } = info(), todo = !sigue || sigue.ca || !sigue.vivo, L = chico.width;
    dibuja(gc, L, L, todo ? 0 : sigue.x, todo ? 0 : sigue.z, todo ? L / (2 * MEDIO) : L * 1.05 / 100, todo ? 1.3 : 0.95, todo, L * 0.42);
  }

  // ---------- Mapa completo (ceja del panel) ----------
  let lienzo = null, gl = null, cx = 0, cz = 0, zoom = 2, modo = "marca", botonModo = null;
  const escala = () => Math.min(lienzo.width, lienzo.height) / (2 * MEDIO) * zoom;
  const mueve = (dx, dz) => { cx = Math.max(-MEDIO, Math.min(MEDIO, cx + dx)); cz = Math.max(-MEDIO, Math.min(MEDIO, cz + dz)); };
  const acerca = k => { zoom = Math.max(1, Math.min(8, zoom * k)); };
  /** `pasos`: metros hacia la derecha y hacia arriba de la pantalla. */
  const empuja = (derecha, arriba) => mueve(-derecha, arriba);
  const paso12 = () => Math.min(lienzo.width, lienzo.height) / escala() / 12;
  const borra = (x, z) => pone({ op: "borra", x, z, radio: 22 * (devicePixelRatio || 1) / escala() });
  const marca = (op, x = cx, z = cz) => (op === "borra" ? borra(x, z) : pone({ op, x, z }));
  const cambiaModo = () => { modo = modo === "marca" ? "reunion" : modo === "reunion" ? "borra" : "marca"; botonModo.textContent = { marca: "Tocar: marca", reunion: "Tocar: reunión", borra: "Tocar: borrar" }[modo]; };
  const TECLAS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], izq: [-1, 0], der: [1, 0], arriba: [0, 1], abajo: [0, -1] };
  function mando(b) {
    if (!lienzo) return false;
    if (TECLAS[b]) empuja(TECLAS[b][0] * paso12(), TECLAS[b][1] * paso12());
    else if (["a", "Space", "Enter"].includes(b)) marca("marca");
    else if (["x", "KeyR"].includes(b)) marca("reunion");
    else if (["y", "Delete", "Backspace"].includes(b)) marca("borra");
    else if (["rt", "Equal", "NumpadAdd"].includes(b)) acerca(1.4);
    else if (["lt", "Minus", "NumpadSubtract"].includes(b)) acerca(1 / 1.4);
    else return false;
    return true;
  }
  function entra(cuerpo) {
    const { sigue } = info(); cx = sigue?.x ?? 0; cz = sigue?.z ?? 0; zoom = MEDIO / 110; modo = "marca";
    lienzo = nodo("canvas", { id: "radar-lienzo" }); lienzo.setAttribute("aria-label", "Mapa completo"); gl = lienzo.getContext("2d");
    const boton = (t, f, titulo) => nodo("button", { textContent: t, onclick: f, tabIndex: -1, title: titulo || t });
    botonModo = boton("Tocar: marca", cambiaModo, "Cambia lo que hace un toque");
    const ayuda = (clase, t) => nodo("span", { className: clase, textContent: t });
    cuerpo.append(lienzo, nodo("div", { id: "radar-barra" }, botonModo, boton("−", () => acerca(1 / 1.4), "Alejar"), boton("+", () => acerca(1.4), "Acercar"), boton("Limpiar", () => pone({ op: "limpia" })), boton("Cerrar", () => panel.cierra()),
      ayuda("con-mando", "Palanca mueve · RT/LT acerca · A marca · X reunión · Y borra"), ayuda("con-teclas", "Flechas o arrastra · rueda o +/− · clic o Espacio marca · R reunión · Supr borra")));
    // Arrastrar mueve, pellizcar acerca y un toque sin arrastrar pone o quita. Nada de esto debe llegar a la cámara.
    const dedos = new Map(); let movido = 0;
    const px = e => { const r = lienzo.getBoundingClientRect(), k = lienzo.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    lienzo.onpointerdown = e => { e.stopPropagation(); try { lienzo.setPointerCapture(e.pointerId); } catch { /* sin captura */ } if (!dedos.size) movido = 0; dedos.set(e.pointerId, px(e)); };
    lienzo.onpointermove = e => {
      const de = dedos.get(e.pointerId); if (!de) return; e.stopPropagation(); const a = px(e), otro = [...dedos].find(([id]) => id !== e.pointerId)?.[1];
      if (otro) { const antes = Math.hypot(de[0] - otro[0], de[1] - otro[1]), ya = Math.hypot(a[0] - otro[0], a[1] - otro[1]); if (antes > 8) acerca(ya / antes); movido = 99; }
      else { movido += Math.hypot(a[0] - de[0], a[1] - de[1]); empuja((de[0] - a[0]) / escala(), (a[1] - de[1]) / escala()); }
      dedos.set(e.pointerId, a);
    };
    lienzo.onpointerup = e => {
      if (!dedos.delete(e.pointerId)) return; e.stopPropagation(); if (dedos.size || movido > 12) return;
      const [a, b] = px(e), s = escala(), x = cx - (a - lienzo.width / 2) / s, z = cz - (b - lienzo.height / 2) / s;
      if (Math.abs(x) <= MEDIO && Math.abs(z) <= MEDIO) marca(e.button === 2 ? "reunion" : modo, x, z);
    };
    lienzo.onpointercancel = e => dedos.delete(e.pointerId);
    lienzo.onwheel = e => { e.stopPropagation(); acerca(e.deltaY > 0 ? 1 / 1.25 : 1.25); };
  }
  function pintaGrande(dt) {
    if (!lienzo || !vista) return;
    const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(lienzo.clientWidth * k), H = Math.round(lienzo.clientHeight * k); if (!W || !H) return; if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
    const pad = enOrden([...(navigator.getGamepads?.() || [])].find(p => p?.connected) ?? null), eje = n => (Math.abs(pad?.axes[n] || 0) > 0.2 ? pad.axes[n] : 0), vel = Math.min(W, H) / escala() * dt * 0.9;
    empuja(eje(0) * vel, -eje(1) * vel);
    dibuja(gl, W, H, cx, cz, escala(), k * Math.max(0.55, Math.min(1, Math.min(lienzo.clientWidth, lienzo.clientHeight) / 520)), true);
    // La cruz del centro: ahí cae la marca.
    gl.strokeStyle = NOCHE; gl.lineWidth = 5 * k; const cruz = () => { gl.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { gl.moveTo(W / 2 + a * 7 * k, H / 2 + b * 7 * k); gl.lineTo(W / 2 + a * 18 * k, H / 2 + b * 18 * k); } gl.stroke(); }; cruz(); gl.strokeStyle = "#fff"; gl.lineWidth = 2 * k; cruz();
  }
  panel.ceja("mapa", "Mapa", { entra, sale() { lienzo = gl = null; }, mando, paso: pintaGrande });

  // ---------- En el mundo: un haz por marca, con su distancia ----------
  const caja = nodo("div", { id: "radar-mundo" }); $("hud").append(caja);
  const geo = new T.CylinderGeometry(1, 1, 90, 10, 1, true).translate(0, 45, 0), P = new T.Vector3();
  const haces = [...Array(RADAR.marcas + 1)].map((_, n) => {
    const reunion = n === RADAR.marcas, m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: reunion ? REUNION : MARCA, transparent: true, opacity: reunion ? 0.55 : 0.4, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false }));
    m.scale.set(reunion ? 0.6 : 0.3, 1, reunion ? 0.6 : 0.3); m.visible = false; scene.add(m); const el = nodo("b", { className: reunion ? "reunion" : "", hidden: true }); caja.append(el); return { m, el };
  });
  function pintaHaces() {
    const { sigue, enJuego } = info(), X = innerWidth, Y = innerHeight;
    haces.forEach(({ m, el }, n) => {
      const p = enJuego ? (n === RADAR.marcas ? marcas.r : marcas.m[n]) : null; m.visible = !!p; el.hidden = !p || !sigue || panel.abierto; if (!p) return;
      m.position.set(p[0], 0, p[1]); m.material.opacity = (n === RADAR.marcas ? 0.55 : 0.4) * Math.max(0.1, Math.min(1, Math.hypot(p[0] - camera.position.x, p[1] - camera.position.z) / 25)); // de cerca no debe tapar
      if (el.hidden) return;
      P.set(p[0], 4, p[1]).project(camera); if (P.z > 1) { P.x *= -1; P.y = -1; }
      el.style.transform = `translate(${Math.max(n === RADAR.marcas ? 78 : 40, Math.min(X - (n === RADAR.marcas ? 78 : 40), (P.x + 1) / 2 * X)).toFixed(0)}px,${Math.max(Y * 0.2, Math.min(Y * 0.7, (1 - P.y) / 2 * Y)).toFixed(0)}px)`;
      const t = `${n === RADAR.marcas ? "Reunión · " : ""}${Math.round(Math.hypot(p[0] - sigue.x, p[1] - sigue.z))} m`; if (el.textContent !== t) el.textContent = t;
    });
  }

  // ---------- Pasos: suenan de su lado y dejan una huella alrededor de la mira ----------
  const huellas = nodo("div", { id: "pasos" }); $("hud").append(huellas);
  function suena(a, angulo, fuerza) {
    const son = audio(); if (!son) return; const { ctx, ruido } = son, t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lado = ctx.createStereoPanner?.();
    s.buffer = ruido; f.type = "lowpass"; f.frequency.value = (Math.cos(angulo) < 0 ? 380 : 800) * (0.5 + fuerza); g.gain.setValueAtTime(0.5 * a * (0.25 + 0.75 * fuerza), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    s.connect(f).connect(g); if (lado) { lado.pan.value = Math.sin(angulo); g.connect(lado).connect(ctx.destination); } else g.connect(ctx.destination); s.start(t); s.stop(t + 0.1);
  }
  function pasos(dt) {
    const { sigue, yaw, rival, enJuego } = info(); if (!enJuego || !sigue) return;
    for (const j of vista.j) {
      if (!rival(j.id)) continue; const fuerza = oyePaso(sigue, visto(j)); if (!fuerza) { andado.delete(j.id); continue; }
      let m = (andado.get(j.id) ?? 1.4) + Math.hypot(j.vx, j.vz) * dt;
      if (m >= 2) {
        m = 0; const a = haciaDonde(sigue, yaw, j); suena(j.al < 2.2 * j.ta ? 0.5 : 1, a, fuerza);
        const h = nodo("i"); h.style.setProperty("--a", a.toFixed(2) + "rad"); h.style.setProperty("--o", (0.35 + 0.65 * fuerza).toFixed(2)); h.onanimationend = () => h.remove(); pisadas.get(j.id)?.remove(); pisadas.set(j.id, h); huellas.append(h); // una por rival: varias juntas parecían una cadena
      }
      andado.set(j.id, m);
    }
  }

  return {
    mapa, pide,
    llega(d) { marcas = leeMarcas(d, MEDIO); },
    /** Cajas de suministros que el mapa debe enseñar: [{ x, z, color, nombre }]. */
    suministros(lista) { suministros = lista; },
    suceso(ev) {
      if (!vista || !(ev.k === "tiro" || ev.k === "rayon" || (ev.k === "ataque" && ev.a))) return;
      const j = vista.j.find(x => x.id === ev.j); if (j) disparos.set(ev.j, { x: j.x, z: j.z, t: vista.t });
    },
    paso(dt, v) { vista = v; pintaHaces(); pasos(dt); },
    limpia() { equipos.clear(); marcas = sinMarcas(); disparos.clear(); andado.clear(); pisadas.clear(); suministros = []; huellas.replaceChildren(); vista = null; },
  };
}
