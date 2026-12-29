// El minijuego y su mando se abren dentro de ALV, sin cambiar de página (Elías, 26 dic 2026: «mi mando se cambia de pantalla
// completa a navegador normal sin que yo toque el botón»): al cambiar de página el navegador quita la pantalla completa.
// Sin React: también lo usan las páginas de los minijuegos, para saber si están adentro y para pedir que las cierren.
const CLAVE = "alv-juego-abierto", SENA = "juegoAbierto";
/** Al recargar ALV con un juego abierto se vuelve a abrir, si es reciente. */
export const VIGENCIA_JUEGO_MS = 10 * 60_000;

/** Solo se abre una página de minijuego de esta misma app. */
export function juegoValido(url: unknown, origen: string): string | null {
  if (typeof url !== "string" || url.length > 2000) return null;
  try { const u = new URL(url); return u.origin === origen && /\/tools\/personajes\/minijuegos\/(control|arena|tv-[a-z-]+)\.html$/.test(u.pathname) ? u.href : null; } catch { return null; }
}
export function leerGuardado(texto: string | null, origen: string, ya: number): string | null {
  try { const x = JSON.parse(texto ?? "null") as { url?: unknown; t?: unknown } | null; return x && typeof x.t === "number" && ya - x.t < VIGENCIA_JUEGO_MS && x.t <= ya + 60_000 ? juegoValido(x.url, origen) : null; } catch { return null; }
}
/** A dónde se regresa al cerrar; null: a donde estaba. */
export const destinoValido = (a: unknown): string | null => (typeof a === "string" && /^#\/(sala|tv|party|inicio|solo)(\/[A-Z0-9]{4,8})?$/i.test(a) ? a : null);

let abierto: string | null = (() => { try { return leerGuardado(sessionStorage.getItem(CLAVE), location.origin, Date.now()); } catch { return null; } })();
const oyentes = new Set<() => void>();
const senalar = () => { if (typeof document === "undefined" || !document.documentElement?.dataset) return; if (abierto) document.documentElement.dataset[SENA] = "si"; else delete document.documentElement.dataset[SENA]; };
senalar();
export const juegoAbierto = () => abierto;
export const alCambiarJuego = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
/** La página de adentro puede pasar a otro juego (Copa ALV): se recuerda en cuál va. */
export const recordarJuego = (url: string) => { const v = juegoValido(url, location.origin); if (v && abierto) try { sessionStorage.setItem(CLAVE, JSON.stringify({ url: v, t: Date.now() })); } catch { /* sin almacenamiento */ } };
/** Abre el minijuego o su mando. Con uno ya abierto no hace nada. */
export function abrirJuego(url: string) {
  const v = juegoValido(url, location.origin); if (!v || abierto) return;
  abierto = v; recordarJuego(v); senalar(); oyentes.forEach(f => f());
}
export function cerrarJuego(a: string | null = null) {
  if (!abierto) return;
  abierto = null; try { sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  const d = destinoValido(a); if (d && location.hash !== d) location.replace(d);
  senalar(); oyentes.forEach(f => f());
}

// ---------- Del lado de la página de adentro ----------
/** ¿Esta página está dentro de ALV? */
export function enMarco(): boolean {
  try { return window.parent !== window && window.parent.document.documentElement.dataset[SENA] === "si"; } catch { return false; }
}
/** Pide cerrar el juego. false: no está dentro de ALV y hay que cambiar de página. */
export function salirDelMarco(a: string | null = null): boolean {
  if (!enMarco()) return false;
  window.parent.postMessage({ origen: "juego", tipo: "salir", a }, location.origin); return true;
}
