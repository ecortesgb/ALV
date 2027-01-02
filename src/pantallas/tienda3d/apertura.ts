// Abrir un sobre: el local se apaga, sube la mesa, el sobre se inspecciona y se rasga, las cartas salen una por una, caen boca abajo y se
// revelan según su rareza. Solo es puesta en escena: las cartas ya vienen decididas por el servidor y las variantes al azar son visuales.
import { movimientoReducido, vibrar } from "../../app/preferencias";
import { sonar } from "../../app/sonido";
import type { Puesto, T3 } from "../mesa/escena";
import { anguloDe, LETRA, MESA, RADIO } from "./local";
import { entre, type Naipe } from "./piezas3d";
import type { Showroom } from "./showroom";

export interface CartaNueva { lz: HTMLCanvasElement; color: string; /** 0 común, 1 rara, 2 épica, 3 legendaria. */ nivel: number }
const PI = Math.PI, LUZ = ["#fff3dc", "#4fb2ff", "#b45cff", "#ffb92e"] as const, MIRA = .86;

export class Apertura3D {
  cartas: Naipe[] = []; private datos: CartaNueva[] = []; vistas = new Set<number>(); private mesa: T3; private my = -2.2; private mMeta = -2.2; private rasgaA = 0; private auto = false; private alRasgar: (() => void) | null = null; private alzada = -1; private fase: "sobre" | "mesa" | "cerca" | "libro" = "sobre"; private cuantas = 3; private viva = true; private fuga: T3; ocupada = false;
  constructor(private s: Showroom) {
    const { t } = s, T = t.T, g = this.mesa = new T.Group(), madera = t.plastico("#7b451f", { roughness: .42 }), azul = t.plastico("#16306e", { roughness: .92, envMapIntensity: .15 }), oro = t.plastico("#e8a91b", { metalness: .75, roughness: .28 }), R = MESA.radio;
    g.add(t.malla(t.disco(R + .3, .22, .08), madera, 0, -.24), t.malla(t.disco(R, .03, .01), azul, 0, -.02), t.studs(t.aro(R + .15, -.02, 56), oro), t.malla(t.disco(.8, 1), t.plastico("#1c1a24"), 0, -1.2), t.malla(t.disco(1.5, .14), oro, 0, -1.15));
    const dib = new T.Mesh(new T.CircleGeometry(R - .02, 72), new T.MeshStandardMaterial({ transparent: true, roughness: .95, envMapIntensity: .1, map: t.placa(R * 2, R * 2, (x, W) => { const c = W / 2; x.translate(c, c); x.strokeStyle = "rgba(245,198,74,.9)"; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, c * .94, 0, 7); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, c * .9, 0, 7); x.stroke(); x.fillStyle = "rgba(122,158,232,.3)"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = LETRA(W * .3); x.fillText("ALV", 0, W * .01); }, 150) })); dib.rotation.x = -PI / 2; dib.position.y = .016; dib.receiveShadow = true; g.add(dib);
    g.position.set(0, this.my, MESA.z); g.visible = false; s.S.add(g);
    // La luz que se escapa por la rasgadura.
    this.fuga = new T.Mesh(new T.PlaneGeometry(2.3, 1.5), new T.MeshBasicMaterial({ map: t.redondo([[0, 1], [.3, .5], [.7, .1], [1, 0]]), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); this.fuga.position.set(0, 1.2, .1); this.fuga.renderOrder = 5;
  }
  private get sobre() { return this.s.sobres[this.s.k]!; }
  private toma = () => {
    const p = this.s.deAlto, z = MESA.z, y = MESA.y; if (this.fase === "libro") { const a = anguloDe("album"); return { x: Math.sin(a) * RADIO, y: 2.2, z: RADIO - Math.cos(a) * RADIO, w: p ? 3.4 : 5, h: 3.8, e: .3, a: -a }; }
    if (this.fase === "sobre") return { x: 0, y: y + 1.95, z, w: p ? 2.9 : 4.6, h: 4.1, e: .12, a: 0 }; if (this.fase === "cerca") return { x: 0, y: y + 1.25, z: z + .5, w: p ? 2.5 : 4.4, h: 3.5, e: .5, a: 0 };
    const f = this.filas(); return { x: 0, y: y + .15, z: z + .05, w: f[0]! * 1.16 + .25, h: (f.length > 1 ? 3.15 : 1.75) * Math.sin(MIRA) + 1, e: MIRA, a: 0 };
  };
  private va(f: Apertura3D["fase"]) { this.fase = f; this.s.encuadra(); }
  /** El sobre comprado viaja a la mesa; los otros esperan abajo. */
  empieza() {
    const s = this.s, k = s.k; s.libre = true; s.tomaFija = this.toma; s.golpesExtra = () => this.cartas.map((n, i) => [n.cara, { tipo: "carta", k: i }] as [T3, { tipo: "carta"; k: number }]).concat(this.cartas.map((n, i) => [n.grupo.children[3], { tipo: "carta", k: i }] as [T3, { tipo: "carta"; k: number }])); s.extra = this.anda;
    s.sobres.forEach((x, i) => { if (i !== k) x.va({ x: (i < k ? -1 : 1) * 3.4, y: -3, z: -.8, s: .5 }); }); const x = this.sobre; x.duro = 46; x.flota = .6; x.giroMeta = PI * 2; x.va({ x: 0, y: MESA.y + 1.95, z: MESA.z, s: 1 });
    s.luzMeta = .34; s.focoMeta = 2.4; s.foco2.color.set(LUZ[0]); this.mesa.visible = true; this.mMeta = MESA.y; x.cuerpo.add(this.fuga); sonar("tapa"); this.va("sobre"); s.luego(.55, () => { if (!this.viva) return; s.ef.onda(0, MESA.y + .04, MESA.z, "#8fb4ff", 3, .9); s.ef.rafaga(0, MESA.y + .05, MESA.z, "#cfe0ff", { n: 50, modo: "polvo", radio: 2.4, fuerza: .7, sube: .6, dura: 1.3 }); });
  }
  prepara(l: CartaNueva[]) { this.datos = l; this.cuantas = l.length; }
  /** Girar el sobre con el dedo o la palanca para verlo por atrás. */
  gira(dx: number) { this.sobre.giroMeta += dx; }
  voltea() { const x = this.sobre; x.giroMeta = (Math.round(x.giroMeta / PI) + 1) * PI; }
  derecho() { const x = this.sobre; x.giroMeta = Math.round(x.giroMeta / (PI * 2)) * PI * 2; }
  /** Sigue al dedo (0 a 1); en 1 se arranca. */
  rasga(p: number, listo: () => void) { if (this.sobre.rasgo >= 1) return; this.derecho(); this.auto = false; this.rasgaA = p; this.alRasgar = listo; }
  rasgaSola(listo: () => void) { if (this.sobre.rasgo >= 1 || this.auto) return; this.derecho(); this.auto = true; this.rasgaA = 1; this.alRasgar = listo; sonar("sacudir"); }
  get rasgado() { return this.sobre.rasgo; }

  /** Filas de la mesa: una sola acostado, dos de pie o con muchas cartas. */
  private filas() { const n = this.cuantas; if (!this.s.deAlto || n < 3) return [n]; const a = Math.ceil(n / 2); return [a, n - a]; }
  private lugar(i: number): Puesto { const f = this.filas(), r = i < f[0]! ? 0 : 1, n = f[r]!, c = r ? i - f[0]! : i, x = (c - (n - 1) / 2) * 1.14, dos = f.length > 1; return { x, y: MESA.y + .035, z: MESA.z + (dos ? (r ? .8 : -.8) : .1 + Math.abs(c - (n - 1) / 2) ** 2 * -.06), rx: -PI / 2, rz: dos ? 0 : -(c - (n - 1) / 2) * .035, s: 1.02 }; }
  /** Salen una por una del sobre y caen boca abajo. */
  reparte(listo: () => void) {
    const s = this.s, x = this.sobre, n = this.cuantas, mejor = Math.max(0, ...this.datos.map(d => d.nivel)), ya = movimientoReducido(), modo = Math.floor(Math.random() * 3), atora = Math.random() < .4; this.ocupada = true; this.va("mesa"); x.giroMeta = Math.round(x.giroMeta / (PI * 2)) * PI * 2; x.duro = 60; const aba = s.deAlto ? 1.35 : 1.7; x.va({ x: 0, y: MESA.y + aba, z: MESA.z - 1.75, rx: -.42, s: .78 });
    s.ef.brilla(0, MESA.y + 3, MESA.z + .2, mejor > 1 && Math.random() < .6 ? LUZ[mejor as 2] : "#fff0c8", 1, .8); s.ef.rafaga(0, MESA.y + 3.2, MESA.z, "#ffe3a0", { n: 90, fuerza: 3.2, sube: 1.6 }); s.temblor = .5;
    let t = .75; for (let i = 0; i < n; i++) { const ult = i === n - 1 && atora && !ya; if (ult) { s.luego(t, () => { x.tiembla = 1; sonar("sacudir"); vibrar(60); }); t += .7; } s.luego(t, () => { x.tiembla = 0; this.tira(i, modo); if (ult) { s.ef.rafaga(0, MESA.y + 2.5, MESA.z - 1.6, "#fff0c8", { n: 40, fuerza: 2.6 }); } }); t += .46; }
    s.luego(t + .5, () => { x.va({ x: 0, y: MESA.y + 4.5, z: MESA.z - 4, rx: -1, s: .001 }); this.ocupada = false; listo(); });
  }
  private tira(i: number, modo: number) {
    const s = this.s, n = s.piezas.naipe(s.S, { x: 0, y: MESA.y + 1.7, z: MESA.z - 1.78, rx: -.42, ry: PI, s: .7 }), q = this.lugar(i); this.cartas[i] = n; s.piezas.cara(n, this.datos[i]!.lz); sonar("cartaToma"); n.duro = 95;
    n.va({ x: [0, (i % 2 ? .5 : -.5), q.x * .6][modo]!, y: MESA.y + [3.1, 2.9, 3.3][modo]!, z: MESA.z - 1.3, rx: -.3, ry: PI, rz: [0, i % 2 ? .5 : -.5, 0][modo]!, s: .92 });
    s.luego(.26, () => { n.duro = 120; n.va({ ...q, ry: PI + (modo === 2 ? PI * 2 : 0), rz: (q.rz ?? 0) }); }); s.luego(.52, () => { sonar("cartaPon"); s.ef.onda(q.x, MESA.y + .03, q.z, "#9db9f5", .95, .4); s.ef.rafaga(q.x, MESA.y + .05, q.z, "#bccdf2", { n: 12, modo: "polvo", radio: .5, fuerza: .8, sube: .5, dura: .6 }); });
  }

  /** Revela la carta `i`; `listo` avisa cuando ya se puede seguir. */
  revela(i: number, listo: () => void) {
    const n = this.cartas[i], d = this.datos[i], s = this.s, ef = s.ef; if (!n || !d || this.ocupada || this.vistas.has(i)) return; this.baja(); this.ocupada = true; this.vistas.add(i); const q = this.lugar(i), v = d.nivel, c = LUZ[v as 0], y = MESA.y, z = MESA.z, ya = movimientoReducido(), vuelta = Math.round(n.p[4]! / (PI * 2)) * PI * 2;
    n.p[4] = PI; void vuelta; const cerca: Puesto = { x: 0, y: y + (v > 1 ? 1.75 : 1.45), z: z + .7, rx: -.5, ry: 0, s: v > 1 ? 1.75 : 1.5 };
    const deja = (en: number) => s.luego(en, () => { n.duro = 80; n.va(q); n.luzMeta = [0, .28, .42, .6][v]!; ef.apaga(); s.luzMeta = .34; s.focoMeta = 2.4; s.foco2.color.set(LUZ[0]); this.va("mesa"); s.luego(.35, () => { sonar("cartaPon"); if (v) ef.onda(q.x, y + .03, q.z, c, 1.5, .6); this.ocupada = false; listo(); }); });
    if (!v || ya) { sonar("voltear"); n.duro = 110; n.va({ ...cerca, y: y + 1.1, z: z + .4, s: 1.3 }); s.luego(.3, () => { ef.rafaga(0, y + 1.1, z + .4, "#fff3dc", { n: 26, fuerza: 1.3, dura: .7, radio: .7 }); if (v) sonar((["", "rara", "epica", "legendaria"] as const)[v as 1]); else sonar("carta"); }); deja(.95); return; }
    if (v === 1) { // Rara: la mesa se ilumina de azul, gira una vez de más y suelta chispas.
      s.foco2.color.set(c); s.focoMeta = 3.4; s.luzMeta = .2; ef.onda(q.x, y + .03, q.z, c, 2.4, .7); ef.onda(q.x, y + .03, q.z, c, 3.2, .9, .16); sonar("revelar"); n.duro = 60; n.luzMeta = .5; this.va("cerca"); n.va({ ...cerca, ry: -PI * 2 }); s.luego(.55, () => { n.p[4]! += PI * 2; n.d[4] = 0; sonar("rara"); vibrar(40); ef.brilla(0, cerca.y, cerca.z - .1, c, .7, .6); ef.rafaga(0, cerca.y, cerca.z, c, { n: 90, fuerza: 2.8, radio: .8 }); }); deja(1.9); return; }
    if (v === 2) { // Épica: remolino morado, la carta vibra, sube y se abre en un haz.
      s.luzMeta = .08; s.focoMeta = 1.2; s.foco2.color.set(c); sonar("sacudir"); n.tiembla = .8; n.luzMeta = .8; ef.prende("haz", q.x, y + .02, q.z, c, .55); for (let k = 0; k < 4; k++) s.luego(k * .2, () => ef.rafaga(q.x, y, q.z, c, { n: 45, modo: "vortice", radio: 1.3, fuerza: 2.6, sube: 1.2, dura: 1.3 })); vibrar([30, 50, 30, 50, 60]);
      s.luego(.75, () => { n.duro = 26; this.va("cerca"); n.va({ ...cerca, ry: PI }); ef.prende("haz", 0, y + .02, cerca.z, c, .7); }); s.luego(1.45, () => { n.tiembla = 0; n.duro = 70; n.d[4] = 0; sonar("epica"); s.temblor = .7; s.focoMeta = 4; vibrar([60, 30, 90]); ef.brilla(0, cerca.y, cerca.z - .1, c, 1, .9); ef.prende("rayos", 0, cerca.y, cerca.z - .5, c, .5); ef.rafaga(0, cerca.y, cerca.z, c, { n: 170, fuerza: 4, radio: .9, dura: 1.4 }); ef.rafaga(0, cerca.y, cerca.z, "#ff8be8", { n: 50, fuerza: 2.4, radio: .9, dura: 1.6 }); ef.onda(0, y + .03, z, c, 4.4, 1); }); deja(3.4); return; }
    // Legendaria: apagón, silencio, un solo foco; la carta sube despacio y estalla en oro.
    s.luzMeta = 0; s.focoMeta = 0; for (const [k, m] of this.cartas.entries()) if (k !== i) m.luzMeta = 0; sonar("tapa"); vibrar(40);
    s.luego(.6, () => { s.foco2.color.set("#ffe2a0"); s.focoMeta = 2.2; n.tiembla = .5; n.luzMeta = .9; sonar("poder"); ef.prende("haz", q.x, y + .02, q.z, c, .4); ef.rafaga(0, y + 2.6, z, "#ffd873", { n: 110, modo: "llueve", radio: 2.6, fuerza: 1.1, dura: 2.6 }); });
    s.luego(1.15, () => { this.va("cerca"); n.duro = 9; n.va({ ...cerca, ry: PI }); ef.prende("haz", 0, y + .02, cerca.z, c, .85); for (let k = 0; k < 5; k++) s.luego(k * .22, () => { ef.rafaga(0, y, cerca.z, c, { n: 45, modo: "vortice", radio: 1.7, fuerza: 3, sube: 1.6, dura: 1.3 }); n.tiembla = .5 + k * .2; }); vibrar([40, 60, 40, 60, 40, 40, 80]); });
    s.luego(2.75, () => { n.tiembla = 0; n.duro = 75; n.p[4] = PI * 3; n.v[4] = 0; n.d[4] = 0; sonar("legendaria"); s.luego(.35, () => sonar("fanfarria")); s.temblor = 1.2; s.focoMeta = 6; s.luzMeta = .22; vibrar([120, 40, 160]); ef.brilla(0, cerca.y, cerca.z - .1, "#fff0c0", 1.5, 1.3); ef.prende("rayos", 0, cerca.y, cerca.z - .55, c, .85); ef.rafaga(0, cerca.y, cerca.z, "#ffc93c", { n: 240, fuerza: 5.2, radio: .9, dura: 1.9 }); ef.onda(0, y + .03, z, c, 5, 1.1); ef.onda(0, y + .03, z, "#fff0c0", 5.5, 1.3, .2); ef.dorados(0, cerca.y + .5, cerca.z); });
    s.luego(3.9, () => ef.rafaga(0, y + 2.8, z, "#ffd873", { n: 120, modo: "llueve", radio: 2.8, fuerza: .9, dura: 2.8 })); deja(5.6);
  }
  /** Levanta una carta ya vista para mirarla de cerca; otra vez, la baja. */
  levanta(i: number) { const n = this.cartas[i]; if (!n || this.ocupada || !this.vistas.has(i)) return; if (this.alzada === i) { this.baja(); return; } this.baja(); this.alzada = i; n.duro = 70; n.va({ x: 0, y: MESA.y + 1.5, z: MESA.z + .7, rx: -.5, s: 1.8 }); this.va("cerca"); sonar("cartaToma"); }
  baja() { const n = this.cartas[this.alzada]; if (!n) return; n.va(this.lugar(this.alzada)); this.alzada = -1; this.va("mesa"); sonar("cartaPon"); }
  get arriba() { return this.alzada; }
  /** Marca la que está bajo el ratón o el control. */
  marca(i: number) { this.cartas.forEach((n, k) => { if (k === this.alzada || this.ocupada) return; const q = this.lugar(k); n.va({ ...q, ry: this.vistas.has(k) ? 0 : PI, y: q.y + (k === i ? .22 : 0), rx: q.rx! + (k === i ? .12 : 0) }); }); }
  reacomoda() { if (this.cartas.length && !this.ocupada && this.fase !== "libro") { this.alzada = -1; this.fase = "mesa"; this.marca(-1); this.s.encuadra(); } }

  /** Se juntan y vuelan al libro de la Colección. */
  alLibro(listo: () => void) {
    const s = this.s, a = anguloDe("album"), x = Math.sin(a) * RADIO, z = RADIO - Math.cos(a) * RADIO; this.baja(); this.ocupada = true; s.ef.apaga(); sonar("juntar"); this.cartas.forEach((n, i) => { n.duro = 90; n.luzMeta = 0; n.va({ x: 0, y: MESA.y + .9 + i * .03, z: MESA.z, rx: -.9, rz: (i - this.cuantas / 2) * .06, s: 1 }, i * .05); });
    s.luego(.6, () => { this.va("libro"); s.luzMeta = .8; s.focoMeta = 0; s.abreLibro(1); sonar("hoja"); this.mMeta = -2.2; }); this.cartas.forEach((n, i) => s.luego(.95 + i * .17, () => { n.duro = 30; n.va({ x: x - Math.sin(a) * .5, y: 2.45, z: z + Math.cos(a) * .5, rx: -.9, ry: -a, s: .62 }); s.luego(.62, () => { n.duro = 60; n.va({ x, y: 2.05, z, rx: -.95, ry: -a, s: .001 }); sonar("cartaPasa"); s.ef.rafaga(x, 2.4, z, "#ffe3a0", { n: 14, fuerza: 1.2, dura: .7 }); }); }));
    s.luego(1.95 + this.cuantas * .17, () => { s.abreLibro(0); sonar("tapa"); s.ef.brilla(x, 2.3, z, "#ffe3a0", .6, .6); }); s.luego(2.45 + this.cuantas * .17, listo);
  }
  /** Vuelve al local y suelta todo. */
  termina() {
    const s = this.s; this.viva = false; s.calla(); s.ef.limpia(); for (const n of this.cartas) if (n) s.piezas.quita(n); this.cartas = []; s.extra = (t, ya) => { this.sube(t, ya); if (this.my < -2.15) { this.suelta(); s.extra = null; } }; this.mMeta = -2.2; const x = this.sobre; s.piezas.pela(x, 0); x.vuela = 0; x.tiembla = 0; x.tira.visible = true; x.tira.position.set(0, 0, 0); x.tira.rotation.set(0, 0, 0); x.giro = x.giroMeta = 0; x.cuerpo.remove(this.fuga); s.abreLibro(0);
    s.libre = false; s.tomaFija = null; s.golpesExtra = null; s.luzMeta = 1; s.focoMeta = 0; s.poneSobres(); s.encuadra(); s.pide();
  }
  private suelta() { this.s.S.remove(this.mesa); this.mesa.traverse((m: T3) => { if (!m.isInstancedMesh) m.geometry?.dispose(); }); this.fuga.geometry.dispose(); this.fuga.material.dispose(); }
  private sube(t: number, ya: boolean) { this.my = ya ? this.mMeta : this.my + (this.mMeta - this.my) * Math.min(1, t * 4); this.mesa.position.y = this.my; }
  private anda = (t: number, ya: boolean) => {
    this.sube(t, ya); const x = this.sobre;
    if (x.rasgo < 1 && x.rasgo !== this.rasgaA) { const r = ya || Math.abs(this.rasgaA - x.rasgo) < .004 ? this.rasgaA : this.auto ? Math.min(1, x.rasgo + t * 1.5) : x.rasgo + (this.rasgaA - x.rasgo) * Math.min(1, t * 14); this.s.piezas.pela(x, r); x.tiembla = this.auto || r > .05 ? .35 : 0; if (r >= 1) { x.tiembla = 0; x.vuela = .001; const f = this.alRasgar; this.alRasgar = null; f?.(); } }
    this.fuga.material.opacity = entre(x.rasgo * 1.3, 0, .95) * (x.p[6]! > .1 ? 1 : 0); this.cartas.forEach(n => { n.anda(t, ya); n.luz += (n.luzMeta - n.luz) * Math.min(1, t * 6); this.s.piezas.pon(n, this.s.tiempo); });
  };
}
