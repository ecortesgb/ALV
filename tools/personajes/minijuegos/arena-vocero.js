// El altavoz de la isla: recuadro arriba al centro con Don ALVur, su frase y el tono de intercomunicador.
// Qué se dice lo decide quien lleva la partida (src/content/arenaVocero.ts); aquí solo se enseña y suena.
import { claveVoz, DURA_MS, GRABADAS, textoVoz } from "/src/content/arenaVocero.ts";
import { preferencias } from "/src/app/preferencias.ts";
import { decirVoz } from "/src/app/vozNarrador.ts";
import "./arena-vocero.css";
import { volumen } from "./arena-hud.js";

/** @param {{ audio: () => AudioContext | null, foto: () => Promise<string | null> }} o */
export function crearAltavoz(o) {
  const el = (t, c, texto) => { const e = document.createElement(t); e.className = c; if (texto) e.textContent = texto; return e; };
  const caja = el("aside", "vocero"), foto = el("i", "vo-foto", "📢"), texto = el("p", ""), globo = el("div", "");
  caja.setAttribute("role", "status"); caja.hidden = true; globo.append(el("b", "", "Don ALVur"), texto); caja.append(foto, globo); document.body.append(caja);
  let reloj = 0, pedida = false;

  function tono() {
    const a = o.audio(), p = preferencias(), vol = p.efectos ? p.volumenEfectos / 100 * volumen("voz") : 0;
    if (!a || a.state !== "running" || !vol) return;
    const t = a.currentTime;
    const suena = (nodo, desde, dura, v) => { const g = a.createGain(); g.gain.setValueAtTime(v * vol, t + desde); g.gain.exponentialRampToValueAtTime(0.001, t + desde + dura); nodo.connect(g).connect(a.destination); nodo.start(t + desde); nodo.stop(t + desde + dura); };
    [[880, 0], [659, 0.18]].forEach(([hz, d]) => { const n = a.createOscillator(); n.frequency.value = hz; suena(n, d, 0.3, 0.16); });
    const ruido = a.createBuffer(1, a.sampleRate * 0.25, a.sampleRate), datos = ruido.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
    const n = a.createBufferSource(), filtro = a.createBiquadFilter(); n.buffer = ruido; filtro.type = "bandpass"; filtro.frequency.value = 2400; n.connect(filtro);
    const g = a.createGain(); g.gain.setValueAtTime(0.07 * vol, t + 0.42); g.gain.exponentialRampToValueAtTime(0.001, t + 0.66); filtro.connect(g).connect(a.destination); n.start(t + 0.42); n.stop(t + 0.66);
  }
  async function ponFoto() {
    if (pedida) return;
    const url = await o.foto(); if (!url || pedida) return; pedida = true;
    const img = new Image(); img.alt = ""; img.onload = () => foto.replaceChildren(img); img.src = url;
  }
  return {
    di(voz) {
      const frase = textoVoz(voz); if (!frase) return;
      void ponFoto(); texto.textContent = frase; caja.hidden = false; tono();
      if (GRABADAS.has(claveVoz(voz.m, voz.i))) setTimeout(() => decirVoz(claveVoz(voz.m, voz.i), DURA_MS / 1000), 650);
      clearTimeout(reloj); reloj = setTimeout(() => { caja.hidden = true; }, DURA_MS);
    },
    calla() { clearTimeout(reloj); caja.hidden = true; },
  };
}
