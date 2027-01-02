// El 3D de la mesa: tapete, luz, cartas con grosor y el álbum cerrado. No sabe de mazos ni de botones: cada pieza tiene a dónde ir y un
// resorte la lleva. Solo dibuja mientras algo se mueve. La mesa es el plano XY; Z sale hacia quien mira.
import { movimientoReducido } from "../../app/preferencias";
import { cargarTres } from "../../foro/Foro";
import type { Edicion } from "../../content/cartasV2";
import type { CartaAlbum } from "../coleccionDatos";
import { etiqueta, frente, reverso } from "./frente";
import { CAJA, Fundas, llega } from "./fundas";
import type { Guarda } from "./mesaDatos";
import { urlArte } from "../../personajes/niveles/paraAlbum";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type T3 = any;
/** Dónde va una pieza: lugar, giro y tamaño. */
export interface Puesto { x: number; y: number; z: number; rx?: number; ry?: number; rz?: number; s: number }
const lista = (q: Puesto) => [q.x, q.y, q.z, q.rx ?? 0, q.ry ?? 0, q.rz ?? 0, q.s];
export class Pieza {
  p: number[]; v = [0, 0, 0, 0, 0, 0, 0]; d: number[]; espera = 0; duro = 130;
  constructor(en: Puesto) { this.p = lista(en); this.d = [...this.p]; }
  va(q: Puesto, espera = 0) { this.d = lista(q); this.espera = espera; }
  /** Avanza `t` segundos; devuelve si sigue en movimiento. */
  anda(t: number, ya: boolean): boolean {
    if (ya) { this.p = [...this.d]; this.v.fill(0); this.espera = 0; return false; }
    if (this.espera > 0) { this.espera -= t; return true; }
    const k = this.duro, c = 2 * Math.sqrt(k) * .86; let vivo = false;
    for (let i = 0; i < 7; i++) { const e = this.d[i]! - this.p[i]!; this.v[i]! += (k * e - c * this.v[i]!) * t; this.p[i]! += this.v[i]! * t; if (Math.abs(e) > .0008 || Math.abs(this.v[i]!) > .004) vivo = true; }
    if (!vivo) { this.p = [...this.d]; this.v.fill(0); }
    return vivo;
  }
}
export class Ficha extends Pieza { grupo: T3; cara: T3; detras: T3 = null; brillo: T3 = null; cuerpo: T3 = null; /** Al llegar se quita. */ sale = false; cerca = false;
  /** En qué está guardada y cuánto lleva puesto (0 a 1); `favor`, la estrella. Conserva el tipo hasta que termina de quitarse. */
  tipo: Guarda | null = null; puesta = 0; guardada = false; favor = 0; esFavorita = false; etiquetas: T3[] = [];
  constructor(readonly c: CartaAlbum, en: Puesto) { super(en); } }
/** El grueso de un mazo: las cartas enterradas, que no se ven por el frente. */
export class Pila extends Pieza { n = 0; alto = 0; semilla = 1 }

