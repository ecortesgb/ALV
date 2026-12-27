// Pantalla completa (Elías, 24 dic 2026: «incluso al girar estorban menús del navegador»). Sirve a la app y a las páginas de los
// minijuegos, que son otro documento: al cambiar de página el navegador la quita, así que se recuerda y vuelve al primer toque.
import { enMarco } from "./marco";
type Doc = Document & { webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?: () => void };
type El = HTMLElement & { webkitRequestFullscreen?: () => void };
const CLAVE = "alv-pantalla-completa";
/** Dentro de ALV, la pantalla completa es la de ALV: así no se pierde al abrir o cerrar un minijuego. */
const doc = () => (enMarco() ? window.parent.document : document) as Doc;

export const completaActiva = () => !!(doc().fullscreenElement ?? doc().webkitFullscreenElement);
export const completaPosible = () => !!(doc().fullscreenEnabled ?? doc().webkitFullscreenEnabled);
/** Abierta desde el ícono de inicio: ya no hay barras del navegador. */
export const comoApp = () => matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const recuerda = (v: boolean) => { try { localStorage.setItem(CLAVE, v ? "si" : "no"); } catch { /* sin almacenamiento */ } };
const recordada = () => { try { return localStorage.getItem(CLAVE) === "si"; } catch { return false; } };

/** Tiene que venir de un toque. false: este navegador no deja. */
export async function ponerCompleta(): Promise<boolean> {
  const e = doc().documentElement as El;
  try {
    if (e.requestFullscreen) await e.requestFullscreen({ navigationUI: "hide" }); else if (e.webkitRequestFullscreen) e.webkitRequestFullscreen(); else return false;
    recuerda(true); return true;
  } catch { return false; }
}
/** Desde un toque. true: quedó puesta de verdad; hay navegadores que dicen que sí y no la ponen, o que nunca contestan. */
export async function pedirCompleta(esperaMs = 1200): Promise<boolean> {
  void ponerCompleta();
  for (let t = 0; t < esperaMs && !completaActiva(); t += 100) await new Promise(r => setTimeout(r, 100));
  return completaActiva();
}
/** El mando se pone completo solo al primer toque, menos si esta persona ya la quitó. */
export const tocaCompleta = (o: { posible: boolean; activa: boolean; app: boolean; guardado: string | null }) => o.posible && !o.activa && !o.app && o.guardado !== "no";
export const completaSola = () => { let g: string | null = null; try { g = localStorage.getItem(CLAVE); } catch { /* sin almacenamiento */ } return tocaCompleta({ posible: completaPosible(), activa: completaActiva(), app: comoApp(), guardado: g }); };
export function quitarCompleta() { recuerda(false); if (!completaActiva()) return; if (doc().exitFullscreen) void doc().exitFullscreen().catch(() => {}); else doc().webkitExitFullscreen?.(); }

/** Avisa cuando cambia. Regresa cómo dejar de oír. */
export function alCambiarCompleta(f: (activa: boolean) => void): () => void {
  const g = () => f(completaActiva());
  const d = doc();
  d.addEventListener("fullscreenchange", g); d.addEventListener("webkitfullscreenchange", g);
  return () => { d.removeEventListener("fullscreenchange", g); d.removeEventListener("webkitfullscreenchange", g); };
}

let puesta = false;
/** Una vez por página: si la dejaste puesta, vuelve al primer toque. Salir con Esc o con «atrás» también la olvida. */
export function recordarCompleta() {
  if (puesta || !completaPosible()) return; puesta = true;
  const volver = () => { removeEventListener("click", volver, true); if (recordada() && !completaActiva()) void ponerCompleta(); };
  if (recordada()) addEventListener("click", volver, true);
  // Al cambiar de página también se quita: solo cuenta como «salir» si esta página sigue viva un rato después.
  alCambiarCompleta(a => { if (!a) setTimeout(() => { if (!completaActiva() && document.visibilityState === "visible") recuerda(false); }, 1500); });
}
