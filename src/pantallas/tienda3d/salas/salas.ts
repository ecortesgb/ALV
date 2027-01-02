// Lo común de las salas de cartas, Personajes (oscura, de gala) y Tácticas (sala de estrategia con su vitrina giratoria). Artes vive en museo.ts.
import { cartaV2, HABILIDADES, NOMBRE_EDICION, overall } from "../../../content/cartasV2";
import { NOMBRE_RAREZA } from "../../../content/rarezas";
import { TOPE_COMODIN } from "../../../content/tienda";
import { BIOS } from "../../../content/bios";
import { COLOR_EDICION } from "../../../personajes/niveles/paraAlbum";
import { Efectos } from "../efectos";
import type { Naipe } from "../piezas3d";
import type { CartaAlbum } from "../../coleccionDatos";
import * as E from "./emblemas";
import { bolsa } from "./bolsa";
import { Filtros } from "./filtros";
import { sonar } from "../../../app/sonido";
import { boton, limpio, mayus, pesos, Sala, vuelta, type Mundo, type T3 } from "./sala";

export const colorDe = (c: CartaAlbum) => COLOR_EDICION[c.edicion];
/** Botón que cobra: se deja presionado hasta llenar el aro. */
export const compra = (precio: number, texto = "Comprar") => { const f = precio - bolsa.monedas; return `<button data-a="comprar" data-pago ${f > 0 ? `data-falta="${f}"` : ""} class="compra ${f > 0 ? "falta" : ""}"><kbd>A</kbd><span>${texto}<small>${f > 0 ? `Te faltan ${pesos(f)}` : "Mantén presionado"}</small></span><b><i class="mon"></i>${pesos(precio)}</b></button>`; };
/** El de una carta: si no se puede comprar, dice por qué. */
export const compraDe = (c: CartaAlbum) => { const t = bolsa.traba(c); return t ? `<button data-a="comprar" class="compra hecha" aria-disabled="true"><span>${t}</span></button>` : compra(bolsa.precio(c)); };
/** «Ya la tienes», con cuántas. */
export const tuya = (c: CartaAlbum) => { const n = bolsa.cuantas(c.clave); return n ? `<span class="tuya">Ya la tienes${n > 1 ? ` ×${n}` : ""}</span>` : ""; };
export const dosMas = () => `<div class="dos">${boton("girar", "Girar", "X")}${boton("ampliar", "Ampliar", "Y")}</div>`;
export const nada = `<div class="nada"><h2>Nada con esos filtros</h2><p>Quita uno para ver más cartas.</p>${boton("quita", "Quitar filtros")}</div>`;

export abstract class SalaCartas extends Sala {
  i = 0; l: CartaAlbum[] = []; abstract f: Filtros;
  override get captura() { return !!this.f.abierto; }
  refiltra() { const a = this.l[this.i]; this.l = this.f.lista(); this.i = Math.max(0, a ? this.l.indexOf(a) : 0); this.girada = false; }
  elige(i: number) { if (!this.l.length) return; this.i = vuelta(i, this.l.length); this.girada = false; this.arma(); }
  async compra() {
    const c = this.l[this.i]; if (!c) return;
    const va = bolsa.compra(c); this.arma(); const mal = await va; if (this.m.cerrado) return;
    if (mal) { sonar("error"); this.m.aviso(mal); } else { sonar("logro"); if (this.l[this.i] === c) this.festeja(c); this.m.aviso(`¡${c.nombre} es tuya! Ya te espera en tu libro.`); }
    this.arma();
  }
  festeja(_c: CartaAlbum) {}
  override mueve(dx: number, dy: number) { if (this.captura) { this.f.corre(dx, dy); this.arma(); } else if (dx) this.elige(this.i + dx); else if (dy && !this.lupa) this.accion("filtro"); }
  override accion(a: string, v = "") {
    const f = this.f, hecho = () => { this.refiltra(); this.arma(); };
    if (a === "filtro") { if (this.lupa) return; f.abre(f.abierto && !v ? f.abierto : v === "busca" || f.visibles().some(q => q.id === v) ? v : f.visibles()[0]!.id); this.arma(); } else if (a === "otro") { f.otro(Number(v)); this.arma(); } else if (a === "hoja") { f.hoja(Number(v)); this.arma(); } else if (a === "cierra") { f.abierto = ""; this.arma(); }
    else if (a === "opcion") { sonar("encaje"); f.elige(Number(v)); hecho(); } else if (a === "elige") { if (f.abierto === "busca") this.accion("cierra"); else if (f.abierto) this.accion("opcion", String(f.cursor)); } else if (a === "busca") { f.texto = v; hecho(); } else if (a === "quita") { f.quita(); hecho(); }
    else if (a === "comprar") this.compra(); else if (!this.captura) super.accion(a, v);
  }
  override atras() { if (!this.captura) return super.atras(); this.accion("cierra"); return true; }
  override sale() { this.f.abierto = ""; }
}

