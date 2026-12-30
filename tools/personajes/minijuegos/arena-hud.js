// HUD de la Arena con piezas: corazones, placas, el círculo del personaje, las cejas de la pausa y el volumen.
import { aroDeSaga, archivoAro } from "/src/app/medallon.ts";
import { medios, placas } from "/src/personajes/minijuegos/arena-hud.ts";

const nodo = (tag, props = {}, ...h) => { const e = Object.assign(document.createElement(tag), props); e.append(...h); return e; };
const lee = k => { try { return localStorage.getItem(k); } catch { return null; } };
const pone = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const pon = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const $ = id => document.getElementById(id);

// ---------- Volumen ----------
const maestros = [];
/** Volumen de 0 a 1: "efectos" (todo lo del juego) o "voz" (el narrador). */
export const volumen = id => { const v = lee("alv-arena-vol-" + id); return v === null ? 1 : Math.max(0, Math.min(1, Number(v) || 0)); };
/** Todo lo que se conecte a `ctx.destination` pasa por el volumen de efectos. La voz usa `ctx.salida` y `volumen("voz")`. */
export function conVolumen(ctx) {
  const salida = ctx.destination, g = ctx.createGain(); g.gain.value = volumen("efectos"); g.connect(salida);
  Object.defineProperty(ctx, "destination", { configurable: true, get: () => g }); ctx.salida = salida; maestros.push(g);
}

// ---------- Botones táctiles ----------
const PASOS = { tam: [0.8, 0.9, 1, 1.1], opac: [0.4, 0.6, 0.8, 1] };
const toque = id => { const v = Number(lee("alv-arena-toque-" + id)); return PASOS[id].includes(v) ? v : id === "tam" ? 1 : 0.8; };
const aplicaToque = () => { document.body.style.setProperty("--tbz", toque("tam")); document.body.style.setProperty("--tbo", toque("opac")); };

