// Lo común a todas las salas: escena propia, cámara que encuadra dentro de un rectángulo de pantalla, cartas, sobres y figuras.
import { Pieza, type Puesto } from "../../mesa/escena";
import type { Vivo } from "../figuras";
import type { Taller } from "../local";
import type { Naipe, Piezas, Sobre } from "../piezas3d";
import type { CartaAlbum } from "../../coleccionDatos";
import type { Local } from "./sitio";
export type T3 = any;
export interface Rect { x: number; y: number; w: number; h: number }
export interface Toma { t: [number, number, number]; w: number; h: number; e: number; a?: number; f: number }
export type Forma = "ancho" | "alto" | "bajo";
export class Muneco extends Pieza { g: T3; vivo: Vivo | null = null; gesto = "reposo"; bucle = false; toca(q: string, bucle = false) { this.gesto = q; this.bucle = bucle; this.vivo?.tocar(q as never, { bucle } as never); } }
/** Lo que comparten las salas. */
export interface Mundo {
  T: T3; t: Taller; R: T3; C: T3; P: Piezas; L: Local; chico: boolean; quieto: boolean; /** Ya se salió de la tienda: lo que llegue tarde no toca nada. */ cerrado: boolean; W: number; H: number; forma: Forma; todo: CartaAlbum[];
  viste(n: Naipe, c: CartaAlbum, grande?: boolean): Promise<void>; ficha(n: Naipe, c: CartaAlbum | null): Promise<void>; creaFigura(id: string, escala: number): Promise<Vivo | null>;
  panel(html: string, r: Rect | null, clase?: string): void; flechas(a: Rect | null, b?: Rect): void; filtros(html: string, r: Rect | null): void; extra(html: string, clase?: string): void; aviso(t: string): void; ir(s: string, dir?: number): void;
}
export const vuelta = (n: number, de: number) => (n % de + de) % de, pesos = (n: number) => n.toLocaleString("es-MX");
export const limpio = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), mayus = (s: string) => s.replace(/^./, c => c.toUpperCase());
export const boton = (acc: string, texto: string, tecla = "", clase = "") => `<button data-a="${acc}" class="${clase}">${tecla ? `<kbd>${tecla}</kbd>` : ""}<span>${texto}</span></button>`;

