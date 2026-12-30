// Toca la radio con WebAudio. Todo sale de la hora de la partida, así quien va en el mismo auto oye lo mismo al mismo tiempo.
import { ESTACIONES, LOCUCIONES } from "./arena-radio-canciones.js";
import { volumen } from "./arena-hud.js";

const hz = n => 440 * 2 ** ((n - 69) / 12);
/** Cada pieza dura unos 60 s: 32 compases a 132, 24 a 96… */
const compasesDe = bpm => Math.round((60 * bpm) / 240 / 4) * 4;

export function crearRadio({ audio }) {
  let salida = null, filtro = null, ruido = null, estacion = 0, hasta = 0, sello = "";
  function prepara() {
    const ctx = audio(); if (!ctx || ctx.state !== "running") return null;
    if (!salida) {
      filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; salida = ctx.createGain(); salida.gain.value = 0; salida.connect(filtro); filtro.connect(ctx.salida ?? ctx.destination);
      ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }
  function nota(ctx, t, f, dura, vol, onda) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = onda; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g); g.connect(salida); o.start(t); o.stop(t + dura + 0.02);
  }
  function golpe(ctx, t, tipo, fuerte) {
    if (tipo === "bombo") { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.5 * fuerte, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(salida); o.start(t); o.stop(t + 0.2); return; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), largo = tipo === "caja" ? 0.14 : 0.04; s.buffer = ruido; f.type = tipo === "caja" ? "bandpass" : "highpass"; f.frequency.value = tipo === "caja" ? 1800 : 7500; g.gain.setValueAtTime((tipo === "caja" ? 0.32 : 0.12) * fuerte, t); g.gain.exponentialRampToValueAtTime(0.0001, t + largo); s.connect(f); f.connect(g); g.connect(salida); s.start(t, Math.random() * 0.8); s.stop(t + largo);
  }
  /** Estática al cambiar de estación. */
  function estatica(ctx) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = ruido; f.type = "bandpass"; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(4000, t + 0.35); g.gain.setValueAtTime(0.25 * volumen("radio"), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); s.connect(f); f.connect(g); g.connect(ctx.salida ?? ctx.destination); s.start(t); s.stop(t + 0.42);
  }
  function paso(ctx, e, i, t, dur) {
    const porPieza = compasesDe(e.bpm) * 16, p = e.canciones[Math.floor(i / porPieza) % e.canciones.length], en = i % 16, compas = Math.floor((i % porPieza) / 16), vueltas = Math.floor(i / (porPieza * e.canciones.length));
    const ac = p.acordes[compas % p.acordes.length], tono = l => p.raiz + [ac[0], ac[1], ac[2], ac[0] + 12, ac[1] + 12, ac[2] + 12][l];
    // Variación: entrada sin caja ni melodía, un puente sin batería y la melodía una octava arriba en las repeticiones.
    const entrada = compas < 4, puente = compas >= 16 && compas < 20, octava = (vueltas + (compas >= 24 ? 1 : 0)) % 2 ? 24 : 12;
    if (!puente) for (const k of ["bombo", "caja", "plato"]) { const c = p[k][en]; if (c !== "." && !(entrada && k === "caja")) golpe(ctx, t, k, c === "o" ? 0.55 : 1); }
    const b = p.bajo[en]; if (b >= "0") nota(ctx, t, hz(tono(+b)), dur * 1.8, 0.22, "triangle");
    if (p.acorde[en] !== ".") for (const n of ac) nota(ctx, t, hz(p.raiz + 12 + n), dur * (e.bpm < 80 ? 3 : 1.6), p.acorde[en] === "o" ? 0.025 : 0.045, e.onda);
    const m = p.melodia[en]; if (m >= "0" && !entrada && compas % 8 < 6) nota(ctx, t, hz(tono(+m) + octava), dur * 2.4, 0.07, e.onda);
  }
  return {
    /** `n`: estación (0 apagada). `segundos`: cuánto lleva sonando. `cerca`: 1 adentro; menos desde afuera (0 no se oye). */
    pon(n, segundos, cerca) {
      const ctx = prepara(); if (!ctx) return;
      const vol = n && cerca > 0 ? volumen("radio") * cerca * 0.55 : 0;
      salida.gain.setTargetAtTime(vol, ctx.currentTime, 0.05); filtro.frequency.value = cerca >= 1 ? 16000 : 900; // desde afuera se oye apagado
      if (!vol) { sello = ""; hasta = 0; estacion = n; return; }
      const e = ESTACIONES[n - 1]; if (!e) return;
      if (n !== estacion) { if (cerca >= 1) estatica(ctx); estacion = n; sello = ""; }
      const dur = 15 / e.bpm;
      let i = Math.ceil(segundos / dur);
      if (sello === n + "" && hasta >= i && hasta - i < 24) i = hasta; // no repetir lo ya programado
      sello = n + "";
      const hastaPaso = Math.ceil((segundos + 0.25) / dur);
      for (; i < hastaPaso; i++) paso(ctx, e, i, ctx.currentTime + Math.max(0, i * dur - segundos), dur);
      hasta = i;
    },
    /** Rótulo: estación, canción y, de vez en cuando, Don ALVur. */
    texto(n, segundos) {
      const e = ESTACIONES[n - 1]; if (!e) return "Radio apagada";
      const pieza = (compasesDe(e.bpm) * 240) / e.bpm, k = Math.floor(segundos / pieza), p = e.canciones[k % e.canciones.length], en = segundos % pieza;
      return en > 20 && en < 26 ? LOCUCIONES[(k + n) % LOCUCIONES.length] : `${e.dial} ${e.nombre} · «${p.titulo}», ${p.grupo}`;
    },
    calla() { const ctx = audio(); if (salida && ctx) salida.gain.setTargetAtTime(0, ctx.currentTime, 0.02); estacion = 0; hasta = 0; sello = ""; },
  };
}
