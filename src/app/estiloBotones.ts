// Cómo se ven los cuatro botones: como en el control de Xbox (A B X Y) o como en el de PlayStation (✕ ○ □ △). Se elige en
// Configuración → Mando y con un control conectado manda el suyo (Elías, 27 dic 2026). Las piezas son imágenes (assets/mando, hechas con Gemini;
// originales y recorte en arte-mando, fuera del repo) y salen solo de aquí, con sus colores: quedan como variables `--btn-…` en la página y así cambian al momento. Sin React: lo leen también los minijuegos.
import { ajustesMando, alCambiarMando, type EstiloBotones, type LogoMando } from "./mandoAjustes";

/** Por su lugar en el mando: x abajo, o derecha, c izquierda, t arriba. */
export type LugarBoton = "x" | "o" | "c" | "t";
export interface CaraBoton { /** En un texto. */ corto: string; /** En voz alta. */ dicho: string; color: string; orilla: string; tinta: string }
const AZUL = { color: "#1f63f2", orilla: "#103a9a", tinta: "#fff" }, ROJO = { color: "#e0202c", orilla: "#8d0f18", tinta: "#fff" }, VERDE = { color: "#15853c", orilla: "#0a4f24", tinta: "#fff" },
  AMARILLO = { color: "#ffc400", orilla: "#a87400", tinta: "#0d0e1a" }, ROSA = { color: "#c93a8c", orilla: "#7a1c52", tinta: "#fff" };
export const CARAS: Record<EstiloBotones, Record<LugarBoton, CaraBoton>> = {
  xbox: {
    x: { corto: "A", dicho: "A", ...VERDE },
    o: { corto: "B", dicho: "B", ...ROJO },
    c: { corto: "X", dicho: "X", ...AZUL },
    t: { corto: "Y", dicho: "Y", ...AMARILLO },
  },
  play: {
    x: { corto: "✕", dicho: "equis", ...AZUL },
    o: { corto: "○", dicho: "círculo", ...ROJO },
    c: { corto: "□", dicho: "cuadro", ...ROSA },
    t: { corto: "△", dicho: "triángulo", ...VERDE },
  },
};
const LUGARES: LugarBoton[] = ["x", "o", "c", "t"];

/** El estilo del primer control conectado que se reconozca; si no hay, null. */
export function estiloDelControl(pads: readonly ({ id: string; connected: boolean } | null)[]): EstiloBotones | null {
  for (const p of pads) { if (!p?.connected) continue; if (/xbox|xinput|045e/i.test(p.id)) return "xbox"; if (/054c|dualshock|dualsense|playstation/i.test(p.id)) return "play"; }
  return null;
}
let conectado: EstiloBotones | null = null;
const oyentes = new Set<() => void>();
export const estiloConectado = () => conectado;
export const estiloBotones = (): EstiloBotones => conectado ?? ajustesMando().botones;
export const alCambiarEstilo = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const caraBoton = (b: LugarBoton) => CARAS[estiloBotones()][b];
export type Gatillos = "l1" | "r1" | "l2" | "r2";
const EN_XBOX: Record<Gatillos, string> = { l1: "LB", r1: "RB", l2: "LT", r2: "RT" };
/** Los de arriba: LB, RB, LT y RT en Xbox; L1, R1, L2 y R2 en PlayStation. */
export const nombreGatillo = (b: Gatillos) => estiloBotones() === "xbox" ? EN_XBOX[b] : b.toUpperCase();
/** Los textos dicen {x} {o} {c} {t} y aquí se vuelven A B X Y o ✕ ○ □ △; {l1} {r1} {l2} {r2}, LB RB LT RT o L1 R1 L2 R2. */
const poner = (t: string, k: "corto" | "dicho") => t.replace(/\{([lr][12]|[xoct])\}/g, (_, b: string) => b in EN_XBOX ? nombreGatillo(b as Gatillos) : caraBoton(b as LugarBoton)[k]);
export const conBotones = (t: string) => poner(t, "corto");
export const conBotonesDicho = (t: string) => poner(t, "dicho");

const PIEZAS = import.meta.glob<string>("../assets/mando/*.webp", { eager: true, query: "?url", import: "default" });
export type PiezaMando = LugarBoton | Gatillos | "base" | "palanca" | "cruz" | "sel" | "start" | "logo";
/** La imagen de una pieza en el estilo de ahora. */
export const srcPieza = (p: PiezaMando) => PIEZAS[`../assets/mando/${estiloBotones()}-${p}.webp`]!;
/** «control» es el de cada estilo; los demás son iguales en los dos. */
export const srcLogoMando = (l: LogoMando) => l === "control" ? srcPieza("logo") : PIEZAS[`../assets/mando/logo-${l}.webp`]!;
function pintar() {
  const s = document.documentElement.style;
  // `Image` las baja de una vez: si no, el botón sale vacío un momento.
  const img = (p: PiezaMando) => { const u = new URL(srcPieza(p), document.baseURI).href; new Image().src = u; s.setProperty(`--btn-${p}-img`, `url("${u}")`); };
  for (const b of LUGARES) { const c = caraBoton(b); s.setProperty(`--btn-${b}-c`, c.color); s.setProperty(`--btn-${b}-o`, c.orilla); s.setProperty(`--btn-${b}-t`, c.tinta); img(b); }
  for (const p of ["base", "palanca", "cruz", "sel", "start", "l1", "r1", "l2", "r2"] as const) img(p);
}
if (typeof document !== "undefined") {
  const cambio = () => { pintar(); oyentes.forEach(f => f()); };
  const ver = () => { const n = estiloDelControl([...(navigator.getGamepads?.() ?? [])]); if (n !== conectado) { conectado = n; cambio(); } };
  conectado = estiloDelControl([...(navigator.getGamepads?.() ?? [])]); pintar();
  addEventListener("gamepadconnected", ver); addEventListener("gamepaddisconnected", ver); alCambiarMando(cambio);
}
