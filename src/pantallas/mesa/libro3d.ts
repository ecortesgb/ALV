// El libro en la mesa: tapa dura, lomo, el grosor de las hojas de cada lado, dos páginas quietas y las hojas que se doblan al pasar.
// Comparte la escena (y el motor) de la mesa. Aquí no hay reglas: solo formas y animación.
import { movimientoReducido } from "../../app/preferencias";
import { Pieza, type Escena, type Puesto, type T3 } from "./escena";
import { correFila, PAGINA, type Separador } from "./libroDatos";
import { ALTO, ANCHO, cabe, calcomania } from "./libroPintar";

const W = PAGINA.ancho, H = PAGINA.alto, BASE = .08, GRUESO_HOJAS = .34, TRAMOS = 22, FILAS = 6;
export type Lado = "izq" | "der";
/** Una hoja en el aire. `p`: 0 acostada a la derecha, 1 a la izquierda. */
interface Vuelo { malla: T3; frente: T3; dorso: T3; p: number; meta: number; espera: number; vel: number; alFin?: () => void; manual: boolean; esquina: number }
export interface Golpe { lado: Lado; px: number; py: number }
/** Arriba van las sagas; a la derecha, las subsecciones; a la izquierda, los personajes de la abierta. */
export type Fila = "sagas" | "subs" | "pers";
export const FILAS_LIBRO: readonly Fila[] = ["sagas", "subs", "pers"];
/** Medidas de una fila de separadores, en cartas: cuánto asoman, lo que ocupa cada uno y el largo disponible. */
export interface MedidaFila { asoma: number; paso: number; largo: number }
interface Cinta { s: Separador; dibuja: () => void; g: T3; cara: T3; cuerpo: T3; p: [x: number, y: number, z: number, s: number]; meta: [number, number, number, number] }
const METIDO = .3;

export class Tomo {
  readonly grupo: T3; readonly pose: Pieza; /** 0 cerrado, 1 abierto. */ abre = 0; abreMeta = 0; dos = true;
  private hojas: Record<Lado, T3>; private pilas: Record<Lado, T3>; private tapa: T3; private porDentro: T3; private contratapa: T3; private lomo: T3; /** El lado izquierdo: sube con la tapa al abrir. */ private ala: T3;
  private cintas: Record<Fila, Cinta[]> = { sagas: [], subs: [], pers: [] }; private filas: Record<Fila, MedidaFila> = { sagas: { asoma: .5, paso: .9, largo: 7 }, subs: { asoma: .6, paso: 1, largo: 5 }, pers: { asoma: .6, paso: 1, largo: 5 } }; private activas: Record<Fila, number> = { sagas: 0, subs: 0, pers: 0 }; /** Cuánto lleva corrida la fila de sagas con el dedo (null: la elegida al centro). */ private corrida: number | null = null;
  private metales = new Map<string, T3>(); private reflejo: T3 = null;
  private vuelos: Vuelo[] = []; private frac = { izq: 0, der: 1 }; private texturas = new Map<string, T3>(); private lienzos = new Map<string, HTMLCanvasElement>();
  private dura: T3; private canto: T3;

