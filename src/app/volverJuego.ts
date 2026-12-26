// El celular recuerda el juego en el que iba, para regresar aunque se haya cerrado ALV (Elías, 26 dic 2026).
// `url`: un minijuego (lo anota tools/personajes/minijuegos/control.js con la misma clave); `codigo`: una partida de la sala.
export const CLAVE_VUELTA = "alv-juego-vuelta", VIGENCIA_VUELTA_MS = 30 * 60_000, /** Se borró: ya no hay a dónde volver. */ CAMBIO_VUELTA = "alv-vuelta";
export type Vuelta = { url: string } | { codigo: string };

/** Solo sirve si es reciente y lleva a un control de esta misma app o a un código de sala. */
export function leerVuelta(texto: string | null, origen: string, ya: number): Vuelta | null {
  try {
    const x = JSON.parse(texto ?? "null") as { url?: unknown; codigo?: unknown; t?: unknown } | null;
    if (!x || typeof x.t !== "number" || ya - x.t > VIGENCIA_VUELTA_MS || x.t > ya + 60_000) return null;
    if (typeof x.codigo === "string") return /^[A-Z0-9]{6}$/i.test(x.codigo) ? { codigo: x.codigo.toUpperCase() } : null;
    if (typeof x.url !== "string") return null;
    const u = new URL(x.url);
    return u.origin === origen && u.pathname.endsWith("/tools/personajes/minijuegos/control.html") ? { url: u.href } : null;
  } catch { return null; }
}
export const vueltaGuardada = (): Vuelta | null => { try { return leerVuelta(localStorage.getItem(CLAVE_VUELTA), location.origin, Date.now()); } catch { return null; } };
export const guardarVuelta = (codigo: string) => { try { localStorage.setItem(CLAVE_VUELTA, JSON.stringify({ codigo, t: Date.now() })); } catch { /* sin almacenamiento */ } };
/** `solo`: borra nada más ese tipo. */
export const borrarVuelta = (solo?: "url" | "codigo") => { const v = vueltaGuardada(); if (solo && v && !(solo in v)) return; try { localStorage.removeItem(CLAVE_VUELTA); dispatchEvent(new Event(CAMBIO_VUELTA)); } catch { /* sin almacenamiento */ } };
