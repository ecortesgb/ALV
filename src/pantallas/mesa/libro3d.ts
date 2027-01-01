// El libro en la mesa: tapa dura, lomo, el grosor de las hojas de cada lado, dos páginas quietas y las hojas que se doblan al pasar.
// Comparte la escena (y el motor) de la mesa. Aquí no hay reglas: solo formas y animación.
import { movimientoReducido } from "../../app/preferencias";
import { Pieza, type Escena, type Puesto, type T3 } from "./escena";
import { PAGINA } from "./libroDatos";
import { ALTO, ANCHO } from "./libroPintar";

const W = PAGINA.ancho, H = PAGINA.alto, BASE = .08, GRUESO_HOJAS = .34, TRAMOS = 22, FILAS = 6;
export type Lado = "izq" | "der";
/** Una hoja en el aire. `p`: 0 acostada a la derecha, 1 a la izquierda. */
interface Vuelo { malla: T3; frente: T3; dorso: T3; p: number; meta: number; espera: number; vel: number; alFin?: () => void; manual: boolean; esquina: number }
export interface Golpe { lado: Lado; px: number; py: number }

export class Tomo {
  readonly grupo: T3; readonly pose: Pieza; /** 0 cerrado, 1 abierto. */ abre = 0; abreMeta = 0; dos = true;
  private hojas: Record<Lado, T3>; private pilas: Record<Lado, T3>; private tapa: T3; private contratapa: T3; private lomo: T3; private cintas: { m: T3; lado: Lado; y: number }[] = [];
  private vuelos: Vuelo[] = []; private frac = { izq: 0, der: 1 }; private texturas = new Map<string, T3>(); private lienzos = new Map<string, HTMLCanvasElement>();
  private dura: T3; private canto: T3;