export abstract class Sala {
  readonly S: T3; cam: any; meta: any; naipes: { n: Naipe; gira: number }[] = []; sobres: Sobre[] = []; /** Lo demás que se puede tocar. */ objetos: { g: T3; toca: () => void }[] = []; munecos = new Map<string, Muneco>(); tiempo = 0; lupa = false; girada = false; /** Gira por donde se le diga, aunque no sea lo más corto. */ recta = false; cielo: T3; foco: T3; protected centro = { x: 0, y: 0 }; private niebla!: [number, number];
  constructor(readonly m: Mundo, fondo: string, niebla?: [number, number]) {
    const { T, t } = m, c = { t: new T.Vector3(), d: 10, e: 0, a: 0, f: 40, ox: 0, oy: 0 }; this.S = new T.Scene(); this.S.background = t.color(fondo); this.S.environment = t.reflejos(); if (niebla) this.S.fog = new T.Fog(t.color(fondo), ...(this.niebla = niebla)); this.cam = c; this.meta = { ...c, t: new T.Vector3() };
  }
  /** Luz principal con sombra, más un relleno. */
  luces(cielo: number, foco: number, color: string, de: [number, number, number], a: [number, number, number], angulo = .5) {
    const { T, chico } = this.m; this.cielo = new T.HemisphereLight("#cfdcff", "#3a2a1c", cielo); const l = this.foco = new T.SpotLight(color, foco, 40, angulo, .7, 1); l.position.set(...de); l.target.position.set(...a); l.castShadow = true; l.shadow.mapSize.setScalar(chico ? 1024 : 2048); l.shadow.bias = -.0004; l.shadow.normalBias = .03; l.shadow.radius = 5; this.S.add(this.cielo, l, l.target); return l;
  }
  punto(color: string, fuerza: number, x: number, y: number, z: number, lejos = 10) { const l = new this.m.T.PointLight(color, fuerza, lejos, 1.6); l.position.set(x, y, z); this.S.add(l); return l; }
  naipe(g: T3, q: Puesto, gira = 0) { const n = this.m.P.naipe(g, q); this.naipes.push({ n, gira }); return n; }
  sobre(g: T3, q: Puesto, k: number) { const s = this.m.P.sobre(g, q, k); this.sobres.push(s); return s; }
  figura(id: string, clave: string, padre: T3, en: Puesto, escala = 2.15) {
    const k = clave + id; let m = this.munecos.get(k); if (m) return m; m = new Muneco(en); m.duro = 60; m.g = new this.m.T.Group(); padre.add(m.g); this.munecos.set(k, m); const yo = m;
    void this.m.creaFigura(id, escala).then(w => { if (!w) return; yo.g.add(w.obj); yo.vivo = w; yo.toca(yo.gesto, yo.bucle); }); return m;
  }
  /** La caja del mundo `o` queda dentro del rectángulo `r` de la pantalla, sea cual sea su forma. */
  encuadra(o: Toma, r: Rect, ya = false) {
    const { W, H } = this.m, tan = Math.tan(o.f * Math.PI / 360), M = this.meta; M.t.set(...o.t); M.d = Math.max(o.h / (2 * tan) * H / r.h, o.w / (2 * tan) * H / r.w); M.e = o.e; M.a = o.a ?? 0; M.f = o.f; this.centro = { x: r.x + r.w / 2, y: r.y + r.h / 2 }; M.ox = W / 2 - this.centro.x; M.oy = H / 2 - this.centro.y; if (this.S.fog) { const mas = Math.max(0, M.d - 11); this.S.fog.near = this.niebla[0] + mas; this.S.fog.far = this.niebla[1] + mas; } if (ya) this.cam = { ...M, t: this.cam.t.copy(M.t) };
  }
  /** Dónde cae un punto de la pantalla sobre el plano z, y cuántas unidades mide ahí un pixel. */
  en(px: number, py: number, z: number) {
    const M = this.meta, H = this.m.H, tan = Math.tan(M.f * Math.PI / 360), u = (px - this.centro.x) / (H / 2) * tan, v = -(py - this.centro.y) / (H / 2) * tan, sa = Math.sin(M.a), ca = Math.cos(M.a), se = Math.sin(M.e), ce = Math.cos(M.e);
    const o = [M.t.x + sa * ce * M.d, M.t.y + se * M.d, M.t.z + ca * ce * M.d], rx = -sa * ce + ca * u - sa * se * v, ry = -se + ce * v, rz = -ca * ce - sa * u - ca * se * v, k = (z - o[2]!) / rz; return { x: o[0]! + rx * k, y: o[1]! + ry * k, z, u: 2 * tan * k / H };
  }
  /** Una carta (1 × 1.4) del tamaño de un rectángulo de pantalla. */
  cabe(r: Rect, z: number, mas: Partial<Puesto> = {}, w = 1, h = 1.4): Puesto { const p = this.en(r.x + r.w / 2, r.y + r.h / 2, z); return { x: p.x, y: p.y, z, rx: -this.meta.e, ry: this.girada ? Math.PI : 0, s: Math.min(r.w / w, r.h / h) * p.u, ...mas }; }
  /** La carta elegida, ampliada a toda la pantalla. */
  enLupa(): Puesto { const { W, H } = this.m, z = this.meta.t.z + this.meta.d * .55; return this.cabe({ x: 12, y: 12, w: W - 24, h: H - (H < 480 ? 24 : 96) }, z); }
  /** Hay una charola abierta: las flechas y A son suyas. */ get captura() { return false; }
  abstract arma(ya?: boolean): void;
  mueve(_dx: number, _dy: number) {}
  accion(a: string, _v?: string) { if (a === "girar") { this.girada = !this.girada; this.arma(); } else if (a === "ampliar") { this.lupa = !this.lupa; if (!this.lupa) this.girada = false; this.arma(); } }
  /** B: cierra lo que esté abierto. Devuelve falso si ya no hay nada que cerrar. */
  atras(): boolean { if (this.lupa) { this.accion("ampliar"); return true; } return false; }
  encuadra_ya() { this.cam = { ...this.meta, t: this.cam.t.copy(this.meta.t) }; }
  toca(_n: Naipe) {}
  entra() {} sale() {}
  vive(_dt: number, _ya: boolean) {}
  anda(dt: number, ya: boolean) {
    const { C, P, quieto, W, H } = this.m, c = this.cam, M = this.meta, k = ya ? 1 : 1 - Math.exp(-dt * 4.2), t = this.tiempo += dt; c.t.lerp(M.t, k); let da = M.a - c.a; if (!this.recta) da -= Math.round(da / 6.2832) * 6.2832; c.a += da * k; for (const q of ["d", "e", "f", "ox", "oy"]) c[q] += (M[q] - c[q]) * k;
    const a = c.a + (quieto || this.lupa ? 0 : Math.sin(t * .35) * .008), r = Math.cos(c.e) * c.d; C.fov = c.f; C.aspect = W / H; C.position.set(c.t.x + Math.sin(a) * r, c.t.y + Math.sin(c.e) * c.d, c.t.z + Math.cos(a) * r); C.lookAt(c.t); C.setViewOffset(W, H, c.ox, c.oy, W, H); C.updateProjectionMatrix();
    const n = Math.min(30, Math.max(1, Math.ceil(dt / .016))), paso = (q: Pieza) => { for (let i = 0; i < (ya ? 1 : n); i++) if (!q.anda(Math.min(dt / n, .02), ya)) break; };
    for (const { n: q, gira } of this.naipes) { paso(q); q.luz += (q.luzMeta - q.luz) * k; P.pon(q, t); q.grupo.visible = q.p[6]! > .01; if (gira && !quieto) { q.grupo.rotation.y += Math.sin(t * .9) * .3 * gira; q.grupo.rotation.x += Math.sin(t * .7) * .06 * gira; } }
    for (const s of this.sobres) { paso(s); const [x, y, z, rx, ry, rz, e] = s.p as number[], f = s.flota && !quieto; s.grupo.position.set(x, y! + (f ? Math.sin(t * 1.6) * .03 : 0), z); s.grupo.rotation.set(rx!, ry! + (f ? Math.sin(t * .8) * .22 : 0), rz!); s.grupo.scale.setScalar(Math.max(.001, e!)); s.grupo.visible = e! > .01; }
    for (const m of this.munecos.values()) { paso(m); const [x, y, z, , ry, , e] = m.p as number[]; m.g.position.set(x, y, z); m.g.rotation.y = ry; m.g.scale.setScalar(Math.max(.001, e!)); m.g.visible = e! > .02; if (m.g.visible) m.vivo?.update(Math.min(dt, .1)); }
    this.vive(dt, ya);
  }
}
