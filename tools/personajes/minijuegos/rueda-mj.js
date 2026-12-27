// La rueda de movimientos: en el celular va dentro del mando y, con un control de Xbox, en la pantalla (mandos-locales.js).
// `movs` da la lista de su personaje; `enviar` manda «gesto» o «mov» como cualquier mando.
import "./rueda-mj.css";

export function crearRueda({ en, movs, enviar, vibrar, cerrar }) {
  const NS = "http://www.w3.org/2000/svg", ICONOS = "../../../arte/ui/gestos/";
  const R0 = 34, R1 = 96, HUECO = 3, ANG = [180, 270, 0, 90];
  const GESTOS = [
    { g: "saludo", txt: "Saludar", c1: "#9be04a", img: "gesto-saludar.webp" },
    { g: "festejo", txt: "Ganar", c1: "#ffd84a", img: "gesto-victoria.webp" },
    { g: "especial", txt: "Especial", c1: "#ff9a3a", img: "gesto-especial.webp" },
    { g: "derrota", txt: "Perder", c1: "#4f86e8", img: "gesto-derrota.webp" },
  ];
  const el = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };
  const p = (a, r) => { const t = (a * Math.PI) / 180; return `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`; };
  const gajo = (a0, a1) => `M ${p(a0, R1)} A ${R1} ${R1} 0 0 1 ${p(a1, R1)} L ${p(a1, R0)} A ${R0} ${R0} 0 0 0 ${p(a0, R0)} Z`;
  const svg = el("svg", { viewBox: "-100 -100 200 200" });
  const logo = el("image", { href: ICONOS + "centro-logo-alv.webp", x: -40, y: -29, width: 80, height: 59, class: "logo" });
  const nombre = el("text", { y: 6, class: "nombre" });
  const pagina = el("text", { y: 6, class: "nombre" });
  let quitar = 0, pag = 0, puesto = null, ultimo = null;
  const gajos = ANG.map((a, i) => {
    const t = (a * Math.PI) / 180, cx = 66 * Math.cos(t), cy = 66 * Math.sin(t);
    const g = el("g", { class: "gajo", role: "menuitem",
      style: `--c1:${GESTOS[i].c1};--dx:${(Math.cos(t) * 6).toFixed(1)}px;--dy:${(Math.sin(t) * 6).toFixed(1)}px` });
    const img = el("image", { x: cx - 29, y: cy - 29, width: 58, height: 58 });
    const txt = el("text", { x: cx, y: cy + 4, class: "mov" });
    g.append(el("path", { d: gajo(a - 45 + HUECO / 2, a + 45 - HUECO / 2), class: "forma" }), img, txt);
    const item = { g, img, txt, que: null };
    item.hacer = () => {
      if (!item.que) return;
      ultimo = item.que;
      if (item.que.g) enviar("gesto", { g: item.que.g }); else enviar("mov", { m: item.que.id });
      vibrar(10);
      svg.querySelectorAll(".gajo.on").forEach(o => o.classList.remove("on"));
      g.classList.add("on");
      nombre.textContent = item.que.txt || item.que.nombre; logo.style.display = "none"; pagina.style.display = "none";
      clearTimeout(quitar);
      quitar = setTimeout(() => { g.classList.remove("on"); nombre.textContent = ""; pintarCentro(); cerrar(); }, 700);
    };
    g.addEventListener("pointerdown", e => { e.preventDefault(); item.hacer(); });
    svg.append(g);
    return item;
  });
  const paginas = () => 1 + Math.ceil(movs().length / 4);
  function pintarCentro() { logo.style.display = pag ? "none" : ""; pagina.style.display = pag ? "" : "none"; pagina.textContent = `${pag + 1}/${paginas()}`; }
  function pintar() {
    if (pag >= paginas()) pag = 0;
    const lista = pag ? movs().slice((pag - 1) * 4, pag * 4) : GESTOS;
    gajos.forEach((it, i) => {
      const x = lista[i] || null;
      it.que = x;
      it.g.style.opacity = x ? "" : "0.35";
      it.g.setAttribute("aria-label", x ? x.txt || x.nombre : "");
      if (x && x.img) { it.img.setAttribute("href", ICONOS + x.img); it.img.style.display = ""; it.txt.textContent = ""; }
      else { it.img.style.display = "none"; it.txt.textContent = x ? String(x.nombre).slice(0, 14) : ""; }
    });
    pintarCentro();
  }
  const centro = el("circle", { r: R0 - 3, class: "centro" });
  centro.addEventListener("pointerdown", e => { e.preventDefault(); pasar(1); vibrar(6); });
  /** Las flechas marcan un gajo y la equis lo hace. */
  function apuntar(i) {
    clearTimeout(quitar); puesto = i !== null && gajos[i].que ? i : null;
    gajos.forEach((it, k) => it.g.classList.toggle("on", k === puesto));
    const q = puesto === null ? null : gajos[puesto].que; nombre.textContent = q ? String(q.txt || q.nombre).slice(0, 12) : "";
    if (q) { logo.style.display = "none"; pagina.style.display = "none"; } else pintarCentro();
  }
  function pasar(n) { if (paginas() < 2) return; pag = (pag + n + paginas()) % paginas(); pintar(); apuntar(null); }
  const hacer = () => { if (puesto !== null) gajos[puesto].hacer(); };
  function repetir() { if (!ultimo) return; if (ultimo.g) enviar("gesto", { g: ultimo.g }); else enviar("mov", { m: ultimo.id }); cerrar(); }
  svg.append(centro, logo, nombre, pagina);
  en.append(svg);
  pintar();
  return { pintar, apuntar, pasar, hacer, repetir };
}
