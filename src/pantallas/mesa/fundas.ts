// Lo que cuida a una carta, en 3D: la funda, el acrílico grueso con su etiqueta y la estrella de las favoritas. Todo va en medidas de la
// carta (1 × 1.4, centrada) y repetido por instancias: muchas cartas guardadas cuestan las mismas llamadas que una.
import type { Guarda } from "./mesaDatos";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type T3 = any;
/** El acrílico es más alto que la carta porque lleva su etiqueta arriba: la carta se achica y baja para que la caja ocupe su lugar. */
export const CAJA = { ancho: 1.2, alto: 1.86, centro: .14, grueso: .17, atras: -.075, cabe: .8, etiqueta: .875 } as const;
const TOPE = 160, Z = .02;
/** Entra con fuerza y frena al llegar. */
export const llega = (k: number) => 1 - (1 - k) ** 3;

class Juego {
  readonly mallas: T3[]; private o: T3; private m: T3; private n = [0, 0, 0, 0, 0];
  constructor(T: T3, S: T3, geos: T3[], mats: T3[], orden: number) {
    this.o = new T.Object3D(); this.m = new T.Matrix4();
    this.mallas = geos.map((g, i) => { const q = new T.InstancedMesh(g, mats[i], TOPE); q.count = 0; q.frustumCulled = false; q.renderOrder = orden; S.add(q); return q; });
  }
  empieza() { this.n.fill(0); }
  pon(i: number, base: T3, x: number, y: number, z: number, s = 1, giro = 0) {
    if (this.n[i]! >= TOPE) return; const o = this.o; o.position.set(x, y, z); o.rotation.set(0, 0, giro); o.scale.set(s, s, s); o.updateMatrix(); this.mallas[i].setMatrixAt(this.n[i]!++, this.m.multiplyMatrices(base, o.matrix));
  }
  termina() { this.mallas.forEach((q, i) => { q.count = this.n[i]!; if (q.count) q.instanceMatrix.needsUpdate = true; }); }
}

