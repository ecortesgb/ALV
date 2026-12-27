// Jugar con un control de Xbox en vez del celular (Elías, 27 dic 2026). Se elige en «Mando» y vale para esta visita.
// Los menús ya leían el control (mando.ts) y los minijuegos también (mandos-locales.js); con esto, ahí el control es de quien
// tiene la sesión en este aparato y no un jugador más. Sin React: lo lee también la página de los minijuegos.
const CLAVE = "alv-control-fisico";
export const conControl = () => { try { return sessionStorage.getItem(CLAVE) === "si"; } catch { return false; } };
export function usarControl(si: boolean) { try { if (si) sessionStorage.setItem(CLAVE, "si"); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } }

export interface PadVisto { nombre: string; /** Los botones vienen en el orden de siempre. */ estandar: boolean }
/** El primer control conectado. El navegador no lo enseña hasta que se aprieta un botón. */
export function controlVisto(pads: readonly (Pick<Gamepad, "id" | "mapping" | "connected"> | null)[]): PadVisto | null {
  const p = pads.find(x => x?.connected); if (!p) return null;
  const nombre = /xbox|xinput|045e/i.test(p.id) ? "Control de Xbox" : p.id.replace(/\s*\(.*$/, "").trim().slice(0, 40) || "Control";
  return { nombre, estandar: p.mapping === "standard" };
}
