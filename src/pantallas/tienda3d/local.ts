// El local de la Tienda, construido en 3D: una rotonda de ladrillos con cinco lugares alrededor de quien mira. Aquí solo va lo que no se
// mueve (muros, piso, pedestales) y las formas que comparten las piezas. Un metro del local = media minifigura.
import type { T3 } from "../mesa/escena";

export type Lugar = "album" | "personajes" | "sobres" | "artes" | "tacticas";
export const LUGARES: readonly Lugar[] = ["album", "personajes", "sobres", "artes", "tacticas"];
/** La rotonda: centro en (0, 0, RADIO); cada lugar, a su ángulo y de frente al centro. */
export const RADIO = 12, PASO = .6, MURO = 16.4;
export const anguloDe = (l: Lugar) => (LUGARES.indexOf(l) - 2) * PASO;
/** Dónde va cada personaje según su distancia al elegido, y el alto de su pedestal. */
export const PUESTOS: readonly { x: number; y: number; z: number }[] = [{ x: 0, y: .5, z: 1.1 }, { x: 1.95, y: .95, z: -.25 }, { x: 3.35, y: 1.5, z: -1.35 }];
export const TAMBOR = { x: -1.35, z: -.9, radio: 1.34, filas: 4, columnas: 11, paso: 1.02, y0: 1.02 };
export const MESA = { z: 5.2, y: 1.15, radio: 2.95 };

const COLOR: Readonly<Record<Lugar, { muro: string; tapete: string; texto: string }>> = {
  album: { muro: "#7a2b1d", tapete: "#a3402a", texto: "Colección" }, personajes: { muro: "#c4281c", tapete: "#c4281c", texto: "Personajes" },
  sobres: { muro: "#f5b81c", tapete: "#f5b81c", texto: "Sobres" }, artes: { muro: "#0f6b5c", tapete: "#0f6b5c", texto: "Artes" }, tacticas: { muro: "#8f2f86", tapete: "#8f2f86", texto: "Tácticas" },
};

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

export interface Local { lugar: Record<Lugar, T3>; giran: T3[]; tambor: T3; base: T3; atril: T3; /** El libro: se entreabre al acercarse. */ tapa: T3; luces: T3[]; polvo: T3;
  /** Lo que se acomoda distinto de pie: columnas de los sobres y gradas de los personajes. */ columnas: T3[]; gradas: { g: T3; d: number; lado: number }[] }

