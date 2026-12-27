// Jugar con un control de Xbox en vez del celular (Elías, 27 dic 2026). Se elige en «Mando» y vale para esta visita.
// Los menús ya leían el control (mando.ts) y los minijuegos también (mandos-locales.js); con esto, ahí el control es de quien
// tiene la sesión en este aparato y no un jugador más. Sin React: lo lee también la página de los minijuegos.
const CLAVE = "alv-control-fisico";
export const conControl = () => { try { return sessionStorage.getItem(CLAVE) === "si"; } catch { return false; } };
export function usarControl(si: boolean) { try { if (si) sessionStorage.setItem(CLAVE, "si"); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } }

export interface PadVisto { nombre: string; /** Los botones vienen en el orden de siempre. */ estandar: boolean }
type Boton = { pressed: boolean; value: number };
type PadCrudo = { id: string; mapping: string; connected: boolean; axes: readonly number[]; buttons: readonly Boton[] };
const crudo = (p: Pick<PadCrudo, "id" | "mapping" | "axes" | "buttons">) => p.mapping !== "standard" && /045e/i.test(p.id) && p.axes.length === 10 && p.buttons.length >= 15;
/** Por Bluetooth, en Windows, el de Xbox puede llegar sin ordenar (visto con el de Elías, 045e:0b13): X, Y, LB, RB, SELECT y START en
 *  otros lugares, los gatillos y la cruceta como palancas. Aquí queda en el orden de siempre; los demás pasan igual. */
export function enOrden<T extends PadCrudo | null>(p: T): T | PadCrudo {
  if (!p || !crudo(p)) return p;
  const b = p.buttons, a = p.axes, h = a[9]!, si = (v: boolean): Boton => ({ pressed: v, value: v ? 1 : 0 }), gatillo = (v: number): Boton => ({ pressed: v > 0, value: (v + 1) / 2 });
  // La cruceta es un solo número: -1 arriba y va dando la vuelta hasta 1 (arriba a la izquierda). Sin tocar pasa de 1; 0 es que aún no llega.
  const k = h && h >= -1.01 && h <= 1.01 ? Math.round((h + 1) * 3.5) : -1, en = (...x: number[]) => si(x.includes(k));
  return { id: p.id, mapping: "standard", connected: p.connected, axes: [a[0]!, a[1]!, a[2]!, a[5]!],
    buttons: [b[0]!, b[1]!, b[3]!, b[4]!, b[6]!, b[7]!, gatillo(a[3]!), gatillo(a[4]!), b[10]!, b[11]!, b[13]!, b[14]!, en(7, 0, 1), en(3, 4, 5), en(5, 6, 7), en(1, 2, 3), b[12]!] };
}
/** El primer control conectado. El navegador no lo enseña hasta que se aprieta un botón. */
export function controlVisto(pads: readonly (PadCrudo | null)[]): PadVisto | null {
  const p = pads.find(x => x?.connected); if (!p) return null;
  const nombre = /xbox|xinput|045e/i.test(p.id) ? "Control de Xbox" : p.id.replace(/\s*\(.*$/, "").trim().slice(0, 40) || "Control";
  return { nombre, estandar: enOrden(p)!.mapping === "standard" };
}