export class Fundas {
  /** Las de la mesa y, aparte, la que se mira de cerca: va delante del velo que oscurece lo demás. */
  private mesa: Juego; private cerca: Juego; private estudio: T3;
  constructor(T: T3, R: T3, S: T3) {
    const env = this.estudio = this.luces(T, R);
    const redondo = (w: number, h: number, r: number, cy = 0, c: T3 = new T.Shape()) => { const a = -w / 2, b = w / 2, d = cy - h / 2, e = cy + h / 2; c.moveTo(a + r, d); c.lineTo(b - r, d); c.quadraticCurveTo(b, d, b, d + r); c.lineTo(b, e - r); c.quadraticCurveTo(b, e, b - r, e); c.lineTo(a + r, e); c.quadraticCurveTo(a, e, a, e - r); c.lineTo(a, d + r); c.quadraticCurveTo(a, d, a + r, d); return c; };
    const { ancho, alto, centro, grueso, atras, etiqueta } = CAJA, marco = redondo(ancho, alto, .06, centro);
    marco.holes.push(redondo(1.03, 1.43, .05, 0, new T.Path()), redondo(1.07, .26, .02, etiqueta, new T.Path()));
    const estrella = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .5 : 1; estrella[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } estrella.closePath();
    const brillo = (fuerza: number, rugoso: number) => new T.MeshStandardMaterial({ color: new T.Color().setScalar(fuerza), metalness: 1, roughness: rugoso, envMap: env.texture, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const geos = [
      new T.ShapeGeometry(redondo(1.075, 1.49, .03, .015), 4), new T.ShapeGeometry(redondo(1.075, 1.49, .03, .015), 4),
      new T.ExtrudeGeometry(marco, { depth: grueso - .03, bevelEnabled: true, bevelSize: .014, bevelThickness: .015, bevelSegments: 2, curveSegments: 5 }),
      new T.ShapeGeometry(redondo(ancho - .03, alto - .03, .05, centro), 4),
      new T.ExtrudeGeometry(estrella, { depth: .28, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 2 }),
    ];
    geos[2].translate(0, 0, atras + .015);
    // En la mesa, inclinada, las lámparas pegan de lleno: ahí el plástico refleja menos que de cerca.
    const mats = (k: number) => [
      new T.MeshStandardMaterial({ color: "#cfe2ff", roughness: .25, envMap: env.texture, envMapIntensity: .6 * k, transparent: true, opacity: .1 + .24 * k, depthWrite: false, side: T.DoubleSide }),
      brillo(.04 * k, .16),
      new T.MeshStandardMaterial({ color: "#eaf4ff", roughness: .08, envMap: env.texture, envMapIntensity: 1.5 * k, transparent: true, opacity: .36, depthWrite: false }),
      brillo(.036 * k, .1),
      new T.MeshStandardMaterial({ color: "#ffc21f", metalness: .75, roughness: .28, envMap: env.texture, emissive: "#8a4a00", emissiveIntensity: .55 }),
    ];
    this.mesa = new Juego(T, S, geos, mats(.3), 0); this.cerca = new Juego(T, S, geos, mats(1), 3);
  }
  /** Un estudio a oscuras con lámparas largas: es lo que se refleja en el plástico al girarlo. */
  private luces(T: T3, R: T3) {
    const S = new T.Scene(), g = new T.PlaneGeometry(1, 1), pon = (x: number, y: number, w: number, h: number, giro: number, luz: number, tono: string) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(tono).multiplyScalar(luz), side: T.DoubleSide })); m.position.set(x, y, 10); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); m.rotateZ(giro); S.add(m); };
    S.background = new T.Color("#10141f");
    pon(-4.4, 4, 1.5, 15, -.5, 9, "#ffffff"); pon(-6.9, 4, .5, 15, -.5, 7, "#cfe0ff"); pon(7.5, 2, 2.4, 13, -.45, 6, "#fff0d8"); pon(0, 15, 14, 3, 0, 8, "#ffffff"); pon(0, -14, 14, 2, 0, 4, "#9fc0ff");
    const p = new T.PMREMGenerator(R), r = p.fromScene(S, 0, .1, 60); p.dispose(); g.dispose(); S.traverse((m: T3) => m.material?.dispose()); return r;
  }
  empieza() { this.mesa.empieza(); this.cerca.empieza(); }
  /** `k`: de 0 (sin nada) a 1 (guardada); `e`: lo mismo para la estrella. */
  pon(base: T3, tipo: Guarda | null, k: number, e: number, cerca: boolean) {
    const j = cerca ? this.cerca : this.mesa;
    if (tipo === "funda" && k > 0) { const y = -1.75 * (1 - llega(k)); j.pon(0, base, 0, y, -.006); j.pon(1, base, 0, y, Z + .008); if (cerca) j.pon(1, base, 0, y, -.01); }
    if (tipo === "acrilico" && k > 0) {
      // primero la base desde abajo; luego cae la tapa
      const y = -2.3 * (1 - llega(Math.min(1, k / .6))), a = Math.max(0, (k - .45) / .55), z = 1.3 * (1 - a * a);
      j.pon(2, base, 0, y, 0); if (a > 0) j.pon(3, base, 0, 0, CAJA.atras + CAJA.grueso + .002 + z); if (cerca) j.pon(3, base, 0, y, CAJA.atras - .002);
    }
    if (e > 0) { const q = tipo === "acrilico" ? llega(k) : 0, s = .085 * (e < 1 ? e * (1 + Math.sin(e * Math.PI) * .9) : 1); j.pon(4, base, 0, .7 + q * (CAJA.centro + CAJA.alto / 2 - .7), Z + .01 + q * (CAJA.atras + CAJA.grueso - Z), s, (1 - e) * 3.2); }
  }
  termina() { this.mesa.termina(); this.cerca.termina(); }
  cierra() { this.estudio.dispose(); }
}
