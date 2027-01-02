// Lo que brilla en la Tienda: chispas, ondas sobre la mesa, el haz de luz, los rayos detrás de una carta y los studs dorados que rebotan.
import type { T3 } from "../mesa/escena";
import type { Taller } from "./local";

export interface Rafaga { n?: number; fuerza?: number; sube?: number; cae?: number; dura?: number; radio?: number; modo?: "estalla" | "llueve" | "vortice" | "polvo" }
interface Onda { m: T3; v: number; dura: number; r: number }

export class Efectos {
  readonly haz: T3; readonly rayos: T3; readonly flash: T3; /** Cuánta luz dan ahora (0 a 1) y a cuánto van. */ hazMeta = 0; rayosMeta = 0; destello = 0; private gasta = 1;
  private puntos: T3; private vel: Float32Array; private base: Float32Array; private vida: Float32Array; private dura: Float32Array; private cae: Float32Array; private modo: Uint8Array; private n: number; private sig = 0; private vivas = 0; private centro = { x: 0, z: 0 };
  private ondas: Onda[] = []; private studs: T3; private st: { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; va: number; vida: number }[] = []; private t = 0; private M: T3; private Q: T3; private E: T3; private V: T3; private U: T3;
  constructor(private f: Taller, private S: T3, chico: boolean, private mesa: { z: number; y: number; radio: number }) {
    const { T } = f, suma = (map: T3, mas: object = {}) => new T.MeshBasicMaterial({ map, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide, ...mas });
    const punto = f.redondo([[0, 1], [.25, .6], [.6, .12], [1, 0]]), n = this.n = chico ? 260 : 520;
    this.vel = new Float32Array(n * 3); this.base = new Float32Array(n * 3); this.vida = new Float32Array(n); this.dura = new Float32Array(n).fill(1); this.cae = new Float32Array(n); this.modo = new Uint8Array(n);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3), 3));
    this.puntos = new T.Points(g, new T.PointsMaterial({ map: punto, size: .17, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); this.puntos.frustumCulled = false; this.puntos.visible = false; this.puntos.renderOrder = 6; S.add(this.puntos);
    const [c, x] = f.lienzo(512, 512); x.translate(256, 256); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 + Math.sin(i * 7.3) * .13, w = .03 + Math.abs(Math.sin(i * 3.1)) * .075, l = 165 + Math.abs(Math.sin(i * 5.7)) * 90, d = x.createRadialGradient(0, 0, 10, 0, 0, l); d.addColorStop(0, "rgba(255,255,255,.62)"); d.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = d; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, l, a - w, a + w); x.fill(); }
    this.rayos = new T.Mesh(new T.PlaneGeometry(1, 1), suma(f.deLienzo(c))); this.flash = new T.Mesh(new T.PlaneGeometry(1, 1), suma(f.redondo([[0, 1], [.2, .6], [.55, .14], [1, 0]]), { depthTest: false }));
    // El haz siempre mira a la cámara: así sus orillas se desvanecen, sin corte.
    const [h, y] = f.lienzo(256, 256); for (let i = 0; i < 256; i++) { const k = i / 255, w = 120 - k * 62, fuerza = Math.sin(Math.min(1, k * 1.25) * Math.PI / 2) ** 1.6 * Math.min(1, (1 - k) * 9), g2 = y.createLinearGradient(128 - w, 0, 128 + w, 0); for (const [d, q] of [[0, 0], [.22, .16], [.5, .8], [.78, .16], [1, 0]]) g2.addColorStop(d!, `rgba(255,255,255,${q! * fuerza})`); y.fillStyle = g2; y.fillRect(128 - w, i, w * 2, 1); }
    const plano = new T.PlaneGeometry(3.6, 5); plano.translate(0, 2.4, 0); this.haz = new T.Mesh(plano, suma(f.deLienzo(h)));
    for (const m of [this.rayos, this.flash, this.haz]) { m.visible = false; m.renderOrder = m === this.flash ? 8 : 2; S.add(m); }
    const [o, z] = f.lienzo(256, 256), r = z.createRadialGradient(128, 128, 70, 128, 128, 126); r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(.72, "rgba(255,255,255,.95)"); r.addColorStop(.82, "rgba(255,255,255,.3)"); r.addColorStop(1, "rgba(255,255,255,0)"); z.fillStyle = r; z.fillRect(0, 0, 256, 256); const aro = f.deLienzo(o);
    for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.PlaneGeometry(2, 2), suma(aro)); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 3; S.add(m); this.ondas.push({ m, v: 1, dura: 1, r: 1 }); }
    const q = new T.LatheGeometry([new T.Vector2(.001, 0), new T.Vector2(.13, 0), new T.Vector2(.13, .07), new T.Vector2(.085, .07), new T.Vector2(.085, .13), new T.Vector2(.001, .13)], 20); q.computeVertexNormals();
    this.studs = new T.InstancedMesh(q, f.plastico("#f0b21e", { metalness: .85, roughness: .2, envMapIntensity: 1.6, side: T.DoubleSide }), chico ? 40 : 70); this.studs.castShadow = true; this.studs.frustumCulled = false; this.studs.visible = false; S.add(this.studs);
    this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.E = new T.Euler(); this.V = new T.Vector3(); this.U = new T.Vector3(1, 1, 1);
  }
  rafaga(x: number, y: number, z: number, color: string, o: Rafaga = {}) {
    const { n = 60, fuerza = 2.4, sube = 1, cae = 3.2, dura = 1.1, radio = .2, modo = "estalla" } = o, p = this.puntos.geometry.attributes.position, c = this.f.color(color), blanco = .35; this.centro = { x, z };
    for (let i = 0; i < n; i++) {
      const k = this.sig = (this.sig + 1) % this.n, a = Math.random() * 6.283, e = Math.random(), f = fuerza * (.35 + e * .8), b = k * 3, m = Math.random() < .3 ? blanco : 0;
      if (modo === "llueve") { const r = Math.sqrt(e) * radio; p.setXYZ(k, x + Math.cos(a) * r, y + Math.random() * 2.4, z + Math.sin(a) * r); this.vel.set([0, -fuerza * (.5 + Math.random() * .6), 0], b); }
      else if (modo === "vortice") { const r = radio * (.6 + e * .6); p.setXYZ(k, x + Math.cos(a) * r, y + Math.random() * sube, z + Math.sin(a) * r); this.vel.set([fuerza * (.7 + e * .6), .35 + Math.random() * .9, 0], b); }
      else if (modo === "polvo") { p.setXYZ(k, x + Math.cos(a) * radio, y, z + Math.sin(a) * radio); this.vel.set([Math.cos(a) * f, sube * Math.random(), Math.sin(a) * f], b); }
      else { const el = (Math.random() - .35) * Math.PI; p.setXYZ(k, x + Math.cos(a) * radio * .5, y + (Math.random() - .5) * radio, z + Math.sin(a) * radio * .3); this.vel.set([Math.cos(a) * Math.cos(el) * f, Math.sin(el) * f + sube, Math.sin(a) * Math.cos(el) * f], b); }
      this.base.set([c.r + m, c.g + m, c.b + m], b); this.vida[k] = this.dura[k] = dura * (.55 + Math.random() * .6); this.cae[k] = modo === "estalla" ? cae : modo === "polvo" ? .4 : 0; this.modo[k] = modo === "vortice" ? 1 : 0;
    }
    this.vivas = Math.max(this.vivas, dura * 1.2);
  }
  onda(x: number, y: number, z: number, color: string, r = 2.6, dura = .8, espera = 0) { const o = this.ondas.reduce((a, b) => b.v / b.dura > a.v / a.dura ? b : a); o.v = -espera; o.dura = dura; o.r = r; o.m.position.set(x, y, z); o.m.material.color.copy(this.f.color(color)); }
  brilla(x: number, y: number, z: number, color: string, fuerza = 1, dura = .7) { this.flash.position.set(x, y, z); this.flash.material.color.copy(this.f.color(color)); this.destello = fuerza; this.gasta = fuerza / dura; }
  /** Haz que sube desde un punto. */
  prende(q: "haz" | "rayos", x: number, y: number, z: number, color: string, cuanto: number) { const m = this[q]; m.position.set(x, y, z); m.material.color.copy(this.f.color(color)); if (q === "haz") this.hazMeta = cuanto; else this.rayosMeta = cuanto; }
  dorados(x: number, y: number, z: number, n = 70) { const m = Math.min(n, this.studs.count); this.st = Array.from({ length: m }, () => { const a = Math.random() * 6.283, v = .8 + Math.random() * 2.1; return { x: x + Math.cos(a) * .4, y: y + Math.random() * .8, z: z + Math.sin(a) * .25, vx: Math.cos(a) * v, vy: 2.2 + Math.random() * 3.2, vz: Math.sin(a) * v * .8, a: a * 3, va: (Math.random() - .5) * 16, vida: 4.5 + Math.random() }; }); this.studs.visible = true; }
  apaga() { this.hazMeta = this.rayosMeta = 0; }
  limpia() { this.apaga(); this.vida.fill(0); this.st = []; this.studs.visible = false; this.destello = 0; for (const o of this.ondas) o.v = o.dura; }
  /** Avanza y se voltea hacia la cámara. Devuelve si algo sigue vivo. */
  anda(t: number, C: T3): boolean {
    this.t += t; let vivo = false; const P = this.puntos.geometry.attributes, p = P.position.array as Float32Array, c = P.color.array as Float32Array;
    if (this.vivas > 0) { this.vivas -= t; vivo = true; for (let k = 0; k < this.n; k++) { const b = k * 3, v = this.vida[k]!; if (v <= 0) { c[b] = c[b + 1] = c[b + 2] = 0; continue; } this.vida[k] = v - t; const q = Math.max(0, v / this.dura[k]!), l = Math.min(1, q * 1.7) * Math.min(1, (1 - q) * 9 + .2);
      if (this.modo[k]) { const dx = p[b]! - this.centro.x, dz = p[b + 2]! - this.centro.z, r = Math.max(.12, Math.hypot(dx, dz) - t * .75), a = Math.atan2(dz, dx) + this.vel[b]! * t / (r + .35); p[b] = this.centro.x + Math.cos(a) * r; p[b + 2] = this.centro.z + Math.sin(a) * r; p[b + 1]! += this.vel[b + 1]! * t; }
      else { this.vel[b + 1]! -= this.cae[k]! * t; const fr = 1 - t * .9; this.vel[b]! *= fr; this.vel[b + 2]! *= fr; p[b]! += this.vel[b]! * t; p[b + 1]! += this.vel[b + 1]! * t; p[b + 2]! += this.vel[b + 2]! * t; }
      for (let j = 0; j < 3; j++) c[b + j] = this.base[b + j]! * l; } P.position.needsUpdate = P.color.needsUpdate = true; } this.puntos.visible = this.vivas > 0;
    for (const o of this.ondas) { if (o.v >= o.dura) { o.m.visible = false; continue; } vivo = true; o.v += t; const q = Math.max(0, o.v / o.dura), e = 1 - (1 - q) ** 3; o.m.visible = o.v > 0; o.m.scale.setScalar(.2 + e * o.r); o.m.material.opacity = (1 - q) ** 1.6 * .9; }
    for (const [m, meta, k] of [[this.haz, this.hazMeta, 1], [this.rayos, this.rayosMeta, 1]] as const) { const a = m.material, d = meta - a.opacity; if (Math.abs(d) > .003) { a.opacity += d * Math.min(1, t * 5) * k; vivo = true; } m.visible = a.opacity > .01; if (m.visible) vivo = true; }
    this.haz.rotation.y = Math.atan2(C.position.x - this.haz.position.x, C.position.z - this.haz.position.z); this.rayos.quaternion.copy(C.quaternion); this.rayos.rotateZ(this.t * .32); this.rayos.scale.setScalar(8.5 + Math.sin(this.t * 1.7) * .5);
    if (this.destello > 0) { vivo = true; this.destello = Math.max(0, this.destello - this.gasta * t); } this.flash.visible = this.destello > .01; this.flash.material.opacity = Math.min(1, this.destello); this.flash.quaternion.copy(C.quaternion); this.flash.scale.setScalar(4.5 + this.destello * 5);
    if (this.st.length) { vivo = true; let quedan = 0; this.st.forEach((s, i) => { s.vida -= t; s.vy -= 9.5 * t; s.x += s.vx * t; s.y += s.vy * t; s.z += s.vz * t; s.a += s.va * t; const mesa = Math.hypot(s.x, s.z - this.mesa.z) < this.mesa.radio, piso = mesa && s.y > this.mesa.y - .3 ? this.mesa.y + .05 : .05; if (s.y < piso) { s.y = piso; if (Math.abs(s.vy) > .8) { s.vy = -s.vy * .46; s.va *= .6; } else { s.vy = 0; s.va = 0; s.a = Math.round(s.a / Math.PI) * Math.PI; } s.vx *= .62; s.vz *= .62; }
      const e = Math.min(1, Math.max(0, s.vida * 2)); if (e > 0) quedan++; this.Q.setFromEuler(this.E.set(s.a, s.a * .4, 0)); this.M.compose(this.V.set(s.x, s.y, s.z), this.Q, this.U.set(e, e, e)); this.studs.setMatrixAt(i, this.M); }); this.studs.instanceMatrix.needsUpdate = true; if (!quedan) { this.st = []; this.studs.visible = false; } }
    void this.S; return vivo;
  }
}
