// Los otros tres lugares del escenario largo del menú (1 ene 2027): la mesa de Colección, el podio de Ranking y la pared de
// Logros. Enseñan lo tuyo (muestras.ts). Los arma lugares.ts, que les presta su taller.
import { TROFEOS } from "../pantallas/ranking/trofeos3d";
import { Taller } from "../pantallas/tienda3d/local";
import { muestras, type Muestras } from "./muestras";
import { lugarX } from "./vista";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type G = any;
export type Ficha = readonly [number, number, number, number, number?];
export interface Kit {
  T: G; R: G; pobre: boolean; focos: G[]; perno: G;
  grupo(x: number): G; plast(c: number, o?: object): G; luz(c: number): G;
  malla(g: G, geo: unknown, m: unknown, x: number, y: number, z: number, sombra?: boolean): G;
  piezas(g: G, geo: unknown, l: readonly Ficha[], m?: unknown): G;
  bloque(w: number, h: number, d: number, r: number): unknown;
  deLienzo(w: number, h: number, f: (c: CanvasRenderingContext2D) => void): G; suelta(x: G): void;
  imagen(url: string): Promise<HTMLImageElement>; urlArte(r: string): string; letra(px: number): string; vivo(): boolean;
}
export interface Galerias { grupos: G[]; cuelga(): void; anima(t: number): void }

const NOCHE = 0x1b1d33, CREMA = 0xfff3dc, AMAR = 0xffc61a, AZUL = 0x2f6bff, CIAN = 0x2ee6d6, ROJO = 0xe8242f, ROSA = 0xff3f8e;

