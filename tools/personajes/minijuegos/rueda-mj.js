// La rueda de movimientos: en el celular va dentro del mando y, con un control de Xbox, en la pantalla (mandos-locales.js).
// Dos pasos con las mismas cuatro flechas (Elías, 27 dic 2026): la primera escoge (arriba festejo, derecha saludo, abajo
// derrota, izquierda baile) y la segunda hace uno de los cuatro de ahí. `acciones` da los de su personaje (acciones.ts);
// `enviar` manda «gesto» o «mov» como cualquier mando.
import { FLECHAS_ACCION, NOMBRE_FLECHA } from "/src/personajes/acciones.ts";
import "./rueda-mj.css";

/** Abierta con una flecha y sin escoger, se quita sola. */
const ESPERA_MS = 2600;
export function crearRueda({ en, acciones, enviar, vibrar, abrir, cerrar }) {
  const NS = "http://www.w3.org/2000/svg", ICONOS = "../../../arte/ui/gestos/";
  const R0 = 34, R1 = 96, HUECO = 3, ANG = { izq: 180, arr: 270, der: 0, aba: 90 };
  const DE = { arr: { c1: "#ffd84a", img: "gesto-victoria.webp" }, der: { c1: "#9be04a", img: "gesto-saludar.webp" }, aba: { c1: "#4f86e8", img: "gesto-derrota.webp" }, izq: { c1: "#ff8fd8", img: "tipo-baile.webp" } };
  const el = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };
  const p = (a, r) => { const t = (a * Math.PI) / 180; return `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`; };
  const gajo = (a0, a1) => `M ${p(a0, R1)} A ${R1} ${R1} 0 0 1 ${p(a1, R1)} L ${p(a1, R0)} A ${R0} ${R0} 0 0 0 ${p(a0, R0)} Z`;
  const svg = el("svg", { viewBox: "-100 -100 200 200" });
  const logo = el("image", { href: ICONOS + "centro-logo-alv.webp", x: -40, y: -29, width: 80, height: 59, class: "logo" });
  const nombre = el("text", { y: 6, class: "nombre" });
  /** `en4`: la flecha ya escogida (null: las cuatro principales). `rapida`: se abrió con una flecha, los demás botones siguen en el juego. */
  let en4 = null, rapida = false, reloj = 0, ultimo = null;
  const gajos = Object.fromEntries(Object.entries(ANG).map(([f, a]) => {
    const t = (a * Math.PI) / 180, cx = 66 * Math.cos(t), cy = 66 * Math.sin(t);
    const g = el("g", { class: "gajo", role: "menuitem", style: `--dx:${(Math.cos(t) * 6).toFixed(1)}px;--dy:${(Math.sin(t) * 6).toFixed(1)}px` });
    const img = el("image", { x: cx - 29, y: cy - 29, width: 58, height: 58 }), txt = el("text", { class: "mov" });
    g.append(el("path", { d: gajo(a - 45 + HUECO / 2, a + 45 - HUECO / 2), class: "forma" }), img, txt);
    g.addEventListener("pointerdown", e => { e.preventDefault(); flecha(f); });
    svg.append(g);
    return [f, { g, img, txt, cx, cy }];
  }));
  /** Nombres largos en dos renglones, para que quepan en su gajo. */
  function escribir({ txt, cx, cy }, dice) {
    const i = dice.length > 9 ? dice.indexOf(" ", Math.max(0, dice.length / 2 - 4)) : -1, l = i > 0 ? [dice.slice(0, i), dice.slice(i + 1)] : dice ? [dice] : [];
    txt.replaceChildren(...l.map((r, k) => { const s = el("tspan", { x: cx, y: cy + 4 + (k - (l.length - 1) / 2) * 12 }); s.textContent = r; return s; }));
  }
  function pintar() {
    const todas = acciones();
    for (const f in gajos) {
      const it = gajos[f], x = en4 ? todas[en4][FLECHAS_ACCION.indexOf(f)] : todas[f].length ? { nombre: NOMBRE_FLECHA[f] } : null;
      it.g.style.setProperty("--c1", DE[en4 || f].c1); it.g.style.opacity = x ? "" : "0.35"; it.g.classList.remove("on");
      it.g.setAttribute("aria-label", x ? x.nombre : ""); it.g.setAttribute("aria-disabled", String(!x));
      it.img.style.display = en4 ? "none" : ""; if (!en4) it.img.setAttribute("href", ICONOS + DE[f].img);
      escribir(it, en4 && x ? x.nombre : "");
    }
    nombre.textContent = en4 ? NOMBRE_FLECHA[en4] : ""; logo.style.display = en4 ? "none" : "";
  }
  function quitar() { clearTimeout(reloj); reloj = 0; en4 = null; rapida = false; pintar(); cerrar(); }
  function hacer(x) { ultimo = x; if (x.g) enviar("gesto", { g: x.g }); else enviar("mov", { m: x.id }); vibrar(10); }
  /** Una flecha: con la rueda cerrada o en las cuatro principales, escoge; dentro de una, hace el movimiento de ese lado. */
  function flecha(f, cerrada = false) {
    const todas = acciones();
    if (cerrada) { en4 = null; rapida = true; }
    clearTimeout(reloj);
    if (!en4) {
      if (!todas[f].length) return cerrada ? undefined : pintar();
      if (todas[f].length === 1) { hacer(todas[f][0]); quitar(); return; }
      en4 = f; pintar(); if (cerrada) abrir();
      if (rapida) reloj = setTimeout(quitar, ESPERA_MS);
      return;
    }
    const x = todas[en4][FLECHAS_ACCION.indexOf(f)];
    if (!x) { if (rapida) reloj = setTimeout(quitar, ESPERA_MS); return; }
    hacer(x); gajos[f].g.classList.add("on"); nombre.textContent = "";
    reloj = setTimeout(quitar, 420);
  }
  /** Aceptar: el primero de donde estás. */
  const aceptar = () => { if (en4) flecha("arr"); };
  /** Regresa a las cuatro principales; desde ahí, se cierra. */
  function volver() { clearTimeout(reloj); if (!en4 || rapida) return quitar(); en4 = null; pintar(); }
  function repetir() { if (ultimo) hacer(ultimo); quitar(); }
  const centro = el("circle", { r: R0 - 3, class: "centro" });
  centro.addEventListener("pointerdown", e => { e.preventDefault(); volver(); vibrar(6); });
  svg.append(centro, logo, nombre);
  en.append(svg);
  pintar();
  return { pintar, flecha, aceptar, volver, repetir, quitar, esRapida: () => rapida };
}
