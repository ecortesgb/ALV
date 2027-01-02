// El local propuesto: una juguetería rectangular de ladrillo azul y madera. Aquí va lo fijo; lo que se mueve está en main.ts.
import { LETRA, type Taller } from "../local";
type T3 = any; type Ctx = CanvasRenderingContext2D;
export type Zona = "libro" | "personajes" | "sobres" | "artes" | "tacticas" | "mesa";
export const SITIO: Record<Zona, { x: number; z: number; ry: number; color: string; nombre: string; frase: string }> = {
  libro: { x: -9.2, z: 5.1, ry: Math.PI / 2, color: "#a3402a", nombre: "Mi libro", frase: "Entra a tu colección" },
  personajes: { x: -9.2, z: -3, ry: Math.PI / 2, color: "#c4281c", nombre: "Personajes", frase: "Cinta y pedestal" },
  sobres: { x: 0, z: -5.6, ry: 0, color: "#f5b81c", nombre: "Sobres", frase: "Mostrador de Don ALVur" },
  artes: { x: 9.2, z: -3, ry: -Math.PI / 2, color: "#0f6b5c", nombre: "Artes", frase: "Galería de cómics" },
  tacticas: { x: 9.2, z: 5.1, ry: -Math.PI / 2, color: "#8f2f86", nombre: "Tácticas", frase: "Vitrina giratoria" },
  mesa: { x: 0, z: 2.4, ry: 0, color: "#1f4590", nombre: "Mesa", frase: "Aquí se abren los sobres" },
};
const az = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };

