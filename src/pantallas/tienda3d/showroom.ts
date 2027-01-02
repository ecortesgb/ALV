// La Tienda en vivo: cámara, luces y todo lo que se mueve dentro del local (local.ts pone los muros, piezas3d.ts los sobres y cartas,
// figuras.ts las minifiguras, apertura.ts la mesa donde se abren los sobres). Cada pieza es un resorte y cada lugar, un grupo de la rotonda.
import { movimientoReducido } from "../../app/preferencias";
import { cargarTres } from "../../foro/Foro";
import type { Plano } from "../../personajes/tipos";
import { Pieza, type Puesto, type T3 } from "../mesa/escena";
import { Efectos } from "./efectos";
import { cargarMotor, gestoDe, type Vivo } from "./figuras";
import { anguloDe, construye, LUGARES, MESA, PUESTOS, RADIO, TAMBOR, Taller, type Local, type Lugar } from "./local";
import { ALTO, entre, Piezas, type Naipe, type Sobre } from "./piezas3d";

/** Lo que ocupa cada lugar: centro (x, y, z), ancho, alto y desde qué altura se mira. */
interface Toma { x?: number; y: number; z: number; w: number; h: number; e: number; g?: number }
const TOMAS: Readonly<Record<Lugar, readonly [Toma, Toma]>> = {
  sobres: [{ y: 2.42, z: .3, w: 7.6, h: 4.5, e: .1 }, { y: 2.5, z: .3, w: 4.25, h: 5.3, e: .12 }],
  personajes: [{ y: 1.95, z: .6, w: 8.2, h: 4.1, e: .15 }, { y: 2.15, z: .6, w: 4.3, h: 4.6, e: .15 }],
  artes: [{ y: 2.35, z: .2, w: 7, h: 4.9, e: .07 }, { y: 2.55, z: .2, w: 4.2, h: 5.4, e: .07 }],
  tacticas: [{ y: 2.35, z: .2, w: 6.8, h: 4.7, e: .1 }, { y: 2.6, z: .4, w: 4.1, h: 5.4, e: .12 }],
  album: [{ y: 1.9, z: 0, w: 5, h: 4, e: .22 }, { y: 1.9, z: 0, w: 3.6, h: 4.4, e: .22 }],
};
export type Golpe = { tipo: "sobre" | "figura" | "arte" | "tactica" | "carta"; k: number } | { tipo: "lugar"; k: number };
export interface Quien { id: string; plano: Plano | null; /** Dibujo de respaldo si no hay figura. */ carta: () => Promise<HTMLCanvasElement> }
class Muneco extends Pieza { grupo: T3; vivo: Vivo | null = null; carta: Naipe | null = null; caja: T3; estado: "pide" | "listo" = "pide"; usado = 0; quien!: Quien; saludo = false }
const CAMPO = 36;

export class Showroom {
  readonly t: Taller; readonly piezas: Piezas; readonly ef: Efectos; readonly local: Local; readonly sobres: Sobre[] = [];
  readonly S: T3; readonly C: T3; private R: T3; private lz: HTMLCanvasElement; private ro: ResizeObserver; ancho = 1; alto = 1; readonly chico: boolean;
  lugar: Lugar = "sobres"; k = 1; tiempo = 0; private margen = { arr: 70, aba: 150, izq: 0, der: 0 }; readonly camara = new Pieza({ x: 0, y: 3.2, z: 2, rx: .34, ry: .75, s: 15 }); private off = new Pieza({ x: 0, y: 0, z: 0, s: 1 });
  /** Luz del local (1 = abierto, 0 = a oscuras) y del foco de la mesa. */ luz = 1; luzMeta = 1; focoMesa = 0; focoMeta = 0; private sol: T3; private cielo: T3; private foco: T3; readonly foco2: T3; temblor = 0;
  private mira = { x: 0, y: 0, dx: 0, dy: 0 }; private corre = 0; private antes = 0; private fin = false; private relojes: { t: number; f: () => void }[] = []; private rayo: T3; private zonas: T3[] = []; encima: Golpe | null = null;
  /** Lo que avanza aparte (la apertura). */ extra: ((t: number, ya: boolean) => void) | null = null; libre = false; tomaFija: (() => { x: number; y: number; z: number; w: number; h: number; e: number; a: number }) | null = null; golpesExtra: (() => [T3, Golpe][]) | null = null;
  private gente: Quien[] = []; private quien = 0; private munecos = new Map<string, Muneco>(); private cola = Promise.resolve(); private vuelta = 0;
  private artes: { n: Naipe; clave: string }[] = []; private arteK = -1; private marcos: T3[] = [];
  private tacticas: Naipe[] = []; private tacK = -1; private giroT = 0; private giroMeta = 0; private tapaMeta = 0; private tapaV = 0;

