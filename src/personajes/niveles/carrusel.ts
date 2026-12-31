// Carrusel con profundidad del selector por niveles. Solo existen las cartas que se ven; al pasar se reciclan, así da igual si hay
// 4 o 400. Va fuera de React: mueve cartas en cada cuadro.
interface Ajustes { /** Cartas a cada lado. */ lados?: number; primero?: number; resto?: number; chica?: number; giro?: number; cae?: number; /** No da la vuelta: tiene principio y fin. */ fila?: boolean }
/** Pinta la carta `i` dentro de `e` y devuelve cómo quitarla. */
export type Pinta = (e: HTMLElement, i: number) => (() => void) | void;
interface Nodo { e: HTMLElement; quita: (() => void) | void }

export class Carrusel {
  readonly el: HTMLElement; private o: Required<Ajustes>; private nodos = new Map<number, Nodo>();
  pos = 0; meta = 0; n = 0; private corre = 0; private entra = 0; private arrastra = false; private ancho = 200; private pintaCarta: Pinta = () => {};
  ronda = false;
  alCambiar?: (i: number, callado?: boolean) => void; alTocar?: () => void;
  /** Se quiso pasar de la orilla; true si alguien lo resolvió. */ alAcabar?: (d: number) => boolean;
  /** Arrastre hacia arriba (1) o abajo (-1). */ alSubir?: (d: number) => void;
  constructor(el: HTMLElement, o: Ajustes, private calma: () => boolean, signal: AbortSignal) {
    this.el = el; this.o = { lados: 4, primero: 1.02, resto: .46, chica: .7, giro: 34, cae: .03, fila: false, ...o };
    let x0: number | null = null, y0 = 0, p0 = 0, mov = 0, ux = 0, ut = 0, vel = 0, piso = false;
    el.addEventListener("pointerdown", e => { if (e.button) return; x0 = ux = e.clientX; y0 = e.clientY; piso = false; ut = e.timeStamp; p0 = this.pos; mov = 0; vel = 0; }, { signal });
    addEventListener("pointermove", e => {
      if (x0 === null || piso) return;
      const d = e.clientX - x0, dy = e.clientY - y0;
      if (this.alSubir && !this.arrastra && Math.abs(dy) > 46 && Math.abs(dy) > Math.abs(d) * 1.4) { piso = true; mov = 99; this.alSubir(dy < 0 ? 1 : -1); return; }
      if (!this.arrastra && Math.abs(dy) > Math.abs(d)) return;
      mov = Math.max(mov, Math.abs(d)); if (mov < 7) return;
      const dt = e.timeStamp - ut; if (dt > 0) vel = .6 * vel + .4 * (e.clientX - ux) / dt;
      ux = e.clientX; ut = e.timeStamp; this.pos = this.limita(p0 - d / (this.w() * this.o.primero * .85)); this.arrastra = true; this.pinta();
    }, { signal });
    const suelta = () => { if (x0 === null) return; x0 = null; if (this.arrastra) { this.arrastra = false; this.va(Math.round(this.limita(this.pos - vel * 170 / this.w()))); } };
    addEventListener("pointerup", suelta, { signal }); addEventListener("pointercancel", suelta, { signal });
    el.addEventListener("click", e => {
      if (mov >= 7) return;
      const t = (e.target as Element).closest<HTMLElement>(".nodo"); if (!t) return;
      const k = Number(t.dataset.k); if (k === this.meta) this.alTocar?.(); else this.va(k);
    }, { signal });
    let suma = 0, hasta = 0;
    el.addEventListener("wheel", e => {
      e.preventDefault(); suma += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(suma) > 40 && performance.now() > hasta) { hasta = performance.now() + 90; this.paso(Math.sign(suma)); suma = 0; }
    }, { passive: false, signal });
    const ro = new ResizeObserver(() => { if (this.n) this.pinta(); }); ro.observe(el);
    signal.addEventListener("abort", () => { ro.disconnect(); cancelAnimationFrame(this.corre); this.limpia(); });
  }
  private quieto() { return document.hidden || this.calma(); }
  w() { return this.nodos.values().next().value?.e.offsetWidth || this.ancho; }
  get i() { return ((this.meta % this.n) + this.n) % this.n; }
  get centro() { return this.nodos.get(this.meta)?.e; }
  get vivos() { return this.nodos.size; }
  private limita(p: number) { return this.ronda ? p : Math.max(-.35, Math.min(this.n - .65, p)); }
  private limpia() { this.nodos.forEach(x => { x.e.remove(); x.quita?.(); }); this.nodos.clear(); }
  private llena(n: number, pinta: Pinta, i: number) { this.n = n; this.pintaCarta = pinta; this.ronda = !this.o.fila && n >= this.o.lados * 2 + 1; this.pos = this.meta = i; this.limpia(); this.pinta(); }
  pon(n: number, pinta: Pinta, i = 0, entra = 0) { this.entra = entra; this.llena(n, pinta, i); this.entra = 0; if (n) this.alCambiar?.(this.i, true); }
  paso(d: number): boolean {
    const m = this.meta + d;
    if (!this.ronda && (m < 0 || m >= this.n)) { if (!this.alAcabar?.(Math.sign(d))) this.tope(d); return false; }
    this.va(m); return true;
  }
  /** Salta a un lugar por el camino corto; si está lejos, aparece cerca y termina de llegar. */
  salta(i: number) {
    let d = i - this.i;
    if (this.ronda) { if (d > this.n / 2) d -= this.n; if (d < -this.n / 2) d += this.n; }
    const m = this.meta + d; if (Math.abs(d) > 5) this.pos = m - Math.sign(d) * 4;
    this.va(m);
  }
  /** Se para en un lugar sin recorrido. */
  fija(i: number) { this.pos = this.meta = i; this.refresca(); }
  /** Sale la fila de ahora hacia un lado y entra la otra por el contrario. */
  sube(i: number, d: number, n: number, pinta: Pinta) {
    const f = this.el.cloneNode(true) as HTMLElement, a = this.el; f.classList.add("sale");
    f.style.cssText = `position:absolute;pointer-events:none;left:${a.offsetLeft}px;top:${a.offsetTop}px;width:${a.offsetWidth}px;height:${a.offsetHeight}px;--w:${this.w()}px`;
    a.parentElement!.querySelectorAll(".sale").forEach(x => x.remove());
    this.llena(n, pinta, i); this.alCambiar?.(this.i, true);
    if (this.quieto()) return;
    a.after(f);
    f.animate([{ translate: "0 0", scale: 1, opacity: 1 }, { translate: `0 ${-d * 62}%`, scale: .8, opacity: 0 }], { duration: 300, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" }).onfinish = () => f.remove();
    a.getAnimations().forEach(x => x.cancel());
    a.animate([{ translate: `0 ${d * 62}%`, scale: .8, opacity: 0 }, { translate: "0 0", scale: 1, opacity: 1 }], { duration: 400, easing: "cubic-bezier(.2,.9,.25,1.06)" });
  }
  va(m: number) { if (!this.ronda) m = Math.max(0, Math.min(this.n - 1, m)); const c = m !== this.meta; this.meta = m; if (c) this.alCambiar?.(this.i); this.anda(); }
  private tope(d: number) { if (!this.calma()) this.el.animate([{ translate: "0" }, { translate: `${-d * 14}px` }, { translate: "0" }], { duration: 180, easing: "ease-out" }); }
  private anda() {
    if (this.quieto()) { this.pos = this.meta; this.pinta(); return; }
    if (this.corre) return;
    let antes = performance.now();
    const f = (t: number) => {
      const d = Math.max(0, Math.min(.05, (t - antes) / 1000)); antes = t;
      if (this.arrastra) { this.corre = 0; return; }
      this.pos += (this.meta - this.pos) * (1 - Math.exp(-d * 13)); if (Math.abs(this.meta - this.pos) < .002) this.pos = this.meta;
      this.pinta(); this.corre = this.pos === this.meta ? 0 : requestAnimationFrame(f);
    };
    this.corre = requestAnimationFrame(f);
  }
  refresca() { this.limpia(); this.pinta(); }
  private pinta() {
    if (!this.nodos.size) { const m = document.createElement("div"); m.className = "nodo"; this.el.append(m); this.ancho = m.offsetWidth || this.ancho; m.remove(); }
    const { lados: V, primero, resto, chica, giro, cae } = this.o, c = Math.round(this.pos), w = this.w(), vivos = new Set<number>();
    for (let k = c - V; k <= c + V; k++) {
      if (!this.n || !this.ronda && (k < 0 || k >= this.n)) continue;
      vivos.add(k);
      let x = this.nodos.get(k);
      if (!x) {
        const e = document.createElement("div"), dentro = document.createElement("div"); e.className = "nodo"; e.dataset.k = String(k); dentro.className = "dentro"; e.append(dentro);
        x = { e, quita: this.pintaCarta(dentro, ((k % this.n) + this.n) % this.n) };
        if (this.entra && !this.calma()) dentro.animate([{ translate: `${this.entra * 260}px 60px`, rotate: `${this.entra * 10}deg`, opacity: 0 }, { translate: "0 0", rotate: "0deg", opacity: 1 }], { duration: 380, delay: Math.abs(k - c) * 38, easing: "cubic-bezier(.2,.9,.25,1.08)", fill: "backwards" });
        this.nodos.set(k, x); this.el.append(e);
      }
      const d = k - this.pos, a = Math.abs(d), s = Math.sign(d), u = Math.min(a, 1), r = Math.max(0, a - 1), e = x.e;
      const X = s * w * (u * primero + r * resto), E = 1 - u * (1 - chica) - r * .055, G = -s * (u * giro + r * 3);
      e.style.transform = `translate(-50%,-50%) translate3d(${X.toFixed(1)}px,${(w * cae * Math.pow(a, 1.6)).toFixed(1)}px,${(-a * 60).toFixed(0)}px) rotateY(${G.toFixed(1)}deg) scale(${Math.max(.3, E).toFixed(3)})`;
      e.style.zIndex = String(100 - Math.round(a * 10)); e.style.opacity = Math.max(0, Math.min(1, V + .4 - a)).toFixed(2);
      e.style.setProperty("--osc", (u * .32 + r * .1).toFixed(2)); e.classList.toggle("centro", k === this.meta && a < .5);
    }
    this.nodos.forEach((x, k) => { if (!vivos.has(k)) { x.e.remove(); x.quita?.(); this.nodos.delete(k); } });
  }
}
