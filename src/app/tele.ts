// Este aparato es la tele de todos (se abrió con #/tele). Vale mientras viva la pestaña.
const CLAVE = "alv-es-tele";
export const esTele = () => { try { return sessionStorage.getItem(CLAVE) === "si"; } catch { return false; } };
/** Muchas teles dicen medir 960 px de ancho: se les pide dibujar a 1280 para que todo quepa. */
export function ajustarTele() {
  if (!esTele() || typeof document === "undefined") return;
  document.documentElement.dataset.tele = "";
  if (screen.width < 1200) document.querySelector("meta[name=viewport]")?.setAttribute("content", "width=1280");
}
/** Vuelve a ser una computadora normal. */
export const dejarTele = () => { try { sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } if (typeof document !== "undefined") delete document.documentElement.dataset.tele; };
export const serTele = () => { try { sessionStorage.setItem(CLAVE, "si"); } catch { /* sin almacenamiento */ } ajustarTele(); };
