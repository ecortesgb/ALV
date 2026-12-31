// El fondo del selector: cada lugar es un piso. Cambiar de saga o de subsección pasa de piso; entrar con un personaje baja en elevador
// por los pisos de su saga, con la figura a bordo.
import { sonar } from "../../app/sonido";
import { esc, urlArte } from "./plantillas";
import { LUGAR_S, logoSaga, logoSub, medidas, portadaSaga } from "./selectorEstado";
import { SUBSAGAS } from "../subsagas";

const LOSA = 26, SUAVE = "cubic-bezier(.6,0,.15,1)";
/** En celular entra la versión chica. */
export const fondoDe = (id: string, chico = innerWidth <= 820) => urlArte(`lugares/${id}${chico ? "-m" : ""}.webp`);
const letrero = (id: string): string | null => {
  const k = Object.keys(LUGAR_S).find(x => LUGAR_S[x] === id); if (!k) return portadaSaga(id) === id ? urlArte(logoSaga(id)) : null;
  const [saga = "", sub] = k.split("/"), l = logoSub(SUBSAGAS[saga]?.find(x => x.id === sub) ?? null); return l && urlArte(l);
};
interface Viaje { id: string; torre?: HTMLElement; t?: number; fin: () => void }

export class Elevador {
  private piso = 0; ahora = ""; private t = 0; private ultimo = 0; private viaje: Viaje | null = null;
  constructor(private raiz: HTMLElement, private caja: HTMLElement, private o: { nivel: () => number; suelo: () => { x: number; y: number }; calma: () => boolean; alLlegar: () => void }) {}
  get viajando() { return !!this.viaje; }
  private pisoEn(k: number) { return this.caja.children[k] as HTMLElement; }
  private imagen(e: HTMLElement) { return e.firstElementChild as HTMLElement; }
  private pinta(e: HTMLElement, id: string) { e.style.backgroundImage = `url("${fondoDe(id)}")`; }
  /** Acomoda la imagen: con la figura a la vista, el pedestal queda justo bajo sus pies. */
  private coloca(b: HTMLElement, id: string, yo = false, nivel = this.o.nivel()) {
    const e = medidas(id), W = innerWidth, H = innerHeight; let k: number, x: number, y: number;
    if (e.cx && nivel > 2) {
      const p = this.o.suelo(), min = W * (W > 820 ? (nivel > 3 ? .34 : .38) : .98);
      k = Math.max(min / (e.w * e.iw), p.x / (e.cx * e.iw), (W - p.x) / ((1 - e.cx) * e.iw), p.y / (e.cy * e.ih), (H * .9 - p.y) / ((1 - e.cy) * e.ih));
      x = p.x - e.cx * e.iw * k; y = p.y - e.cy * e.ih * k;
    } else { k = Math.max(W / e.iw, H / e.ih) * 1.05; x = (W - e.iw * k) / 2; y = (H - e.ih * k) * .55; }
    b.style.width = e.iw + "px"; b.style.height = e.ih + "px"; if (yo) b.style.transition = "none";
    b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(4)})`;
    if (yo) { void b.offsetWidth; b.style.transition = ""; }
  }
  recoloca() {
    if (this.viaje) { const u = this.viaje.torre?.lastElementChild as HTMLElement | null | undefined; if (u) this.coloca(this.imagen(u), this.viaje.id, true); return; }
    if (this.ahora) this.coloca(this.imagen(this.pisoEn(this.piso)), this.ahora);
  }
  /** Se aparta el viaje antes de mostrar la figura; devuelve lo que lo arranca. */
  prepara(id: string, pisos: readonly string[]): () => void {
    if (this.o.calma() || document.hidden || !this.ahora || !pisos.length) return () => {};
    const v: Viaje = { id, fin: () => {
      if (this.viaje !== v) return;
      this.viaje = null; clearTimeout(v.t); const b = this.pisoEn(this.piso); this.pisoEn(1 - this.piso).className = "";
      b.getAnimations().forEach(a => a.cancel()); b.className = "on"; this.pinta(this.imagen(b), id); this.ahora = id; this.coloca(this.imagen(b), id, true);
      v.torre?.remove(); this.raiz.classList.remove("bajando"); this.o.alLlegar();
    } };
    this.viaje = v; this.raiz.classList.add("bajando");
    return () => {
      clearTimeout(this.t); const torre = v.torre = document.createElement("div"), l = [this.ahora, ...pisos], n = l.length - 1; torre.className = "n-torre";
      torre.innerHTML = l.map((x, k) => { const s = k && k < n ? letrero(x) : null; return `<i class="on" style="top:calc(${k}*(100% + ${LOSA}px))"><b></b>${s ? `<img src="${esc(s)}" alt="">` : ""}</i>`; }).join("");
      this.caja.append(torre);
      [...torre.children].forEach((e, k) => { const b = this.imagen(e as HTMLElement); this.pinta(b, l[k]!); this.coloca(b, l[k]!, true, k < n ? 2 : undefined); });
      const ms = 750 + n * 330;
      torre.animate([{ translate: "0 0" }, { translate: `0 calc(${-n}*(100% + ${LOSA}px))` }], { duration: ms, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
      v.t = window.setTimeout(() => { v.fin(); sonar("logro"); }, ms);
    };
  }
  /** Termina el viaje de golpe (se regresó o se tocó otra cosa). */
  corta() { this.viaje?.fin(); }
  /** Pasa al lugar `id`; `d`: hacia dónde (1 baja). */
  va(id: string, d = 1) {
    if (this.viaje) { if (id === this.viaje.id || this.o.nivel() < 3) return; this.viaje.fin(); }
    clearTimeout(this.t); if (id === this.ahora) { this.recoloca(); return; }
    // Pasando rápido, el fondo espera a que te detengas.
    const t = performance.now(), espera = this.ahora ? (t - this.ultimo < 260 ? 170 : 40) : 0; this.ultimo = t;
    this.t = window.setTimeout(() => {
      if (id === this.ahora) { this.recoloca(); return; }
      const primero = !this.ahora, v = this.pisoEn(this.piso); this.ahora = id; this.piso = 1 - this.piso; const n = this.pisoEn(this.piso);
      this.pinta(this.imagen(n), id); this.coloca(this.imagen(n), id, true);
      for (const q of [n, v]) q.getAnimations().forEach(a => a.cancel());
      n.className = "on"; v.className = ""; if (primero || this.o.calma() || document.hidden) return;
      v.className = "va"; const o = { duration: 620, easing: SUAVE };
      n.animate([{ translate: `0 calc(${d * 100}% + ${d * LOSA}px)` }, { translate: "0 0" }], o);
      v.animate([{ translate: "0 0" }, { translate: `0 calc(${-d * 100}% + ${-d * LOSA}px)` }], o).onfinish = () => { if (v !== this.pisoEn(this.piso)) v.className = ""; };
    }, espera);
  }
  quita() { clearTimeout(this.t); clearTimeout(this.viaje?.t); this.viaje = null; }
}
