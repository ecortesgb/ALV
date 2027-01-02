// La sala de trofeos en 3D: un solo pasillo de gala con cinco nichos (podio, récords, torneos, equipos y fama) y una
// cámara que viaja entre ellos. Todo es geometría propia de piezas. Solo dibuja mientras algo se mueve, y `soltar`
// libera la escena completa al salir. No sabe de React ni del servidor: recibe lo que debe enseñar con `pon…`.
import type { T3 } from "../mesa/escena";
import { LETRA, Taller } from "../tienda3d/local";
import { TROFEOS } from "./trofeos3d";

export type Parada = "podio" | "records" | "torneos" | "equipos" | "fama";
export const ORDEN: readonly Parada[] = ["podio", "records", "torneos", "equipos", "fama"];
export interface Hueco { x: number; y: number; w: number; h: number }
export interface RecordEnSala { clave: string; titulo: string; linea: string | null; mio: boolean }
export interface CopaEnSala { id: string; nombre: string; quien: string | null; mia: boolean }
export interface PlacaEnSala { lugar: number; nombre: string; linea: string; color: string | null; emoji: string | null; mia: boolean }
export interface FamaEnSala { podio: { lugar: number; nombre: string; linea: string }[]; grupos: { titulo: string; nombre: string }[] }
export interface DatosSala {
  records?: RecordEnSala[]; torneo?: { copa: CopaEnSala | null; vitrina: CopaEnSala[] }; equipos?: PlacaEnSala[]; fama?: FamaEnSala;
  /** Fotos por sitio: «t0» y «t1» junto a la copa y «f0» a «f2» en los marcos. */ fotos?: Record<string, string | null>;
}
export interface OpcionesSala { calidad: "alta" | "media" | "baja"; quieto: boolean }

interface Toma { x: number; y: number; z: number; w: number; h: number; e: number; a: number }
interface Ranura { placa: T3; halo: T3; trofeo?: T3; pie?: T3 }
interface Linea { t: string; px: number; c?: string; peso?: number }

const SEP = 15, FOV = 30, ORO = "#ffb51f", TINTA = "#0d0e1a";
const TELA: Record<Parada, string> = { podio: "#b3122e", records: "#4b2a9c", torneos: "#0f5fb8", equipos: "#0c7a5a", fama: "#8a1550" };
const TOMAS: Record<Parada, Omit<Toma, "x">> = {
  podio: { y: 2.7, z: 0, w: 7.6, h: 5.4, e: .07, a: 0 }, records: { y: 2.72, z: 0, w: 8.3, h: 5.5, e: .1, a: 0 }, torneos: { y: 2.75, z: 0, w: 7.6, h: 5.3, e: .08, a: 0 },
  equipos: { y: 2.95, z: -2, w: 7.3, h: 4.9, e: .03, a: 0 }, fama: { y: 2.85, z: -1.6, w: 7.7, h: 5.2, e: .04, a: 0 },
};
const ELEGIDO = "#ffcf12";

export class Sala {
  private esc: T3; private cam: T3; private ren: T3; private t: Taller; private foco: T3; private sol: T3; private entorno: T3; private rayo: T3;
  private parada: Parada = "podio"; private elegido: string | null = null; private hueco: Hueco = { x: 0, y: 0, w: 1, h: 1 }; private W = 1; private H = 1;
  private es: number[] | null = null; private va: number[] = []; private marco = 0; private antes = 0; private ultimo = 0; private muerta = false; private sombras = 3;
  private recs = new Map<string, Ranura>(); private copa!: Ranura; private vitrina: Ranura[] = []; private muro: Ranura[] = []; private cuadros: Ranura[] = []; private bajos: T3[] = [];
  private fotos = new Map<string, { m: T3; url: string | null; alto: number; ancho?: number }>(); private nichos: T3[] = []; private idsCopa: (string | null)[] = [];

