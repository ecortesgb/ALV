// El taller de la Tienda: los materiales, ladrillos y lienzos que comparten todas las piezas en 3D.
import type { T3 } from "../mesa/escena";


export class Taller {
  readonly stud: T3; readonly unidad: T3; private mats = new Map<string, T3>();
  constructor(readonly T: T3, private R: T3) { this.stud = new T.CylinderGeometry(.115, .115, .085, 18); this.unidad = this.bloque(1, 1, 1, .035); }
  /** Un color escrito como en el diseño. */
  color(c: string): T3 { return new this.T.Color(c).convertSRGBToLinear(); }
  plastico(c: string, mas: object = {}): T3 { const k = c + JSON.stringify(mas); let m = this.mats.get(k); if (!m) { m = new this.T.MeshStandardMaterial({ color: this.color(c), roughness: .34, metalness: 0, envMapIntensity: .75, ...mas }); this.mats.set(k, m); } return m; }
  lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!]; }
  deLienzo(c: TexImageSource): T3 { const t = new this.T.Texture(c); t.encoding = this.T.sRGBEncoding; t.anisotropy = Math.min(8, this.R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; }
  redondo(pasos: readonly [number, number][]): T3 { const [c, x] = this.lienzo(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); pasos.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return this.deLienzo(c); }
  /** Caja con las orillas redondeadas, centrada. */
  bloque(w: number, h: number, d: number, r = .04): T3 {
    const T = this.T, q = new T.Shape(), a = w / 2 - r, b = h / 2 - r; q.moveTo(-a, -b); q.lineTo(a, -b); q.lineTo(a, b); q.lineTo(-a, b); q.closePath();
    const g = new T.ExtrudeGeometry(q, { depth: d - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2 }); g.translate(0, 0, -d / 2 + r); return g;
  }
  /** Disco de pedestal con canto redondeado; el pie en y = 0. */
  disco(radio: number, alto: number, r = .05): T3 { const V = this.T.Vector2; return new this.T.LatheGeometry([new V(radio, 0), new V(radio, alto - r), new V(radio - r * .3, alto - r * .3), new V(radio - r, alto), new V(0, alto)], 56); }
  malla(g: T3, m: T3, x = 0, y = 0, z = 0, sombra = true): T3 { const o = new this.T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sombra; return o; }
  /** Studs en un círculo o en los puntos dados. */
  studs(puntos: readonly [number, number, number][], m: T3): T3 { const o = new this.T.InstancedMesh(this.stud, m, puntos.length), a = new this.T.Matrix4(); puntos.forEach(([x, y, z], i) => o.setMatrixAt(i, a.makeTranslation(x, y + .042, z))); o.castShadow = o.receiveShadow = true; return o; }
  aro(radio: number, y: number, n: number, x0 = 0, z0 = 0): [number, number, number][] { return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x0 + Math.cos(a) * radio, y, z0 + Math.sin(a) * radio]; }); }
  /** Lo que reflejan el plástico y el metal: focos del techo y ventanales. */
  reflejos(): T3 {
    const T = this.T, s = new T.Scene(), g = new T.BoxGeometry(1, 1, 1), pon = (c: string, f: number, x: number, y: number, z: number, w: number, h: number, d: number) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: this.color(c).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); };
    pon("#3a4870", .55, 0, 0, 0, 30, 30, 30); pon("#e8d4b0", .7, 0, -9, 0, 28, .2, 28); pon("#ffffff", 9, 0, 11, 2, 8, .3, 3); pon("#ffe2b0", 7, -9, 6, 6, .3, 8, 3); pon("#ffffff", 6, 9, 5, 7, .3, 9, 2); pon("#ffd28a", 5, 3, 7, -11, 5, 3, .3); pon("#bcd2ff", 4, -5, 3, 12, 3, 7, .3);
    const p = new T.PMREMGenerator(this.R), t = p.fromScene(s, .03).texture; p.dispose(); s.traverse((m: T3) => m.material?.dispose()); g.dispose(); return t;
  }
  /** Texto de una placa; `dibuja` recibe el lienzo ya escalado. */
  placa(w: number, h: number, dibuja: (x: CanvasRenderingContext2D, w: number, h: number) => void, k = 190): T3 { const W = Math.round(w * k), H = Math.round(h * k), [c, x] = this.lienzo(W, H); dibuja(x, W, H); return this.deLienzo(c); }
}

export const LETRA = (px: number, peso = 800) => `italic ${peso} ${px}px "Barlow Condensed", sans-serif`;
