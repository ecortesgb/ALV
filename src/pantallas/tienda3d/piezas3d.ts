// Sobres y cartas como objetos: el sobre inflado con su tira que se arranca y la carta de cartón con frente, canto y reverso.
import { Pieza, type Puesto, type T3 } from "../mesa/escena";
import type { Taller } from "./local";

export const ANCHO = 1.65, ALTO = 3.1, TIRA = .13, LADO = ANCHO / 2;
export const entre = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class Sobre extends Pieza { grupo: T3; cuerpo: T3; tira: T3; frentes: T3[] = []; src = ""; flota = 1; rasgo = 0; vuela = 0; tiembla = 0; /** Lo que lo ha girado el dedo. */ giro = 0; giroMeta = 0; constructor(en: Puesto, readonly k: number) { super(en); } }
export class Naipe extends Pieza { grupo: T3; cara: T3; halo: T3; luz = 0; luzMeta = 0; tiembla = 0; clave = ""; }

export class Piezas {
  private frente: T3; private tira: T3; readonly carta: T3; private canto: T3; private mCanto: T3; readonly reves: T3; private brillo: T3; private tex = new Map<string, Promise<T3>>();
  constructor(private t: Taller) {
    const { T } = t; this.frente = this.hoja(0, 1 - TIRA); this.tira = this.hoja(1 - TIRA, 1);
    const r = .045, q = new T.Shape(); q.moveTo(-.5 + r, -.7); q.lineTo(.5 - r, -.7); q.quadraticCurveTo(.5, -.7, .5, -.7 + r); q.lineTo(.5, .7 - r); q.quadraticCurveTo(.5, .7, .5 - r, .7); q.lineTo(-.5 + r, .7); q.quadraticCurveTo(-.5, .7, -.5, .7 - r); q.lineTo(-.5, -.7 + r); q.quadraticCurveTo(-.5, -.7, -.5 + r, -.7);
    const g = this.carta = new T.ShapeGeometry(q, 4), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + .5, p.getY(i) / 1.4 + .5);
    this.canto = new T.ExtrudeGeometry(q, { depth: .016, bevelEnabled: false, curveSegments: 3 }); this.mCanto = t.plastico("#e9e2d2", { roughness: .8 });
    this.reves = new T.MeshBasicMaterial({ color: t.color("#16306e"), toneMapped: false }); this.brillo = t.redondo([[0, 1], [.25, .55], [.6, .12], [1, 0]]);
  }
  foto(src: string): Promise<T3> {
    let p = this.tex.get(src); if (p) return p;
    p = (async () => { const i = new Image(); i.decoding = "async"; i.crossOrigin = "anonymous"; i.src = src; await i.decode(); return this.t.deLienzo(i); })(); p.catch(() => this.tex.delete(src)); this.tex.set(src, p); return p;
  }
  /** Un tramo del sobre, inflado. El dibujo ocupa x 53–458 y y 4–764 de 512 × 768. */
  private hoja(v0: number, v1: number): T3 {
    const h = (v1 - v0) * ALTO, g = new this.t.T.PlaneGeometry(ANCHO, h, 24, Math.max(4, Math.round((v1 - v0) * 30))), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / LADO, v = v0 + (p.getY(i) / h + .5) * (v1 - v0), w = v * 2 - 1; p.setY(i, (v - .5) * ALTO); p.setZ(i, .2 * (1 - Math.abs(u) ** 2.6) * (1 - Math.abs(w) ** 6) + Math.sin(u * 9 + v * 4) * .006 * (1 - w * w)); uv.setXY(i, (53 + (u + 1) / 2 * 405) / 512, 1 - (764 - v * 760) / 768); }
    g.computeVertexNormals(); return g;
  }
  sobre(en: T3, puesto: Puesto, k: number): Sobre {
    const { T } = this.t, s = new Sobre(puesto, k); s.grupo = new T.Group(); s.cuerpo = new T.Group(); s.tira = new T.Group(); s.grupo.add(s.cuerpo, s.tira);
    for (const atras of [false, true]) {
      const m = new T.MeshStandardMaterial({ metalness: .3, roughness: .34, envMapIntensity: .7, alphaTest: .5, side: T.DoubleSide, toneMapped: false, color: "#fff", emissive: "#fff", emissiveIntensity: .42, visible: false });
      for (const [g, a] of [[this.frente, s.cuerpo], [this.tira.clone(), s.tira]] as const) { const x = new T.Mesh(g, m); x.castShadow = true; x.userData = { atras }; if (atras) x.rotation.y = Math.PI; a.add(x); } s.frentes.push(m);
    }
    for (const x of s.tira.children) x.userData.base = Float32Array.from(x.geometry.attributes.position.array); en.add(s.grupo); return s;
  }
  async viste(s: Sobre, src: string, gira = 0): Promise<void> {
    if (s.src === src) return; s.src = src; const t = await this.foto(src).catch(() => null); if (!t || s.src !== src) return;
    const m = s.frentes[0]; if (gira && m.map) s.p[4]! -= gira * Math.PI * 2; m.map = m.emissiveMap = t; m.visible = true; m.needsUpdate = true;
  }
  async dorso(s: Sobre, src: string): Promise<void> { const t = await this.foto(src).catch(() => null), m = s.frentes[1]; if (!t) return; m.map = m.emissiveMap = t; m.visible = true; m.needsUpdate = true; }
  async reverso(src: string): Promise<void> { const t = await this.foto(src).catch(() => null); if (t) { this.reves.map = t; this.reves.color.set("#fff"); this.reves.needsUpdate = true; } }
  /** Despega la tira de izquierda a derecha, doblándola hacia quien mira. */
  pela(s: Sobre, p: number) {
    s.rasgo = p; for (const x of s.tira.children) { const g = x.geometry.attributes.position, b = x.userData.base as Float32Array, lado = x.userData.atras ? -1 : 1;
      for (let i = 0; i < g.count; i++) { const X = b[i * 3]!, Y = b[i * 3 + 1]!, Z = b[i * 3 + 2]!, u = (X * lado / LADO + 1) / 2, t = entre((p * 1.5 - u) / .5, 0, 1), q = t * t; g.setXYZ(i, X + q * .1 * lado, Y + q * .34, Z + (Math.sin(t * 1.5) * .5 * (1 - u * .4)) * lado); } g.needsUpdate = true; x.geometry.computeVertexNormals(); }
  }
  naipe(en: T3, puesto: Puesto): Naipe {
    const { T } = this.t, n = new Naipe(puesto), g = n.grupo = new T.Group(); n.cara = new T.Mesh(this.carta, new T.MeshBasicMaterial({ color: this.t.color("#2a3350"), toneMapped: false })); n.cara.position.z = .017;
    const r = new T.Mesh(this.carta, this.reves), c = new T.Mesh(this.canto, this.mCanto); c.castShadow = true; r.rotation.y = Math.PI; r.position.z = -.001;
    n.halo = new T.Mesh(new T.PlaneGeometry(1.9, 2.35), new T.MeshBasicMaterial({ map: this.brillo, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide })); n.halo.position.z = -.03; g.add(n.halo, c, n.cara, r); en.add(g); return n;
  }
  /** Le pone el dibujo (un lienzo) a una carta. */
  cara(n: Naipe, lz: HTMLCanvasElement) { const m = n.cara.material; m.map?.dispose(); m.map = this.t.deLienzo(lz); m.color.set("#fff"); m.needsUpdate = true; }
  quita(n: Naipe) { n.grupo.parent?.remove(n.grupo); n.halo.geometry.dispose(); n.cara.material.map?.dispose(); n.cara.material.dispose(); n.halo.material.dispose(); }
  /** Coloca una carta donde va su pieza. */
  pon(n: Naipe, t: number) { const [x, y, z, rx, ry, rz, s] = n.p as [number, number, number, number, number, number, number], v = n.tiembla; n.grupo.position.set(x + Math.sin(t * 61) * .018 * v, y + Math.sin(t * 53) * .012 * v, z); n.grupo.rotation.set(rx, ry, rz + Math.sin(t * 47) * .035 * v); n.grupo.scale.setScalar(Math.max(.001, s)); n.halo.material.opacity = n.luz; }
  cierra() { for (const p of this.tex.values()) void p.then(t => t.dispose(), () => {}); }
}