  constructor(private T: T3, private E: Escena, desde: Puesto) {
    const g = this.grupo = new T.Group(), ala = this.ala = new T.Group(); g.add(ala); this.reflejo = this.estudio(); this.pose = new Pieza(desde); g.rotation.order = "XYZ"; E.S.add(g);
    this.dura = new T.MeshStandardMaterial({ color: "#131c52", roughness: .55 }); this.canto = new T.MeshStandardMaterial({ color: "#efe7d4", roughness: .9 });
    const caja = (w: number, h: number, d: number, m: T3) => { const c = new T.Mesh(new T.BoxGeometry(w, h, d), m); c.castShadow = c.receiveShadow = true; return c; };
    this.contratapa = caja(W + .16, H + .16, BASE, this.dura); g.add(this.contratapa);
    this.lomo = caja(.2, H + .16, BASE * 1.6, new T.MeshStandardMaterial({ color: "#0d1440", roughness: .5 })); g.add(this.lomo);
    const tapaMat = new T.MeshStandardMaterial({ map: this.portada(), roughness: .42 }), porDentro = this.porDentro = new T.MeshStandardMaterial({ color: "#222c5c", roughness: .7 });
    this.tapa = new T.Group(); const t = caja(W + .16, H + .16, BASE, [this.dura, this.dura, this.dura, this.dura, tapaMat, porDentro]); t.position.x = (W + .16) / 2 - .04; this.tapa.add(t); g.add(this.tapa);
    this.pilas = { izq: caja(1, H, 1, this.canto), der: caja(1, H, 1, this.canto) }; ala.add(this.pilas.izq); g.add(this.pilas.der);
    const hoja = (lado: Lado) => { const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ color: "#fff", roughness: .62 })); m.position.x = lado === "izq" ? -W / 2 : W / 2; m.receiveShadow = true; (lado === "izq" ? ala : g).add(m); return m; };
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

  /** Lo que refleja el metal: un cuarto oscuro con tres luces largas. El brillo se corre solo cuando la hoja gira. */
  private estudio(): T3 {
    const T = this.T, S = new T.Scene(), luz = (x: number, y: number, z: number, w: number, h: number, v: number, c = "#fff") => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); S.add(m); };
    S.background = new T.Color("#4a3a38"); luz(-5, 4, 8, 2, 12, 5, "#fff1dc"); luz(4, 7, 7, 9, 1.4, 4); luz(9, -2, 3, 2, 9, 3, "#ffcf9a"); luz(0, -6, 9, 12, 2.5, 1.1, "#ffdcc0");
    const g = new T.PMREMGenerator(this.E.R), t = g.fromScene(S, .035); g.dispose(); S.traverse((m: T3) => { m.geometry?.dispose(); m.material?.dispose?.(); }); return t;
  }
  /** Papel o metal, según la página que lleva. */
  private acaba(m: T3, id: string | null) {
    const x = id ? this.metales.get(id) ?? null : null; if (m.metalnessMap === x && m.userData.visto) return; m.userData.visto = true;
    m.metalnessMap = m.roughnessMap = x; m.metalness = x ? 1 : 0; m.roughness = x ? 1 : .62; m.envMap = x ? this.reflejo.texture : null; m.envMapIntensity = 1.15; m.needsUpdate = true;
  }
  ponMetal(id: string, lz: () => HTMLCanvasElement | null) { if (this.metales.has(id)) return; const c = lz(); this.metales.set(id, c && new this.T.CanvasTexture(c)); }
  /** La tapa por dentro lleva el papel de la sección que la acompaña. */
  ponTapa(id: string) { const t = this.texturas.get(id); if (!t || this.porDentro.map === t) return; this.porDentro.map = t; this.porDentro.color.set("#e2e2e2"); this.porDentro.needsUpdate = true; this.E.pide(); }

  /** El lienzo de una página y su textura: se dibuja en él y se marca con `pintada`. */
  lienzo(id: string): HTMLCanvasElement {
    let c = this.lienzos.get(id); if (!c) { c = document.createElement("canvas"); c.width = ANCHO; c.height = ALTO; this.lienzos.set(id, c); this.texturas.set(id, this.E.textura(c)); } return c;
  }
  pintada(id: string) { const t = this.texturas.get(id); if (t) t.needsUpdate = true; this.E.pide(); }
  /** Suelta las páginas que ya no se usan. */
  conserva(ids: ReadonlySet<string>) { const enUso = new Set([this.porDentro.map, ...this.vuelos.flatMap(v => [v.frente.material.map, v.dorso.material.map])]); for (const [id, t] of this.texturas) if (!ids.has(id) && !enUso.has(t)) { t.dispose(); this.texturas.delete(id); this.lienzos.delete(id); this.metales.get(id)?.dispose(); this.metales.delete(id); } }

  /** Qué se ve quieto a cada lado y cuánto grosor queda a cada uno (de 0 a 1). */
  ponHojas(izq: string | null, der: string | null, fracIzq: number) {
    for (const [lado, id] of [["izq", izq], ["der", der]] as const) { const m = this.hojas[lado]; m.userData.hay = !!id; if (id) { const t = this.texturas.get(id)!; if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } this.acaba(m.material, id); } }
    this.frac = { izq: fracIzq, der: 1 - fracIzq }; for (const f of FILAS_LIBRO) this.acomodaFila(f);
  }
  private alturaDe(lado: Lado) { return BASE + .1 + GRUESO_HOJAS * this.frac[lado]; }

  // ---------- Separadores ----------
  private tira(fila: Fila) { for (const c of this.cintas[fila]) { this.grupo.remove(c.g); c.g.traverse((m: T3) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); } this.cintas[fila] = []; }
  /** Arma una fila: pestañas de cartón grueso con el logo sobre el color de cada quien. */
  ponFila(fila: Fila, l: readonly Separador[], medida: MedidaFila) {
    const T = this.T, antes = this.filas[fila], igual = this.cintas[fila].length === l.length && l.every((s, i) => s.clave === this.cintas[fila][i]!.s.clave) && Math.abs(antes.asoma - medida.asoma) + Math.abs(antes.paso - medida.paso) < .002;
    this.filas[fila] = medida; if (igual) return this.acomodaFila(fila);
    this.tira(fila); const w = fila === "sagas" ? medida.paso * .94 : medida.asoma + METIDO, h = fila === "sagas" ? medida.asoma + METIDO : medida.paso * .94, q = Math.min(.14, w / 4, h / 4), f = new T.Shape();
    f.moveTo(-w / 2 + q, -h / 2); f.lineTo(w / 2 - q, -h / 2); f.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + q); f.lineTo(w / 2, h / 2 - q); f.quadraticCurveTo(w / 2, h / 2, w / 2 - q, h / 2); f.lineTo(-w / 2 + q, h / 2); f.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - q); f.lineTo(-w / 2, -h / 2 + q); f.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + q, -h / 2);
    this.cintas[fila] = l.map((s): Cinta => {
      const k = 230, c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const tx = this.E.textura(c), dibuja = () => { this.caraCinta(c, s, fila, k, dibuja); tx.needsUpdate = true; this.E.pide(); }; dibuja();
      const g = new T.Group(), cuerpo = new T.Mesh(new T.ExtrudeGeometry(f, { depth: .05, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 6 }), new T.MeshStandardMaterial({ color: s.color, roughness: .45, transparent: true })), cara = new T.Mesh(new T.ShapeGeometry(f, 6), new T.MeshStandardMaterial({ map: tx, roughness: .4, transparent: true, emissive: "#fff", emissiveMap: tx, emissiveIntensity: 0 }));
      const uv = cara.geometry.attributes.uv, pos = cara.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + .5, pos.getY(i) / h + .5);
      cara.position.z = .066; cuerpo.castShadow = true; g.add(cuerpo, cara); this.grupo.add(g); return { s, dibuja, g, cara, cuerpo, p: [0, 0, 0, 0], meta: [0, 0, 0, 1] };
    });
    this.acomodaFila(fila); for (const c of this.cintas[fila]) c.p = [fila === "sagas" ? c.meta[0] : c.meta[0] + (fila === "subs" ? -1 : 1) * medida.asoma, fila === "sagas" ? c.meta[1] - medida.asoma : c.meta[1], c.meta[2], c.meta[3]];
  }
  private caraCinta(c: HTMLCanvasElement, s: Separador, fila: Fila, k: number, llego: () => void) {
    const x = c.getContext("2d")!, W = c.width, H = c.height, g = x.createLinearGradient(0, 0, 0, H), m = (METIDO + this.filas[fila].asoma * .14) * k; x.clearRect(0, 0, W, H); x.fillStyle = s.color; x.fillRect(0, 0, W, H);
    g.addColorStop(0, "#ffffff38"); g.addColorStop(.18, "#ffffff08"); g.addColorStop(.6, "#00000018"); g.addColorStop(1, "#00000060"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = s.color2; if (fila === "sagas") x.fillRect(0, 0, W, 9); else x.fillRect(fila === "subs" ? W - 9 : 0, 0, 9, H);
    const [cx, cy, w, h] = fila === "sagas" ? [W / 2, (H - m) / 2 + 5, W - 26, H - m - 22] : [fila === "subs" ? (W + m) / 2 - 4 : (W - m) / 2 + 4, H / 2, W - m - 26, H - 24], grande = h > 100 && fila !== "sagas", alto = grande ? h - 34 : h;
    const nombre = (t: string, y: number, px: number) => { x.font = `italic 800 ${px}px "Barlow Condensed", sans-serif`; const a = x.measureText(t).width; if (a > w) x.font = `italic 800 ${Math.floor(px * w / a)}px "Barlow Condensed", sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 7; x.lineJoin = "round"; x.strokeStyle = "#000b"; x.strokeText(t, cx, y); x.fillStyle = "#fff"; x.fillText(t, cx, y); };
    const i = s.logo ? calcomania(s.logo, llego) : null;
    if (i) { x.save(); x.shadowColor = "#0009"; x.shadowBlur = 7; x.shadowOffsetY = 3; cabe(x, i, cx, cy - (grande ? 16 : 0), w, alto); x.restore(); if (grande) nombre(s.nombre.toUpperCase(), cy + h / 2 - 12, 32); }
    else if (!s.logo) { const t = s.nombre.toUpperCase().split(" "), dos = t.length > 1 && h > 60; if (dos) { const q = Math.ceil(t.length / 2); nombre(t.slice(0, q).join(" "), cy - h * .22, h * .44); nombre(t.slice(q).join(" "), cy + h * .24, h * .44); } else nombre(t.join(" "), cy, h * .62); }
  }
  /** Con la letra del juego ya cargada. */
  repintaFilas() { for (const f of FILAS_LIBRO) for (const c of this.cintas[f]) c.dibuja(); }
  activa(fila: Fila, i: number) { this.activas[fila] = i; if (fila === "sagas") this.corrida = null; this.acomodaFila(fila); }
  /** La fila de sagas corrida con el dedo: `dx` desde donde se tomó, en cartas. */
  correSagas(dx: number | null, desde?: number) { if (dx === null) return; const { paso, largo } = this.filas.sagas, n = this.cintas.sagas.length, sobra = Math.max(0, n * paso - largo); if (!sobra) return; this.corrida = Math.min(-largo / 2 + paso / 2, Math.max(largo / 2 - paso / 2 - (n - 1) * paso, (desde ?? 0) + dx)); this.acomodaFila("sagas"); this.E.pide(); }
  get inicioSagas() { const { paso, largo } = this.filas.sagas; return this.corrida ?? correFila(this.cintas.sagas.length, this.activas.sagas, paso, largo); }
  private acomodaFila(fila: Fila) {
    const { asoma, paso, largo } = this.filas[fila], l = this.cintas[fila], cx = this.dos ? 0 : W / 2, x0 = fila === "sagas" ? this.inicioSagas : (l.length - 1) * paso / 2;
    l.forEach((c, i) => {
      const es = i === this.activas[fila], sube = es ? asoma * .14 : 0, hi = this.alturaDe("izq"), hd = this.alturaDe("der");
      // cada uno va a la altura de las hojas que lo muerden; el de en medio, a la del lado más bajo
      const vacio = (en: number) => this.dos && (en < paso / 2 && this.frac.izq < .001 || en > -paso / 2 && this.frac.der < .001);
      const z = (en: number) => vacio(en) ? -.085 : (this.dos ? hi + (hd - hi) * (en > paso / 2 ? 1 : en < -paso / 2 || hi < hd ? 0 : 1) : hd) - .088 - (es ? 0 : .012 + Math.min(8, Math.abs(i - this.activas[fila])) * .002);
      if (fila === "subs") { c.meta = [W + (asoma - METIDO) / 2 - asoma * .14 + sube, x0 - i * paso + (H - largo) / 2, z(W), 1]; return; }
      // en espejo: del otro canto (con una sola página, del lomo) y pegados arriba igual que los de la derecha
      if (fila === "pers") { const canto = this.dos ? -W : 0; c.meta = [canto - (asoma - METIDO) / 2 + asoma * .14 - sube, x0 - i * paso + (H - largo) / 2 + Math.max(0, l.length * paso - H), /* si no caben a lo alto, crece hacia arriba */ this.dos ? z(-W) : this.alturaDe("der") - .088 - (es ? 0 : .012 + i * .002), 1]; return; }
      const x = x0 + i * paso, v = Math.min(1, Math.max(0, (largo / 2 + paso * .5 - Math.abs(x)) / (paso * .5))); c.meta = [cx + x, H / 2 + (asoma - METIDO) / 2 - asoma * .14 + sube + (vacio(x) ? .17 : 0), z(x), v];
    });
    this.E.pide();
  }
  /** Dónde se ve un separador, en la pantalla; null si la fila lo tiene escondido. */
  cajaCinta(fila: Fila, i: number): { left: number; top: number; width: number; height: number } | null {
    const c = this.cintas[fila][i]; if (!c || c.meta[3] < .6 || this.abreMeta < 1) return null; const { asoma, paso } = this.filas[fila], [x, y, z] = c.meta, w = fila === "sagas" ? paso * .94 : asoma + METIDO, h = fila === "sagas" ? asoma + METIDO : paso * .94;
    this.grupo.updateMatrixWorld(); const en = (px: number, py: number) => { const v = new this.T.Vector3(px, py, z + .06).applyMatrix4(this.grupo.matrixWorld); return this.E.enPantalla(v.x, v.y, v.z); };
    const a = en(x - w / 2 + (fila === "subs" ? METIDO * .7 : 0), y + h / 2), b = en(x + w / 2 - (fila === "pers" ? METIDO * .7 : 0), y - h / 2 + (fila === "sagas" ? METIDO * .7 : 0)); return { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y };
  }

  // ---------- Hojas que se doblan ----------
  private hojaDoblable(frente: string, dorso: string | null, p: number, esquina: number): Vuelo {
    const T = this.T, geo = new T.PlaneGeometry(W, H, TRAMOS, FILAS), atras = geo.clone(), uv = atras.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    atras.setAttribute("position", geo.attributes.position);
    const mat = (id: string | null, side: number) => { const m = new T.MeshStandardMaterial({ map: id ? this.texturas.get(id)! : null, color: id ? "#fff" : "#1a2347", roughness: .62, side }); this.acaba(m, id); return m; };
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
  golpe(x: number, y: number): Golpe | { fila: Fila; i: number } | { tapa: true } | null {
    const r = this.E.apunta(x, y); this.grupo.updateMatrixWorld();
    if (this.abre < .5) return r.intersectObjects([this.tapa.children[0]], false).length ? { tapa: true } : null;
    const h = r.intersectObjects((["izq", "der"] as const).map(l => this.hojas[l]).filter(m => m.visible), false)[0];
    // los separadores se tocan por su caja, un poco más grande que lo que asoma: en celular caben bien en el dedo, y acostado bajan hasta el margen de la página
    for (const fila of FILAS_LIBRO) for (let i = 0; i < this.cintas[fila].length; i++) { const c = this.cajaCinta(fila, i); if (c && x >= c.left - 1 && x <= c.left + c.width + 1 && y >= c.top - 4 && y <= c.top + (fila === "sagas" ? Math.max(40, c.height) : c.height)) return { fila, i }; }
    if (!h) return null;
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
    const tope = BASE + .12 + GRUESO_HOJAS; this.ala.position.z = (tope + BASE) * (1 - a); this.ala.rotation.y = Math.PI * (1 - a);
    this.tapa.position.z = (tope + BASE / 2) * (1 - a) + BASE / 2 * a; this.tapa.rotation.y = -Math.PI * a;
    for (const lado of ["izq", "der"] as const) {
      const alto = (lado === "izq" ? hi : hd) - BASE, p = this.pilas[lado], m = this.hojas[lado], cerrado = lado === "izq" && !this.dos;
      p.visible = !cerrado && this.frac[lado] > .001; p.scale.set(W, 1, Math.max(.001, alto - .008)); p.position.set(lado === "izq" ? -W / 2 : W / 2, 0, BASE + alto / 2 - .004);
      m.visible = !cerrado && !!m.userData.hay && this.abre > .05; m.position.z = BASE + alto + .002;
    }
    const sale = Math.min(1, Math.max(0, (this.abre - .55) / .4)), cerca = ya ? 1 : 1 - Math.exp(-t * 15);
    for (const fila of FILAS_LIBRO) this.cintas[fila].forEach((c, i) => {
      for (let k = 0; k < 4; k++) { const falta = c.meta[k]! - c.p[k]!; if (Math.abs(falta) > .002) { c.p[k]! += falta * cerca; vivo = true; } else c.p[k] = c.meta[k]!; }
      const es = i === this.activas[fila], v = c.p[3] * sale, m = c.cara.material, o = es ? 1 : .68; c.g.visible = v > .02; const esconde = (1 - sale) * this.filas[fila].asoma;
      c.g.position.set(c.p[0] + (fila === "subs" ? -esconde : fila === "pers" ? esconde : 0), c.p[1] - (fila === "sagas" ? esconde + (1 - c.p[3]) * .2 : 0), c.p[2]); m.opacity = c.cuerpo.material.opacity = v; m.color.setScalar(m.color.r + (o - m.color.r) * cerca); m.emissiveIntensity += ((es ? .42 : 0) - m.emissiveIntensity) * cerca;
    });
    for (const v of [...this.vuelos]) {
      if (v.manual) continue; vivo = true; if (v.espera > 0) { v.espera -= t; continue; }
      v.p += Math.sign(v.meta - v.p) * Math.min(Math.abs(v.meta - v.p), t * v.vel); v.esquina *= Math.exp(-t * 3); this.dobla(v); if (v.p === v.meta) this.quitaVuelo(v);
    }
    return vivo;
  }
  cierra() {
    for (const v of [...this.vuelos]) { v.alFin = undefined; this.quitaVuelo(v); } FILAS_LIBRO.forEach(f => this.tira(f)); this.E.S.remove(this.grupo); this.reflejo?.dispose(); this.metales.forEach(t => t?.dispose()); this.metales.clear();
    this.grupo.traverse((m: T3) => { m.geometry?.dispose(); for (const k of [m.material].flat()) { k?.map?.dispose(); k?.dispose?.(); } }); this.texturas.forEach(t => t.dispose()); this.texturas.clear(); this.lienzos.clear(); this.E.pide();
  }
}