// ---------------------------------------------------------------- Personajes
export class Personajes extends SalaCartas {
  f: Filtros; riel: Naipe[]; carta: Naipe; aro: T3; tubos: T3; telon: T3; luzColor: T3; ef: Efectos; barra: T3; muro: Naipe[] = []; quien = "";
  constructor(m: Mundo, personas: CartaAlbum[]) {
    super(m, "#05070f", [13, 30]); const { T, t, L } = m, S = this.S, negro = t.plastico("#0d1020", { roughness: .22 }), pared = t.plastico("#0a0e1d", { roughness: .6, envMapIntensity: .25 });
    this.f = new Filtros(personas, [{ id: "saga", nombre: "Saga", de: E.saga }, { id: "subsaga", nombre: "Subsaga", de: E.subsaga, suelto: true }, { id: "rareza", nombre: "Rareza", de: E.rareza }, { id: "rol", nombre: "Rol", de: E.rolGeneral }, { id: "nivel", nombre: "Nivel", de: E.nivel }]); this.l = personas;
    this.luces(.22, 2.1, "#fff1dc", [2.4, 8.5, 6.5], [0, 1.6, 0], .34); this.punto("#5f8dff", .9, -4, 4, -2.5); this.luzColor = this.punto("#ffc94a", 1.5, 0, 3.2, -2.2, 9);
    // Pasillo de gala: piso negro brillante, columnas de ladrillo y cartas enmarcadas que se pierden al fondo.
    const piso = new T.Mesh(new T.PlaneGeometry(60, 50), new T.MeshStandardMaterial({ color: t.color("#080a14"), roughness: .16, metalness: .35, envMapIntensity: .35 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; S.add(piso);
    for (const l of [-1, 1]) { L.pon(S, .5, 9, 26, pared, l * 5.6, 4.5, -7); for (let i = 0; i < 5; i++) { const z = 1.2 - i * 3.6; L.pon(S, .8, 9, .6, negro, l * 5.3, 4.5, z); const b = new T.Mesh(new T.BoxGeometry(.05, 8, .05), L.led); b.position.set(l * 4.88, 4, z + .2); S.add(b); L.luz(S, l * 4.6, .02, z, 2.6, 2.4, .35); } }
    for (let i = 0; i < 16; i++) { const l = i % 2 ? 1 : -1, z = -.6 - Math.floor(i / 4) * 3.6, y = i % 4 < 2 ? 3.9 : 1.75, g = new T.Group(); g.position.set(l * 5.3, y, z); g.rotation.y = -l * Math.PI / 2; S.add(g); L.pon(g, 1.62, 2.06, .1, L.oro, 0, 0, -.02, .03); L.pon(g, 1.52, 1.96, .1, negro, 0, 0, .01, .02); const n = this.naipe(g, { x: 0, y: 0, z: .08, s: 1.3 }); n.luzMeta = .12; this.muro.push(n); void m.viste(n, personas[(i * 3 + 4) % personas.length]!); }
    // Escenario: tres escalones laqueados, aro de luz y abanico de tubos detrás.
    L.disco(S, 2.5, .22, negro); L.disco(S, 2.05, .24, negro, 0, .2, 0); L.disco(S, 1.6, .26, t.plastico("#15192e", { roughness: .18 }), 0, .42, 0); S.add(t.studs(t.aro(1.82, .44, 34), negro)); this.aro = new T.Group(); S.add(this.aro); const mat = this.barra = new T.MeshBasicMaterial({ color: t.color("#ffc94a"), toneMapped: false });
    for (const [r, y] of [[2.51, .1], [2.06, .34], [1.61, .58]] as const) { const a = new T.Mesh(new T.TorusGeometry(r, .02, 8, 96), mat); a.rotation.x = Math.PI / 2; a.position.y = y; this.aro.add(a); }
    this.tubos = new T.Group(); this.tubos.position.set(0, 2.5, -3.4); S.add(this.tubos); for (let i = 0; i < 15; i++) { const a = (i - 7) / 7 * 1.9, b = new T.Mesh(new T.BoxGeometry(.07, 1.5 + (i % 2) * .7, .07), mat); b.position.set(Math.sin(a) * 2.9, Math.cos(a) * 2.9, 0); b.rotation.z = -a; this.tubos.add(b); } { const a = new T.Mesh(new T.TorusGeometry(2.05, .05, 10, 96), mat); this.tubos.add(a); } L.luz(S, 0, 2.5, -3.6, 9, 9, .34, false, "#5f8dff"); L.luz(S, 0, .69, 0, 3.2, 3.2, .4);
    this.telon = new T.Mesh(new T.PlaneGeometry(80, 50), new T.MeshBasicMaterial({ color: "#02030a", transparent: true, opacity: 0, depthWrite: false })); this.telon.renderOrder = 3; S.add(this.telon);
    this.riel = Array.from({ length: 11 }, () => this.naipe(S, { x: 0, y: -3, z: 3, s: .01 })); this.carta = this.naipe(S, { x: -3, y: 2, z: 3, s: .01 }, .35); this.ef = new Efectos(t, S, m.chico, { z: 0, y: .7, radio: 1.5 });
  }
  override festeja(c: CartaAlbum) { this.figura(c.id, "p", this.S, { x: 0, y: .68, z: 0, s: 2.75 }, 2.75).toca("victoria"); const q = colorDe(c); this.ef.onda(0, .72, 0, q, 4); this.ef.rafaga(0, 1.4, .3, q, { n: 120 }); }
  override toca(n: Naipe) { const k = this.riel.indexOf(n); if (k < 0) return; const i = this.l.findIndex(c => c.clave === n.clave); if (i >= 0) this.elige(i); }
  rects() {
    const { W, H, forma } = this.m; if (forma === "alto") { const top = 108, pan = W > 600 ? 350 : 318, rl = Math.min(190, H * .165), yr = H - pan - rl - 16; return { fig: { x: 0, y: top, w: W, h: yr - top - 6 }, riel: { x: 0, y: yr, w: W, h: rl }, panel: { x: 10, y: H - pan - 8, w: W - 20, h: pan }, filtros: { x: 10, y: 60, w: W - 20, h: 46 }, carta: null }; }
    const b = forma === "bajo", top = b ? 52 : 128, rl = b ? 58 : Math.round(H * .215), p = b ? 10 : 24, izq = Math.round(W * (b ? .61 : .57)), h = H - top - rl - (b ? 14 : 34), w = h / 1.4;
    return { fig: { x: izq, y: b ? 52 : 78, w: W - izq - 6, h: H - (b ? 108 : 92) }, riel: { x: p, y: H - rl - (b ? 4 : 14), w: izq - p, h: rl }, carta: { x: p, y: top, w, h }, panel: { x: p + w + (b ? 10 : 20), y: top, w: izq - p - w - (b ? 14 : 34), h }, filtros: b ? { x: izq + 20, y: H - 54, w: W - izq - 30, h: 46 } : { x: p, y: 74, w: izq - p - 8, h: 46 } };
  }
  arma(ya = false) {
    const { m, l } = this, { forma } = m, r = this.rects(), c = l[this.i], n = l.length; this.encuadra({ t: [0, 1.98, 0], w: forma === "alto" ? 3.9 : 4.4, h: 4.1, e: .07, f: 34 }, r.fig, ya);
    m.filtros(this.f.html(m.W, m.H, r.filtros), this.lupa ? null : r.filtros); if (!c) { m.panel(nada, r.panel); m.flechas(null); this.riel.forEach(q => q.va({ ...lista(q), s: .001 })); this.carta.va({ ...lista(this.carta), s: .001 }); for (const q of this.munecos.values()) q.va({ x: 0, y: .68, z: 0, s: .001 }); return; }
    const col = colorDe(c), Z = forma === "ancho" ? 3.4 : this.meta.t.z + this.meta.d * .62, hc = r.riel.h * (forma === "alto" ? .8 : .78), wc = hc / 1.4, hueco = wc * 1.1, lado = Math.min(5, Math.floor((r.riel.w / 2 - wc * .6 - (forma === "alto" ? 0 : 44)) / hueco)), cx = r.riel.x + r.riel.w / 2, usados = new Set<number>();
    for (let d = -5; d <= 5; d++) { const q = this.riel[vuelta(this.i + d, 11)]!, k = vuelta(this.i + d, n), ve = Math.abs(d) <= lado && !usados.has(k) && !this.lupa; if (ve) usados.add(k); const e = d ? .86 : 1.08, R = { x: cx + d * hueco - wc * e / 2, y: r.riel.y + (r.riel.h - hc * e) / 2 - (d ? -hc * .05 : hc * .04), w: wc * e, h: hc * e }; const p = this.cabe(R, Z - Math.abs(d) * .05, { ry: 0 }); if (ve) void m.viste(q, l[k]!); q.va(ve ? p : { ...p, s: .001 }); q.luzMeta = ve && !d ? .8 : 0; q.halo.material.color.copy(m.t.color(colorDe(l[k]!))); }
    const C = this.carta; void m.viste(C, c, true); void m.ficha(C, c); C.halo.material.color.copy(m.t.color(col)); C.luzMeta = .4; C.va(this.lupa ? this.enLupa() : r.carta ? this.cabe(r.carta, Z) : { ...this.cabe({ x: cx - 30, y: r.riel.y, w: 60, h: 84 }, Z - .4), s: .001 }); this.telon.position.set(0, 2, this.meta.t.z + this.meta.d * .5);
    for (const [k, q] of this.munecos) if (k !== "p" + c.id) q.va({ x: 0, y: .68, z: 0, s: .001 }); const f = this.figura(c.id, "p", this.S, { x: 0, y: .68, z: 0, s: .05 }, 2.75); f.va({ x: 0, y: .68, z: 0, s: 1 }); if (this.quien !== c.id) { this.quien = c.id; f.toca("saludo"); this.ef.onda(0, .72, 0, col, 2.4); this.ef.rafaga(0, .8, 0, col, { n: 40, modo: "polvo", radio: 1.2 }); }
    this.barra.color.copy(m.t.color(col)); this.luzColor.color.copy(m.t.color(col)); this.ef.prende("haz", 0, .6, -.5, col, .22);
    const q = cartaV2(c.id), b = BIOS[c.id], rol = E.rol(c), nv = E.nivel(c), sub = E.subsaga(c);
    m.panel(`<div class="emb">${E.saga(c).icono}${sub && sub.icono !== E.saga(c).icono && sub.icono.startsWith("<img") ? sub.icono : ""}${E.rareza(c).icono}${rol?.icono ?? ""}${nv?.icono ?? ""}${tuya(c)}</div><h2>${limpio(c.nombre)}</h2><p class="rango" style="color:${col}">${NOMBRE_EDICION[c.edicion]}${rol ? ` · ${limpio(rol.nombre)}` : ""}${q ? ` · ${overall(q)}` : ""}</p><p class="texto">${limpio(b ? b.personalidad : q ? mayus(q.oficio) + "." : "")}</p>${b ? `<p class="texto frase mas">«${limpio(b.frases[0])}»</p>` : ""}${q ? `<dl class="barras" style="--c:${col}">${q.habilidades.map((h, k) => `<div><dt>${HABILIDADES[k]}</dt><dd><i style="width:${h}%"></i></dd><b>${h}</b></div>`).join("")}</dl>` : ""}${compraDe(c)}${dosMas()}`, this.lupa ? null : r.panel);
    const my = r.riel.y + r.riel.h / 2 - 22; if (this.lupa || forma === "alto") m.flechas(null); else m.flechas({ x: r.riel.x, y: my, w: 44, h: 44 }, { x: r.riel.x + r.riel.w - 44, y: my, w: 44, h: 44 });
  }
  override vive(dt: number) { this.telon.material.opacity += ((this.lupa ? .82 : 0) - this.telon.material.opacity) * Math.min(1, dt * 7); this.telon.visible = this.telon.material.opacity > .01; if (!this.m.quieto) this.tubos.children.forEach((b: T3, i: number) => { if (i < 15) b.scale.y = .8 + .2 * Math.sin(this.tiempo * 1.6 + i * .7); }); this.ef.anda(Math.min(dt, .1), this.m.C); }
}
const lista = (q: Naipe) => ({ x: q.d[0]!, y: q.d[1]!, z: q.d[2]!, rx: q.d[3]!, ry: q.d[4]!, rz: q.d[5]!, s: q.d[6]! });

// ---------------------------------------------------------------- Tácticas
type Efecto = "protege" | "ataca" | "suma" | "cambia" | "todos";
const CLASE: Record<Efecto, string> = { protege: "turno escudo salvavidas rebote candado regenera piedra reliquias desaparicion pirata", ataca: "doble-castigo mesero contrarreloj congelado thor telarana penitencia kriptonita repulsor lado-oscuro", suma: "rebaja segundo-intento prorroga mano-amiga pista-extra velocidad furia anillos", cambia: "cambio dos-caminos suerte relevo duelo-dados magnetico simbiosis humor guantelete dragon anillo", todos: "chasquido cuarta-pared marejada kraken jumanji" };
const TEXTO: Record<Efecto, { nombre: string; cuando: string; ventaja: string; mesa: string }> = {
  protege: { nombre: "Defensa", cuando: "Cuando te toque un castigo o te ataquen", ventaja: "Sales limpio", mesa: "El golpe rebota y no te toca" }, ataca: { nombre: "Ataque", cuando: "Cuando alguien te lleve ventaja", ventaja: "Frenas a quien elijas", mesa: "Tu golpe cae sobre quien elijas" },
  suma: { nombre: "Impulso", cuando: "Antes de cumplir tu reto", ventaja: "Más fácil o con más premio", mesa: "Tu lugar en la tabla sube" }, cambia: { nombre: "Cambio", cuando: "Cuando tu carta no te convenga", ventaja: "Otra carta u otra jugada", mesa: "Las cartas cambian de manos" }, todos: { nombre: "Toda la mesa", cuando: "Cuando la mesa esté muy tranquila", ventaja: "Mueves a todos a la vez", mesa: "El efecto le llega a toda la mesa" },
};
const claseDe = (id: string) => (Object.keys(CLASE) as Efecto[]).find(k => CLASE[k].split(" ").includes(id)) ?? "cambia";
const dura = (e: string) => /3 rondas/.test(e) ? "3 rondas" : /próximos 3 turnos/.test(e) ? "3 turnos" : /hasta que acabe/.test(e) ? "Este juego" : /ronda/.test(e) ? "1 ronda" : /próximo turno|siguiente turno/.test(e) ? "1 turno" : "Al momento";
/** Quién sale en la mesa cuando se juega cada táctica. Lo que no tiene dueño lo presenta Don ALVur. */
export class Tacticas extends SalaCartas {
  f: Filtros; tambor: T3; base: T3; vit: Naipe[] = []; carta: Naipe; giro = 0; giroMeta = 0; mini: T3; peon: T3[] = []; bola: T3; domo: T3; aro: T3; torre: T3; naipecitos: T3[] = []; clase: Efecto = "protege"; telon: T3; led: T3; ef: Efectos; RT = 1.42; donde = { x: 0, y: 0, z: 0 };
  constructor(m: Mundo, tacticas: CartaAlbum[]) {
    super(m, "#170c26", [15, 32]); const { T, t, L } = m, S = this.S, mor = t.plastico("#8f2f86"), osc = t.plastico("#24123a", { roughness: .5, envMapIntensity: .35 }); this.f = new Filtros(tacticas, [{ id: "clase", nombre: "Uso", de: c => { if (c.tipo !== "comodin") return null; const n = TEXTO[claseDe(c.comodin.id)].nombre; return { de: "Uso", nombre: n, icono: E.TRAZO[n as "Defensa"], color: "#e7c2ff" }; } }, { id: "rareza", nombre: "Rareza", de: E.rareza }]); this.l = tacticas; this.i = tacticas.findIndex(c => c.id === "escudo" || c.clave.endsWith(":escudo")); if (this.i < 0) this.i = 0;
    this.luces(.42, 1.7, "#ffeaf9", [4, 9, 8], [0, 2, 0], .5); this.punto("#c56bff", 1.3, -4, 4, -2, 12); this.punto("#ff8a3d", .7, 5, 3, 1, 10);
    // Sala de estrategia: tablero de casillas en el piso, muros altos y librerías de mazos entre tubos de luz.
    const [c, x] = t.lienzo(1024, 1024); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 2 ? "#2b1645" : "#1d0f31"; x.fillRect(i * 128, j * 128, 128, 128); x.strokeStyle = "#c56bff40"; x.lineWidth = 3; x.strokeRect(i * 128 + 2, j * 128 + 2, 124, 124); } const q = t.deLienzo(c); q.wrapS = q.wrapT = T.RepeatWrapping; q.repeat.set(4, 4); const piso = new T.Mesh(new T.PlaneGeometry(44, 44), new T.MeshStandardMaterial({ map: q, roughness: .28, envMapIntensity: .4 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; S.add(piso);
    this.led = new T.MeshBasicMaterial({ color: t.color("#d98bff"), toneMapped: false }); for (let i = -5; i <= 5; i++) { const a = i * .27, g = new T.Group(); g.position.set(Math.sin(a) * 9, 0, 3.4 - Math.cos(a) * 9); g.rotation.y = -a; S.add(g); L.pon(g, 2.3, 8, .4, osc, 0, 4, 0); for (const y of [1.2, 2.6, 4, 5.4]) { L.pon(g, 1.9, .08, .6, mor, 0, y, .4); for (let k = 0; k < 6; k++) { const h = .55 + ((k * 7 + i * 3 + y * 5) % 4) * .1, b = L.pon(g, .22, h, .4, t.plastico(["#c4281c", "#f5b81c", "#3f63c8", "#8f2f86", "#f6f1e6", "#0f6b5c"][vuelta(k + i * 2 + Math.round(y), 6)]!), -.72 + k * .29, y + h / 2 + .04, .42, .03); b.castShadow = false; } } const b = new T.Mesh(new T.BoxGeometry(.05, 7.6, .05), this.led); b.position.set(1.16, 3.9, .3); g.add(b); }
    // Vitrina giratoria.
    this.base = new T.Group(); this.tambor = new T.Group(); S.add(this.base, this.tambor); L.disco(this.base, 1.95, .28, L.negro); L.disco(this.base, 1.78, .22, mor, 0, .26, 0); this.base.add(t.studs(t.aro(1.8, .3, 32), mor)); const a = t.malla(new T.CylinderGeometry(.5, .5, 4.3, 32), t.plastico("#f6f1e6"), 0, 2.6, 0); this.tambor.add(a); for (let k = 0; k <= 4; k++) L.disco(this.tambor, 1.46, .07, mor, 0, .5 + k * 1.04, 0); L.disco(this.tambor, 1.6, .28, mor, 0, 4.72, 0); this.tambor.add(t.studs(t.aro(1.45, 5, 26), mor)); { const l = new T.Mesh(new T.TorusGeometry(1.5, .025, 8, 64), this.led); l.rotation.x = Math.PI / 2; l.position.y = 4.68; this.tambor.add(l); } L.luz(S, 0, .02, 0, 7, 7, .5, true, "#d98bff");
    tacticas.forEach(k => { const n = this.naipe(this.tambor, { x: 0, y: 2, z: 0, s: .01 }); this.vit.push(n); void m.viste(n, k); }); this.carta = this.naipe(S, { x: 1, y: 2, z: 2, s: .01 }, .6); this.ef = new Efectos(t, S, m.chico, { z: 0, y: 0, radio: 9 });
    this.telon = new T.Mesh(new T.PlaneGeometry(80, 50), new T.MeshBasicMaterial({ color: "#0a0412", transparent: true, opacity: 0, depthWrite: false })); this.telon.renderOrder = 3; S.add(this.telon);
    // Mini tablero que actúa el efecto: tú (amarillo) y dos rivales.
    const g = this.mini = new T.Group(); S.add(g); L.pon(g, 4, .22, 1.9, t.plastico("#1f4590"), 0, 0, 0, .08); L.pon(g, 3.8, .06, 1.7, t.plastico("#16326f"), 0, .12, 0, .04); for (const [x, co] of [[-1.35, "#f5b81c"], [1.35, "#c4281c"], [0, "#0f9d7a"]] as const) { const p = new T.Group(), k = t.plastico(co); p.position.set(x, .15, x ? .1 : -.45); L.disco(p, .3, .1, k); const cu = t.malla(new T.CylinderGeometry(.12, .25, .55, 24), k, 0, .36, 0), ca = t.malla(new T.SphereGeometry(.2, 24, 16), k, 0, .78, 0); p.add(cu, ca); g.add(p); this.peon.push(p); }
    this.bola = t.malla(new T.IcosahedronGeometry(.16, 0), t.plastico("#ff5a3c", { emissive: "#ff3a1c", emissiveIntensity: .7 }), 0, 1, .1); this.domo = new T.Mesh(new T.SphereGeometry(.62, 32, 20, 0, 7, 0, Math.PI / 1.7), new T.MeshBasicMaterial({ color: t.color("#7fd8ff"), transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide, toneMapped: false })); this.domo.position.set(-1.35, .3, .1); this.aro = new T.Mesh(new T.TorusGeometry(1, .05, 8, 48), new T.MeshBasicMaterial({ color: t.color("#ffc94a"), transparent: true, toneMapped: false })); this.aro.rotation.x = Math.PI / 2; this.torre = new T.Group(); for (let k = 0; k < 3; k++) this.torre.add(t.malla(t.bloque(.6, .2, .6, .03), t.plastico(["#f5b81c", "#f6f1e6", "#f5b81c"][k]!), -1.35, .2 + k * .21, .1)); for (const k of [0, 1]) { const n = new T.Mesh(t.bloque(.3, .42, .03, .02), t.plastico(k ? "#c4281c" : "#f5b81c")); this.naipecitos.push(n); g.add(n); } g.add(this.bola, this.domo, this.aro, this.torre);
  }
  override toca(n: Naipe) { const i = this.l.findIndex(c => c.clave === n.clave); if (i >= 0 && n !== this.carta) this.elige(i); }
  override festeja(c: CartaAlbum) { const d = this.donde, q = colorDe(c); this.ef.onda(d.x, d.y + .05, d.z, q, 2.4); this.ef.rafaga(d.x, d.y + 1, d.z, q, { n: 100 }); }
  sitio(i: number) { const a = (i % 11) / 11 * 6.2832; return { x: Math.sin(a) * this.RT, y: 4.14 - Math.floor(i / 11) * 1.04, z: Math.cos(a) * this.RT, ry: a, s: .67 }; }
  override mueve(dx: number, dy: number) { if (this.lupa || this.captura) return super.mueve(dx, dy); const n = this.l.length; if (!n) return; if (dx) { const f = Math.floor(this.i / 11) * 11, k = Math.min(11, n - f); this.elige(f + vuelta(this.i - f + dx, k)); } else if (dy) { const j = this.i + dy * 11; this.elige(j < 0 ? this.i % 11 + Math.floor((n - 1) / 11) * 11 < n ? this.i % 11 + Math.floor((n - 1) / 11) * 11 : n - 1 : j >= n ? this.i % 11 : j); } }
  rects() {
    const { W, H, forma } = this.m; if (forma === "alto") { const g = W > 600, pan = g ? 362 : 340, mi = g ? 150 : 0, y = 108, h = H - pan - y - 24, cw = Math.min(W * .54, h / 1.4), dw = W - cw - 24; return { dr: { x: -W * .04, y, w: dw + W * .04, h: h - mi }, carta: { x: W - cw - 16, y: y + (h - cw * 1.4) / 2, w: cw, h: cw * 1.4 }, mini: mi ? { x: 6, y: H - pan - mi - 14, w: dw - 6, h: mi } : null, panel: { x: 10, y: H - pan - 8, w: W - 20, h: pan }, filtros: { x: 10, y: 60, w: W - 20, h: 46 } }; }
    const b = forma === "bajo", p = b ? 10 : 24, pw = b ? 338 : Math.min(480, W * .35), mi = b ? 0 : H * .23, top = b ? 52 : 78, dw = W * (b ? .25 : .27), x = dw + (b ? 4 : 10), w = W - pw - p - x - (b ? 14 : 30), y = top + 54, h = H - y - (b ? 12 : 24), cw = Math.min(w, h / 1.4);
    return { dr: { x: 0, y: top, w: dw, h: H - top - 10 }, carta: { x: x + (w - cw) / 2, y: y + (h - cw * 1.4) / 2, w: cw, h: cw * 1.4 }, mini: b ? null : { x: W - pw - p, y: H - mi - 14, w: pw, h: mi }, panel: { x: W - pw - p, y: b ? 52 : 82, w: pw, h: H - (b ? 60 : 82 + mi + 26) }, filtros: { x, y: top, w, h: 46 } };
  }
  arma(ya = false) {
    const { m } = this, r = this.rects(), c = this.l[this.i]; this.encuadra({ t: [0, 2.55, 0], w: 4, h: 5.3, e: .12, f: 36 }, r.dr, ya); m.filtros(this.f.html(m.W, m.H, r.filtros), this.lupa ? null : r.filtros); this.telon.position.set(0, 2, this.meta.t.z + this.meta.d * .5); const esta = new Map(this.l.map((k, i) => [k.clave, i])); this.f.de.forEach((k, j) => { const i = esta.get(k.clave), n = this.vit[j]!; if (i === undefined || i === this.i) n.va({ ...lista(n), s: .001 }); else n.va(this.sitio(i)); });
    if (!c || c.tipo !== "comodin") { m.panel(nada, r.panel); m.flechas(null); this.carta.va({ ...lista(this.carta), s: .001 }); this.mini.visible = false; return; }
    const a = (this.i % 11) / 11 * 6.2832; let d = -a + .2 - this.giroMeta; d -= Math.round(d / 6.2832) * 6.2832; this.giroMeta += d; const C = this.carta, col = colorDe(c), k = this.clase = claseDe(c.comodin.id), x = TEXTO[k]; void m.viste(C, c, true); void m.ficha(C, c); C.halo.material.color.copy(m.t.color(col)); C.luzMeta = .6; C.va(this.lupa ? this.enLupa() : this.cabe(r.carta, 2.6)); this.mini.visible = !!r.mini && !this.lupa;
    if (r.mini) { const zm = m.forma === "alto" ? this.meta.t.z + this.meta.d * .6 : 2.6, p = this.en(r.mini.x + r.mini.w / 2, r.mini.y + r.mini.h * .62, zm); this.mini.position.set(p.x, p.y, zm); this.mini.scale.setScalar(Math.min(r.mini.w / 5, r.mini.h / 1.95) * p.u); this.mini.rotation.x = .2; }
    if (!this.lupa) { const q = this.en(r.carta.x + r.carta.w / 2, r.carta.y + r.carta.h * .6, 2.6); this.donde = { x: q.x, y: q.y, z: 2.6 }; }
    m.panel(`<div class="emb"><span class="ico">${E.TRAZO[x.nombre as "Defensa"]}</span>${E.rareza(c).icono}<small style="color:${col}">${x.nombre} · ${NOMBRE_RAREZA[c.rareza]}</small>${tuya(c)}</div><h2>${limpio(c.nombre)}</h2><p class="texto grande efecto">${limpio(c.comodin.efecto)}</p><dl class="datos"><div><dt>Úsala</dt><dd>${x.cuando}</dd></div><div><dt>Ventaja</dt><dd>${x.ventaja}</dd></div><div><dt>Dura</dt><dd>${dura(c.comodin.efecto)}</dd></div><div><dt>Límite</dt><dd>1 por ronda, hasta ${TOPE_COMODIN} iguales</dd></div><div class="mas"><dt>En la mesa</dt><dd>${x.mesa}</dd></div></dl>${compraDe(c)}${dosMas()}`, this.lupa ? null : r.panel);
    const y = m.forma === "alto" ? m.W > 600 ? r.dr.y + r.dr.h - 30 : r.panel.y - 50 : m.H - (m.forma === "bajo" ? 50 : 66); m.flechas(this.lupa ? null : { x: r.dr.x + r.dr.w / 2 - 56, y, w: 44, h: 44 }, { x: r.dr.x + r.dr.w / 2 + 12, y, w: 44, h: 44 });
  }
  override vive(dt: number, ya: boolean) {
    this.giro += (this.giroMeta - this.giro) * (ya ? 1 : Math.min(1, dt * 5)); this.tambor.rotation.y = this.giro; this.telon.material.opacity += ((this.lupa ? .85 : 0) - this.telon.material.opacity) * Math.min(1, dt * 7); this.telon.visible = this.telon.material.opacity > .01; this.ef.anda(Math.min(dt, .1), this.m.C); if (!this.mini.visible) return;
    const k = this.clase, u = this.m.quieto ? .5 : this.tiempo % 2.8 / 2.8, ida = Math.min(1, u / .42), [yo, el, otro] = this.peon, ease = (q: number) => q * q * (3 - 2 * q); this.domo.visible = k === "protege"; this.bola.visible = k === "protege" || k === "ataca"; this.aro.visible = k === "todos"; this.torre.visible = k === "suma"; this.naipecitos.forEach(n => { n.visible = k === "cambia"; }); yo.position.y = .15; el.position.y = .15; el.rotation.z = otro.rotation.z = 0; otro.position.y = .15;
    if (k === "protege") { const q = u < .42 ? 1.35 - ease(ida) * 2.05 : -.7 + Math.min(1, (u - .42) / .4) * 1.6; this.bola.position.set(q, .75 + Math.sin(Math.min(1, ida) * 3.14) * .5 + (u > .42 ? (u - .42) * 1.4 : 0), .1); this.bola.scale.setScalar(u > .8 ? Math.max(.01, 1 - (u - .8) * 6) : 1); this.domo.material.opacity = .2 + (u > .4 && u < .62 ? .45 * (1 - (u - .4) / .22) : 0); }
    else if (k === "ataca") { this.bola.position.set(-1.1 + ease(ida) * 2.3, .75 + Math.sin(ida * 3.14) * .7, .1); this.bola.scale.setScalar(u > .42 ? .01 : 1); if (u > .42) el.rotation.z = -Math.sin(Math.min(1, (u - .42) / .25) * 1.57) * .9 * (u > .85 ? (1 - u) / .15 : 1); }
    else if (k === "suma") { const p = Math.min(3, Math.floor(u * 4.4)); this.torre.children.forEach((b: T3, i: number) => { b.visible = i < p; }); yo.position.y = .15 + p * .21 + Math.max(0, Math.sin(u * 4.4 * 6.283)) * .06; }
    else if (k === "cambia") this.naipecitos.forEach((n, i) => { const q = ease(Math.min(1, Math.max(0, (u - .15) / .55))), s = i ? 1 : -1; n.position.set(s * (1.35 - q * 2.7), 1.25 + Math.sin(q * 3.14) * (i ? .5 : .1), .35); n.rotation.y = q * 6.283; });
    else { this.aro.position.set(-1.35, .2, .1); this.aro.scale.setScalar(.2 + u * 3); this.aro.material.opacity = 1 - u; for (const [p, x] of [[otro, .35], [el, .62]] as const) { const h = Math.max(0, Math.sin(Math.min(1, Math.max(0, (u - x) / .25)) * 3.14)); p.position.y = .15 + h * .4; p.rotation.z = h * .25; } }
  }
}
