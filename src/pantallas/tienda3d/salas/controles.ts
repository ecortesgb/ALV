// Dejar presionado: un solo sostenido a la vez, igual con toque, teclado o mando. Soltar antes cancela.
import { sonar } from "../../../app/sonido";
export const COMPRA_MS = 900, SALIR_MS = 700;
export class Sosten {
  private reloj = 0; private b: HTMLElement | null = null; private corto?: () => void; quien = "";
  get activo() { return !!this.b; }
  baja(quien: string, b: HTMLElement, ms: number, listo: () => void, corto?: () => void) {
    this.suelta(true); this.b = b; this.quien = quien; this.corto = corto; b.style.setProperty("--ms", ms + "ms"); void b.offsetWidth; b.dataset.sostiene = ""; sonar("tomar");
    this.reloj = window.setTimeout(() => { this.fin(); listo(); }, ms);
  }
  private fin() { clearTimeout(this.reloj); if (this.b) delete this.b.dataset.sostiene; this.b = null; this.quien = ""; }
  suelta(cancela = false) { if (!this.b) return; const c = this.corto; this.fin(); if (!cancela) c?.(); }
}