export class Local {
  Z = {} as Record<Zona, T3>; techo: T3; nombres: T3; banderas: T3; delante: T3; carteles: Partial<Record<Zona, T3>> = {}; gira: T3; tapa: T3; private cajas: [T3, string][] = []; private paq: T3[][] = []; private dorsos: T3[] = []; madera: T3; maderaO: T3; oro: T3; crema: T3; azul: T3; negro: T3; led: T3; brillo: T3; pila = 0;
  constructor(readonly t: Taller, readonly S: T3) {
    const { T } = t; this.crema = t.plastico("#f6f1e6"); this.azul = t.plastico("#1f4590"); this.negro = t.plastico("#1c1a24"); this.oro = t.plastico("#e8a91b", { metalness: .75, roughness: .28 }); this.led = new T.MeshBasicMaterial({ color: t.color("#ffe2a4") });
    this.madera = this.tablas("#b9783f", "#7d4a22"); this.maderaO = this.tablas("#7a4a28", "#4b2a14"); this.brillo = t.redondo([[0, .9], [.35, .42], [.7, .1], [1, 0]]);
    for (const k of Object.keys(SITIO) as Zona[]) { const s = SITIO[k], g = this.Z[k] = new T.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = s.ry; S.add(g); }
    this.techo = new T.Group(); this.nombres = new T.Group(); this.banderas = new T.Group(); this.delante = new T.Group(); this.techo.add(this.delante); S.add(this.techo, this.nombres, this.banderas); this.casco(); this.letreros(); this.libro(); this.personajes(); this.mostrador(); this.artes(); this.tacticas(); this.mesa();
  }
  private tablas(a: string, b: string): T3 {
    const { T } = this.t, [c, x] = this.t.lienzo(512, 512); x.fillStyle = a; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) { x.strokeStyle = `${b}${["22", "33", "18"][i % 3]}`; x.lineWidth = .6 + az(i) * 2.2; const y = az(i + 9) * 512; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(170, y + az(i + 2) * 12 - 6, 340, y + az(i + 5) * 12 - 6, 512, y); x.stroke(); }
    const m = this.t.deLienzo(c); m.wrapS = m.wrapT = T.RepeatWrapping; m.repeat.set(.4, .4); return new T.MeshStandardMaterial({ map: m, roughness: .55, envMapIntensity: .55 });
  }
  pon(g: T3, w: number, h: number, d: number, m: T3, x = 0, y = 0, z = 0, r = .04): T3 { const o = this.t.malla(this.t.bloque(w, h, d, Math.min(r, w / 3, h / 3, d / 3)), m, x, y, z); g.add(o); return o; }
  disco(g: T3, r: number, h: number, m: T3, x = 0, y = 0, z = 0): T3 { const o = this.t.malla(this.t.disco(r, h), m, x, y, z); g.add(o); return o; }
  /** Mancha de luz cálida sobre piso o muro: abarata no tener veinte focos. */
  luz(g: T3, x: number, y: number, z: number, w: number, h: number, fuerza = .5, piso = true, c = "#ffcf85"): T3 { const { T } = this.t, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: this.brillo, color: this.t.color(c), transparent: true, opacity: fuerza, blending: T.AdditiveBlending, depthWrite: false })); if (piso) m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); g.add(m); return m; }
  /** Letrero físico: placa de plástico con canto, studs arriba y su dibujo al frente. */
  letrero(w: number, h: number, color: string, dibuja: (x: Ctx, w: number, h: number) => void, studs = true, k = 200, mate = false): T3 {
    const { T } = this.t, g = new T.Group(); const pl = this.t.plastico(color, mate ? { roughness: 1, envMapIntensity: .2 } : {}); g.add(this.t.malla(this.t.bloque(w, h, .16, .05), pl));
    const m = new T.Mesh(new T.PlaneGeometry(w - .1, h - .1), new T.MeshBasicMaterial({ map: this.t.placa(w - .1, h - .1, dibuja, k), transparent: true, toneMapped: false })); m.position.z = .085; g.add(m); g.userData.cara = m;
    if (studs) { const n = Math.floor(w / .36); g.add(this.t.studs(Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * .36, h / 2, 0] as [number, number, number]), pl)); } return g;
  }

  private ladrillos(largo: number, alto: number, pone: (u: number, y: number, m: T3) => void) {
    const { T } = this.t, h = .5, w = 1.2, f = Math.ceil(alto / h), n = Math.ceil(largo / w) + 1, o = new T.InstancedMesh(this.t.unidad, this.t.plastico("#ffffff", { roughness: .48 }), f * n), M = new T.Matrix4(), c = new T.Color(); let k = 0;
    for (let j = 0; j < f; j++) for (let i = 0; i < n; i++) { const a = Math.max(-largo / 2, -largo / 2 + (i - (j % 2) * .5) * w), b = Math.min(largo / 2, -largo / 2 + (i + 1 - (j % 2) * .5) * w); if (b - a < .05) continue; M.makeScale(b - a - .018, h - .018, .5); pone((a + b) / 2, h * (j + .5), M); o.setMatrixAt(k, M); const v = az(k); o.setColorAt(k++, c.set(v > .88 ? "#2c5cb4" : v < .14 ? "#1a3877" : "#214791").convertSRGBToLinear()); }
    o.count = k; o.receiveShadow = true; this.S.add(o);
  }
  private casco() {
    const { t, S } = this, { T } = t, R = new T.Matrix4();
    this.ladrillos(25, 8, (u, y, m) => m.setPosition(u, y, -10.25)); for (const l of [-1, 1]) this.ladrillos(22, 8, (u, y, m) => { const s = m.clone(); m.copy(R.makeRotationY(Math.PI / 2)).multiply(s).setPosition(12.75 * l, y, 1 + u); });
    // Zócalo y cornisa de madera con luz escondida.
    for (const [w, d, x, z] of [[25, .3, 0, -9.9], [.3, 22, -12.4, 1], [.3, 22, 12.4, 1]] as const) { this.pon(S, w, .5, d, this.maderaO, x, .25, z); this.pon(S, w, .28, d * 1.2, this.maderaO, x, 7.1, z); const l = new T.Mesh(new T.BoxGeometry(Math.max(.06, w - .6), .05, Math.max(.06, d - .6)), this.led); l.position.set(x * .985, 6.9, z * (z < 0 ? .985 : 1)); S.add(l); }
    // Piso de duela cálida, con tapetes de color por zona y un camino de ladrillo amarillo que las une.
    const [c, x] = t.lienzo(2048, 1804), e = 82; x.fillStyle = "#b07a45"; x.fillRect(0, 0, 2048, 1804);
    for (let j = 0; j < 36; j++) for (let i = -1; i < 9; i++) { const a = i * 256 + (j % 3) * 85, v = az(i * 17 + j * 5); x.fillStyle = v > .66 ? "#b98350" : v > .33 ? "#a8713d" : "#9d6836"; x.fillRect(a, j * 50.2, 254, 48.4); x.strokeStyle = "#5c381866"; for (let k = 0; k < 4; k++) { x.lineWidth = 1; x.beginPath(); const y = j * 50.2 + 6 + az(i + j * 9 + k) * 38; x.moveTo(a, y); x.lineTo(a + 254, y + az(k + j) * 4); x.stroke(); } }
    const P = (X: number, Z: number): [number, number] => [(X + 12.5) * e, (Z + 10) * e], camino = (ancho: number, color: string, dash: number[]) => { x.strokeStyle = color; x.lineWidth = ancho * e; x.lineJoin = "round"; x.setLineDash(dash); x.beginPath(); ([[-5.2, 9.4], [-5.2, -2.6], [5.2, -2.6], [5.2, 9.4]] as const).forEach(([a, b], i) => i ? x.lineTo(...P(a, b)) : x.moveTo(...P(a, b))); x.stroke(); x.setLineDash([]); };
    camino(1.3, "#16326f", []); camino(1.06, "#1f4590", []); camino(.16, "#f5b81c", [.42 * e, .3 * e]);
    const tap = t.deLienzo(c), suelo = new T.Mesh(new T.PlaneGeometry(25, 22), new T.MeshStandardMaterial({ map: tap, roughness: .36, envMapIntensity: .5 })); suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, 0, 1); suelo.receiveShadow = true; S.add(suelo); this.pon(S, 26, .7, 23, this.azul, 0, -.37, 1, .08);
    { const p: [number, number, number][] = []; for (let i = 0; i < 64; i++) p.push([-12.6 + i * .4, 0, 12.25]); S.add(t.studs(p, this.azul)); }
    for (const k of ["libro", "personajes", "artes", "tacticas"] as Zona[]) { const q = this.Z[k], tono = "#" + new T.Color(SITIO[k].color).multiplyScalar(.5).getHexString(); this.pon(q, 8.2, .1, 5.4, t.plastico(tono, { roughness: .7 }), 0, .03, -.5, .04); const p: [number, number, number][] = []; for (let i = 0; i < 20; i++) p.push([-3.8 + i * .4, .08, 1.98], [-3.8 + i * .4, .08, -3.0]); q.add(t.studs(p, t.plastico(tono, { roughness: .7 }))); this.luz(q, 0, .1, 0, 9, 6.5, .2); }
    // Techo: vigas y lámparas colgantes.
    for (const z of [-7, -2.4, 2.2, 6.8]) this.pon(z > 2 ? this.delante : this.techo, 25, .42, .42, this.maderaO, 0, 7.75, z);
    const pant = new T.LatheGeometry([[.06, .5], [.16, .46], [.46, .1], [.5, 0], [.47, 0], [.42, .09], [.1, .42]].map(([a, b]) => new T.Vector2(a, b)), 32), foco = new T.SphereGeometry(.15, 16, 12), halo = new T.SpriteMaterial({ map: this.brillo, color: t.color("#ffcf85"), transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false });
    for (const [a, b, h, col] of [[-3, 2.2, 5.5, "#f5b81c"], [3, 2.2, 5.5, "#f5b81c"], [-4.6, -7, 5.6, "#c4281c"], [4.6, -7, 5.6, "#c4281c"], [-8.6, 6.8, 5.4, "#f5b81c"], [8.6, 6.8, 5.4, "#f5b81c"], [-7.4, -2.4, 5.9, "#1f4590"], [7.4, -2.4, 5.9, "#1f4590"]] as const) { const te = b > 2 ? this.delante : this.techo; this.pon(te, .035, 7.6 - h, .035, this.negro, a, (7.6 + h) / 2 + .2, b); te.add(t.malla(pant, t.plastico(col, { side: T.DoubleSide }), a, h, b, false)); const f = new T.Mesh(foco, this.led); f.position.set(a, h + .04, b); const s = new T.Sprite(halo); s.scale.setScalar(2.1); s.position.copy(f.position); te.add(f, s); }
  }
  /** Librero de madera con repisas iluminadas y llenas: sobres de pie, cajas y mazos. */
  estante(g: T3, x: number, z: number, w: number, repisas: number, ry = 0, modo = 0, alto = 1.06, y0 = .1): T3 {
    const e = new this.t.T.Group(), { T } = this.t, H = repisas * alto + .16; e.position.set(x, y0, z); e.rotation.y = ry; g.add(e); g.updateWorldMatrix?.(true, false); this.pon(e, w, H, .1, this.maderaO, 0, H / 2, -.42); for (const l of [-1, 1]) this.pon(e, .14, H + .1, .95, this.madera, l * (w / 2 - .02), H / 2, 0);
    e.updateWorldMatrix(true, false); const q = new T.Matrix4(), sitio = (a: number, b: number, c: number, sx: number, sy: number, sz: number, rx = 0) => new T.Matrix4().multiplyMatrices(e.matrixWorld, q.compose(new T.Vector3(a, b, c), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, 0)), new T.Vector3(sx, sy, sz)));
    for (let r = 0; r <= repisas; r++) { this.pon(e, w - .1, .09, .92, this.madera, 0, r * alto + .05, 0, .02); if (!r) continue; const l = new T.Mesh(new T.BoxGeometry(w - .35, .035, .035), this.led); l.position.set(0, r * alto - .02, .36); e.add(l); this.luz(e, 0, r * alto - .42, -.36, w * 1.1, 1.3, .55, false); }
    for (let r = 0; r < repisas; r++) { let a = -w / 2 + .22; const y = r * alto + .1, n = ++this.pila, tipo = modo ? modo - 1 : n % 3, d = Math.floor(az(n) * 12);
      while (a < w / 2 - .42) { const v = az(a * 31 + n); if (tipo === 0) { const k = (d + Math.floor(a / 1.6 + 9)) % 12; for (let c = 0; c < 2; c++) (this.paq[k] ??= []).push(sitio(a + .22, y + .41, .12 - c * .2, .255, .262, .5, -.1)); a += .47; }
        else if (tipo === 1) { const q = .3 + v * .3, h = .42 + az(a * 7 + n) * .38; this.cajas.push([sitio(a + q / 2, y + h / 2, -.02, q, h, .55), ["#c4281c", "#f5b81c", "#1f4590", "#f6f1e6", "#0f6b5c", "#8f2f86"][Math.floor(v * 6)]!]); a += q + .04; }
        else { for (let c = 0; c < 4; c++) this.dorsos.push(sitio(a + .25, y + .33, .22 - c * .09, .45, .45, .5, -.16)); a += .54; } } }
    return e;
  }
  /** Cuando llegan las portadas y el reverso se llenan de verdad las repisas. */
  async surte(piezas: any, portadas: string[], dorso: string) {
    const { T } = this.t, inst = (g: T3, m: T3, l: T3[]) => { const o = new T.InstancedMesh(g, m, l.length); l.forEach((a, i) => o.setMatrixAt(i, a)); o.castShadow = o.receiveShadow = true; this.S.add(o); return o; };
    const col = new T.Color(), c = inst(this.t.unidad, this.t.plastico("#ffffff", { roughness: .42 }), this.cajas.map(a => a[0])); this.cajas.forEach((a, i) => c.setColorAt(i, col.set(a[1]).convertSRGBToLinear()));
    const fr = await piezas.foto(dorso).catch(() => null); if (fr) inst(piezas.carta, new T.MeshStandardMaterial({ map: fr, roughness: .5, envMapIntensity: .4 }), this.dorsos);
    await Promise.all(this.paq.map(async (l, k) => { const f = l && await piezas.foto(portadas[k % portadas.length]!).catch(() => null); if (f) inst(piezas.hoja(0, 1), new T.MeshStandardMaterial({ map: f, emissive: "#fff", emissiveMap: f, emissiveIntensity: .16, alphaTest: .5, metalness: .2, roughness: .4, envMapIntensity: .5, side: T.DoubleSide }), l); }));
  }
  private letreros() {
    for (const k of Object.keys(SITIO) as Zona[]) { const s = SITIO[k], claro = k === "sobres", pinta = (x: Ctx, w: number, h: number) => { x.fillStyle = claro ? "#1c1a24" : "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = LETRA(h * .78); x.fillText(s.nombre.toUpperCase(), w / 2, h * .55, w * .92); };
      if (s.ry) { const bz = k === "tacticas" ? .2 : s.z > 0 ? -2.3 : 2.7, b = this.letrero(3.4, .85, s.color, pinta); b.position.set(s.x * .93, k === "tacticas" ? 5.9 : s.z > 0 ? 4.6 : 6, s.z + bz); this.banderas.add(b); for (const a of [-1.3, 1.3]) this.pon(this.banderas, .05, 1.5, .05, this.negro, s.x * .93 + a, k === "tacticas" ? 7.05 : s.z > 0 ? 5.75 : 7.15, s.z + bz); }
      if (k !== "mesa") { const l = this.letrero(4.2, .85, s.color, pinta); l.position.set(0, k === "sobres" || k === "tacticas" ? 6.1 : 5.45, k === "sobres" ? -3.7 : -3.05); this.Z[k].add(l); this.carteles[k] = l; for (const a of [-1.7, 1.7]) this.pon(this.Z[k], .05, 1.5, .05, this.negro, l.position.x + a, l.position.y + 1.15, l.position.z); this.luz(this.Z[k], 0, 5.3, l.position.z - .12, 6.5, 2.6, .5, false); }
      // Rótulo para la vista de distribución.
      const r = this.letrero(6, 1.75, claro ? "#c98f0c" : "#" + new this.t.T.Color(s.color).multiplyScalar(.7).getHexString(), (x, w, h) => { x.fillStyle = claro ? "#1c1a24" : "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = LETRA(h * .58); x.fillText(s.nombre, w / 2, h * .34, w * .94); x.font = `600 ${h * .25}px "Barlow"`; x.fillText(s.frase, w / 2, h * .76, w * .94); }, true, 130, true); r.position.set(k === "mesa" ? 0 : s.x * .98, k === "mesa" ? 1.2 : 6.9, s.z + (k === "mesa" ? 4.4 : k === "sobres" ? -1.6 : 0)); r.rotation.x = -.85; this.nombres.add(r); }
  }
  private libro() {
    const g = this.Z.libro, { t } = this, { T } = t; this.estante(g, -2.6, -2.65, 2.5, 4, 0, 3); this.estante(g, 0, -2.65, 2.5, 4, 0, 2); this.estante(g, 2.6, -2.65, 2.5, 4, 0, 1);
    this.disco(g, 1.25, .22, this.maderaO, 0, .08, .1); this.disco(g, .3, 1.05, this.madera, 0, .28, .1); const a = new T.Group(); a.position.set(0, 1.5, .15); a.rotation.x = .62; g.add(a); this.pon(a, 2.9, .12, 1.95, this.madera); this.pon(a, 2.9, .2, .1, this.oro, 0, .1, .98);
    this.pon(a, 2.62, .1, 1.72, t.plastico("#7a2b1d", { roughness: .6 }), 0, .1, 0); this.tapa = new T.Group(); this.tapa.position.y = .16; a.add(this.tapa); this.luz(g, 0, .33, .2, 4.5, 4.5, .5);
    // Sillón de ladrillo para el rincón.
    const r = t.plastico("#c4281c"), s = new T.Group(); s.position.set(-2.9, .08, .7); s.rotation.y = .7; g.add(s); this.pon(s, 1.4, .5, 1.2, r, 0, .3, 0); this.pon(s, 1.4, 1.1, .35, r, 0, 1, -.5); for (const l of [-1, 1]) this.pon(s, .3, .45, 1.2, r, l * .7, .75, 0); s.add(t.studs([[-.3, .55, 0], [.05, .55, 0], [.4, .55, 0], [-.3, .55, .35], [.05, .55, .35], [.4, .55, .35]], r));
  }
  private personajes() {
    const g = this.Z.personajes, { T } = this.t; this.estante(g, -3, -2.65, 2.2, 4, 0, 1); this.estante(g, 3, -2.65, 2.2, 4, 0, 2);
    // Nicho iluminado detrás del pedestal.
    this.pon(g, 3.7, 4.5, .12, this.t.plastico("#10234f", { roughness: .5 }), 0, 2.3, -3); for (const l of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(.06, 4.2, .06), this.led); b.position.set(l * 1.75, 2.3, -2.85); g.add(b); } this.luz(g, 0, 2.6, -2.9, 5.4, 5.6, .8, false, "#7fb2ff");
    this.disco(g, 1.35, .5, this.negro, 0, .08, -.4); this.disco(g, 1.2, .77, this.t.plastico("#c4281c"), 0, .56, -.4); this.disco(g, 1.02, .3, this.crema, 0, 1.31, -.4); g.add(this.t.studs(this.t.aro(1.1, 1.32, 22, 0, -.4), this.t.plastico("#c4281c"))); const a = new T.Mesh(new T.TorusGeometry(1.28, .03, 8, 64), this.led); a.rotation.x = Math.PI / 2; a.position.set(0, .58, -.4); g.add(a); this.luz(g, 0, 1.63, -.4, 2.6, 2.6, .6);
    // Cinta transportadora.
    this.pon(g, 8.2, .3, 1, this.azul, 0, .23, 1.55); this.pon(g, 8, .08, .8, this.negro, 0, .4, 1.55); const rod = new T.CylinderGeometry(.13, .13, .84, 18); rod.rotateX(Math.PI / 2); this.gira = new T.Group(); g.add(this.gira); for (let i = 0; i < 21; i++) this.gira.add(this.t.malla(rod, this.t.plastico(i % 2 ? "#3a3d4a" : "#2a2c38", { metalness: .5, roughness: .35 }), -3.9 + i * .39, .36, 1.55)); this.pon(g, 8.2, .1, .1, this.oro, 0, .38, 2.05);
  }
  /** Franja curva del mostrador: a = medio ancho en radianes sobre un círculo de radio 11. */
  private arco(r0: number, r1: number, a: number, h: number, m: T3, y: number): T3 { const { T } = this.t, q = new T.Shape(); q.absarc(0, 0, r1, Math.PI / 2 - a, Math.PI / 2 + a, false); q.absarc(0, 0, r0, Math.PI / 2 + a, Math.PI / 2 - a, true); const g = new T.ExtrudeGeometry(q, { depth: h, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 48 }); g.rotateX(Math.PI / 2); return this.t.malla(g, m, 0, y + h, -10); }
  private mostrador() {
    const g = this.Z.sobres, { t } = this, { T } = t; for (const x of [-4.9, -2.45, 0, 2.45, 4.9]) this.estante(g, x, -3.75, 2.4, 4, 0, x ? 1 : 2, 1.08);
    const filas = 3, n = 15, o = new T.InstancedMesh(t.unidad, t.plastico("#ffffff", { roughness: .4 }), filas * n), M = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color(); let k = 0; const A = .44;
    for (let f = 0; f < filas; f++) for (let i = 0; i < n; i++) { const a = -A + (i + .5) / n * 2 * A; q.setFromAxisAngle(new T.Vector3(0, 1, 0), a); M.compose(new T.Vector3(Math.sin(a) * 10.6, .2 + f * .36, -10 + Math.cos(a) * 10.6), q, new T.Vector3(10.6 * 2 * A / n - .015, .35, .7)); o.setMatrixAt(k, M); o.setColorAt(k++, c.set(f === 1 ? "#f5b81c" : "#1f4590").convertSRGBToLinear()); } o.castShadow = o.receiveShadow = true; g.add(o);
    g.add(this.arco(10.05, 11.15, A + .012, .1, this.madera, 1.14)); g.add(this.arco(10.96, 11.01, A, .035, this.led, 1.07)); this.pon(g, 3, .72, 2, this.maderaO, -2.7, .17, -1.2); for (const l of [-1, 1]) this.luz(g, l * 2.4, .06, 2.1, 5, 3, .42);
    // Caja registradora, campana y monedas.
    const r = new T.Group(); r.position.set(-4.05, 1.27, .0); r.rotation.y = .28; g.add(r); this.pon(r, .95, .5, .7, t.plastico("#c4281c"), 0, .25, 0); const t2 = this.pon(r, .9, .5, .12, t.plastico("#c4281c"), 0, .72, -.12); t2.rotation.x = -.35; const v = new T.Mesh(new T.PlaneGeometry(.72, .28), new T.MeshBasicMaterial({ map: t.placa(.72, .28, (x, w, h) => { x.fillStyle = "#0c1b12"; x.fillRect(0, 0, w, h); x.fillStyle = "#7dffa0"; x.font = LETRA(h * .8); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("ALV", w / 2, h * .54); }), toneMapped: false })); v.position.set(0, .76, -.045); v.rotation.x = -.35; r.add(v); r.add(t.studs([[-.3, .5, .2], [-.1, .5, .2], [.1, .5, .2], [.3, .5, .2]], this.crema));
    this.disco(g, .17, .05, this.negro, -1.55, 1.27, .72); const cam = new T.Mesh(new T.SphereGeometry(.15, 24, 12, 0, 7, 0, Math.PI / 2), this.oro); cam.position.set(-1.55, 1.33, .72); cam.castShadow = true; g.add(cam); this.disco(g, .03, .05, this.oro, -1.55, 1.46, .72);
    // Peanas de los sobres.
    for (let i = 0; i < 3; i++) { const x = -.45 + i * 1.78, z = Math.sqrt(10.6 ** 2 - x * x) - 10, d = ["#3fb6ff", "#b06bff", "#ffb21f"][i]!; this.disco(g, .6, .12, this.negro, x, 1.25, z); this.disco(g, .52, .1, t.plastico(d), x, 1.36, z); this.luz(g, x, 1.28, z, 2.1, 1.6, .7, true, d); }
  }
  private artes() {
    const g = this.Z.artes, { t } = this, { T } = t; this.pon(g, 8.6, 4.5, .12, t.plastico("#0d4f45", { roughness: .75 }), 0, 2.55, -3.02); this.pon(g, 8.7, .12, .2, this.oro, 0, 4.82, -2.95);
    for (const l of [-1, 1]) { const e = new T.Group(); e.position.set(l * 3.55, .08, -1.1); e.rotation.y = -l * .5; g.add(e); this.pon(e, 1.5, .75, .9, this.madera, 0, .38, 0); for (let i = 0; i < 9; i++) { const c = this.pon(e, 1.24, .62, .035, t.plastico(["#c4281c", "#f5b81c", "#1f4590", "#f6f1e6"][i % 4]!), 0, .93, -.32 + i * .078, .01); c.rotation.x = -.14; } }
    // Caballete.
    const c = new T.Group(); c.position.set(0, .08, -.2); g.add(c); this.disco(c, 1.25, .16, this.maderaO); for (const l of [-1, 1]) { const p = this.pon(c, .1, 4, .1, this.madera, l * .62, 2, -.18); p.rotation.z = l * .15; } const p = this.pon(c, .1, 3.7, .1, this.madera, 0, 1.8, -.75); p.rotation.x = .2; this.pon(c, 1.9, .12, .42, this.madera, 0, .78, .05); this.luz(g, 0, .28, 0, 4.4, 4, .55);
  }
  private tacticas() {
    const g = this.Z.tacticas, { t } = this; for (const x of [-3, 0, 3]) this.estante(g, x, -2.65, 2.9, 4, 0, x ? 3 : 2);
    this.luz(g, 0, .1, .3, 7, 5, .4, true, "#d79bff"); g.userData.base = new t.T.Group(); g.add(g.userData.base); const b = g.userData.base; this.disco(b, 1.85, .28, this.negro, 0, .08, 0); this.disco(b, 1.7, .22, t.plastico("#8f2f86"), 0, .34, 0); b.add(t.studs(t.aro(1.72, .36, 30), t.plastico("#8f2f86")));
  }
  private mesa() {
    const g = this.Z.mesa, { t } = this, { T } = t; this.disco(g, 1.05, .2, this.negro); this.disco(g, .55, .95, this.azul, 0, .15, 0); this.disco(g, 2.15, .2, t.plastico("#f5b81c"), 0, .98, 0); this.disco(g, 2.02, .14, this.maderaO, 0, 1.08, 0); this.disco(g, 1.86, .1, t.plastico("#16326f", { roughness: .7 }), 0, 1.14, 0); g.add(t.studs(t.aro(2.09, 1.18, 46), t.plastico("#f5b81c"))); const a = new T.Mesh(new T.TorusGeometry(2.1, .025, 8, 72), this.led); a.rotation.x = Math.PI / 2; a.position.y = .96; g.add(a); this.luz(g, 0, .03, 0, 8, 8, .5); this.luz(g, 0, 1.25, 0, 3.9, 3.9, .22);
  }
}