const GRUESO = .02, TILT = .3, CAMPO = 34, TOPE = 1100;
const azar = (k: number) => { const s = Math.sin(k * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const LUZ: Readonly<Partial<Record<Edicion, readonly [string, number]>>> = { rara: ["#bfe0ff", .34], epica: ["#f2b8ff", .42], legendaria: ["#ffe2a0", .5], unica: ["#ffc2e6", .55] };

/** La misma carta puede verse dos veces (en su mazo y en Favoritas): la copia lleva esta marca al final de su clave. */
export const COPIA = "·";
export const sinCopia = (k: string) => k.endsWith(COPIA) ? k.slice(0, -1) : k;

/** La portada del álbum: el mismo arte de atrás de las cartas ALV (Elías, 1 ene 2027), con la sombra del lomo a la izquierda. */
export function pintaPortada(x: CanvasRenderingContext2D, w: number, h: number, lista: () => void) {
  const i = new Image(); i.decoding = "async"; i.src = urlArte("tienda/carta-reverso-alv-v2.webp");
  void i.decode().then(() => { x.drawImage(i, 0, 0, w, h); const g = x.createLinearGradient(0, 0, w * .07, 0); g.addColorStop(0, "#05070dcc"); g.addColorStop(.55, "#05070d22"); g.addColorStop(.7, "#05070d66"); g.addColorStop(1, "#05070d00"); x.fillStyle = g; x.fillRect(0, 0, w * .07, h); lista(); }, () => { /* se queda la tapa azul */ });
}

export class Escena {
  readonly fichas = new Map<string, Ficha>(); readonly pilas = new Map<string, Pila>(); readonly libro: Pieza; hayLibro = false;
  ancho = 1; alto = 1; /** Alto de la mesa que se ve, en cartas. */ campoAlto = 9; campoAncho = 16; readonly tilt = TILT;
  alMover?: () => void; alAndar?: (t: number) => boolean;
  readonly R: T3; readonly S: T3; private C: T3; private cuerpos: T3; private geoCara: T3; private geoCuerpo: T3; private matsCuerpo: T3[]; private cajaLibro: T3; private velo: T3; private foco: T3; private cielo: T3; private madera: T3;
  private tapetes: { m: T3; o: number }[] = []; private lugar = ""; private dist = 14; private corre = 0; private antes = 0; private osc = 0; private oscMeta = 0;
  private tex = new Map<string, { t: T3; n: number }>(); private pidiendo = new Map<string, Promise<T3>>(); private cola: (() => void)[] = []; private bajando = 0; private reloj = 0; private fin = false; private chico: boolean;
  private rayo: T3; private fundas: Fundas; private ro: ResizeObserver;

  /** El lienzo es nuevo en cada entrada: uno cerrado ya no se puede volver a usar. */
  private lz = document.createElement("canvas");
  constructor(readonly T: T3, private caja: HTMLElement) {
    const lz = this.lz; caja.append(lz);
    const t = this.chico = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
    const R = this.R = new T.WebGLRenderer({ canvas: lz, antialias: true, powerPreference: "high-performance" });
    R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.setPixelRatio(Math.min(devicePixelRatio || 1, t ? 2 : 1.75));
    const S = this.S = new T.Scene(); S.background = new T.Color("#0c0907"); this.C = new T.PerspectiveCamera(CAMPO, 1, .5, 60); this.rayo = new T.Raycaster();
    this.cielo = new T.HemisphereLight("#dfe6ff", "#5a4630", .78); S.add(this.cielo);
    const f = this.foco = new T.SpotLight("#fff0d6", .78, 0, .72, .75, 0); f.position.set(-5, 6.5, 13); f.castShadow = true; f.shadow.mapSize.set(t ? 1024 : 2048, t ? 1024 : 2048); f.shadow.bias = -.0005; f.shadow.radius = 4; f.shadow.camera.near = 4; f.shadow.camera.far = 30; S.add(f, f.target);
    // La carta: una cara con sus esquinas redondas y un cuerpo con canto, compartido por todas.
    const r = .045, q = new T.Shape(); q.moveTo(-.5 + r, -.7); q.lineTo(.5 - r, -.7); q.quadraticCurveTo(.5, -.7, .5, -.7 + r); q.lineTo(.5, .7 - r); q.quadraticCurveTo(.5, .7, .5 - r, .7); q.lineTo(-.5 + r, .7); q.quadraticCurveTo(-.5, .7, -.5, .7 - r); q.lineTo(-.5, -.7 + r); q.quadraticCurveTo(-.5, -.7, -.5 + r, -.7);
    const g = this.geoCara = new T.ShapeGeometry(q, 4), pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + .5, pos.getY(i) / 1.4 + .5);
    this.geoCuerpo = new T.ExtrudeGeometry(q, { depth: GRUESO, bevelEnabled: false, curveSegments: 3 });
    this.matsCuerpo = [new T.MeshStandardMaterial({ color: "#1c2338", roughness: .6 }), new T.MeshStandardMaterial({ color: "#e9e2d2", roughness: .85 })];
    const c = this.cuerpos = new T.InstancedMesh(this.geoCuerpo, this.matsCuerpo, TOPE); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; c.count = 0; S.add(c);
    this.madera = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ map: this.tablas(), roughness: .8 })); this.madera.position.z = -.16; this.madera.receiveShadow = true; S.add(this.madera);
    this.velo = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshBasicMaterial({ color: "#04050a", transparent: true, opacity: 0, depthWrite: false })); this.velo.position.z = 2.6; this.velo.renderOrder = 1; this.velo.visible = false; S.add(this.velo);
    this.fundas = new Fundas(T, R, S);
    this.libro = new Pieza({ x: 0, y: 14, z: 3, s: 1 }); this.cajaLibro = this.hazLibro(); S.add(this.cajaLibro);
    this.ro = new ResizeObserver(() => this.mide()); this.ro.observe(caja); this.mide();
  }
  mide() {
    const c = this.caja; this.ancho = c.clientWidth || 1; this.alto = c.clientHeight || 1; this.R.setSize(this.ancho, this.alto, false);
    const a = this.ancho / this.alto; this.campoAlto = Math.max(8.4, 5.1 / a); this.campoAncho = this.campoAlto * a; this.dist = this.campoAlto / 2 / Math.tan(CAMPO * Math.PI / 360);
    this.C.aspect = a; this.C.position.set(0, -Math.sin(TILT) * this.dist, Math.cos(TILT) * this.dist); this.C.up.set(0, 1, 0); this.C.lookAt(0, 0, 0); this.C.updateProjectionMatrix(); this.C.updateMatrixWorld();
    const s = Math.max(1, this.campoAncho / 15, this.campoAlto / 9); this.foco.position.set(-5 * s, 6.5 * s, 13 * s); this.foco.shadow.camera.far = 32 * s; this.foco.shadow.camera.updateProjectionMatrix?.();
    for (const t of this.tapetes) this.estira(t.m); this.alMedir?.(); this.pide();
  }
  alMedir?: () => void;
  /** Lo que se anima junto con la mesa (el libro). */
  readonly extra = new Set<(t: number, ya: boolean) => boolean>();
  private lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!]; }
  textura(c: HTMLCanvasElement) { const t = new this.T.CanvasTexture(c); t.encoding = this.T.sRGBEncoding; t.anisotropy = Math.min(8, this.R.capabilities.getMaxAnisotropy()); return t; }
  private tablas() {
    const [c, x] = this.lienzo(1024, 1024);
    for (let i = 0; i < 8; i++) { const l = 15 + azar(i) * 6; x.fillStyle = `hsl(${20 + azar(i + 9) * 8} 42% ${l}%)`; x.fillRect(0, i * 128, 1024, 128); for (let k = 0; k < 46; k++) { x.globalAlpha = .05 + azar(k * 3 + i) * .1; x.fillStyle = azar(k + i * 50) > .5 ? "#000" : "#c98f5a"; x.fillRect(azar(k + i) * 1024 - 200, i * 128 + azar(k * 7 + i) * 126, 300 + azar(k) * 700, 1 + azar(k * 5) * 2); } x.globalAlpha = .6; x.fillStyle = "#000"; x.fillRect(0, i * 128, 1024, 3); x.globalAlpha = 1; }
    const t = this.textura(c); t.wrapS = t.wrapT = this.T.RepeatWrapping; t.repeat.set(5, 5); return t;
  }
  private estira(m: T3) { m.scale.set(this.campoAncho * 1.015, this.campoAlto * .97, 1); m.position.y = -.05; }
  /** El tapete toma la imagen del lugar. El anterior se queda debajo hasta que el nuevo termina de aparecer. */
  async tapete(url: string, color: string) {
    const k = url + color; if (this.lugar === k) return; this.lugar = k;
    const i = new Image(); i.decoding = "async"; i.src = url; const hay = await i.decode().then(() => true, () => false); if (this.fin || this.lugar !== k) return;
    const a = this.campoAncho / this.campoAlto, w = a >= 1 ? 1600 : Math.round(1500 * a), h = Math.round(w / a), [c, x] = this.lienzo(w, h);
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    if (hay) { const z = Math.max(w / i.naturalWidth, h / i.naturalHeight); x.drawImage(i, (w - i.naturalWidth * z) / 2, (h - i.naturalHeight * z) / 2, i.naturalWidth * z, i.naturalHeight * z); }
    x.fillStyle = "#070a14"; x.globalAlpha = .5; x.fillRect(0, 0, w, h); x.globalAlpha = .2; x.globalCompositeOperation = "color"; x.fillStyle = color; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
    // tela: grano fino y costura en la orilla
    for (let n = 0; n < 9000; n++) { x.fillStyle = n % 2 ? "#ffffff0b" : "#00000018"; x.fillRect(azar(n) * w, azar(n + .5) * h, 2, 1); }
    const o = Math.round(Math.min(w, h) * .016); x.lineWidth = o; x.strokeStyle = "#05070d"; x.strokeRect(o / 2, o / 2, w - o, h - o); x.lineWidth = o * .38; x.strokeStyle = color; x.setLineDash([o * .9, o * .55]); x.strokeRect(o * .6, o * .6, w - o * 1.2, h - o * 1.2);
    const m = new this.T.Mesh(new this.T.PlaneGeometry(1, 1), new this.T.MeshStandardMaterial({ map: this.textura(c), roughness: 1, transparent: true, opacity: 0 })); m.receiveShadow = true; m.renderOrder = -10 + this.tapetes.length; m.position.z = -.03; this.estira(m); this.S.add(m); this.tapetes.push({ m, o: 0 }); this.pide();
  }
  private hazLibro() {
    const T = this.T, [c, x] = this.lienzo(512, 717); x.fillStyle = "#16288f"; x.fillRect(0, 0, 512, 717);
    const t = this.textura(c), lomo = new T.MeshStandardMaterial({ color: "#14247e", roughness: .5 }), hojas = new T.MeshStandardMaterial({ color: "#efe7d4", roughness: .9 }), o = new T.Group();
    pintaPortada(x, 512, 717, () => { if (!this.fin) { t.needsUpdate = true; this.pide(); } });
    const pon = (w: number, h: number, z: number, p: readonly number[], m: T3) => { const e = new T.Mesh(new T.BoxGeometry(w, h, z), m); e.position.set(...p); e.castShadow = e.receiveShadow = true; o.add(e); };
    pon(1.08, 1.5, .03, [0, 0, .015], lomo); pon(1.01, 1.43, .2, [.015, 0, .13], hojas); pon(.03, 1.5, .26, [-.53, 0, .13], lomo); pon(1.08, 1.5, .03, [0, 0, .245], [lomo, lomo, lomo, lomo, new T.MeshStandardMaterial({ map: t, roughness: .42 }), lomo]);
    o.visible = false; return o;
  }

  // ---------- Piezas ----------
  ficha(c: CartaAlbum, desde: Puesto): Ficha {
    const ya = this.fichas.get(c.clave); if (ya) { ya.sale = false; return ya; }
    const f = new Ficha(c, desde), T = this.T; f.grupo = new T.Group(); f.grupo.rotation.order = "XYZ";
    f.cara = new T.Mesh(this.geoCara, new T.MeshStandardMaterial({ color: "#2a3046", roughness: .46 })); f.cara.position.z = GRUESO + .0015; f.cara.receiveShadow = true; f.cara.userData.clave = sinCopia(c.clave); f.grupo.add(f.cara);
    this.S.add(f.grupo); this.fichas.set(c.clave, f); void this.viste(f, false); this.cuida(f, true); return f;
  }
  quita(f: Ficha) { this.aleja(f); this.sinEtiqueta(f); this.S.remove(f.grupo); f.cara.material.dispose(); this.fichas.delete(f.c.clave); }
  private clave(c: CartaAlbum, g: boolean) { return sinCopia(c.clave) + (g ? "+" : ""); }
  private turno<X>(f: () => Promise<X>): Promise<X> { return new Promise((ok, mal) => { const corre = () => { this.bajando++; f().then(ok, mal).finally(() => { this.bajando--; this.cola.shift()?.(); }); }; if (this.bajando < 8) corre(); else this.cola.push(corre); }); }
  private imagen(c: CartaAlbum, g: boolean): Promise<T3> {
    const k = this.clave(c, g), ya = this.tex.get(k); if (ya) { ya.n = ++this.reloj; return Promise.resolve(ya.t); }
    let p = this.pidiendo.get(k);
    if (!p) { p = this.turno(() => frente(c, g)).then(({ lz, falta }) => { if (this.fin) return null; const t = this.textura(lz); this.tex.set(k, { t, n: ++this.reloj }); this.limpia(); if (falta) this.reintenta(c, k); return t; }).finally(() => this.pidiendo.delete(k)); this.pidiendo.set(k, p); }
    return p;
  }
  /** La imagen no llegó (sin conexión, por ejemplo): se vuelve a pedir mientras la carta siga en la mesa. */
  private reintenta(c: CartaAlbum, k: string) {
    setTimeout(() => { const f = this.fichas.get(c.clave), v = this.tex.get(k); if (this.fin || !v) return; this.tex.delete(k); if (f) void this.viste(f, f.cerca).then(() => v.t.dispose()); else v.t.dispose(); }, 6000);
  }
  /** Se queda con las más recientes: las que nadie usa se sueltan. */
  private limpia() {
    const tope = this.chico ? 110 : 190; if (this.tex.size <= tope) return; const usa = new Set([...this.fichas.values()].map(f => f.cara.material.map));
    for (const [k, x] of [...this.tex].sort((a, b) => a[1].n - b[1].n)) { if (this.tex.size <= tope) break; if (!usa.has(x.t)) { x.t.dispose(); this.tex.delete(k); } }
  }
  private async viste(f: Ficha, g: boolean) {
    const t = await this.imagen(f.c, g).catch(() => null); if (!t || this.fin || this.fichas.get(f.c.clave) !== f || f.cerca !== g) return;
    f.cara.material.map = t; f.cara.material.color.set("#fff"); f.cara.material.needsUpdate = true; this.pide();
  }
  /** La carta que se mira de cerca: en grande, con reverso y con la luz de su edición. */
  acerca(f: Ficha) {
    if (f.cerca) return; f.cerca = true; const T = this.T; void this.viste(f, true);
    f.cuerpo = new T.Mesh(this.geoCuerpo, this.matsCuerpo); f.grupo.add(f.cuerpo);
    {
      void reverso(f.c, this.ambiente(f.c)).then(l => { if (!f.cerca || this.fin) return; const m = f.detras = new T.Mesh(this.geoCara, new T.MeshBasicMaterial({ map: this.textura(l) })); m.rotation.y = Math.PI; m.position.z = -.0015; f.grupo.add(m); this.pide(); });
      const l = LUZ[f.c.edicion]; if (l) { const [c, x] = this.lienzo(256, 32), g = x.createLinearGradient(0, 0, 256, 32); g.addColorStop(.3, "#000"); g.addColorStop(.46, l[0]); g.addColorStop(.5, "#fff"); g.addColorStop(.54, l[0]); g.addColorStop(.7, "#000"); x.fillStyle = g; x.fillRect(0, 0, 256, 32); const t = this.textura(c); t.wrapS = T.RepeatWrapping; t.repeat.set(.55, 1);
        f.brillo = new T.Mesh(this.geoCara, new T.MeshBasicMaterial({ map: t, transparent: true, blending: T.AdditiveBlending, opacity: l[1], depthWrite: false })); f.brillo.position.z = GRUESO + .004; f.grupo.add(f.brillo); }
    }
    this.pide();
  }
  /** El color del lugar de una carta; lo da quien arma la mesa. */
  ambiente: (c: CartaAlbum) => string = () => "#4f7cff";
  /** En qué está guardada una carta y si es favorita; lo da quien arma la mesa. */
  guarda: (clave: string) => Guarda | null = () => null;
  favorita: (clave: string) => boolean = () => false;
  /** Algo cambió en lo guardado: cada carta se pone o se quita lo suyo, a la vista. */
  cuidado() { for (const f of this.fichas.values()) this.cuida(f, false); this.pide(); }
  private cuida(f: Ficha, ya: boolean) {
    const k = sinCopia(f.c.clave), g = this.guarda(k); f.guardada = !!g; f.esFavorita = this.favorita(k); if (g) f.tipo = g;
    if (ya) { f.puesta = g ? 1 : 0; f.favor = f.esFavorita ? 1 : 0; }
    if (g === "acrilico" && !f.etiquetas.length) this.conEtiqueta(f);
  }
  private conEtiqueta(f: Ficha) {
    const T = this.T, m = new T.MeshStandardMaterial({ color: "#f4f1e8", roughness: .5 }), g = new T.PlaneGeometry(1.06, .25);
    f.etiquetas = [0, Math.PI].map(ry => { const q = new T.Mesh(g, m); q.rotation.y = ry; q.position.z = ry ? -.002 : GRUESO; q.userData.clave = sinCopia(f.c.clave); f.grupo.add(q); return q; });
    void etiqueta(f.c).then(l => { if (this.fin || f.etiquetas[0]?.material !== m) return; m.map = this.textura(l); m.color.set("#fff"); m.needsUpdate = true; this.pide(); }, () => {});
  }
  private sinEtiqueta(f: Ficha) { const q = f.etiquetas[0]; if (!q) return; for (const e of f.etiquetas) f.grupo.remove(e); q.material.map?.dispose(); q.material.dispose(); q.geometry.dispose(); f.etiquetas = []; }
  aleja(f: Ficha) { if (!f.cerca) return; f.cerca = false; for (const m of [f.detras, f.brillo]) if (m) { f.grupo.remove(m); m.material.map?.dispose(); m.material.dispose(); } if (f.cuerpo) f.grupo.remove(f.cuerpo); f.detras = f.brillo = f.cuerpo = null; void this.viste(f, false); const k = this.clave(f.c, true), g = this.tex.get(k); if (g) setTimeout(() => { if (!f.cerca) { g.t.dispose(); this.tex.delete(k); } }, 900); }
  oscurece(v: number) { this.oscMeta = v; this.pide(); }
  /** Dónde queda una carta que se mira de cerca: de frente, ocupando `alto` de la pantalla; `px`, `py`: corrimiento en fracción de pantalla. */
  deFrente(alto: number, px = 0, py = 0): Puesto {
    const t = Math.tan(CAMPO * Math.PI / 360), d = Math.max(1.4 / (2 * t * alto), 1 / (2 * t * this.C.aspect * .8)), h = 2 * t * d, v = new this.T.Vector3(px * h * this.C.aspect, py * h, -d).applyMatrix4(this.C.matrixWorld);
    return { x: v.x, y: v.y, z: v.z, rx: TILT, s: 1 };
  }

  // ---------- De la pantalla a la mesa y al revés ----------
  apunta(x: number, y: number) { this.rayo.setFromCamera({ x: x / this.ancho * 2 - 1, y: 1 - y / this.alto * 2 }, this.C); return this.rayo; }
  enMesa(x: number, y: number, z = 0): { x: number; y: number } { const r = this.apunta(x, y).ray, k = (z - r.origin.z) / r.direction.z; return { x: r.origin.x + r.direction.x * k, y: r.origin.y + r.direction.y * k }; }
  enPantalla(x: number, y: number, z = 0): { x: number; y: number } { const v = new this.T.Vector3(x, y, z).project(this.C); return { x: (v.x + 1) / 2 * this.ancho, y: (1 - v.y) / 2 * this.alto }; }
  /** Qué hay bajo el dedo. */
  toca(x: number, y: number): string | null {
    const r = this.apunta(x, y), h = r.intersectObjects([...[...this.fichas.values()].filter(f => !f.sale).flatMap(f => [f.cara, ...f.etiquetas]), ...(this.cajaLibro.visible ? this.cajaLibro.children : [])], false)[0];
    return !h ? null : h.object.userData.clave ?? "libro";
  }

  // ---------- Dibujo ----------
  pide() { if (!this.corre && !this.fin) { this.antes = performance.now(); this.corre = requestAnimationFrame(t => this.cuadro(t)); } }
  /** Un cuadro; `salto` fuerza el tiempo (para probar con el panel oculto). */
  cuadro(ahora: number, salto?: number) {
    this.corre = 0; if (this.fin) return;
    const t = salto ?? Math.min(.04, Math.max(.001, (ahora - this.antes) / 1000)), ya = movimientoReducido(); this.antes = ahora; let vivo = this.alAndar?.(t) ?? false; let otros = false; for (const f of this.extra) if (f(t, ya)) otros = true;
    const pasos = Math.ceil(t / .012); for (let k = 0; k < pasos; k++) { vivo = false || vivo; for (const l of [this.fichas.values(), this.pilas.values(), [this.libro]]) for (const q of l) if (q.anda(t / pasos, ya)) vivo = true; }
    this.fundas.empieza(); let n = 0; const o = new this.T.Object3D(); o.rotation.order = "XYZ";
    for (const f of [...this.fichas.values()]) {
      const [x, y, z, rx, ry, rz, s] = f.p as [number, number, number, number, number, number, number], e = Math.hypot(f.d[0]! - x, f.d[1]! - y);
      if (f.sale && f.espera <= 0 && e < .25) { this.quita(f); vivo = true; continue; } // un cuadro más: quien mira las fichas tiene que enterarse
      const meta = f.guardada ? 1 : 0, est = f.esFavorita ? 1 : 0;
      if (f.puesta !== meta) { f.puesta = ya ? meta : f.puesta + Math.sign(meta - f.puesta) * Math.min(Math.abs(meta - f.puesta), t * (f.tipo === "acrilico" ? 1.25 : 2.2)); vivo = true; if (!f.puesta) { this.sinEtiqueta(f); f.tipo = null; } }
      if (f.favor !== est) { f.favor = ya ? est : f.favor + Math.sign(est - f.favor) * Math.min(Math.abs(est - f.favor), t * 2.6); vivo = true; }
      // en acrílico, la caja entera ocupa el lugar de la carta; sobre la mesa va más delgada para caber en mazos y abanicos
      const q = f.tipo === "acrilico" ? llega(f.puesta) : 0, k = s * (1 - q * (1 - CAJA.cabe)), zk = f.cerca ? k : k + (Math.min(k * .38, .26) - k) * q, g = f.grupo;
      g.position.set(0, -CAJA.centro * k * q, -CAJA.atras * zk * q); g.rotation.set(rx, ry, rz); g.position.applyEuler(g.rotation); g.position.x += x; g.position.y += y; g.position.z += z + (f.cerca ? 0 : Math.min(.55, e * .16)); g.scale.set(k, k, zk);
      for (const m of f.etiquetas) m.position.y = CAJA.etiqueta - 2.3 * (1 - llega(Math.min(1, f.puesta / .6)));
      if (f.tipo || f.favor) { g.updateMatrix(); this.fundas.pon(g.matrix, f.tipo, f.puesta, f.favor, f.cerca); }
      if (f.brillo) f.brillo.material.map.offset.x = -.14 + Math.sin(ry) * 1.1 + rx * .3;
      if (!f.cerca && n < TOPE) { f.grupo.updateMatrix(); this.cuerpos.setMatrixAt(n++, f.grupo.matrix); }
    }
    for (const q of this.pilas.values()) {
      const [x, y, z, , , rz, s] = q.p as [number, number, number, number, number, number, number], m = Math.min(16, q.n);
      for (let k = 0; k < m && n < TOPE; k++) { const a = azar(k + q.semilla) - .5, b = azar(k * 3 + q.semilla) - .5; o.position.set(x + a * .035 * s, y + b * .035 * s, z + k / m * q.alto * s); o.rotation.set(0, 0, rz + (a + b) * .035); o.scale.set(s, s, s * Math.max(1, q.alto / m / GRUESO)); o.updateMatrix(); this.cuerpos.setMatrixAt(n++, o.matrix); }
    }
    this.fundas.termina(); this.cuerpos.count = n; this.cuerpos.instanceMatrix.needsUpdate = true;
    { const [x, y, z, rx, ry, rz, s] = this.libro.p as [number, number, number, number, number, number, number], g = this.cajaLibro; g.visible = this.hayLibro || Math.abs(this.libro.d[1]! - y) > .05; g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s); }
    if (this.osc !== this.oscMeta) { const d = this.oscMeta - this.osc; this.osc = ya || Math.abs(d) < .01 ? this.oscMeta : this.osc + d * (1 - Math.exp(-t * 11)); this.velo.material.opacity = this.osc; this.velo.visible = this.osc > .01; vivo = true; }
    const u = this.tapetes.at(-1); if (u && u.o < 1) { u.o = ya ? 1 : Math.min(1, u.o + t * 2.4); u.m.material.opacity = u.o; vivo = true; if (u.o >= 1) for (const v of this.tapetes.splice(0, this.tapetes.length - 1)) { this.S.remove(v.m); v.m.material.map.dispose(); v.m.material.dispose(); v.m.geometry.dispose(); } }
    this.R.render(this.S, this.C); this.alMover?.(); if (vivo || otros) this.pide();
  }
  medidas() { return { llamadas: this.R.info.render.calls as number, texturas: this.tex.size, fichas: this.fichas.size }; }
  cierra() {
    this.fin = true; cancelAnimationFrame(this.corre); this.ro.disconnect(); this.fundas.cierra(); this.tex.forEach(x => x.t.dispose());
    this.S.traverse((m: T3) => { m.geometry?.dispose(); for (const k of [m.material].flat()) { k?.map?.dispose(); k?.dispose?.(); } }); this.R.dispose(); this.R.forceContextLoss?.(); this.lz.remove();
  }
}
/** Arma la escena; falla si el aparato no puede con 3D. */
export async function abreEscena(caja: HTMLElement): Promise<Escena> { return new Escena(await cargarTres(), caja); }