  constructor(private T: T3, private caja: HTMLElement) {
    this.chico = Math.min(innerWidth, innerHeight) < 600; const chico = this.chico, R = this.R = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); this.lz = R.domElement; this.lz.className = "cmz-lienzo"; caja.append(this.lz);
    R.setPixelRatio(Math.min(devicePixelRatio || 1, chico ? 1.75 : 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    const S = this.S = new T.Scene(); S.background = new T.Color("#0b1530").convertSRGBToLinear(); this.C = new T.PerspectiveCamera(CAMPO, 1, .1, 60); this.rayo = new T.Raycaster(); this.t = new Taller(T, R); S.environment = this.t.reflejos();
    S.add(this.cielo = new T.HemisphereLight("#dfe8ff", "#8a6a48", .5)); const sol = this.sol = new T.DirectionalLight("#fff0d4", 1.35); sol.castShadow = true; sol.shadow.mapSize.setScalar(chico ? 1024 : 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; sol.shadow.radius = 4; const o = sol.shadow.camera; o.left = o.bottom = -6.5; o.right = o.top = 6.5; o.near = 1; o.far = 24; S.add(sol, sol.target);
    this.foco = new T.SpotLight("#ffe6b8", 1.5, 14, .62, .7, 1.4); S.add(this.foco, this.foco.target); this.foco2 = new T.SpotLight("#fff3dc", 0, 16, .6, .75, 1.2); this.foco2.position.set(0, 8.2, MESA.z + .6); this.foco2.target.position.set(0, MESA.y, MESA.z); S.add(this.foco2, this.foco2.target);
    this.local = construye(this.t, S, chico); this.piezas = new Piezas(this.t); this.ef = new Efectos(this.t, S, chico, MESA);
    for (let k = 0; k < 3; k++) this.sobres.push(this.piezas.sobre(this.local.lugar.sobres, { x: (k - 1) * 2.75, y: 9, z: 0, s: .6 }, k));
    for (const l of LUGARES) { const m = new T.Mesh(new T.BoxGeometry(5.6, 6, 4), new T.MeshBasicMaterial({ visible: false })); m.position.set(0, 3, -1.2); this.local.lugar[l].add(m); this.zonas.push(m); }
    this.ro = new ResizeObserver(() => { this.mide(); this.acomoda(true); }); this.ro.observe(caja); this.mide(); this.acomoda(true); document.addEventListener("visibilitychange", this.despierta); this.pide();
  }
  get deAlto() { return this.ancho < this.alto * .95; }
  private despierta = () => { if (!document.hidden) { this.antes = performance.now(); this.pide(); } };
  luego(s: number, f: () => void) { this.relojes.push({ t: movimientoReducido() ? Math.min(s, .05) : s, f }); this.pide(); }
  calla() { this.relojes = []; }

  // ---------- Cámara ----------
  private mide() { this.ancho = this.caja.clientWidth || 1; this.alto = this.caja.clientHeight || 1; this.R.setSize(this.ancho, this.alto, false); }
  /** Lo que tapan la cabecera y los botones, en píxeles. */
  deja(m: { arr: number; aba: number; izq: number; der: number }) { this.margen = m; this.encuadra(); this.pide(); }
  ve(l: Lugar) { if (l === this.lugar) return; this.lugar = l; this.encuadra(); this.pide(); }
  encuadra(ya = false) {
    const m = this.margen, W = this.ancho, A = this.alto, w = Math.max(80, W - m.izq - m.der), h = Math.max(80, A - m.arr - m.aba), tan = Math.tan(CAMPO * Math.PI / 360), an = anguloDe(this.lugar), f = this.tomaFija?.();
    const q = f ?? (() => { const o = TOMAS[this.lugar][this.deAlto ? 1 : 0], x = o.x ?? 0; return { x: Math.sin(an) * RADIO + x * Math.cos(an) - o.z * Math.sin(an), y: o.y, z: RADIO - Math.cos(an) * RADIO + x * Math.sin(an) + o.z * Math.cos(an), w: o.w, h: o.h, e: o.e, a: -an }; })();
    const d = Math.max(q.h / (2 * tan) * A / h, q.w / (2 * tan) * A / w); this.camara.duro = f ? 26 : 15; this.camara.va({ x: q.x, y: q.y, z: q.z, rx: q.e, ry: q.a, s: d }); this.off.duro = 40; this.off.va({ x: (m.der - m.izq) / 2, y: (m.aba - m.arr) / 2, z: 0, s: 1 }); if (ya) { this.camara.p = [...this.camara.d]; this.off.p = [...this.off.d]; }
  }
  /** Reparte todo según el lugar elegido y la forma de la pantalla. */
  acomoda(ya = false) {
    const p = this.deAlto, L = this.local, lado = p ? 1.42 : 2.75, zl = p ? -1.5 : -.75;
    L.columnas.forEach((c, i) => c.position.set((i ? 1 : -1) * lado, 0, zl)); if (!this.libre) this.poneSobres();
    for (const g of L.gradas) { g.g.visible = !p || g.d < 2; const q = this.puesto(g.d * g.lado); g.g.position.set(q.x, 0, q.z); }
    L.tambor.position.set(p ? 0 : TAMBOR.x, 0, p ? -1.5 : TAMBOR.z); L.base.position.copy(L.tambor.position); L.atril.position.set(p ? 0 : 1.35, 0, p ? 1.5 : .55);
    this.poneGente(); this.poneArtes(ya); this.poneTacticas(ya); this.encuadra(ya); this.off.p = [...this.off.d]; this.pide();
  }
  poneSobres() { const p = this.deAlto, lado = p ? 1.42 : 2.75, orden = [(this.k + 2) % 3, this.k, (this.k + 1) % 3]; orden.forEach((k, i) => { const s = this.sobres[k]!; s.duro = 70; s.flota = i === 1 ? 1 : .45; s.giroMeta = 0; s.va(i === 1 ? { x: 0, y: 2.5, z: .25, s: 1.02 } : { x: (i - 1) * lado, y: p ? 2.5 : 2.34, z: p ? -1.5 : -.75, ry: (1 - i) * .32, s: p ? .62 : .66 }); }); }
  elige(k: number) { this.k = k; this.poneSobres(); this.pide(); }
  /** El ratón asoma la cámara (−1 a 1). */
  asoma(x: number, y: number) { this.mira.dx = x; this.mira.dy = y; this.pide(); }

  // ---------- Personajes ----------
  private puesto(d: number) { const a = Math.min(3, Math.abs(d)), q = PUESTOS[Math.min(a, 2)]!, p = this.deAlto, x = p ? [0, 1.35, 2.6][Math.min(a, 2)]! : q.x, z = p && a === 1 ? -.7 : q.z; return { x: Math.sign(d) * (x + (a > 2 ? 1.4 : 0)), y: a > 2 ? .2 : q.y, z: a > 2 ? -2.6 : z }; }
  ponGente(l: Quien[], i: number, gira = true) { const antes = this.gente[this.quien]?.id; this.gente = l; this.quien = i; if (gira && antes !== l[i]?.id) this.vuelta = 0; this.poneGente(); this.pide(); }
  private poneGente() {
    const n = this.gente.length; if (!n) return; const ver = this.deAlto ? 1 : 2, ids = new Map<string, number>();
    for (const d of [0, 1, -1, 2, -2]) if (Math.abs(d) <= ver && Math.abs(d) < n) { const q = this.gente[((this.quien + d) % n + n) % n]!; if (!ids.has(q.id)) ids.set(q.id, d); }
    for (const [id, m] of this.munecos) if (!ids.has(id)) { const lado = m.p[0]! < 0 ? -1 : 1, q = this.puesto(lado * 3); m.va({ x: q.x, y: q.y, z: q.z, s: .001 }); m.saludo = false; }
    for (const [id, d] of ids) {
      let m = this.munecos.get(id); const q = this.puesto(d), s = d ? .8 : 1.08, ry = d ? -Math.sign(d) * .3 : 0;
      if (!m) { const T = this.T, e = this.puesto(Math.sign(d) * 3); m = new Muneco(d ? { ...e, s: .001 } : { ...q, s: .001 }); m.quien = this.gente.find(x => x.id === id)!; m.grupo = new T.Group(); m.caja = new T.Mesh(new T.BoxGeometry(1.3, 2.3, .9), new T.MeshBasicMaterial({ visible: false })); m.caja.position.y = 1.1; m.grupo.add(m.caja); this.local.lugar.personajes.add(m.grupo); this.munecos.set(id, m); this.trae(m); }
      m.duro = 60; m.usado = this.tiempo; m.va({ ...q, ry, s }); if (!d && !m.saludo) { m.saludo = true; this.saluda(m, .45); } else if (d) m.saludo = false;
    }
    if (this.munecos.size > (this.chico ? 7 : 12)) for (const [id, m] of [...this.munecos].sort((a, b) => a[1].usado - b[1].usado)) { if (ids.has(id) || this.munecos.size <= (this.chico ? 5 : 9)) continue; m.vivo?.quitar?.(); if (m.carta) this.piezas.quita(m.carta); m.grupo.parent?.remove(m.grupo); this.munecos.delete(id); }
  }
  private saluda(m: Muneco, espera: number) { this.luego(espera, () => { const q = m.quien.plano, g = q && gestoDe(q); if (g && m.saludo) try { m.vivo?.tocar(g); } catch { /* sin ese gesto */ } }); }
  /** Vuelve a hacer su gesto o enseña su poder. */
  actua() { const m = this.munecos.get(this.gente[this.quien]?.id ?? ""), p = m?.quien.plano?.poderes?.[0]; if (!m?.vivo) return false; try { if (p && !m.caja.userData.poder) { m.caja.userData.poder = true; m.vivo.tocarExt(p.glb, p.clip, { hasta: p.hasta }); } else { m.caja.userData.poder = false; const g = m.quien.plano && gestoDe(m.quien.plano); if (g) m.vivo.tocar(g, { otra: true }); } } catch { return false; } this.pide(); return true; }
  private trae(m: Muneco) {
    this.cola = this.cola.then(async () => {
      if (this.fin || this.munecos.get(m.quien.id) !== m) return; const plano = m.quien.plano; let v: Vivo | null = null;
      if (plano) { const mo = await cargarMotor(); v = await mo?.crear(plano).catch(() => null) ?? null; }
      if (this.fin || this.munecos.get(m.quien.id) !== m) { v?.quitar?.(); return; }
      if (v) { m.vivo = v; const h = v.alto() || 2.7; v.obj.scale.multiplyScalar(2.15 / Math.max(2, h)); m.grupo.add(v.obj); if (m.saludo) this.saluda(m, .15); }
      else { const n = m.carta = this.piezas.naipe(m.grupo, { x: 0, y: 1.12, z: 0, s: 1.4 }); this.piezas.pon(n, 0); const lz = await m.quien.carta().catch(() => null); if (lz) this.piezas.cara(n, lz); }
      m.estado = "listo"; this.pide();
    }).catch(() => {});
  }
  get figuraLista() { return this.munecos.get(this.gente[this.quien]?.id ?? "")?.estado === "listo"; }

  // ---------- Artes ----------
  private clavo(k: number): Puesto { const p = this.deAlto, c = k % 4, f = k >> 2; return p ? { x: (c - 1.5) * .98, y: f ? 3.72 : 4.95, z: -3.02, s: .78 } : { x: [-2.42, -1.42, 1.42, 2.42][c]!, y: f ? 1.55 : 3.05, z: -3.02, s: .88 }; }
  /** Cuelga una página de la galería (hasta ocho) y deja la elegida en la peana. */
  ponArtes(l: { clave: string; carta: () => Promise<HTMLCanvasElement> }[], k: number) {
    const g = this.local.lugar.artes; if (!this.marcos.length) for (let i = 0; i < 8; i++) { const m = this.t.malla(this.t.bloque(1.14, 1.54, .1, .03), this.t.plastico("#e8a91b", { metalness: .75, roughness: .28 })), f = this.t.malla(this.t.bloque(1.04, 1.44, .1, .02), this.t.plastico("#17130d", { roughness: .8 }), 0, 0, .012); m.add(f); g.add(m); this.marcos.push(m); }
    if (l.map(a => a.clave).join() !== this.artes.map(a => a.clave).join()) {
      for (const a of this.artes) this.piezas.quita(a.n);
      this.artes = l.map((a, i) => { const q = this.clavo(i), n = this.piezas.naipe(g, { ...q, y: q.y, s: .001 }); n.clave = a.clave; n.duro = 90; n.va(q, i * .05); void a.carta().then(lz => { if (this.artes.some(x => x.n === n)) { this.piezas.cara(n, lz); this.pide(); } }, () => {}); return { n, clave: a.clave }; });
    }
    this.arteK = k; this.poneArtes(); this.pide();
  }
  async detalleArte(clave: string, lz: Promise<HTMLCanvasElement>) { const c = await lz.catch(() => null), a = this.artes.find(x => x.clave === clave); if (c && a) { this.piezas.cara(a.n, c); this.pide(); } }
  private poneArtes(ya = false) { this.marcos.forEach((m, i) => { const q = this.clavo(i); m.position.set(q.x, q.y, q.z - .07); m.scale.setScalar(q.s); m.visible = i < this.artes.length; }); this.artes.forEach((a, i) => { const q = this.clavo(i), si = i === this.arteK; a.n.duro = 75; a.n.va(si ? { x: 0, y: this.deAlto ? 1.92 : 2.12, z: .8, rx: -.05, s: this.deAlto ? 1.72 : 1.98 } : q); a.n.luzMeta = 0; if (ya) a.n.p = [...a.n.d]; }); }

  // ---------- Tácticas ----------
  private ranura(k: number): Puesto { const c = k % TAMBOR.columnas, f = Math.floor(k / TAMBOR.columnas), a = c / TAMBOR.columnas * Math.PI * 2, r = TAMBOR.radio - .01; return { x: Math.sin(a) * r, y: TAMBOR.y0 + .1 + (TAMBOR.filas - 1 - f) * TAMBOR.paso, z: Math.cos(a) * r, ry: a, s: .68 }; }
  async ponTacticas(l: (() => Promise<HTMLCanvasElement>)[], k: number) {
    if (this.tacticas.length) return; const T = this.T; l.forEach((_, i) => { const n = this.piezas.naipe(this.local.tambor, this.ranura(i)); n.grupo.children[0].visible = false; this.tacticas.push(n); this.piezas.pon(n, 0); }); void T;
    this.eligeTactica(k); const orden = l.map((_, i) => i).sort((a, b) => Math.abs(a % 11 - k % 11) - Math.abs(b % 11 - k % 11)); for (const i of orden) { if (this.fin) return; const lz = await l[i]!().catch(() => null); if (lz && !this.fin && this.tacticas[i]!.clave !== "grande") { this.piezas.cara(this.tacticas[i]!, lz); this.pide(); } }
  }
  eligeTactica(k: number) {
    const L = this.local; if (!this.tacticas.length) return; const pasa = (n: Naipe, a: T3) => { a.updateMatrixWorld(true); n.grupo.parent.updateMatrixWorld(true); a.attach(n.grupo); const o = n.grupo; n.p = [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x]; n.v.fill(0); };
    if (this.tacK >= 0 && this.tacK !== k) { const n = this.tacticas[this.tacK]!; pasa(n, L.tambor); const r = this.ranura(this.tacK); while (n.p[4]! - r.ry! > Math.PI) n.p[4]! -= Math.PI * 2; while (n.p[4]! - r.ry! < -Math.PI) n.p[4]! += Math.PI * 2; n.duro = 80; n.va(r); }
    if (this.tacK !== k) { pasa(this.tacticas[k]!, L.lugar.tacticas); this.tacticas[k]!.p[4]! += Math.PI * 2; } this.tacK = k; const meta = -(k % TAMBOR.columnas) / TAMBOR.columnas * Math.PI * 2 + (this.deAlto ? 0 : .25), v = Math.PI * 2; this.giroMeta = meta + Math.round((this.giroT - meta) / v) * v; this.poneTacticas(); this.pide();
  }
  detalleTactica(k: number, lz: Promise<HTMLCanvasElement>) { void lz.then(c => { const n = this.tacticas[k]; if (n && !this.fin) { n.clave = "grande"; this.piezas.cara(n, c); this.pide(); } }, () => {}); }
  private poneTacticas(ya = false) { const n = this.tacticas[this.tacK]; if (!n) return; const a = this.local.atril.position, s = this.deAlto ? 1.5 : 1.8; n.duro = 75; n.va({ x: a.x, y: .62 + .7 * s, z: a.z + .1, rx: -.06, s }); if (ya) n.p = [...n.d]; }

  /** Punto del mundo donde está lo elegido. */
  private enfrente() { const a = this.local.atril.position, q = { album: [0, 2, .4], sobres: [0, 2.5, .25], personajes: [0, 1.6, 1.1], artes: [0, 2.1, .8], tacticas: [a.x, 1.8, a.z] }[this.lugar] as [number, number, number], g = this.local.lugar[this.lugar]; g.updateMatrixWorld(true); return g.localToWorld(new this.T.Vector3(...q)); }
  /** Lo comprado se celebra en su lugar: destello, chispas y studs dorados. */
  celebra(color: string) { const q = this.enfrente(); this.ef.brilla(q.x, q.y, q.z, color, .8, .8); this.ef.rafaga(q.x, q.y, q.z, color, { n: 110, fuerza: 3, radio: .9 }); this.ef.onda(q.x, .05, q.z, color, 2.6, .8); this.ef.dorados(q.x, q.y + .6, q.z, 14); this.temblor = .35; if (this.lugar === "personajes") this.actua(); for (const n of [this.artes[this.arteK]?.n, this.tacticas[this.tacK]]) if (n && (this.lugar === "artes" || this.lugar === "tacticas")) n.v[4]! += 9; this.pide(); }

  // ---------- Dedos ----------
  toca(x: number, y: number): Golpe | null {
    this.rayo.setFromCamera(new this.T.Vector2(x / this.ancho * 2 - 1, 1 - y / this.alto * 2), this.C); const l: [T3, Golpe][] = [];
    if (this.golpesExtra) l.push(...this.golpesExtra());
    else { if (this.lugar === "sobres") this.sobres.forEach((s, k) => s.cuerpo.children.forEach((m: T3) => l.push([m, { tipo: "sobre", k }])));
      if (this.lugar === "personajes") for (const [id, m] of this.munecos) { const k = this.gente.findIndex(q => q.id === id); if (k >= 0 && m.d[6]! > .1) l.push([m.caja, { tipo: "figura", k }]); }
      if (this.lugar === "artes") this.artes.forEach((a, k) => l.push([a.n.cara, { tipo: "arte", k }])); if (this.lugar === "tacticas") this.tacticas.forEach((n, k) => l.push([n.cara, { tipo: "tactica", k }]));
      this.zonas.forEach((m, k) => { if (LUGARES[k] !== this.lugar) l.push([m, { tipo: "lugar", k }]); }); if (this.lugar === "album") l.push([this.zonas[0], { tipo: "lugar", k: 0 }]); }
    const h = this.rayo.intersectObjects(l.map(p => p[0]), false)[0]; return h ? l.find(p => p[0] === h.object)![1] : null;
  }
  apunta(x: number, y: number): Golpe | null { const g = this.encima = this.toca(x, y); return g; }

  // ---------- Dibujo ----------
  abreLibro(a: number) { this.tapaMeta = a; this.pide(); }
  pide() { if (!this.corre && !this.fin) { this.antes = performance.now(); this.corre = requestAnimationFrame(t => this.cuadro(t)); } }
  /** Un cuadro; `salto` fuerza el tiempo (para probar con el panel oculto). */
  cuadro(ahora: number, salto?: number) {
    if (salto === undefined) this.corre = 0; if (this.fin) return; const ya = movimientoReducido(), total = salto ?? entre((ahora - this.antes) / 1000, .001, .1); this.antes = ahora; const pasos = Math.ceil(total / .012), t = total / pasos, L = this.local;
    for (let i = 0; i < pasos; i++) {
      for (const r of [...this.relojes]) if ((r.t -= t) <= 0) { this.relojes.splice(this.relojes.indexOf(r), 1); r.f(); }
      this.camara.anda(t, ya); this.off.anda(t, ya); for (const s of this.sobres) { s.anda(t, ya); s.giro += (s.giroMeta - s.giro) * Math.min(1, t * 9); } for (const m of this.munecos.values()) m.anda(t, ya); for (const a of this.artes) a.n.anda(t, ya); for (const n of this.tacticas) n.anda(t, ya);
      this.giroT += (this.giroMeta - this.giroT) * Math.min(1, t * 5); this.tapaV += (this.tapaMeta - this.tapaV) * Math.min(1, t * 5); this.luz += (this.luzMeta - this.luz) * Math.min(1, t * 4.5); this.focoMesa += (this.focoMeta - this.focoMesa) * Math.min(1, t * 5); this.temblor = Math.max(0, this.temblor - t * 1.6);
      for (const e of ["x", "y"] as const) this.mira[e] += (this.mira[`d${e}`] - this.mira[e]) * Math.min(1, t * 5); this.extra?.(t, ya); this.tiempo += t;
    }
    const T = this.tiempo, [x, y, z, el, az, , d] = this.camara.p as [number, number, number, number, number, number, number], C = this.C, W = this.ancho, A = this.alto, q = ya ? 0 : 1, e = el + this.mira.y * .035 * q + Math.sin(T * .31) * .006 * q, a = az + this.mira.x * .07 * q + Math.sin(T * .23) * .01 * q, tb = this.temblor * .07 * q;
    C.aspect = W / A; C.position.set(x + Math.sin(a) * Math.cos(e) * d + Math.sin(T * 71) * tb, y + Math.sin(e) * d + Math.sin(T * 83) * tb, z + Math.cos(a) * Math.cos(e) * d); C.lookAt(x, y, z); C.setViewOffset(W, A, this.off.p[0]!, this.off.p[1]!, W, A); C.updateProjectionMatrix(); C.updateMatrixWorld();
    const f = this.luz; this.R.toneMappingExposure = .12 + f * 1.0; this.sol.intensity = 1.02 * f + .05; this.cielo.intensity = .1 + .3 * f; this.sol.position.set(x + Math.sin(az - .55) * 7, 9.5, z + Math.cos(az - .55) * 7); this.sol.target.position.set(x, .6, z); this.foco.position.set(x + Math.sin(az + .5) * 5, 7.4, z + Math.cos(az + .5) * 5); this.foco.target.position.set(x, 1.6, z); this.foco.intensity = 2.3 * f; this.foco2.intensity = this.focoMesa; for (const l of [this.sol, this.foco, this.foco2]) l.target.updateMatrixWorld();
    for (const l of L.luces) { const m = l.material; m.userData.o ??= m.opacity; if (m.transparent) m.opacity = m.userData.o * f; else { m.userData.c ??= m.color.clone(); m.color.copy(m.userData.c).multiplyScalar(.1 + .9 * f); } }
    L.polvo.rotation.y = Math.sin(T * .05) * .04; L.polvo.position.y = Math.sin(T * .17) * .25; L.polvo.material.opacity = .5 * f;
    for (const s of this.sobres) { const [X, Y, Z, rx, ry, rz, S] = s.p as [number, number, number, number, number, number, number], fl = ya ? 0 : s.flota, el0 = s.k === this.k, tt = T + s.k * 1.7, cerca = !this.libre && this.encima?.tipo === "sobre" && this.encima.k === s.k ? 1.05 : 1, tr = s.tiembla; s.grupo.position.set(X + Math.sin(T * 67) * .025 * tr, Y + Math.sin(tt * 1.5) * .055 * fl, Z); s.grupo.rotation.set(rx + (el0 ? this.mira.y * .14 * q : 0), ry + s.giro + Math.sin(tt * .8) * .2 * fl + (el0 ? this.mira.x * .28 * q : 0), rz + Math.sin(T * 59) * .035 * tr); s.grupo.scale.setScalar(Math.max(.001, S * cerca)); s.grupo.visible = S > .01; if (s.vuela > 0) { s.vuela += total; const v = s.vuela; s.tira.position.set(v * 2.2, v * 2.4 - v * v * 5, v * 1.2); s.tira.rotation.set(v * 3, v * 2, -v * 4); s.tira.visible = v < 1.4; if (v > 1.4) s.vuela = 0; } }
    const giro = ya ? 0 : Math.sin(this.vuelta += total * .5) * .5; for (const [id, m] of this.munecos) { const el0 = this.gente[this.quien]?.id === id, [X, Y, Z, , ry, , S] = m.p as [number, number, number, number, number, number, number], c = this.encima?.tipo === "figura" && this.gente[this.encima.k]?.id === id && !el0 ? 1.05 : 1; m.grupo.visible = S > .02; if (!m.grupo.visible) continue; m.grupo.position.set(X, Y, Z); m.grupo.rotation.y = ry + (el0 ? giro : 0); m.grupo.scale.setScalar(S * c); if (this.lugar === "personajes") try { m.vivo?.update(Math.min(total, .05)); } catch { /* un clip que falló no tira la Tienda */ } } for (const g of L.giran) g.rotation.y = giro;
    L.tambor.rotation.y = this.giroT; this.artes.forEach((o, k) => { this.piezas.pon(o.n, T); if (k === this.arteK && !ya) { o.n.grupo.rotation.y += Math.sin(T * .7) * .12 + this.mira.x * .14; o.n.grupo.position.y += Math.sin(T * 1.3) * .02; } else if (this.encima?.tipo === "arte" && this.encima.k === k) o.n.grupo.position.z += .1; });
    this.tacticas.forEach((n, k) => { this.piezas.pon(n, T); if (k === this.tacK && !ya) { n.grupo.rotation.y += Math.sin(T * .7) * .14 + this.mira.x * .14; n.grupo.position.y += Math.sin(T * 1.3) * .025; } });
    L.tapa.rotation.y = -this.tapaV * 2.6; this.ef.anda(total, C); this.R.render(this.S, C);
    if (salto === undefined && !document.hidden && !this.corre) { if (ya && !this.relojes.length && !this.extra) { /* quieto: solo se dibuja al cambiar algo */ } else this.corre = requestAnimationFrame(n => this.cuadro(n)); }
  }
  enPantalla(x: number, y: number, z: number) { const v = new this.T.Vector3(x, y, z).project(this.C); return { x: (v.x + 1) / 2 * this.ancho, y: (1 - v.y) / 2 * this.alto }; }
  anchoSobre() { const s = this.sobres[this.k]!, p = s.p, a = this.enPantalla(p[0]! - .82 * p[6]!, p[1]!, p[2]!), b = this.enPantalla(p[0]! + .82 * p[6]!, p[1]!, p[2]!); return Math.max(60, b.x - a.x); }
  get altoSobre() { return ALTO; }
  cierra() {
    this.fin = true; cancelAnimationFrame(this.corre); this.ro.disconnect(); document.removeEventListener("visibilitychange", this.despierta); for (const m of this.munecos.values()) m.vivo?.quitar?.(); this.piezas.cierra();
    this.S.traverse((m: T3) => { m.geometry?.dispose(); for (const k of [m.material].flat()) { k?.map?.dispose(); k?.dispose?.(); } }); this.S.environment?.dispose(); this.R.dispose(); this.R.forceContextLoss?.(); this.lz.remove();
  }
}
export async function abreShowroom(caja: HTMLElement): Promise<Showroom> { await Promise.all([cargarTres(), document.fonts?.load('italic 800 80px "Barlow Condensed"').catch(() => {})]); return new Showroom((window as unknown as { THREE: T3 }).THREE, caja); }