/** Levanta todo el local en la escena. */
export function construye(t: Taller, S: T3, chico: boolean): Local {
  const { T } = t, azul = t.plastico("#ffffff", { vertexColors: false, roughness: .5 }), blanco = t.plastico("#f6f1e6"), negro = t.plastico("#1c1a24"), oro = t.plastico("#e8a91b", { metalness: .75, roughness: .28 }), luces: T3[] = [], giran: T3[] = [], columnas: T3[] = [], gradas: Local["gradas"] = [];
  const mate = new T.Matrix4(), q = new T.Quaternion(), eje = new T.Vector3(0, 1, 0), pos = new T.Vector3(), esc = new T.Vector3();
  const giro = (a: number, r: number, y: number) => { pos.set(Math.sin(a) * r, y, RADIO - Math.cos(a) * r); q.setFromAxisAngle(eje, -a); };

  // Muro: ladrillos de verdad, con el tono apenas distinto entre uno y otro. Abarca todo lo que la cámara alcanza a ver.
  { const filas = 11, h = .78, n = 58, arco = 3.9, muro = new T.InstancedMesh(t.unidad, azul, filas * n), tono = new T.Color(); let k = 0;
    for (let f = 0; f < filas; f++) for (let i = 0; i < n; i++) { giro(-arco / 2 + (i + (f % 2) * .5) / n * arco, MURO, h * (f + .5)); esc.set(arco / n * MURO * .992, h * .985, .6); mate.compose(pos, q, esc); muro.setMatrixAt(k, mate); const v = Math.sin(k * 12.98) * .5 + .5; muro.setColorAt(k++, tono.set(f === 0 || f === filas - 1 ? "#10234f" : v > .86 ? "#2a55a8" : v < .14 ? "#1b3a7c" : "#214791").convertSRGBToLinear()); }
    muro.receiveShadow = true; S.add(muro);
    // Cornisa con luz escondida: un aro cálido que baña el muro.
    const pts = (r: number, y: number) => Array.from({ length: 60 }, (_, i) => { const a = -arco / 2 + i / 59 * arco; return new T.Vector3(Math.sin(a) * r, y, RADIO - Math.cos(a) * r); });
    const tubo = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts(MURO - .5, 7.05)), 120, .07, 8), new T.MeshBasicMaterial({ color: t.color("#ffdf9e") })); S.add(tubo); luces.push(tubo);
  }
  // Piso: loseta crema pulida con un camino que une los lugares.
  { const [c, x] = t.lienzo(1024, 1024); x.fillStyle = "#d8c7a2"; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { const v = Math.sin(i * 41.3 + j * 17.7) * .5 + .5; x.fillStyle = `rgba(${v > .5 ? "255,244,214" : "120,92,50"},${Math.abs(v - .5) * .2})`; x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); x.strokeStyle = "rgba(96,72,40,.42)"; x.lineWidth = 1.5; x.strokeRect(i * 32, j * 32, 32, 32); }
    const r = 512 / 17.5; x.translate(512, 512); x.strokeStyle = "#1f4590"; x.lineWidth = 1.7 * r; x.beginPath(); x.arc(0, 0, (RADIO - 3.6) * r, 0, 7); x.stroke(); x.strokeStyle = "#f5b81c"; x.lineWidth = .12 * r; for (const d of [-.98, .98]) { x.beginPath(); x.arc(0, 0, (RADIO - 3.6 + d) * r, 0, 7); x.stroke(); }
    const m = new T.Mesh(new T.CircleGeometry(17.5, 72), new T.MeshStandardMaterial({ map: t.deLienzo(c), roughness: .3, metalness: 0, envMapIntensity: .55 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, RADIO); m.receiveShadow = true; S.add(m); }

  const brillo = t.redondo([[0, .9], [.35, .45], [.7, .1], [1, 0]]), lugar = {} as Record<Lugar, T3>;
  for (const l of LUGARES) {
    const g = lugar[l] = new T.Group(), a = anguloDe(l), c = COLOR[l]; g.position.set(Math.sin(a) * RADIO, 0, RADIO - Math.cos(a) * RADIO); g.rotation.y = -a; S.add(g);
    // Fondo del lugar: un arco de bloques de su color, con la luz que le cae de arriba.
    const ancho = l === "album" ? 4.2 : 6.1, panel = t.plastico(c.muro, { roughness: .46 }), lado = t.plastico("#f6f1e6", { roughness: .4 });
    g.add(t.malla(t.bloque(ancho, 5.6, .3), panel, 0, 2.8, -3.35)); for (const s of [-1, 1]) { g.add(t.malla(t.bloque(.56, 5.9, .72, .06), lado, s * (ancho / 2 + .18), 2.95, -3.1)); g.add(t.studs([[s * (ancho / 2 + .18) - .13, 5.9, -2.98], [s * (ancho / 2 + .18) + .13, 5.9, -2.98], [s * (ancho / 2 + .18) - .13, 5.9, -3.24], [s * (ancho / 2 + .18) + .13, 5.9, -3.24]], lado)); }
    { const p: [number, number, number][] = []; for (let x = -ancho / 2 + .35; x < ancho / 2 - .2; x += .5) for (let y = .4; y < 5.3; y += .5) p.push([x, 0, -y]); const s = t.studs(p, panel); s.rotation.x = Math.PI / 2; s.position.set(0, 0, -3.2); s.castShadow = false; g.add(s); }
    const bano = new T.Mesh(new T.PlaneGeometry(ancho * 1.05, 6.4), new T.MeshBasicMaterial({ map: brillo, color: t.color("#ffe3ad"), transparent: true, opacity: .34, blending: T.AdditiveBlending, depthWrite: false })); bano.position.set(0, 4.1, -3.02); g.add(bano); luces.push(bano);
    // Tapete redondo y la mancha de luz del foco.
    const tap = new T.Mesh(new T.CircleGeometry(l === "album" ? 2.1 : 3.1, 56), t.plastico(c.tapete, { roughness: .85, envMapIntensity: .2 })); tap.rotation.x = -Math.PI / 2; tap.position.set(0, .012, -.2); tap.receiveShadow = true; g.add(tap);
    const ribete = new T.Mesh(new T.RingGeometry(l === "album" ? 1.94 : 2.9, l === "album" ? 2.02 : 2.98, 64), t.plastico("#fff1cf", { roughness: .8 })); ribete.rotation.x = -Math.PI / 2; ribete.position.set(0, .018, -.2); ribete.receiveShadow = true; g.add(ribete);
  }
  // Pilastras entre lugar y lugar, con una lámpara.
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * PASO, g = new T.Group(); g.position.set(Math.sin(a) * 14.6, 0, RADIO - Math.cos(a) * 14.6); g.rotation.y = -a; for (let y = 0; y < 7; y++) g.add(t.malla(t.unidad, y % 7 === 0 ? oro : blanco, 0, .5 + y, 0)); for (const o of g.children) { o.scale.set(.86, .985, .86); }
    const b = new T.Mesh(new T.SphereGeometry(.24, 20, 14), new T.MeshBasicMaterial({ color: t.color("#ffe9be") })), h = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ map: brillo, color: t.color("#ffc66b"), transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); b.position.set(0, 3.7, .68); h.position.set(0, 3.7, .74); g.add(t.malla(t.bloque(.34, .12, .4, .03), oro, 0, 3.42, .55), b, h); luces.push(b, h); S.add(g); }

  // Sobres: tarima de tres niveles y dos columnas.
  { const g = lugar.sobres; g.add(t.malla(t.disco(1.95, .24), blanco), t.malla(t.disco(1.5, .24), t.plastico("#1f4590"), 0, .24), t.malla(t.disco(1.08, .2), blanco, 0, .48)); g.add(t.studs(t.aro(1.73, .24, 30), blanco), t.studs(t.aro(1.29, .48, 22), t.plastico("#1f4590")));
    const aro = new T.Mesh(new T.TorusGeometry(.86, .028, 8, 64), new T.MeshBasicMaterial({ color: t.color("#ffe09a") })); aro.rotation.x = Math.PI / 2; aro.position.y = .69; g.add(aro); luces.push(aro);
    for (const s of [-1, 1]) { const c = new T.Group(); void s; c.add(t.malla(t.disco(.82, .18), t.plastico("#1f4590")), t.malla(t.disco(.66, .9), blanco, 0, .18), t.malla(t.disco(.76, .14), t.plastico("#1f4590"), 0, 1.08), t.studs(t.aro(.64, 1.22, 14), t.plastico("#1f4590"))); g.add(c); columnas.push(c); } }
  // Personajes: gradas redondas; la del frente gira.
  { const g = lugar.personajes; PUESTOS.forEach((p, i) => { for (const s of i ? [-1, 1] : [1]) { const r = i ? .74 : 1.05, c = i === 1 ? blanco : t.plastico(i ? "#f5b81c" : "#1c1a24"), d = new T.Group(); d.position.set(p.x * s, 0, p.z); d.add(t.malla(t.disco(r + .1, .14), t.plastico("#f5b81c")), t.malla(t.disco(r, p.y - .14), c, 0, .14)); d.add(t.studs(t.aro(r - .15, p.y, i ? 14 : 22), c)); g.add(d); if (i) gradas.push({ g: d, d: i, lado: s }); else giran.push(d); } });
    const aro = new T.Mesh(new T.TorusGeometry(1.07, .026, 8, 64), new T.MeshBasicMaterial({ color: t.color("#ffe09a") })); aro.rotation.x = Math.PI / 2; aro.position.set(0, .3, 1.1); g.add(aro); luces.push(aro); }
  // Artes: peana de la pieza elegida y lámparas de galería.
  { const g = lugar.artes; g.add(t.malla(t.bloque(2.5, .5, 1.15, .05), blanco, 0, .25, .75), t.malla(t.bloque(2.7, .12, 1.35, .04), oro, 0, .06, .75), t.malla(t.bloque(2.3, .08, .95, .03), negro, 0, .54, .75));
    for (const x of [-2.15, 2.15]) { const v = t.malla(new T.CylinderGeometry(.03, .03, .8, 8), oro, x, 3.62, -2.75, false); v.rotation.x = 1.1; g.add(v, t.malla(t.bloque(1.1, .1, .14, .04), oro, x, 3.82, -2.4)); } }
  // Tácticas: el exhibidor giratorio.
  const tambor = new T.Group(), atril = new T.Group(), base = new T.Group(); { const g = lugar.tacticas, h = TAMBOR.filas * TAMBOR.paso + .2; tambor.position.set(TAMBOR.x, 0, TAMBOR.z); tambor.add(t.malla(new T.CylinderGeometry(TAMBOR.radio - .06, TAMBOR.radio - .06, h, TAMBOR.columnas), t.plastico("#241a33", { flatShading: true }), 0, .5 + h / 2), t.malla(t.disco(TAMBOR.radio + .2, .16), oro, 0, .42), t.malla(t.disco(TAMBOR.radio + .2, .16), oro, 0, .5 + h), t.studs(t.aro(TAMBOR.radio - .1, .66 + h, 18), oro)); g.add(tambor, base); base.position.copy(tambor.position); base.add(t.malla(t.disco(TAMBOR.radio + .45, .36), blanco));
    atril.position.set(1.35, 0, .55); atril.add(t.malla(t.disco(.98, .3), blanco), t.malla(t.disco(.84, .16), t.plastico("#8f2f86"), 0, .3), t.studs(t.aro(.7, .46, 16), t.plastico("#8f2f86"))); g.add(atril); }
  // El libro de la Colección en su atril.
  const tapa = new T.Group(); { const g = lugar.album, cuero = t.plastico("#16306e", { roughness: .55 }), hoja = t.plastico("#f7efdc", { roughness: .9, envMapIntensity: .1 }), a = new T.Group(); g.add(t.malla(t.disco(1.05, .2), oro), t.malla(t.disco(.42, 1.35), blanco, 0, .2)); a.position.set(0, 2.05, .1); a.rotation.x = -.95; g.add(a);
    a.add(t.malla(t.bloque(2.0, 2.3, .1, .04), t.plastico("#5b3418", { roughness: .6 }), 0, 0, -.14), t.malla(t.bloque(1.62, 2.1, .1, .04), cuero, 0, 0, -.03), t.malla(t.bloque(1.5, 1.98, .26, .03), hoja, .03, 0, .14)); tapa.position.set(-.81, 0, .28); const c = t.malla(t.bloque(1.62, 2.1, .09, .04), cuero, .81, 0, .04), sello = new T.Mesh(new T.PlaneGeometry(1.4, 1.9), new T.MeshStandardMaterial({ map: t.placa(1.4, 1.9, (x, W, H) => { x.strokeStyle = "#f5c64a"; x.lineWidth = 7; x.strokeRect(14, 14, W - 28, H - 28); x.fillStyle = "#f5c64a"; x.textAlign = "center"; x.font = LETRA(118); x.fillText("ALV", W / 2, H * .46); x.font = LETRA(46); x.fillText("COLLECTION", W / 2, H * .6); }), transparent: true, metalness: .6, roughness: .35 })); sello.position.set(.81, 0, .092); tapa.add(c, sello); a.add(tapa); }

  // Motas de polvo que flotan en la luz.
  const n = chico ? 70 : 150, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = (Math.random() - .5) * 3, r = 5 + Math.random() * 9; p.set([Math.sin(a) * r, Math.random() * 6, RADIO - Math.cos(a) * r], i * 3); }
  const gp = new T.BufferGeometry(); gp.setAttribute("position", new T.BufferAttribute(p, 3)); const polvo = new T.Points(gp, new T.PointsMaterial({ map: brillo, color: t.color("#ffe7ba"), size: .055, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })); polvo.frustumCulled = false; S.add(polvo);
  return { lugar, giran, tambor, base, atril, tapa, luces, polvo, columnas, gradas };
}