export function crearGalerias(k: Kit): Galerias {
  const { T, malla, piezas, plast, bloque } = k, coleccion = k.grupo(lugarX(3)), ranking = k.grupo(lugarX(4)), logros = k.grupo(lugarX(5));
  const visto: Partial<Record<keyof Muestras, unknown>> = {}, nuevo = (c: keyof Muestras) => visto[c] !== muestras[c] && ((visto[c] = muestras[c]), true);
  /** Cambia la imagen de un cuadro y suelta la anterior. */
  const viste = (m: G, lz: HTMLCanvasElement) => { k.suelta(m.map); m.map = k.deLienzo(lz.width, lz.height, c => c.drawImage(lz, 0, 0)); m.color.set(0xffffff); m.needsUpdate = true; k.R.initTexture(m.map); };

  // ---------- Colección: el álbum y tus mejores cartas en abanico ----------
  const mano: G[] = [], dorso = new T.MeshBasicMaterial({ color: new T.Color(0x2b3a8c).convertSRGBToLinear() });
  {
    const g = coleccion, Z = 1.5, filas: Ficha[] = [], pernos: Ficha[] = [];
    for (let y = 0; y < 2; y++) for (let x = 0; x < 5; x++) filas.push([(x - 2) * .9, .25 + y * .5, Z, (x + y) & 1 ? AZUL : 0x2350d8]);
    for (const x of [-2, -1, 0, 1, 2]) for (const q of [-.22, .22]) pernos.push([x * .9 + q, 1.23, Z + .62, CREMA]);
    piezas(g, bloque(.89, .49, 1.5, .025), filas); malla(g, bloque(4.75, .18, 1.9, .03), plast(CREMA), 0, 1.1, Z); piezas(g, k.perno, pernos);
    // El álbum recargado en su atril: la misma portada de la pantalla de Colección.
    const libro = new T.Group(); libro.position.set(0, 1.2, Z + .1); libro.rotation.x = -.2; g.add(libro);
    malla(libro, bloque(1.62, 2.2, .1, .03), plast(0x222c5c), 0, 1.1, .16); malla(libro, bloque(1.52, 2.08, .2, .02), plast(CREMA, { roughness: .7 }), .03, 1.1, .02); malla(libro, bloque(1.62, 2.2, .1, .03), plast(0x222c5c), 0, 1.1, -.12); malla(libro, bloque(.1, 2.2, .36, .03), plast(AMAR), -.8, 1.1, .02);
    malla(libro, new T.PlaneGeometry(1.5, 2.1), dorso, .03, 1.1, .225, false); malla(g, bloque(1.9, .14, .5, .03), plast(AMAR), 0, 1.25, Z + .36);
    // Dos montones de cartas boca abajo.
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const o = malla(g, bloque(.72, .09, 1, .02), plast(i & 1 ? CREMA : s < 0 ? CIAN : ROSA), s * 1.66, 1.24 + i * .1, Z + .02); o.rotation.y = s * .2 + (i - 1) * .16; if (i === 2) { const d = malla(o, new T.PlaneGeometry(.66, .94).rotateX(-Math.PI / 2), dorso, 0, .05, 0, false); d.receiveShadow = false; } }
    const canto = bloque(1.34, 1.88, .05, .02), cara = new T.PlaneGeometry(1.26, 1.79);
    for (let i = 0; i < 5; i++) {
      const o = new T.Group(), m = new T.MeshBasicMaterial({ map: null }); malla(o, canto, plast(0xffffff), 0, 0, 0); malla(o, cara, m, 0, 0, .03, false);
      o.userData = { m }; o.visible = false; g.add(o); mano.push(o);
    }
  }
  /** Las cartas que haya, abiertas en abanico desde el centro. Sin cartas se ven los reversos. */
  const repartir = () => {
    const l = muestras.cartas.slice(0, 5), n = l.length || 3;
    mano.forEach((o, i) => {
      o.visible = i < n; if (i >= n) return; const u = i - (n - 1) / 2, a = -u * .27;
      o.userData.x = Math.sin(-a) * 2.85; o.userData.y = 1.72 + Math.cos(a) * 2.85; o.userData.a = a; o.position.set(o.userData.x, o.userData.y, .35 + i * .09); o.rotation.z = a;
      if (l[i]) viste(o.userData.m, l[i]!);
    });
    if (!l.length) k.imagen(k.urlArte("tienda/carta-reverso-alv-v2.webp")).then(im => { if (!k.vivo() || muestras.cartas.length) return; const lz = document.createElement("canvas"); lz.width = 320; lz.height = 448; lz.getContext("2d")!.drawImage(im, 0, 0, 320, 448); mano.slice(0, 3).forEach(o => viste(o.userData.m, lz)); }).catch(() => {});
  };
  k.imagen(k.urlArte("tienda/carta-reverso-alv-v2.webp")).then(im => { if (!k.vivo()) return; dorso.map = k.deLienzo(366, 512, c => c.drawImage(im, 0, 0, 366, 512)); dorso.color.set(0xffffff); dorso.needsUpdate = true; }).catch(() => {});

  // ---------- Ranking: el podio con sus trofeos ----------
  const copas: G[] = [], placas: G[] = [], METAL = ["#ffc61a", "#cfd8ea", "#e08a4a"] as const, ALTOS = [4, 3, 2] as const, LUGAR = [0, -1, 1] as const;
  {
    const g = ranking, Z = 1.2, W = 1.56, t = new Taller(T, k.R), metal = (c = "#ffc21a") => t.plastico(c, { metalness: .82, roughness: .24, envMapIntensity: 1.25 }), filas: Ficha[] = [], pernos: Ficha[] = [];
    LUGAR.forEach((s, i) => {
      const x = s * W, h = ALTOS[i]! * .5, c = new T.Color(METAL[i]!).getHex();
      for (let y = 0; y < ALTOS[i]!; y++) for (const q of [-.5, .5]) filas.push([x + q * .78, .25 + y * .5, Z, (y + (q > 0 ? 1 : 0)) & 1 ? 0x262a4a : NOCHE]);
      malla(g, bloque(W - .03, .16, 1.62, .03), plast(c, { roughness: .2, metalness: .35 }), x, h + .08, Z);
      for (const q of [-.58, .58]) for (const z of [-.6, .6]) pernos.push([x + q, h + .2, Z + z, c]);
      const pie = new T.Group(); pie.position.set(x, h + .16, Z); pie.scale.setScalar(i ? .95 : 1.3); g.add(pie); TROFEOS[["copa", "estrella", "fiestero"][i]!]!(T, t, pie, metal); copas.push(pie);
      const m = new T.MeshBasicMaterial({ transparent: true, toneMapped: false }); malla(g, new T.PlaneGeometry(1.46, .94), m, x, h - .51, Z + .79, false); placas.push(m);
    });
    piezas(g, bloque(.77, .49, 1.55, .025), filas); piezas(g, k.perno, pernos);
    // Alfombra y un arco de focos detrás del primer lugar.
    malla(g, bloque(2, .06, 4.4, .02), plast(ROJO, { roughness: .7 }), 0, .04, 4.2); for (const s of [-1, 1]) malla(g, bloque(.12, .08, 4.4, .02), plast(AMAR), s * 1.02, .045, 4.2);
    for (let i = 0; i < 15; i++) { const a = Math.PI * (i / 14); k.focos.push(malla(g, new T.SphereGeometry(.1, 10, 8), k.luz(0xfff1c4), Math.cos(a) * 2.25, 3.35 + Math.sin(a) * 2.25, -.72, false)); }
    malla(g, new T.TorusGeometry(2.25, .13, 8, k.pobre ? 30 : 48, Math.PI), plast(ROJO), 0, 3.35, -.9); for (const s of [-1, 1]) malla(g, new T.CylinderGeometry(.13, .13, 3.35, 12), plast(ROJO), s * 2.25, 1.68, -.9);
  }
  const rotular = () => placas.forEach((m, i) => {
    const p = muestras.podio[i], lz = document.createElement("canvas"); lz.width = 388; lz.height = 250; const c = lz.getContext("2d")!;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = METAL[i]!; c.font = k.letra(p ? 124 : 190); c.fillText(String(i + 1), 190, p ? 62 : 128);
    if (p) { let px = 62; do { c.font = k.letra(px); px -= 3; } while (px > 26 && c.measureText(p.nombre).width > 360); c.fillStyle = p.yo ? "#ffe27a" : "#fff"; c.fillText(p.nombre, 194, 156); c.font = k.letra(44); c.fillStyle = "#a9b4dc"; c.fillText(`${p.puntos.toLocaleString("es-MX")} PA`, 194, 214); }
    viste(m, lz);
  });

  // ---------- Logros: la pared de la galería ----------
  const marcos: G[] = [];
  {
    const g = logros, Z = .1;
    malla(g, bloque(5, 4.5, .3, .05), plast(0x2b2450, { roughness: .6 }), 0, 3.35, Z - .2); malla(g, bloque(5, 1.1, .36, .04), plast(CREMA), 0, .55, Z - .18); for (const y of [1.14, 5.66]) malla(g, bloque(5.16, .16, .5, .03), plast(AMAR), 0, y, Z - .16);
    const P = 1.58, lado = 1.18, barra = bloque(lado + .24, .13, .16, .02), poste = bloque(.13, lado, .16, .02);
    for (let i = 0; i < 6; i++) {
      const q = new T.Group(), x = (i % 3 - 1) * P, y = i < 3 ? 4.5 : 2.55, m = new T.MeshBasicMaterial({ color: 0x14162a }), b = plast(0x4a4f72); q.position.set(x, y, Z); g.add(q);
      for (const s of [-1, 1]) { malla(q, barra, b, 0, s * (lado + .11) / 2, .06); malla(q, poste, b, s * (lado + .11) / 2, 0, .06); }
      malla(q, new T.PlaneGeometry(lado, lado), m, 0, 0, .02, false); q.userData = { m, b };
      // Su lamparita, que se enciende con el logro ganado.
      malla(q, bloque(.5, .08, .22, .02), plast(AMAR), 0, lado / 2 + .25, .16); q.userData.foco = malla(q, new T.SphereGeometry(.07, 10, 8), k.luz(0xfff1c4), 0, lado / 2 + .19, .2, false); q.userData.foco.visible = false; k.focos.push(q.userData.foco); marcos.push(q);
    }
    // Cordón de museo.
    const postes = [-2.25, -.75, .75, 2.25], ZC = 2.3; for (const x of postes) { malla(g, new T.CylinderGeometry(.06, .06, .95, 10), plast(AMAR, { metalness: .5, roughness: .22 }), x, .5, ZC); malla(g, new T.CylinderGeometry(.24, .28, .1, 20), plast(AMAR), x, .05, ZC); malla(g, new T.SphereGeometry(.11, 12, 10), plast(AMAR), x, 1.02, ZC); }
    for (let i = 0; i < 3; i++) { const a = postes[i]!, c = new T.QuadraticBezierCurve3(new T.Vector3(a, .9, ZC), new T.Vector3(a + .75, .3, ZC), new T.Vector3(a + 1.5, .9, ZC)); malla(g, new T.TubeGeometry(c, 14, .05, 8), plast(ROJO, { roughness: .6 }), 0, 0, 0); }
  }
  const enmarcar = () => marcos.forEach((q, i) => {
    const c = muestras.cuadros[i]; q.userData.foco.visible = !!c?.ganado; if (!c) return;
    viste(q.userData.m, c.lienzo); q.userData.b.color.set(c.ganado ? c.color : "#4a4f72").convertSRGBToLinear();
  });

  return {
    grupos: [coleccion, ranking, logros],
    cuelga() { if (nuevo("cartas")) repartir(); if (nuevo("podio")) rotular(); if (nuevo("cuadros")) enmarcar(); },
    anima(t) {
      if (coleccion.visible) mano.forEach((o, i) => { if (!o.visible) return; const w = t * 1.1 + i * .9; o.position.y = o.userData.y + Math.sin(w) * .05; o.rotation.y = Math.sin(w * .8) * .16; o.rotation.z = o.userData.a + Math.sin(w * .6) * .015; });
      if (ranking.visible) copas.forEach((o, i) => { o.rotation.y = Math.sin(t * .7 + i * 2) * .5; });
    },
  };
}
