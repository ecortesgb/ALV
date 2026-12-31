// El 3D del selector por niveles: habla con public/personajes/escena-selector.html, que dibuja a pantalla completa y transparente.
// Los toques los recibe esta página (el iframe no), así el teclado nunca se queda dentro de la escena.
import type { Plano } from "../tipos";

export interface Encuadre { /** Corrimiento, en fracción de la pantalla. */ x: number; y: number; /** Más chico, más cerca. */ z: number }
export interface Puesta { /** De dónde entra: 1 sube, -1 baja, 0 en su lugar. */ dir?: number; /** El escenario ya trae pedestal. */ pedestal?: boolean; color?: string; gesto?: string | null; /** Cambio de una pieza: sin entrada y sin perder el giro. */ quieto?: boolean; /** Careta de Iron Man: arriba o abajo. */ careta?: boolean }
const APERTURA = Math.tan(12 * Math.PI / 180), T = .21256;

export class Visor {
  private listo = false; private cola: object[] = []; private rev = 0; private espera = new Map<number, (ok: boolean) => void>();
  private meta: Encuadre = { x: 0, y: 0, z: 1 }; private alto = 0; private ancho = 0;
  /** Ya se sabe cuánto mide la figura. */ alMedir?: () => void; alFallar?: () => void; alSubir?: (d: number) => void;
  constructor(private marco: HTMLIFrameElement, toca: HTMLElement, signal: AbortSignal) {
    addEventListener("message", e => {
      const d = e.data as { origen?: string; tipo?: string; rev?: number; ok?: boolean; alto?: number; ancho?: number } | null;
      if (e.origin !== location.origin || e.source !== marco.contentWindow || d?.origen !== "selector") return;
      if (d.tipo === "listo") { this.listo = true; for (const m of this.cola.splice(0)) this.manda(m); }
      if (d.tipo === "error") this.alFallar?.();
      if (d.tipo === "puesta" && typeof d.rev === "number") {
        if (d.rev === this.rev && d.ok && typeof d.alto === "number" && typeof d.ancho === "number") { this.alto = d.alto; this.ancho = d.ancho; this.alMedir?.(); }
        if (d.rev === this.rev && !d.ok) this.alFallar?.();
        this.espera.get(d.rev)?.(!!d.ok && d.rev === this.rev); this.espera.delete(d.rev);
      }
    }, { signal });
    let x0: number | null = null, y0 = 0, ya = false;
    toca.addEventListener("pointerdown", e => { x0 = e.clientX; y0 = e.clientY; ya = false; try { toca.setPointerCapture(e.pointerId); } catch { /* puntero que ya no existe */ } }, { signal });
    toca.addEventListener("pointermove", e => {
      if (x0 === null || ya) return;
      const dy = e.clientY - y0;
      if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(e.clientX - x0) * 2) { ya = true; this.alSubir?.(dy < 0 ? 1 : -1); return; }
      this.manda({ tipo: "girar", fijo: (e.clientX - x0) * .012 }); x0 = e.clientX;
    }, { signal });
    for (const t of ["pointerup", "pointercancel"] as const) toca.addEventListener(t, () => { x0 = null; }, { signal });
  }
  private manda(m: object) { if (this.listo) this.marco.contentWindow?.postMessage({ origen: "alv", ...m }, location.origin); else this.cola.push(m); }
  /** Mientras baja la nueva se queda la anterior: nunca hay un hueco. */
  pon(plano: Plano, o: Puesta): Promise<boolean> { const rev = ++this.rev; this.manda({ tipo: "poner", plano, rev, ...o }); return new Promise(ok => { this.espera.set(rev, ok); }); }
  encuadra(m: Encuadre) { this.meta = m; this.manda({ tipo: "encuadre", ...m }); }
  activo(si: boolean) { this.manda({ tipo: "activo", si }); }
  base(si: boolean) { this.manda({ tipo: "base", si }); }
  precarga(planos: readonly Plano[]) { if (planos.length) this.manda({ tipo: "precarga", lista: planos.map(p => ({ glb: p.glb, carga: p.carga })) }); }
  gesto(cual: string) { this.manda({ tipo: "gesto", cual }); }
  poder(id: string) { this.manda({ tipo: "poder", id }); }
  gira(v: number) { this.manda({ tipo: "girar", v }); }
  giraFijo(fijo: number) { this.manda({ tipo: "girar", fijo }); }
  frente() { this.manda({ tipo: "frente" }); }
  /** Dónde pisa la figura en la pantalla, para poner debajo el pedestal del escenario. Es la misma cuenta que hace la escena. */
  suelo(W = innerWidth, H = innerHeight): { x: number; y: number } {
    const x = W * (.5 + this.meta.x); if (!this.alto) return { x, y: H * .72 };
    return { x, y: sueloEn(this.meta, this.alto, this.ancho, W, H) };
  }
}
/** Altura en la pantalla del punto que pisa una figura de `alto` por `ancho`. */
export function sueloEn(m: Encuadre, alto: number, ancho: number, W: number, H: number): number {
  const d = Math.max(alto * 1.5 / 2 / T, ancho * 1.12 / 2 / T / Math.max(.2, W / H * (1 - Math.abs(m.x) * 1.1))) * m.z, y = alto * (.44 + (1 - m.z) * .75), a = alto * .12;
  return H * (.5 + m.y + y * d / (a * (y + a) + d * d) / APERTURA / 2);
}