/** `o.ficha(personaje)`: la ficha de la figura y su carpeta, si ya cargó. `o.jugador(id)`: el de la sala. */
export function crearHud(o) {
  aplicaToque();
  const fila = id => { const c = $(id); c.replaceChildren(...Array.from({ length: 10 }, () => nodo("i", { className: "cor" }))); return { c, antes: 0 }; };
  const rojos = fila("corazones"), azules = fila("corazones-esc"); let dicho = "";

  function pintaFila(f, m, truena) {
    if (m === f.antes) return;
    [...f.c.children].forEach((el, i) => {
      const va = Math.max(0, Math.min(2, m - i * 2)), era = Math.max(0, Math.min(2, f.antes - i * 2)); if (va === era) return;
      el.dataset.v = va; el.classList.remove("truena", "encaja"); void el.offsetWidth; el.classList.add(va < era ? "truena" : "encaja");
      if (va < era && truena) for (let n = 0; n < 4; n++) { const p = nodo("b"); p.style.setProperty("--n", n); p.onanimationend = () => p.remove(); el.append(p); }
    });
    f.antes = m;
  }

  /** El círculo de su personaje, con el aro de su saga como en el resto de ALV. */
  function retrato(id) {
    const g = o.jugador(id), m = g && o.ficha(g.personaje), c = nodo("span", { className: "aro" });
    c.style.setProperty("--c", g?.color || "#fff");
    if (m) c.append(nodo("img", { alt: "", className: "cara", src: new URL(`${g.personaje}-busto.webp`, m.base).href }));
    c.append(nodo("img", { alt: "", className: "marco", src: new URL("../../../arte/" + archivoAro(aroDeSaga(m?.ficha.saga)), location.href).href }));
    return c;
  }
  let suyo = "";
  const circulo = $("retrato");

  return {
    retrato,
    /** Vida y escudo del que juego; `noq`: noqueado (se ve lo que le queda). */
    vida(id, vida, tope, escudo, noq) {
      const g = o.jugador(id), clave = `${id}|${!!(g && o.ficha(g.personaje))}`; if (clave !== suyo) { suyo = clave; circulo.replaceChildren(retrato(id)); }
      const m = medios(vida, tope), e = medios(escudo, 100);
      pintaFila(rojos, m, true); pintaFila(azules, e, true); azules.c.hidden = !e;
      rojos.c.classList.toggle("poca", noq || (vida > 0 && vida < 35));
      const t = `${noq ? "Noqueado, quedan" : "Vida"} ${Math.max(0, vida)} de ${tope}${escudo > 0 ? `, escudo ${escudo}` : ""}`; if (t !== dicho) { dicho = t; pon($("lector"), t); }
    },
    placa(id, k) { $(id).firstElementChild.style.clipPath = `inset(0 ${(10 - placas(k)) * 10}% 0 0)`; },

    /** Arma las cejas Perfil, Controles y Sonido y conecta los botones de la pausa. */
    cejas(panel, { datos, controles, ajustes, abre }) {
      const lista = () => [...ajustes,
        { id: "toque-tam", texto: () => `Tamaño de botones ${Math.round(toque("tam") * 100)}%`, mueve: (s, v) => mueve("tam", s, v), dedo: true },
        { id: "toque-opac", texto: () => `Opacidad de botones ${Math.round(toque("opac") * 100)}%`, mueve: (s, v) => mueve("opac", s, v), dedo: true }];
      const mueve = (id, s, vuelta) => { const l = PASOS[id], i = l.indexOf(toque(id)) + s; pone("alv-arena-toque-" + id, l[vuelta ? (i + l.length) % l.length : Math.max(0, Math.min(l.length - 1, i))]); aplicaToque(); };
      const sonido = ["efectos", "voz", "radio"].map(id => ({ id: "vol-" + id, texto: () => `${{ voz: "Don ALVur", radio: "Radio" }[id] || "Efectos"} ${Math.round(volumen(id) * 100)}%`,
        mueve: (s, vuelta) => { let v = Math.round(volumen(id) * 10) + s; v = vuelta ? (v + 11) % 11 : Math.max(0, Math.min(10, v)); pone("alv-arena-vol-" + id, v / 10); if (id === "efectos") for (const g of maestros) g.gain.value = v / 10; } }));
      const todos = () => [...lista(), ...sonido];
      const boton = a => { const b = nodo("button", { textContent: a.texto(), className: a.dedo ? "solo-dedo" : "" }); b.dataset.ajuste = a.id; b.onclick = () => this.ajusta(b, 1, true); return b; };
      this.ajusta = (el, s, vuelta) => { const a = todos().find(x => x.id === el.dataset.ajuste); if (!a) return false; a.mueve(s, vuelta); pon(el, a.texto()); return true; };

      let clave = "", cuerpo = null;
      const perfil = () => {
        const d = datos(); if (!d) return; const k = JSON.stringify(d); if (k === clave) return; clave = k;
        const dato = (t, v) => nodo("div", {}, nodo("dt", { textContent: t }), nodo("dd", { textContent: v }));
        cuerpo.replaceChildren(retrato(d.id), nodo("div", { className: "ficha" }, nodo("h3", { textContent: d.personaje }), nodo("p", { textContent: d.nombre }),
          nodo("dl", {}, dato("Vida", `${d.vida} de ${d.tope}${d.escudo ? ` · Escudo ${d.escudo}` : ""}`), dato("Bajas", d.bajas), ...(d.poder ? [dato("Poder", d.poder)] : []), dato("Pelea", d.estilo)), ...(d.que ? [nodo("p", { textContent: d.que })] : [])));
      };
      panel.ceja("perfil", "Perfil", { entra(c) { cuerpo = c; clave = ""; perfil(); }, sale() { cuerpo = null; }, paso() { if (cuerpo) perfil(); } });
      panel.ceja("controles", "Controles", { entra(c) { c.append(nodo("div", { className: "ajustes" }, ...lista().map(boton)), nodo("div", { className: "controles" })); controles(); } });
      panel.ceja("sonido", "Sonido", { entra(c) { c.append(nodo("div", { className: "ajustes" }, ...sonido.map(boton))); } });
      for (const b of document.querySelectorAll("#pausa [data-ceja]")) b.onclick = () => { $("pausa").hidden = true; abre(b.dataset.ceja); };
      circulo.onclick = () => abre("perfil");
    },
    ajusta: () => false,
  };
}
