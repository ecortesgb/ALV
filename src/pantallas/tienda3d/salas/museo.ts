// Artes es un museo de un solo salón: muro izquierdo, muro del fondo, muro derecho y las legendarias en vitrinas al centro. Se camina de pieza en pieza.
import { sonar } from "../../../app/sonido";
import { NOMBRE_RAREZA } from "../../../content/rarezas";
import { nombreSaga } from "../../../personajes/integracion";
import { Efectos } from "../efectos";
import type { Naipe } from "../piezas3d";
import type { CartaAlbum } from "../../coleccionDatos";
import * as E from "./emblemas";
import { Filtros } from "./filtros";
import { colorDe, compraDe, dosMas, nada, SalaCartas, tuya } from "./salas";
import { limpio, vuelta, type Mundo, type T3 } from "./sala";
type Zona = 0 | 1 | 2 | 3;
interface Lugar { n: Naipe; c: CartaAlbum; x: number; z: number; ry: number; g: number; y: number; zona: Zona; grupo: T3; tapa: number }
const ZONAS = ["Muro izquierdo", "Muro del fondo", "Muro derecho", "Vitrinas"], A = 5.2, PASO = 3.5;
export class Artes extends SalaCartas {
  f: Filtros; todas = new Map<string, Naipe>(); lugares: Lugar[] = []; salon: T3; lados: T3[] = []; telon: T3; ef: Efectos; hecha = ""; fondo = -12; piso: T3; maderas: T3[]; foquitos: T3;
  constructor(m: Mundo, artes: CartaAlbum[]) {
    super(m, "#0e211b", [18, 40]); const { T, t, L } = m, S = this.S; this.f = new Filtros(artes, [{ id: "saga", nombre: "Saga", de: E.saga }, { id: "tipo", nombre: "Colección", de: c => c.tipo === "coleccionable" ? { de: "Colección", nombre: c.especial.tipo, icono: E.TRAZO[c.especial.tipo as "Cómic"], color: "#ffe2a0" } : null }, { id: "rareza", nombre: "Rareza", de: E.rareza }]);
    this.maderas = [L.oro, L.maderaO, t.plastico("#14110f", { roughness: .3 }), t.plastico("#a32220", { roughness: .3 })]; this.foquitos = new T.MeshBasicMaterial({ color: t.color("#ffe7a8"), toneMapped: false });
    this.luces(.62, 1.5, "#ffe9c8", [1, 8, 3], [0, 2.2, -1], .55);
    const [c, x] = t.lienzo(1024, 1024); x.fillStyle = "#6b3f22"; x.fillRect(0, 0, 1024, 1024); for (let j = -2; j < 18; j++) for (let i = -2; i < 18; i++) { const o = (i + j) % 2; x.save(); x.translate(i * 64 + 32, j * 64 + 32); x.rotate(o ? .7854 : -.7854); x.fillStyle = ["#7d4c2a", "#6e4123", "#8a5631", "#744627"][vuelta(i * 3 + j * 5, 4)]!; x.fillRect(-45, -22, 90, 43); x.restore(); } const f = t.deLienzo(c); f.wrapS = f.wrapT = T.RepeatWrapping; f.repeat.set(10, 10);
    this.piso = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ map: f, roughness: .26, envMapIntensity: .45 })); this.piso.rotation.x = -Math.PI / 2; this.piso.receiveShadow = true; S.add(this.piso); this.salon = new T.Group(); S.add(this.salon);
    this.telon = new T.Mesh(new T.PlaneGeometry(160, 60), new T.MeshBasicMaterial({ color: "#050d0a", transparent: true, opacity: 0, depthWrite: false })); this.telon.renderOrder = 3; S.add(this.telon); this.ef = new Efectos(t, S, m.chico, { z: 0, y: 0, radio: 9 });
    for (const q of artes) { const n = this.naipe(S, { x: 0, y: 2.5, z: -6, s: .001 }); this.todas.set(q.clave, n); void m.viste(n, q); } this.refiltra();
  }
  /** El orden de la lista es el orden del paseo: se entra por la izquierda y se sale por las vitrinas. */
  override refiltra() {
    const a = this.l[this.i], l = this.f.lista(), leg = l.filter(c => c.rareza === "legendaria"), ep = l.filter(c => c.rareza === "epica"), fondo = ep.slice(0, 2), muro = [...ep.slice(2), ...l.filter(c => c.rareza !== "legendaria" && c.rareza !== "epica")], mitad = Math.ceil(muro.length / 2);
    const mezcla = muro.map((c, i) => [c, i * 7 % Math.max(1, muro.length) + i / 100] as const).sort((p, q) => p[1] - q[1]).map(q => q[0]); const izq = mezcla.slice(0, mitad), der = mezcla.slice(mitad); this.l = [...izq, ...fondo, ...der, ...leg]; this.zonas = [...izq.map(() => 0), ...fondo.map(() => 1), ...der.map(() => 2), ...leg.map(() => 3)] as Zona[]; this.i = Math.max(0, a ? this.l.indexOf(a) : 0); this.girada = false;
  }
  zonas: Zona[] = [];
  cuelga() {
    const k = this.l.map(c => c.clave).join(); if (k === this.hecha) return; this.hecha = k; const { m } = this, { L, t, T } = m; this.salon.traverse((o: T3) => { if (o.isMesh && o.geometry !== undefined && o.userData.mia) o.geometry.dispose(); }); for (const o of [...this.salon.children]) this.salon.remove(o); this.lugares = []; const esta = new Set(this.l.map(c => c.clave));
    for (const [c, n] of this.todas) if (!esta.has(c)) { this.S.add(n.grupo); n.va({ x: 0, y: 2.5, z: this.fondo, s: .001 }); }
    const van = [0, 1, 2, 3].map(z => this.zonas.filter(q => q === z).length), filas = Math.max(van[0]!, van[2]!, Math.ceil(van[3]! * 1.3), 1); this.fondo = -(filas - 1) * PASO - 4.2; const largo = 9 - this.fondo, cz = (9 + this.fondo) / 2; this.piso.position.z = cz;
    // Salón: muro verde, zócalo de madera con studs, molduras doradas y vigas con riel de luces.
    const verde = t.plastico("#1b5748", { roughness: .9, envMapIntensity: .2 }); this.lados = ([[-A, cz, Math.PI / 2, largo], [0, this.fondo, 0, A * 2], [A, cz, -Math.PI / 2, largo]] as const).map(([x, z, ry, w]) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; this.salon.add(g); L.pon(g, w, 7, .3, verde, 0, 3.5, -.15); L.pon(g, w, .9, .16, L.maderaO, 0, .45, .08); L.pon(g, w, .1, .24, L.oro, 0, .95, .1); L.pon(g, w, .14, .26, L.oro, 0, 5.5, .1); L.pon(g, w, .3, .3, L.maderaO, 0, 6.85, .1); return g; });
    for (let z = 4; z > this.fondo; z -= 5) { const v = L.pon(this.salon, A * 2, .3, .5, L.maderaO, 0, 6.9, z); v.castShadow = false; } for (let z = 1.5 - PASO / 2, i = 0; z > this.fondo + 3; z -= PASO * 2, i++) if (van[3]! <= i * 1.2) { L.pon(this.salon, 1.1, .5, 2.4, t.plastico("#5d1420"), 0, .55, z); L.pon(this.salon, .9, .3, 2.1, L.maderaO, 0, .15, z); }
    const vez = [0, 0, 0, 0];
    this.l.forEach((c, i) => {
      const zona = this.zonas[i]!, j = vez[zona]!; vez[zona] = j + 1; const leg = zona === 3, ep = c.rareza === "epica", e = c.tipo === "coleccionable" ? c.especial : null, g = leg ? 1.75 : ep ? 2.1 : 1.6, alto = g * 1.4, y = leg ? 2.55 : 2.75;
      const x = zona === 0 ? -A : zona === 2 ? A : zona === 1 ? (j - (van[1]! - 1) / 2) * 4.6 : 0, z = zona === 0 ? -j * PASO : zona === 2 ? -(van[2]! - 1 - j) * PASO : zona === 1 ? this.fondo : -1.6 - j * PASO * 1.3, ry = zona === 0 ? Math.PI / 2 : zona === 2 ? -Math.PI / 2 : 0;
      const o = new T.Group(); o.position.set(x, 0, z); o.rotation.y = ry; this.salon.add(o); const col = colorDe(c);
      if (leg) { // Vitrina: pedestal de madera, aro dorado, cristal y techo con luz.
        L.pon(o, 2.5, .3, 1.5, L.negro, 0, .15, 0, .05); L.pon(o, 2.3, .8, 1.3, L.maderaO, 0, .7, 0, .05); L.pon(o, 2.42, .1, 1.42, L.oro, 0, 1.12, 0, .03); L.pon(o, 2.42, .16, 1.42, L.oro, 0, 4.05, 0, .04); for (const a of [-1, 1]) for (const b of [-1, 1]) L.pon(o, .06, 2.9, .06, L.oro, a * 1.16, 2.6, b * .66); const cris = new T.Mesh(new T.BoxGeometry(2.3, 2.85, 1.3), new T.MeshPhysicalMaterial({ color: "#dff4ff", transparent: true, opacity: .09, roughness: .05, metalness: 0, depthWrite: false })); cris.position.set(0, 2.6, 0); cris.renderOrder = 2; o.add(cris); L.luz(o, 0, 2.7, -.3, 4.4, 4.8, .5, false, col); o.add(t.studs([[-.9, 4.13, 0], [-.3, 4.13, 0], [.3, 4.13, 0], [.9, 4.13, 0]], L.oro));
        for (const a of [-1, 1]) { L.disco(o, .2, .06, L.oro, a * 1.9, 0, 1.1); L.disco(o, .04, 1, L.oro, a * 1.9, .05, 1.1); const b = new T.Mesh(new T.SphereGeometry(.09, 16, 12), L.oro); b.position.set(a * 1.9, 1.1, 1.1); o.add(b); }
      } else { // El marco cuenta qué es: madera para cómic, marquesina de focos para película y televisor rojo para serie.
        if (ep) { L.pon(o, g + 1, 4.3, .06, t.plastico("#5d1420", { roughness: .9, envMapIntensity: .2 }), 0, 2.95, .05); L.pon(o, g + .42, alto + .42, .14, L.oro, 0, y, .1, .05); } const cine = e?.tipo === "Película", tele = e?.tipo === "Serie"; L.pon(o, g + .26, alto + .26, .16, this.maderas[cine ? 2 : tele ? 3 : ep ? 0 : 1], 0, y, .14, .04); if (!cine) L.pon(o, g + .1, alto + .1, .16, L.crema, 0, y, .16, .02);
        if (cine) { const fo = new T.InstancedMesh(new T.SphereGeometry(.035, 8, 6), this.foquitos, 18), M = new T.Matrix4(); for (let q = 0; q < 18; q++) { M.setPosition(-(g + .12) / 2 + (q % 9) / 8 * (g + .12), y + (q < 9 ? 1 : -1) * (alto / 2 + .07), .25); fo.setMatrixAt(q, M); } o.add(fo); } if (tele) for (const a of [-1, 1]) { const b = L.pon(o, .035, .5, .035, L.negro, a * .2, y + alto / 2 + .32, .16); b.rotation.z = -a * .5; }
        L.pon(o, .9, .2, .05, L.oro, 0, y - alto / 2 - .36, .1, .02); L.luz(o, 0, y + .3, .03, g * 2.1, g * 2.3, ep ? .5 : .34, false); const b = L.pon(o, g * .55, .07, .16, L.oro, 0, y + alto / 2 + .36, .34, .02); b.castShadow = false;
      }
      const n = this.todas.get(c.clave)!; o.add(n.grupo); this.lugares.push({ n, c, x, z, ry, g, y, zona, grupo: o, tapa: 1 }); n.va({ x: 0, y, z: leg ? 0 : .26, ry: 0, s: g });
    });
  }
  override toca(n: Naipe) { const i = this.lugares.findIndex(q => q.n === n); if (i >= 0 && i !== this.i) { sonar("paso"); this.elige(i); } }
  /** Izquierda y derecha: la pieza de al lado. Arriba y abajo: el siguiente muro o las vitrinas. */
  override mueve(dx: number, dy: number) { if (this.captura || dx || this.lupa) return super.mueve(dx, dy); if (!dy || !this.l.length) return; const hay = [0, 1, 2, 3].filter(z => this.zonas.includes(z as Zona)), z = hay[vuelta(hay.indexOf(this.zonas[this.i]!) - dy, hay.length)]!; this.elige(this.zonas.indexOf(z as Zona)); }
  override festeja(c: CartaAlbum) { const q = this.lugares[this.i]!, d = .6; this.ef.rafaga(q.x + Math.sin(q.ry) * d, q.y, q.z + Math.cos(q.ry) * d, colorDe(c), { n: 130 }); }
  rects() {
    const { W, H, forma } = this.m; if (forma === "alto") { const pan = W > 600 ? 344 : 366, y = 116, h = H - pan - y - 24; return { carta: { x: 30, y, w: W - 60, h }, panel: { x: 10, y: H - pan - 8, w: W - 20, h: pan }, filtros: { x: 10, y: 60, w: W - 20, h: 46 } }; }
    const b = forma === "bajo", pw = b ? 330 : Math.min(400, W * .3), p = b ? 10 : 24, top = b ? 52 : 74; return { carta: { x: 40, y: b ? 58 : 136, w: W - pw - p - 80, h: H - (b ? 68 : 160) }, panel: { x: W - pw - p, y: b ? 104 : top, w: pw, h: H - (b ? 112 : top + 24) }, filtros: b ? { x: W - pw - p, y: 52, w: pw, h: 46 } : { x: p, y: 74, w: Math.min(620, W - pw - p * 3), h: 46 } };
  }
  arma(ya = false) {
    const { m } = this, r = this.rects(), c = this.l[this.i]; this.cuelga(); const q = this.lugares[this.i]; m.filtros(this.f.html(m.W, m.H, r.filtros), this.lupa ? null : r.filtros);
    if (!c || c.tipo !== "coleccionable" || !q) { this.encuadra({ t: [0, 2.6, -3], w: 7, h: 4.4, e: .04, a: 0, f: 38 }, r.carta, ya); this.ef.apaga(); m.panel(nada, r.panel); m.flechas(null); m.extra(""); return; }
    const leg = q.zona === 3, fz = leg ? 0 : .26, sa = Math.sin(q.ry), ca = Math.cos(q.ry), col = colorDe(c); this.encuadra({ t: [q.x + sa * fz, q.y + (leg ? -.1 : 0), q.z + ca * fz], w: q.g + (leg ? 1.1 : .5), h: q.g * 1.4 + (leg ? 1.2 : 1.15), e: 0, a: q.ry, f: 38 }, r.carta, ya);
    for (const o of this.lugares) { const esta = o === q; o.n.luzMeta = esta ? .35 : 0; if (!esta) o.n.va({ x: 0, y: o.y, z: o.zona === 3 ? 0 : .26, rx: 0, ry: 0, s: o.g }); } void m.viste(q.n, c, true); void m.ficha(q.n, c); q.n.halo.material.color.copy(m.t.color(col));
    const M = this.meta, tan = Math.tan(M.f * Math.PI / 360), g = this.girada ? Math.PI : 0; if (this.lupa) { const D = M.d * .45, u = 2 * tan * D / m.H, h = m.H - (m.H < 480 ? 24 : 96), w = m.W - 24; q.n.va({ x: (m.W / 2 - this.centro.x) * u, y: M.t.y - (12 + h / 2 - this.centro.y) * u, z: fz + M.d - D, rx: 0, ry: g, s: Math.min(w, h / 1.4) * u }); } else q.n.va({ x: 0, y: q.y, z: g && !leg ? 1.1 : fz, rx: 0, ry: g, s: q.g * (g && leg ? .68 : 1) });
    // Nada se atraviesa entre quien mira y la pieza.
    const cx = M.t.x + sa * M.d, czz = M.t.z + ca * M.d; for (const o of this.lugares) { const dx = o.x - cx, dz = o.z - czz, lejos = -(dx * sa + dz * ca), al = Math.abs(dx * ca - dz * sa); o.tapa = o !== q && lejos > -2 && lejos < M.d * .8 && al < 1.9 + lejos * tan * m.W / m.H ? 0 : 1; }
    const tp = M.d * .5; this.telon.position.set(M.t.x + sa * tp, 3, M.t.z + ca * tp); this.telon.rotation.y = q.ry; this.foco.position.set(q.x + sa * 5 + ca * 1.4, 7.5, q.z + ca * 5 - sa * 1.4); this.foco.target.position.set(q.x, q.y, q.z); if (leg) this.ef.prende("haz", q.x, .1, q.z - .5, "#ffe2a0", .34); else this.ef.apaga();
    const e = c.especial, a = e.fecha.match(/\d{4}/)?.[0] ?? "", rep = e.tipo === "Cómic" ? `Portada del cómic ${e.numero ?? e.titulo}` : e.tipo === "Película" ? `Póster de la película ${e.numero ?? e.titulo}${a ? ` (${a})` : ""}` : `Póster de la serie ${e.titulo}${a ? ` (${a})` : ""}`;
    m.panel(`<div class="emb">${E.saga(c).icono}<span class="ico">${E.TRAZO[e.tipo as "Cómic"]}</span>${E.rareza(c).icono}<small style="color:${col}">${NOMBRE_RAREZA[e.rareza]}${leg ? " · Pieza de honor" : ""}</small>${tuya(c)}</div><h2>${limpio(e.titulo)}</h2><p class="rango">${limpio(rep)}</p><p class="texto">${limpio(e.dato)}</p><dl class="datos obra"><div><dt>Fecha</dt><dd>${limpio(e.fecha)}</dd></div><div><dt>Autores</dt><dd>${limpio(e.autores)}</dd></div><div class="mas"><dt>Aparecen</dt><dd>${limpio(e.personajes)}</dd></div></dl>${compraDe(c)}${dosMas()}`, this.lupa ? null : r.panel);
    m.extra(this.lupa || m.forma === "alto" ? "" : this.plano(), "plano"); const R = r.carta, fy = R.y + R.h / 2 - 22; m.flechas(this.lupa ? null : { x: m.forma === "alto" ? 6 : 14, y: fy, w: 44, h: 44 }, { x: R.x * 2 + R.w - (m.forma === "alto" ? 50 : 58), y: fy, w: 44, h: 44 });
  }
  /** Croquis del salón: dónde estás y qué hay alrededor. */
  plano() { const k = 54 / (9 - this.fondo), y = (z: number) => 6 + (z - this.fondo) * k, q = this.lugares[this.i]!; return `<svg viewBox="0 0 60 66" aria-hidden="true"><rect x="4" y="3" width="52" height="60" rx="4"/>${this.lugares.map(o => `<circle cx="${30 + o.x * 4.2}" cy="${y(o.z).toFixed(1)}" r="${o === q ? 4 : 2}" fill="${o === q ? "#f5b81c" : o.zona === 3 ? "#ffe2a0" : "#8fb8ab"}"/>`).join("")}</svg><span>${ZONAS[q.zona]}<small>${nombreSaga(q.c.saga)} · ${this.i + 1} de ${this.l.length}</small></span>`; }
  override vive(dt: number, ya: boolean) {
    const o = this.telon.material; o.opacity += ((this.lupa ? .85 : 0) - o.opacity) * Math.min(1, dt * 7); this.telon.visible = o.opacity > .01; const C = this.m.C.position; this.lados.forEach((g, i) => { g.visible = i === 0 ? C.x > -A + .1 : i === 2 ? C.x < A - .1 : true; });
    for (const q of this.lugares) { const s = q.grupo.scale.x + (q.tapa - q.grupo.scale.x) * (ya ? 1 : Math.min(1, dt * 9)); q.grupo.scale.setScalar(Math.max(.001, s)); q.grupo.visible = s > .02 && !(q.zona === 0 && C.x < -A) && !(q.zona === 2 && C.x > A); } this.ef.anda(Math.min(dt, .1), this.m.C);
  }
}
