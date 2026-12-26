// La voz de Don ALVur usa exclusivamente grabaciones de public/audio/don-alvur.
import { useSyncExternalStore } from "react";
import { preferencias, suscribirPreferencias } from "./preferencias";

const CLAVE = "alv-narrador-voz";
const oyentes = new Set<() => void>();
const oyentesBloqueo = new Set<() => void>();
const MAX_ESPERA_MS = 4000;
const AUDIO_SILENCIO = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

export function leerVozNarrador(): boolean { try { return localStorage.getItem(CLAVE) !== "no"; } catch { return true; } }
export function guardarVozNarrador(si: boolean): void {
  try { localStorage.setItem(CLAVE, si ? "si" : "no"); } catch { /* sin almacenamiento */ }
  if (!si) { callarVoz(); cambiaBloqueo(false); }
  oyentes.forEach(f => f());
}
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useVozNarrador = () => useSyncExternalStore(suscribir, leerVozNarrador, () => true);
/** ¿Se va a oír? Si no, conviene sacar frases de texto, que son más y llevan nombres. */
export const suenaVozNarrador = () => { const p = preferencias(); return leerVozNarrador() && p.efectos && p.volumenEfectos > 0; };

/** Las páginas de minijuegos viven más adentro que la app: la raíz se saca de su ruta. */
export const rutaVoz = (v: string, pagina?: string, base?: string) => rutaAudio(`don-alvur/${v}`, pagina, base);
export function rutaAudio(v: string, pagina = typeof location === "undefined" ? "" : location.pathname, base: string = import.meta.env.BASE_URL): string {
  const i = pagina.indexOf("/tools/personajes/");
  return `${i >= 0 ? pagina.slice(0, i + 1) : base}audio/${v}.mp3`;
}

export interface PeticionVoz { frase: string; creada: number; segundos: number }
export const peticionVigente = (peticion: PeticionVoz | null, ahora: number) => !!peticion && ahora - peticion.creada <= MAX_ESPERA_MS;
export const reintentarErrorAudio = (error: unknown, intento: number) =>
  intento < 1 && !(error instanceof DOMException && error.name === "AbortError") && !(error instanceof Error && error.name === "AbortError");
export const debeDetenerAudio = (revisionAlPedir: number, revisionActual: number) => revisionAlPedir === revisionActual;

let el: HTMLAudioElement | null = null;
let diciendo = "", tope = 0;
let bloqueada = false, desbloqueada = false, revision = 0;
let pendiente: PeticionVoz | null = null;
let listenersInstalados = false;
let preferenciasInstaladas = false;
let errorAnterior: ((evento: Event) => void) | null = null;

const cambiaBloqueo = (valor: boolean) => {
  if (bloqueada === valor) return;
  bloqueada = valor;
  oyentesBloqueo.forEach(f => f());
};
export const vozBloqueada = () => bloqueada;
const suscribirBloqueo = (f: () => void) => { oyentesBloqueo.add(f); instalarGestos(); return () => { oyentesBloqueo.delete(f); }; };
export const useVozBloqueada = () => useSyncExternalStore(suscribirBloqueo, vozBloqueada, () => false);

const audio = (): HTMLAudioElement | null => {
  if (typeof Audio === "undefined") return null;
  el ??= new Audio();
  el.preload = "auto";
  if (!preferenciasInstaladas) {
    preferenciasInstaladas = true;
    suscribirPreferencias(() => {
      if (!el) return;
      if (!suenaVozNarrador()) { callarVoz(); cambiaBloqueo(false); }
      else el.volume = Math.min(1, preferencias().volumenEfectos / 80);
    });
  }
  return el;
};

function instalarGestos() {
  if (listenersInstalados || typeof window === "undefined") return;
  listenersInstalados = true;
  const gesto = () => { void desbloquear(); };
  window.addEventListener("pointerdown", gesto, { passive: true });
  window.addEventListener("touchend", gesto, { passive: true });
  window.addEventListener("keydown", gesto);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && peticionVigente(pendiente, Date.now())) void reproducirPendiente();
  });
}

async function desbloquear() {
  const reproductor = audio();
  if (!reproductor || desbloqueada || !leerVozNarrador()) return;
  if (!reproductor.paused && !reproductor.ended) { desbloqueada = true; return; }
  // La llamada a play ocurre dentro del gesto y sobre el mismo Audio que usará la grabación.
  try {
    reproductor.pause();
    reproductor.src = AUDIO_SILENCIO;
    reproductor.muted = true;
    reproductor.volume = 0;
    await reproductor.play();
    reproductor.pause();
    reproductor.muted = false;
    desbloqueada = true;
    cambiaBloqueo(false);
    if (peticionVigente(pendiente, Date.now())) await reproducirPendiente();
  } catch {
    reproductor.muted = false;
    cambiaBloqueo(true);
  }
}

async function reproducir(p: PeticionVoz, intento = 0) {
  const reproductor = audio();
  if (!reproductor || typeof document !== "undefined" && document.hidden || !suenaVozNarrador()) return;
  const miRevision = ++revision;
  if (errorAnterior) reproductor.removeEventListener("error", errorAnterior);
  diciendo = p.frase;
  tope = Date.now() + p.segundos * 1000 + 2500;
  reproductor.pause();
  reproductor.muted = false;
  reproductor.volume = Math.min(1, preferencias().volumenEfectos / 80);
  reproductor.src = rutaVoz(p.frase);
  let reintentoProgramado = false;
  const programaReintento = (error: unknown, intentoActual: number) => {
    if (!reintentoProgramado && miRevision === revision && reintentarErrorAudio(error, intentoActual)) {
      reintentoProgramado = true;
      window.setTimeout(() => { if (miRevision === revision) void reproducir(p, intentoActual + 1); }, 120);
    }
  };
  errorAnterior = () => programaReintento(new Error("No se pudo cargar la grabación"), intento);
  reproductor.addEventListener("error", errorAnterior, { once: true });
  try {
    await reproductor.play();
    if (miRevision === revision) { pendiente = null; desbloqueada = true; cambiaBloqueo(false); }
  } catch (error) {
    if (miRevision !== revision) return;
    if (error instanceof Error && error.name === "AbortError") return;
    if (error instanceof Error && error.name === "NotAllowedError") {
      pendiente = { ...p, creada: p.creada || Date.now() };
      cambiaBloqueo(true);
      return;
    }
    // Una sola repetición para fallas de archivo. AbortError por cambio de src no consume intento.
    programaReintento(error, intento);
  }
}

async function reproducirPendiente() {
  const p = pendiente;
  if (!peticionVigente(p, Date.now()) || typeof document !== "undefined" && document.hidden) { pendiente = null; return; }
  pendiente = null;
  await reproducir(p!);
}

export function callarVoz(): void {
  const miRevision = revision;
  queueMicrotask(() => {
    if (!debeDetenerAudio(miRevision, revision)) return;
    pendiente = null;
    audio()?.pause();
  });
}
/** ¿Está explicando el juego? Mientras, la partida espera. Con tope: si el audio no baja, no se queda esperando. */
export const explicando = () => !!el && !el.paused && !el.ended && diciendo.startsWith("explica-") && Date.now() < tope;
export function decirVoz(v: string | undefined, segundos = 8): void {
  if (!v || !suenaVozNarrador() || typeof Audio === "undefined") return;
  instalarGestos();
  const p: PeticionVoz = { frase: v, creada: Date.now(), segundos };
  if (typeof document !== "undefined" && document.hidden) { pendiente = p; return; }
  void reproducir(p);
}
