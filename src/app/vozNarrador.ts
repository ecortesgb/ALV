// La voz de Don ALVur: frases ya grabadas en public/audio/don-alvur (ver src/content/narradorVoz.ts). Encendida de fábrica:
// son archivos de la app y no llevan nombres, así que nada de los jugadores sale del aparato. Sigue el volumen de efectos.
import { useSyncExternalStore } from "react";
import { preferencias } from "./preferencias";

const CLAVE = "alv-narrador-voz";
const oyentes = new Set<() => void>();

export function leerVozNarrador(): boolean { try { return localStorage.getItem(CLAVE) !== "no"; } catch { return true; } }
export function guardarVozNarrador(si: boolean): void {
  try { localStorage.setItem(CLAVE, si ? "si" : "no"); } catch { /* sin almacenamiento */ }
  if (!si) callarVoz();
  oyentes.forEach(f => f());
}
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useVozNarrador = () => useSyncExternalStore(suscribir, leerVozNarrador, () => true);
/** ¿Se va a oír? Si no, conviene sacar frases de texto, que son más y llevan nombres. */
export const suenaVozNarrador = () => { const p = preferencias(); return leerVozNarrador() && p.efectos && p.volumenEfectos > 0; };

/** Las páginas de los minijuegos viven más adentro que la app: la raíz se saca de su ruta. */
export const rutaVoz = (v: string, pagina?: string, base?: string) => rutaAudio(`don-alvur/${v}`, pagina, base);
export function rutaAudio(v: string, pagina = location.pathname, base: string = import.meta.env.BASE_URL): string {
  const i = pagina.indexOf("/tools/personajes/");
  return `${i >= 0 ? pagina.slice(0, i + 1) : base}audio/${v}.mp3`;
}
// Un solo elemento: al empezar otra frase se corta la anterior, y en iPhone queda desbloqueado para las siguientes.
let el: HTMLAudioElement | null = null, diciendo = "", tope = 0;
export function callarVoz(): void { el?.pause(); }
/** ¿Está explicando el juego? Mientras, la partida espera. Con tope: si el audio no baja, no se queda esperando. */
export const explicando = () => !!el && !el.paused && !el.ended && diciendo.startsWith("explica-") && Date.now() < tope;
export function decirVoz(v: string | undefined, segundos = 8): void {
  if (!v || !suenaVozNarrador() || typeof Audio === "undefined") return;
  el ??= new Audio(); diciendo = v; tope = Date.now() + segundos * 1000 + 2500;
  el.src = rutaVoz(v); el.volume = Math.min(1, preferencias().volumenEfectos / 80);
  void el.play().catch(() => { /* el navegador no deja sonar sin un toque: queda el globo */ });
}