  constructor(private T: T3, private lienzo: HTMLCanvasElement, private o: OpcionesSala, private alPerder: () => void) {
    const r = this.ren = new T.WebGLRenderer({ canvas: lienzo, antialias: o.calidad !== "baja", powerPreference: "high-performance" });
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
    r.shadowMap.enabled = o.calidad !== "baja"; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    lienzo.addEventListener("webglcontextlost", this.perdida);
    const t = this.t = new Taller(T, r), s = this.esc = new T.Scene(); s.background = t.color("#0b0d1c"); s.fog = new T.Fog(t.color("#0b0d1c"), 24, 62);
    this.entorno = s.environment = t.reflejos(); this.cam = new T.PerspectiveCamera(FOV, 1, .5, 90); this.rayo = new T.Raycaster();
    s.add(new T.HemisphereLight(t.color("#aebcff"), t.color("#3a2a1c"), .5));
    const sol = this.sol = new T.DirectionalLight(t.color("#fff1d6"), 1.15); sol.castShadow = true; sol.shadow.mapSize.set(o.calidad === "alta" ? 2048 : 1024, o.calidad === "alta" ? 2048 : 1024);
    Object.assign(sol.shadow.camera, { left: -7.5, right: 7.5, top: 8, bottom: -4, near: 1, far: 30 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; s.add(sol, sol.target);
    this.foco = new T.PointLight(t.color("#ffd9a0"), .85, 16, 1.6); s.add(this.foco);
    this.pasillo(); ORDEN.forEach((p, i) => { const g = new T.Group(); g.position.x = i * SEP; this.nicho(g, p); s.add(g); this.nichos.push(g); });
    this.podio(this.nichos[0]); this.records(this.nichos[1]); this.torneos(this.nichos[2]); this.equipos(this.nichos[3]); this.fama(this.nichos[4]);
  }

  // ===== Lo que pide la pantalla =====
  irA(p: Parada, elegido: string | null = null) { if (p !== this.parada) this.sombras = 2; this.parada = p; this.elegido = elegido; this.apunta(); this.despierta(); }
  mide(W: number, H: number, hueco: Hueco) {
    const dpr = Math.min(devicePixelRatio || 1, this.o.calidad === "alta" ? 2 : this.o.calidad === "media" ? 1.5 : 1);
    if (W !== this.W || H !== this.H) { this.W = W; this.H = H; this.ren.setPixelRatio(dpr); this.ren.setSize(W, H, false); }
    this.hueco = hueco; this.apunta(); this.despierta();
  }
  /** Qué hay bajo el dedo: «r:clave» de un récord o «c:id» de una copa. */
  toca(x: number, y: number): string | null {
    this.rayo.setFromCamera(new this.T.Vector2(x / this.W * 2 - 1, 1 - y / this.H * 2), this.cam);
    for (const c of this.rayo.intersectObject(this.nichos[ORDEN.indexOf(this.parada)], true)) for (let n = c.object; n; n = n.parent) {
      if (n.userData.record) return `r:${n.userData.record}`;
      if (n.userData.vitrina != null) { const id = this.idsCopa[n.userData.vitrina]; return id ? `c:${id}` : null; }
    }
    return null;
  }
  pon(d: DatosSala) {
    for (const r of d.records ?? []) {
      const s = this.recs.get(r.clave); if (!s) continue;
      s.trofeo.visible = !!r.linea; s.halo.visible = r.mio; s.pie.material = this.t.plastico(r.mio ? ELEGIDO : r.linea ? "#eef1fb" : "#565d86");
      this.rotula(s.placa, r.linea ? (r.mio ? ELEGIDO : TINTA) : "#2a2f52", [{ t: r.titulo, px: 46, c: r.mio ? TINTA : ORO }, { t: r.linea ?? "Libre", px: 40, c: r.mio ? TINTA : "#fff" }]);
    }
    if (d.torneo) {
      const c = d.torneo.copa; this.copa.trofeo.visible = !!c; this.copa.halo.visible = !!c;
      this.rotula(this.copa.placa, TINTA, c ? [{ t: c.nombre, px: 58, c: ORO }, ...(c.quien ? [{ t: c.quien, px: 40 }] : [])] : [{ t: "Sin torneo abierto", px: 46 }]);
      this.vitrina.forEach((s, i) => {
        const v = d.torneo!.vitrina[i]; this.idsCopa[i] = v?.id ?? null; s.trofeo.visible = !!v; s.halo.visible = !!v?.mia;
        this.rotula(s.placa, v?.mia ? ELEGIDO : TINTA, v ? [{ t: v.nombre, px: 40, c: v.mia ? TINTA : ORO }, { t: v.quien ?? "", px: 38, c: v.mia ? TINTA : "#fff" }] : [{ t: "Libre", px: 42, c: "#8f95b5" }]);
      });
    }
    if (d.equipos) this.muro.forEach((s, i) => {
      const g = d.equipos![i]; s.halo.visible = !!g?.mia; s.pie.material = this.t.plastico(g?.mia ? ELEGIDO : ["#ffb51f", "#c9d3e6", "#d9813f"][i] ?? "#3b4470", i < 3 || g?.mia ? { metalness: .55, roughness: .3 } : {});
      this.rotula(s.placa, TINTA, g ? [{ t: `${g.lugar}  ${g.emoji ? `${g.emoji} ` : ""}${g.nombre}`, px: 66, c: g.color ?? "#fff" }, { t: g.linea, px: 46, c: "#cfd4ea" }] : [{ t: "Placa libre", px: 50, c: "#8f95b5" }]);
    });
    if (d.fama) {
      this.cuadros.forEach((s, i) => { const f = d.fama!.podio.find(p => p.lugar === i + 1) ?? d.fama!.podio[i]; s.halo.visible = i === 0 && !!f; this.rotula(s.placa, TINTA, f ? [{ t: f.nombre, px: 56, c: ["#ffcf12", "#c9d3e6", "#f0a268"][i] }, { t: f.linea, px: 42 }] : [{ t: "Por coronar", px: 48, c: "#8f95b5" }]); });
      this.bajos.forEach((m, i) => { const g = d.fama!.grupos[i]; this.rotula(m, TINTA, g ? [{ t: g.titulo, px: 40, c: ORO }, { t: g.nombre, px: 46 }] : [{ t: i ? "Mejor equipo" : "Mejor pareja", px: 40, c: "#8f95b5" }, { t: "Por coronar", px: 40, c: "#8f95b5" }]); });
    }
    for (const [k, f] of this.fotos) { const url = d.fotos?.[k] ?? null; if (url !== f.url) { f.url = url; this.retrata(k, url); } }
    this.sombras = 2; this.despierta();
  }
  /** Para revisar desde las pruebas del panel. */
  get estado() { return { parada: this.parada, elegido: this.elegido, llamadas: this.ren.info.render.calls, geometrias: this.ren.info.memory.geometries, texturas: this.ren.info.memory.textures, camara: this.es?.map(n => +n.toFixed(2)), meta: this.va.map(n => +n.toFixed(2)) }; }
  soltar() {
    this.muerta = true; cancelAnimationFrame(this.marco); this.lienzo.removeEventListener("webglcontextlost", this.perdida);
    const vistos = new Set<T3>(); this.esc.traverse((o: T3) => { if (o.geometry) vistos.add(o.geometry); for (const m of [o.material].flat()) if (m) { vistos.add(m); if (m.map) vistos.add(m.map); } o.shadow?.map?.dispose(); if (o.isInstancedMesh) o.dispose(); });
    vistos.add(this.t.stud); vistos.add(this.t.unidad); vistos.add(this.entorno); vistos.forEach(v => v.dispose()); this.esc.environment = null; this.ren.dispose(); this.ren.forceContextLoss(); this.lienzo.remove();
  }

  // ===== Cámara y cuadro =====
  private perdida = (e: Event) => { e.preventDefault(); if (!this.muerta) this.alPerder(); };
  private toma(): Toma {
    const i = ORDEN.indexOf(this.parada), r = this.parada === "records" && this.elegido ? this.recs.get(this.elegido) : null;
    if (r) { const p = r.pie.parent.position, alto = r.pie.userData.alto as number; return { x: i * SEP + p.x, y: alto + .35, z: p.z + .2, w: 2.5, h: 3.1, e: .12, a: p.x > 0 ? -.2 : .2 }; }
    return { ...TOMAS[this.parada], x: i * SEP };
  }
  private apunta() {
    const k = this.toma(), h = this.hueco, tan = Math.tan(FOV * Math.PI / 360), d = Math.max(k.w * this.H / (2 * tan * Math.max(h.w, 1)), k.h * this.H / (2 * tan * Math.max(h.h, 1))) + .8;
    this.va = [k.x, k.y, k.z, d, k.e, k.a, this.W / 2 - h.x - h.w / 2, this.H / 2 - h.y - h.h / 2];
    if (!this.es || this.o.quieto) { this.es = [...this.va]; this.sombras = 2; }
  }
  private despierta() { if (!this.marco && !this.muerta) { this.antes = 0; this.marco = requestAnimationFrame(this.cuadro); } }
  private cuadro = (ms: number) => {
    this.marco = 0; if (this.muerta || !this.es) return;
    const dt = Math.min(.3, this.antes ? (ms - this.antes) / 1000 : .016), e = this.es, v = this.va, k = 1 - Math.exp(-dt * 4.6); this.antes = ms; let falta = 0;
    for (let i = 0; i < e.length; i++) { const d = v[i]! - e[i]!; falta = Math.max(falta, Math.abs(d) * (i > 5 ? .02 : 1)); e[i]! += d * k; }
    const viaja = falta > .004; if (!viaja) for (let i = 0; i < e.length; i++) e[i] = v[i]!;
    const gira = !this.o.quieto && this.o.calidad !== "baja" ? [this.copa.trofeo, ...[...this.recs.values()].filter(r => r.halo.visible).map(r => r.trofeo), ...(this.elegido ? [this.recs.get(this.elegido)?.trofeo] : [])].filter(g => g?.visible && this.nichos[ORDEN.indexOf(this.parada)] === this.raiz(g)) : [];
    // Con la cámara quieta basta con 30 cuadros por segundo para el giro de los trofeos.
    if (viaja || this.sombras > 0 || ms - this.ultimo > 30) { const paso = Math.min(.1, (ms - this.ultimo) / 1000); this.ultimo = ms; for (const g of new Set(gira)) g.rotation.y += paso * .7; this.dibuja(); }
    if (viaja || gira.length || this.sombras > 0) this.marco = requestAnimationFrame(this.cuadro); else this.antes = 0;
  };
  private raiz(g: T3): T3 { let n = g; while (n.parent && n.parent !== this.esc) n = n.parent; return n; }
  private dibuja() {
    const [x, y, z, d0, el, az, ox, oy] = this.es as [number, number, number, number, number, number, number, number], d = d0 + Math.min(4, Math.abs(this.va[0]! - x) * .32), c = this.cam;
    c.position.set(x + Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, z + Math.cos(az) * Math.cos(el) * d); c.lookAt(x, y, z); c.aspect = this.W / this.H; c.setViewOffset(this.W, this.H, ox, oy, this.W, this.H); c.updateProjectionMatrix();
    const sx = ORDEN.indexOf(this.parada) * SEP; this.sol.position.set(sx + 3.5, 11, 9); this.sol.target.position.set(sx, 1.5, -1); this.foco.position.set(x, 5.6, 3.4);
    this.nichos.forEach((n, i) => { n.visible = Math.abs(i * SEP - x) < SEP * 1.35; });
    if (this.sombras > 0) { this.ren.shadowMap.needsUpdate = true; this.sombras--; }
    this.ren.render(this.esc, c);
  }

  // ===== Obra =====
  private metal(c = ORO) { return this.t.plastico(c, { metalness: .82, roughness: .24, envMapIntensity: 1.25 }); }
  private pasillo() {
    const { T, t, esc } = this, L = SEP * 5 + 30, cx = SEP * 2, piso = t.malla(new T.BoxGeometry(L, .4, 24), t.plastico("#1a1f3d", { roughness: .22, envMapIntensity: .9 }), cx, -.2, 6), muro = t.malla(new T.BoxGeometry(L, 13, .5), t.plastico("#161b38", { roughness: .7 }), cx, 6.5, -3.9);
    const alfombra = t.malla(new T.BoxGeometry(L, .05, 2.9), t.plastico("#a80f2a", { roughness: .85, envMapIntensity: .3 }), cx, .025, 4.3);
    esc.add(piso, muro, alfombra); for (const z of [2.78, 5.82]) esc.add(t.malla(new T.BoxGeometry(L, .07, .14), this.metal(), cx, .035, z));
    const lisos: [number, number, number][] = []; for (let x = -12; x < SEP * 4 + 12; x += .62) lisos.push([x, 0, 2.3], [x, 0, 6.3]); esc.add(t.studs(lisos, t.plastico("#262d58")));
    // Foquitos de gala en la cornisa: dos hileras.
    const focos: [number, number, number][] = []; for (let x = -12; x < SEP * 4 + 12; x += .75) focos.push([x, 6.92, -2.55]); const bola = new T.InstancedMesh(new T.SphereGeometry(.1, 10, 8), new T.MeshBasicMaterial({ color: t.color("#ffe3a1"), toneMapped: false }), focos.length), m = new T.Matrix4(); focos.forEach((p, i) => bola.setMatrixAt(i, m.makeTranslation(...p))); esc.add(bola);
    esc.add(t.malla(new T.BoxGeometry(L, .5, .9), t.plastico("#222a55"), cx, 7.2, -3.2), t.malla(new T.BoxGeometry(L, .1, 1), this.metal(), cx, 6.9, -3.2, false));
  }
  /** Columnas de ladrillo, telón de su color y dos haces de luz. */
  private nicho(g: T3, p: Parada) {
    const { T, t } = this, tela = new T.PlaneGeometry(10.4, 7, 120, 1), q = tela.attributes.position;
    for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 5.2) * .13 + Math.sin(q.getX(i) * 2.3) * .05); tela.computeVertexNormals();
    g.add(t.malla(tela, t.plastico(TELA[p], { roughness: .62, side: T.DoubleSide }), 0, 3.5, -3.4));
    const hilada = t.bloque(1.3, .74, 1.1, .04), capitel = t.bloque(1.7, .3, 1.4, .05);
    for (const x of [-6.1, 6.1]) { for (let i = 0; i < 9; i++) g.add(t.malla(hilada, t.plastico(i % 2 ? "#d9dff2" : "#eef1fb"), x, .39 + i * .76, -2.9)); g.add(t.malla(capitel, this.metal(), x, 7, -2.8), t.malla(capitel, this.metal(), x, .12, -2.8)); }
    const [c, x] = t.lienzo(4, 128), gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,236,190,.17)"); gr.addColorStop(1, "rgba(255,236,190,0)"); x.fillStyle = gr; x.fillRect(0, 0, 4, 128);
    const luz = new T.MeshBasicMaterial({ map: t.deLienzo(c), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), cono = new T.CylinderGeometry(.22, 2, 8.6, 28, 1, true);
    for (const l of [-1, 1]) { const k = t.malla(cono, luz, l * 3.1, 3.5, -1.9, false); k.rotation.z = l * .28; k.userData.luz = true; g.add(k); }
  }
  private halo(alto: number, c = "#ffd24a"): T3 { const m = new this.T.Sprite(new this.T.SpriteMaterial({ map: this.t.redondo([[0, .9], [.3, .42], [1, 0]]), color: this.t.color(c), transparent: true, depthWrite: false, blending: this.T.AdditiveBlending })); m.scale.set(alto, alto, 1); m.visible = false; m.raycast = () => {}; return m; }
  private placa(w: number, h: number): T3 { const m = new this.T.Mesh(new this.T.PlaneGeometry(w, h), new this.T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); m.userData.lado = [w, h]; return m; }
  /** Pinta una placa: cada renglón se encoge hasta caber y, si ni así, se corta con puntos. */
  private rotula(m: T3, fondo: string, lineas: Linea[]) {
    const [w, h] = m.userData.lado as [number, number], clave = fondo + JSON.stringify(lineas); if (m.userData.clave === clave) return; m.userData.clave = clave; m.material.map?.dispose();
    m.material.map = this.t.placa(w, h, (x, W, H) => {
      const k = H / (lineas.length > 1 ? 118 : 74); x.fillStyle = fondo; x.fillRect(0, 0, W, H); x.strokeStyle = ORO; x.lineWidth = 3; x.strokeRect(3, 3, W - 6, H - 6); x.textAlign = "center"; x.textBaseline = "middle";
      const total = lineas.reduce((s, l) => s + l.px, 0); let y = H / 2 - total * k / 2;
      for (const l of lineas) {
        let px = l.px * k, s = l.t.toUpperCase(); const cabe = () => { x.font = LETRA(Math.round(px), l.peso ?? 800); return x.measureText(s).width <= W - 22; };
        while (!cabe() && px > l.px * k * .62) px *= .94; while (!cabe() && s.length > 2) s = s.replace(/.…?$/u, "") + "…";
        x.fillStyle = l.c ?? "#fff"; x.fillText(s, W / 2, y + l.px * k / 2 + 2); y += l.px * k;
      }
    }, 210); m.material.needsUpdate = true;
  }
  private retrata(k: string, url: string | null) {
    const f = this.fotos.get(k)!; if (!url) { f.m.visible = false; return; }
    const i = new Image(); i.onload = () => {
      if (this.muerta || f.url !== url) return; const a = i.naturalWidth / i.naturalHeight || 1; f.m.material.map?.dispose(); f.m.material.map = this.t.deLienzo(i); f.m.material.needsUpdate = true;
      if (f.ancho) { const e = Math.min(f.ancho / a, f.alto); f.m.scale.set(e * a, e, 1); } else f.m.scale.set(f.alto * a, f.alto, 1); f.m.visible = true; this.sombras = 1; this.despierta();
    }; i.src = url;
  }
  private foto(k: string, alto: number, ancho?: number): T3 { const { T } = this, g = new T.PlaneGeometry(1, 1); if (!ancho) g.translate(0, .5, 0); const m = new T.Mesh(g, new T.MeshBasicMaterial({ transparent: true, alphaTest: .04, toneMapped: false })); m.visible = false; this.fotos.set(k, { m, url: null, alto, ancho }); return m; }