  constructor(private T: T3, private E: Escena, desde: Puesto) {
    const g = this.grupo = new T.Group(); this.pose = new Pieza(desde); g.rotation.order = "XYZ"; E.S.add(g);
    this.dura = new T.MeshStandardMaterial({ color: "#1c37a8", roughness: .5 }); this.canto = new T.MeshStandardMaterial({ color: "#efe7d4", roughness: .9 });
    const caja = (w: number, h: number, d: number, m: T3) => { const c = new T.Mesh(new T.BoxGeometry(w, h, d), m); c.castShadow = c.receiveShadow = true; return c; };
    this.contratapa = caja(W + .16, H + .16, BASE, this.dura); g.add(this.contratapa);
    this.lomo = caja(.2, H + .16, BASE * 1.6, new T.MeshStandardMaterial({ color: "#14247e", roughness: .45 })); g.add(this.lomo);
    const tapaMat = new T.MeshStandardMaterial({ map: this.portada(), roughness: .42 }), porDentro = new T.MeshStandardMaterial({ color: "#222c5c", roughness: .8 });
    this.tapa = new T.Group(); const t = caja(W + .16, H + .16, BASE, [this.dura, this.dura, this.dura, this.dura, tapaMat, porDentro]); t.position.x = (W + .16) / 2 - .04; this.tapa.add(t); g.add(this.tapa);
    this.pilas = { izq: caja(1, H, 1, this.canto), der: caja(1, H, 1, this.canto) }; g.add(this.pilas.izq, this.pilas.der);
    const hoja = (lado: Lado) => { const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ color: "#fff", roughness: .62 })); m.position.x = lado === "izq" ? -W / 2 : W / 2; m.receiveShadow = true; g.add(m); return m; };
    this.hojas = { izq: hoja("izq"), der: hoja("der") };
  }
  private portada() {
    const c = document.createElement("canvas"); c.width = 720; c.height = 1020; const x = c.getContext("2d")!, g = x.createLinearGradient(0, 0, 720, 1020); g.addColorStop(0, "#2c55e0"); g.addColorStop(1, "#16288f"); x.fillStyle = g; x.fillRect(0, 0, 720, 1020);
    for (let f = 0; f < 15; f++) for (let k = 0; k < 11; k++) { x.fillStyle = "#ffffff18"; x.beginPath(); x.arc(40 + k * 64, 40 + f * 67, 15, 0, 7); x.fill(); }
    x.strokeStyle = "#ffc72e"; x.lineWidth = 10; x.strokeRect(48, 40, 624, 940); x.fillStyle = "#0b1550"; x.fillRect(0, 0, 26, 1020);
    const t = this.E.textura(c);
    void document.fonts?.load('italic 800 20px "Barlow Condensed"').catch(() => {}).then(() => { x.textAlign = "center"; x.fillStyle = "#ffd23f"; x.font = 'italic 800 280px "Barlow Condensed", sans-serif'; x.fillText("ALV", 366, 520); x.fillStyle = "#fff"; x.font = 'italic 800 92px "Barlow Condensed", sans-serif'; x.fillText("COLLECTION", 366, 636); t.needsUpdate = true; this.E.pide(); });
    return t;
  }

  /** El lienzo de una página y su textura: se dibuja en él y se marca con `pintada`. */
  lienzo(id: string): HTMLCanvasElement {
    let c = this.lienzos.get(id); if (!c) { c = document.createElement("canvas"); c.width = ANCHO; c.height = ALTO; this.lienzos.set(id, c); this.texturas.set(id, this.E.textura(c)); } return c;
  }
  pintada(id: string) { const t = this.texturas.get(id); if (t) t.needsUpdate = true; this.E.pide(); }
  /** Suelta las páginas que ya no se usan. */
  conserva(ids: ReadonlySet<string>) { const enUso = new Set(this.vuelos.flatMap(v => [v.frente.material.map, v.dorso.material.map])); for (const [id, t] of this.texturas) if (!ids.has(id) && !enUso.has(t)) { t.dispose(); this.texturas.delete(id); this.lienzos.delete(id); } }

  /** Qué se ve quieto a cada lado y cuánto grosor queda a cada uno (de 0 a 1). */
  ponHojas(izq: string | null, der: string | null, fracIzq: number) {
    for (const [lado, id] of [["izq", izq], ["der", der]] as const) { const m = this.hojas[lado]; m.userData.hay = !!id; if (id) { const t = this.texturas.get(id)!; if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } } }
    this.frac = { izq: fracIzq, der: 1 - fracIzq }; this.E.pide();
  }
  private alturaDe(lado: Lado) { return BASE + .02 + GRUESO_HOJAS * this.frac[lado]; }

  // ---------- Lengüetas del canto ----------
  ponLenguetas(l: readonly { texto: string; color: string; lado: Lado }[]) {
    for (const c of this.cintas) { this.grupo.remove(c.m); c.m.material.map?.dispose(); c.m.material.dispose(); c.m.geometry.dispose(); }
    this.cintas = l.map((e, i) => {
      const c = document.createElement("canvas"); c.width = 120; c.height = 300; const x = c.getContext("2d")!; x.fillStyle = e.color; x.fillRect(0, 0, 120, 300); x.fillStyle = "#0006"; x.fillRect(e.lado === "der" ? 0 : 104, 0, 16, 300);
      x.translate(60, 150); x.rotate(Math.PI / 2); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.strokeStyle = "#0009"; x.lineWidth = 8; x.font = 'italic 800 58px "Barlow Condensed", sans-serif'; x.strokeText(e.texto, 0, 0, 280); x.fillText(e.texto, 0, 0, 280);
      const m = new this.T.Mesh(new this.T.PlaneGeometry(.4, 1), new this.T.MeshStandardMaterial({ map: this.E.textura(c), roughness: .55 })); m.userData.lengueta = i; this.grupo.add(m); return { m, lado: e.lado, y: H / 2 - .75 - i * 1.12 };
    });
    this.E.pide();
  }

  // ---------- Hojas que se doblan ----------
  private hojaDoblable(frente: string, dorso: string | null, p: number, esquina: number): Vuelo {
    const T = this.T, geo = new T.PlaneGeometry(W, H, TRAMOS, FILAS), atras = geo.clone(), uv = atras.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    atras.setAttribute("position", geo.attributes.position);
    const mat = (id: string | null, side: number) => new T.MeshStandardMaterial({ map: id ? this.texturas.get(id)! : null, color: id ? "#fff" : "#1a2347", roughness: .62, side });
    const f = new T.Mesh(geo, mat(frente, T.FrontSide)), d = new T.Mesh(atras, mat(dorso, T.BackSide)), malla = new T.Group(); f.castShadow = d.castShadow = true; f.frustumCulled = d.frustumCulled = false; malla.add(f, d); this.grupo.add(malla);
    const v: Vuelo = { malla, frente: f, dorso: d, p, meta: p, espera: 0, vel: 2.4, manual: false, esquina }; this.vuelos.push(v); this.dobla(v); return v;
  }
  private dobla(v: Vuelo) {
    const pos = v.frente.geometry.attributes.position, th = v.p * Math.PI, z0 = this.alturaDe("der") * (1 - v.p) + this.alturaDe("izq") * v.p + .012, du = W / TRAMOS;
    for (let f = 0; f <= FILAS; f++) {
      const y = H / 2 - f * H / FILAS, curva = .75 + v.esquina * (y / H) * 1.1; let x = 0, z = z0;
      for (let k = 0; k <= TRAMOS; k++) {
        const i = f * (TRAMOS + 1) + k; pos.setXYZ(i, x, y, z);
        const a = th - Math.sin(th) * curva * ((k + .5) / TRAMOS); x += Math.cos(a) * du; z = Math.max(z0, z + Math.sin(a) * du);
      }
    }
    pos.needsUpdate = true; v.frente.geometry.computeVertexNormals(); v.dorso.geometry.attributes.normal = v.frente.geometry.attributes.normal;
  }
  private quitaVuelo(v: Vuelo) { this.grupo.remove(v.malla); for (const m of [v.frente, v.dorso]) { m.geometry.dispose(); m.material.dispose(); } this.vuelos.splice(this.vuelos.indexOf(v), 1); v.alFin?.(); }
  get pasando() { return this.vuelos.length > 0; }
  /** Termina ya lo que vaya en el aire. */
  apura() { for (const v of [...this.vuelos]) this.quitaVuelo(v); }
  /** Pasa una o varias hojas solas. `adelante`: de la derecha a la izquierda. `caras`: frente y dorso de cada una, en orden de salida. */
  pasa(caras: readonly (readonly [string, string | null])[], adelante: boolean, alFin: () => void) {
    if (movimientoReducido() || !caras.length) { alFin(); return; }
    let faltan = caras.length;
    caras.forEach(([f, d], i) => { const v = this.hojaDoblable(f, d, adelante ? 0 : 1, -.35); v.meta = adelante ? 1 : 0; v.espera = i * .07; v.vel = caras.length > 1 ? 2.8 : 2.3; v.alFin = () => { if (!--faltan) alFin(); }; });
    this.E.pide();
  }
  /** La hoja que se jala con la mano. */
  jala(frente: string, dorso: string | null, adelante: boolean, esquina: number) { const v = this.hojaDoblable(frente, dorso, adelante ? 0 : 1, esquina); v.manual = true; return { mueve: (p: number) => { v.p = v.meta = Math.min(1, Math.max(0, p)); this.dobla(v); this.E.pide(); }, suelta: (pasa: boolean, alFin: () => void) => { v.manual = false; v.meta = pasa === adelante ? 1 : 0; v.vel = 2.6; v.alFin = alFin; if (movimientoReducido()) this.quitaVuelo(v); this.E.pide(); } }; }

  // ---------- De la pantalla al libro y al revés ----------
  /** El punto de una página (en puntos de su lienzo), puesto en el mundo. */
  enMundo(lado: Lado, px: number, py: number, sobre = 0): { x: number; y: number; z: number; s: number } {
    const v = new this.T.Vector3((lado === "izq" ? -W : 0) + px / ANCHO * W, (.5 - py / ALTO) * H, this.alturaDe(lado) + sobre);
    this.grupo.updateMatrixWorld(); v.applyMatrix4(this.grupo.matrixWorld); return { x: v.x, y: v.y, z: v.z, s: this.grupo.scale.x };
  }
  /** Igual, pero ya en el lugar al que va el libro (aunque todavía se esté moviendo). */
  enPantalla(lado: Lado, px: number, py: number) { const v = this.enMundo(lado, px, py); return this.E.enPantalla(v.x, v.y, v.z); }
  golpe(x: number, y: number): Golpe | { lengueta: number } | { tapa: true } | null {
    const r = this.E.apunta(x, y); this.grupo.updateMatrixWorld();
    if (this.abre < .5) return r.intersectObjects([this.tapa.children[0]], false).length ? { tapa: true } : null;
    const h = r.intersectObjects([...this.cintas.map(c => c.m), ...(["izq", "der"] as const).map(l => this.hojas[l]).filter(m => m.visible)], false)[0];
    if (!h) return null; if (h.object.userData.lengueta !== undefined) return { lengueta: h.object.userData.lengueta };
    return { lado: h.object === this.hojas.izq ? "izq" : "der", px: h.uv.x * ANCHO, py: (1 - h.uv.y) * ALTO };
  }

  anda(t: number, ya: boolean): boolean {
    let vivo = false; for (let k = 0, n = Math.ceil(t / .012); k < n; k++) if (this.pose.anda(t / n, ya)) vivo = true;
    if (this.abre !== this.abreMeta) { this.abre = ya ? this.abreMeta : this.abre + Math.sign(this.abreMeta - this.abre) * Math.min(Math.abs(this.abreMeta - this.abre), t * 1.9); vivo = true; }
    const g = this.grupo, [x, y, z, rx, ry, rz, s] = this.pose.p as [number, number, number, number, number, number, number], a = this.abre * this.abre * (3 - 2 * this.abre);
    // Cerrado, o con una sola página, la de la derecha queda al centro.
    const corre = this.dos ? -W / 2 * (1 - a) : -W / 2; g.position.set(x + corre * s, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s);
    const hi = this.alturaDe("izq"), hd = this.alturaDe("der");
    this.contratapa.position.set(W / 2 + .04, 0, BASE / 2); this.lomo.position.set(0, 0, BASE * .5); this.lomo.visible = this.abre > .02;
    this.tapa.position.z = (hd + BASE / 2) * (1 - a) + BASE / 2 * a; this.tapa.rotation.y = -Math.PI * a;
    for (const lado of ["izq", "der"] as const) {
      const alto = (lado === "izq" ? hi : hd) - BASE, p = this.pilas[lado], m = this.hojas[lado], cerrado = lado === "izq" && this.abre < .98;
      p.visible = !cerrado && this.frac[lado] > .001; p.scale.set(W, 1, Math.max(.001, alto - .008)); p.position.set(lado === "izq" ? -W / 2 : W / 2, 0, BASE + alto / 2 - .004);
      m.visible = !cerrado && !!m.userData.hay && this.abre > .05; m.position.z = BASE + alto + .002;
    }
    for (const c of this.cintas) { c.m.visible = this.abre > .98; c.m.position.set(c.lado === "izq" ? -W - .17 : W + .17, c.y, this.alturaDe(c.lado) - .01); }
    for (const v of [...this.vuelos]) {
      if (v.manual) continue; vivo = true; if (v.espera > 0) { v.espera -= t; continue; }
      v.p += Math.sign(v.meta - v.p) * Math.min(Math.abs(v.meta - v.p), t * v.vel); v.esquina *= Math.exp(-t * 3); this.dobla(v); if (v.p === v.meta) this.quitaVuelo(v);
    }
    return vivo;
  }
  cierra() {
    for (const v of [...this.vuelos]) { v.alFin = undefined; this.quitaVuelo(v); } this.ponLenguetas([]); this.E.S.remove(this.grupo);
    this.grupo.traverse((m: T3) => { m.geometry?.dispose(); for (const k of [m.material].flat()) { k?.map?.dispose(); k?.dispose?.(); } }); this.texturas.forEach(t => t.dispose()); this.texturas.clear(); this.lienzos.clear(); this.E.pide();
  }
}