  /** Studs que miran al frente, para marcos y placas. */
  private remaches(puntos: [number, number, number][], m: T3): T3 { const { T, t } = this, o = new T.InstancedMesh(t.stud, m, puntos.length), a = new T.Matrix4(), giro = new T.Matrix4().makeRotationX(Math.PI / 2); puntos.forEach(([x, y, z], i) => o.setMatrixAt(i, a.makeTranslation(x, y, z + .03).multiply(giro))); return o; }

  private podio(g: T3) {
    const { t } = this, paso = [[7.4, .22, 3.4, "#eef1fb"], [6.6, .22, 2.8, "#c8102e"]] as const; let y = 0;
    for (const [w, h, d, c] of paso) { g.add(t.malla(t.bloque(w, h, d, .05), t.plastico(c), 0, y + h / 2, -.6)); y += h; }
    const r = this.trofeo("estrella"); r.position.set(0, 4.6, -2.6); r.scale.setScalar(1.7); g.add(r); const h = this.halo(5.4); h.position.set(0, 5.4, -3); h.visible = true; g.add(h);
  }
  private trofeo(clave: string): T3 { const g = new this.T.Group(); TROFEOS[clave]!(this.T, this.t, g, (c?: string) => this.metal(c)); return g; }
  private records(g: T3) {
    const { T, t } = this, claves = ["rey-del-caos", "incansable", "sobreviviente", "desafortunado", "traicionero", "bromista", "noctambulo", "fiestero"];
    claves.forEach((clave, i) => {
      const atras = i < 4, alto = atras ? 3.2 : .75, s = new T.Group(); s.position.set((i % 4 - 1.5) * 2.05, 0, atras ? -1.7 : .5); s.userData.record = clave;
      const pie = t.malla(t.bloque(1.72, alto, 1.3, .05), t.plastico("#eef1fb"), 0, alto / 2, 0); pie.userData.alto = alto;
      const tapa = t.malla(t.bloque(1.86, .14, 1.44, .05), this.metal(), 0, alto + .07, 0), studs = t.studs([-.68, .68].flatMap(x => [-.48, .48].map(z => [x, alto + .14, z] as [number, number, number])), this.metal());
      const trofeo = this.trofeo(clave), placa = this.placa(1.58, .62), halo = this.halo(3); trofeo.position.y = alto + .14; placa.position.set(0, alto - .42, .665); halo.position.set(0, alto + .95, -.5);
      s.add(pie, tapa, studs, trofeo, placa, halo); g.add(s); this.recs.set(clave, { placa, halo, trofeo, pie });
    });
  }
  private torneos(g: T3) {
    const { t } = this; let y = 0; for (const [r, h, c] of [[2.15, .3, "#eef1fb"], [1.75, .3, "#1f5fd6"], [1.3, 1.1, "#eef1fb"]] as const) { g.add(t.malla(t.disco(r, h, .06), t.plastico(c), 0, y, -1)); y += h; }
    g.add(t.studs(t.aro(1.06, y, 14, 0, -1), this.metal()), t.studs(t.aro(1.96, .3, 26, 0, -1), t.plastico("#eef1fb")));
    const trofeo = this.trofeo("copa"), halo = this.halo(5.4), placa = this.placa(2.3, .7); trofeo.position.set(0, y, -1); trofeo.scale.setScalar(1.55); halo.position.set(0, y + 1.4, -2.2); placa.position.set(0, 1.15, .36); g.add(trofeo, halo, placa); this.copa = { placa, halo, trofeo };
    // Los dos que van arriba, parados junto a la copa.
    ([[-1.9, .46, 2.05], [1.9, .32, 1.95]] as const).forEach(([x, h, alto], i) => { const f = this.foto(`t${i}`, alto); f.position.set(x, h - .09, 1.1); g.add(t.malla(t.bloque(1.15, h, .95, .05), this.metal(i ? "#c9d3e6" : ORO), x, h / 2, 1.1), f); });
    // Vitrina: dos repisas de cristal a los lados, una copa por torneo terminado.
    const vidrio = t.plastico("#bfe0ff", { transparent: true, opacity: .16, roughness: .05, depthWrite: false });
    [[-3, 3.55], [3, 3.55], [-3, 1.55], [3, 1.55]].forEach(([x, by], i) => {
      const s = new this.T.Group(); s.position.set(x!, by!, -2.2); s.userData.vitrina = i; const c = this.trofeo("copa"), h = this.halo(2), p = this.placa(1.5, .5); c.scale.setScalar(.58); c.position.y = .1; h.position.set(0, .6, -.4); p.position.set(0, -.2, .53);
      s.add(t.malla(t.bloque(1.7, .2, 1, .04), this.metal(), 0, 0, 0), t.malla(t.bloque(1.6, .5, .96, .04), t.plastico("#1c2347"), 0, -.25, 0), t.malla(t.bloque(1.6, 1.35, .95, .03), vidrio, 0, .78, 0, false), c, h, p); g.add(s); this.vitrina.push({ placa: p, halo: h, trofeo: c }); this.idsCopa.push(null);
    });
  }
  private equipos(g: T3) {
    const { t } = this;
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? 1.85 : -1.85, y = 4.75 - Math.floor(i / 2) * 1.55, pie = t.malla(t.bloque(3.5, 1.32, .3, .05), t.plastico("#3b4470"), x, y, -2.9), placa = this.placa(3.0, .98), halo = this.halo(4.6);
      placa.position.set(x, y, -2.74); halo.position.set(x, y, -3.05); halo.scale.set(5, 2.6, 1); g.add(pie, placa, halo, this.remaches([[-1.64, .55], [1.64, .55], [-1.64, -.55], [1.64, -.55]].map(([a, b]) => [x + a!, y + b!, -2.75] as [number, number, number]), this.metal())); this.muro.push({ placa, halo, pie });
    }
    for (const x of [-4.35, 4.35]) { const c = this.trofeo("estrella"); c.position.set(x, 1.2, -1.9); g.add(t.malla(t.bloque(1.2, 1.1, 1.1, .05), t.plastico("#eef1fb"), x, .55, -1.9), c); }
  }
  private fama(g: T3) {
    const { T, t } = this;
    ([[0, 3.5, 2.5, 2.9], [-2.6, 3.05, 2.05, 2.4], [2.6, 3.05, 2.05, 2.4]] as const).forEach(([x, y, w, h], i) => {
      const m = this.metal(["#ffb51f", "#c9d3e6", "#d9813f"][i]), z = -2.8, pie = t.malla(new T.PlaneGeometry(w - .2, h - .2), t.plastico(["#5a1d86", "#20407e", "#6d3016"][i]!, { roughness: .8 }), x, y, z + .02, false);
      g.add(pie, t.malla(t.bloque(w, .24, .34, .05), m, x, y + h / 2, z), t.malla(t.bloque(w, .24, .34, .05), m, x, y - h / 2, z), t.malla(t.bloque(.24, h + .24, .34, .05), m, x - w / 2, y, z), t.malla(t.bloque(.24, h + .24, .34, .05), m, x + w / 2, y, z));
      const f = this.foto(`f${i}`, h - .24, w - .24), placa = this.placa(w, .66), halo = this.halo(5.2); f.position.set(x, y, z + .08); placa.position.set(x, y - h / 2 - .42, z + .28); halo.position.set(x, y, z - .4);
      g.add(f, placa, halo, this.remaches([-1, 1].flatMap(a => [-1, 1].map(b => [x + a * w / 2, y + b * h / 2, z + .17] as [number, number, number])), m)); this.cuadros.push({ placa, halo, pie });
    });
    for (const x of [-1.95, 1.95]) { const p = this.placa(3.3, .78); p.position.set(x, .62, -1.44); g.add(t.malla(t.bloque(3.6, 1.1, .8, .05), t.plastico("#eef1fb"), x, .55, -1.86), p); this.bajos.push(p); }
  }
}
