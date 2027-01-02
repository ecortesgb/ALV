// La tienda como punto de partida: Don ALVur atiende y la cámara recorre las cinco secciones.
import { Local, SITIO, type Zona } from "./sitio";
import { LETRA } from "../local";
import { DORSO_SOBRE, SOBRES_ALV } from "../../../content/tienda";
import type { CartaAlbum } from "../../coleccionDatos";
import { bolsa } from "./bolsa";
import { boton, limpio, Sala, vuelta, type Mundo, type Muneco, type T3, type Toma } from "./sala";

export type IdSala = "libro" | "personajes" | "artes" | "sobres" | "tacticas";
export const SALAS: { id: IdSala; nombre: string; corto: string; frase: string; color: string; dice: string[] }[] = [
  { id: "libro", nombre: "Mi libro", corto: "Mi libro", frase: "Tus cartas, página por página", color: "#7a2b1d", dice: ["Tu libro está en su atril. Ábrelo y presume.", "¿Repasando lo que ya tienes? Así se empieza."] },
  { id: "personajes", nombre: "Personajes", corto: "Personajes", frase: "Escoge a alguien y míralo de cuerpo entero", color: "#0a0e1d", dice: ["¿Vienes por alguien en especial? Pásale por aquí.", "Aquí adentro todos se ven más altos."] },
  { id: "artes", nombre: "Artes", corto: "Artes", frase: "Portadas, pósters y objetos para colgar", color: "#17493d", dice: ["Mi galería. Se mira todo lo que quieras.", "Las piezas de honor están en marco dorado."] },
  { id: "sobres", nombre: "Sobres", corto: "Sobres", frase: "Escoge, abre y descubre aquí mismo", color: "#3a2405", dice: ["Recién llegados. ¿Uno o varios?", "Agarra el que te lata: todos traen sorpresa."] },
  { id: "tacticas", nombre: "Tácticas", corto: "Tácticas", frase: "Ayudas y trampas para tus partidas", color: "#3b1547", dice: ["Con una buena táctica, la mesa es tuya.", "Gira la vitrina: la tuya anda por ahí."] },
];
/** La vuelta: del mostrador a la derecha. Sobres y Mi libro cuelgan del mostrador. */
export const VUELTA: IdSala[] = ["sobres", "artes", "tacticas", "personajes"];
export const parada = (id: IdSala) => id === "sobres" || id === "libro" ? "Mostrador" : SALAS.find(s => s.id === id)!.nombre;
const TOMA: Record<IdSala | "don", { ancho: Toma; alto: Toma }> = {
  don: { ancho: { t: [-.6, 2.35, 0], w: 7.4, h: 5.3, e: .1, a: .1, f: 36 }, alto: { t: [-2.05, 2.7, 0], w: 3.7, h: 4.6, e: .1, a: .05, f: 46 } },
  libro: { ancho: { t: [0, 2, 0], w: 6.8, h: 4.8, e: .34, f: 38 }, alto: { t: [0, 2, 0], w: 4.1, h: 5.2, e: .34, f: 50 } }, personajes: { ancho: { t: [0, 2.7, 0], w: 8, h: 5.4, e: .1, f: 38 }, alto: { t: [0, 2.7, 0], w: 4.4, h: 5.8, e: .08, f: 50 } },
  artes: { ancho: { t: [0, 2.9, -.5], w: 8.6, h: 5.6, e: .08, f: 38 }, alto: { t: [0, 2.9, -.5], w: 4.6, h: 5.8, e: .08, f: 50 } }, sobres: { ancho: { t: [.5, 2.4, 0], w: 8.2, h: 5.4, e: .1, f: 38 }, alto: { t: [1.32, 2.75, 0], w: 5.4, h: 5.4, e: .1, f: 50 } }, tacticas: { ancho: { t: [0, 3.2, 0], w: 7.4, h: 6.1, e: .1, f: 38 }, alto: { t: [0, 3.2, 0], w: 4.3, h: 6.3, e: .1, f: 50 } },
};
export class Hub extends Sala {
  i = 0; cerca = false; mira = false; giro = 0; sentido = 0; vez = 0; visto = false; don!: Muneco; tambor!: T3; sol: T3; tele: Muneco[] = []; gente: string[];
  constructor(m: Mundo, personas: CartaAlbum[], artes: CartaAlbum[], tacticas: CartaAlbum[], portadas: string[], src: (n: string) => string) {
    super(m, "#1a3f86"); this.recta = true; const { T, t, P } = m, S = this.S; this.cielo = new T.HemisphereLight("#fff0da", "#8a5a34", .5); const sol = this.sol = new T.DirectionalLight("#ffe9c6", 1.25); sol.castShadow = true; sol.shadow.mapSize.setScalar(m.chico ? 1024 : 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .035; sol.shadow.radius = 4; { const k = sol.shadow.camera; k.left = k.bottom = -6.5; k.right = k.top = 6.5; k.near = 1; k.far = 46; } this.foco = new T.SpotLight("#ffe2ae", 1.2, 18, .6, .8, 1.2); S.add(this.cielo, sol, sol.target, this.foco, this.foco.target);
    const L = m.L = new Local(t, S); L.nombres.visible = false; L.banderas.visible = false; this.gente = personas.slice(0, 4).map(c => c.id);
    this.don = this.figura("don-alvur", "don", L.Z.sobres, { x: -2.7, y: .72, z: -.7, s: 1 }, 2.55); this.don.toca("saludo");
    personas.slice(0, 9).forEach((c, i) => { const d = i - 4, n = this.naipe(L.Z.personajes, { x: d * .9, y: d ? .88 : 1, z: d ? 1.55 : 1.9, rx: -.16, s: d ? .64 : .8 }); void m.viste(n, c); }); this.figura(personas[0]!.id, "h", L.Z.personajes, { x: 0, y: 1.61, z: -.4, s: 1 });
    for (let i = 0; i < 12; i++) { const x = (i % 6 - 2.5) * 1.4, y = i < 6 ? 3.9 : 2.05; L.pon(L.Z.artes, 1.24, 1.66, .1, i % 3 ? L.maderaO : L.oro, x, y, -2.93, .03); L.luz(L.Z.artes, x, y + .5, -2.95, 2.1, 2.5, .34, false); void m.viste(this.naipe(L.Z.artes, { x, y, z: -2.85, s: 1.08 }), artes[i % artes.length]!); } void m.viste(this.naipe(L.Z.artes, { x: 0, y: 2.2, z: .05, rx: -.08, s: 1.75 }, .2), artes[0]!, true);
    const tb = this.tambor = new T.Group(), mor = t.plastico("#8f2f86"); tb.position.set(0, 0, -.75); L.Z.tacticas.userData.base.position.set(0, 0, -.75); L.Z.tacticas.add(tb); tb.add(t.malla(new T.CylinderGeometry(.5, .5, 4.1, 32), t.plastico("#f6f1e6"), 0, 2.6, 0)); for (let f = 0; f <= 4; f++) L.disco(tb, 1.46, .07, mor, 0, .56 + f * 1.02, 0); L.disco(tb, 1.6, .28, mor, 0, 4.68, 0); tb.add(t.studs(t.aro(1.45, 4.96, 26), mor)); tacticas.forEach((c, i) => { const a = (i % 11) / 11 * 6.2832; void m.viste(this.naipe(tb, { x: Math.sin(a) * 1.42, y: 4.12 - Math.floor(i / 11) * 1.02, z: Math.cos(a) * 1.42, ry: a, s: .66 }), c); });
    SOBRES_ALV.forEach((s, k) => { const x = -.45 + k * 1.78, z = Math.sqrt(10.6 ** 2 - x * x) - 10, a = Math.asin(x / 11), q = this.sobre(L.Z.sobres, { x, y: 2.36, z, rx: -.05, s: .58 }, k); void P.viste(q, portadas[[3, 6, 8][k]!]!); void P.dorso(q, src(DORSO_SOBRE)); const l = L.letrero(1.5, .72, "#1c1a24", (c, w, h) => { c.fillStyle = s.color; c.textAlign = "center"; c.textBaseline = "middle"; c.font = LETRA(h * .5); c.fillText(s.corto, w / 2, h * .3, w * .92); c.fillStyle = "#ffe08a"; c.font = LETRA(h * .44); c.fillText(`${s.precio} monedas`, w / 2, h * .74, w * .92); }, false); l.position.set(Math.sin(a) * 11.06, .7, -10 + Math.cos(a) * 11.06); l.rotation.y = a; L.Z.sobres.add(l); });
  }
  get id(): IdSala { return this.cerca ? "libro" : VUELTA[this.i]!; }
  override mueve(dx: number) { if (!dx || this.cerca) return; this.i = vuelta(this.i + dx, 4); this.sentido = dx; this.vez++; this.visto = true; if (!this.i) this.don.toca("saludo"); this.arma(); }
  a(id: IdSala) { const i = VUELTA.indexOf(id); this.cerca = id === "libro"; this.mira = false; this.i = Math.max(0, i); this.visto = true; this.vez++; if (!this.i) this.don.toca(bolsa.ultima ? "festejo" : "saludo"); this.arma(); }
  override atras() { if (this.i || this.cerca) { this.sentido = this.i > 2 ? 1 : -1; this.a("sobres"); return true; } return false; }
  override accion(a: string, v = "") { if (a === "gira") this.mueve(Number(v)); }
  arma(ya = false) {
    const { m } = this, { W, H, forma, L } = m, id = this.id, don = id === "sobres" && !this.mira, o = TOMA[don ? "don" : id][forma === "alto" ? "alto" : "ancho"], z = SITIO[id as Zona], [x, y, zz] = o.t, s = Math.sin(z.ry), c = Math.cos(z.ry), k = this.cerca ? forma === "alto" ? .8 : .55 : 1, abajo = forma === "alto" ? 150 : forma === "bajo" ? 64 : 104, arriba = forma === "bajo" ? 50 : 62;
    // A la derecha la cámara gira siempre a la derecha, también al cerrar la vuelta.
    let g = z.ry + (o.a ?? 0); g += 6.2832 * Math.round((this.giro - g) / 6.2832); if (this.sentido > 0 && g > this.giro + .01) g -= 6.2832; if (this.sentido < 0 && g < this.giro - .01) g += 6.2832; this.giro = g; this.sentido = 0;
    this.encuadra({ t: [z.x + x * c + zz * s, this.cerca ? 1.75 : y, z.z - x * s + zz * c], w: o.w * k, h: o.h * k, e: this.cerca ? .85 : o.e, a: g, f: o.f }, { x: 0, y: arriba, w: W, h: H - arriba - (this.cerca ? 190 : abajo) }, ya); L.techo.visible = (forma !== "alto" || don) && !this.cerca; L.delante.visible = false; L.carteles.sobres!.visible = !don;
    const p = this.sol.target.position; p.copy(this.meta.t); p.y = 1.5; const a = this.meta.a + .5; this.sol.position.set(p.x + Math.sin(a) * 7, 15, p.z + Math.cos(a) * 7); this.foco.position.set(this.meta.t.x + Math.sin(this.meta.a) * 3.4, 7, this.meta.t.z + Math.cos(this.meta.a) * 3.4); this.foco.target.position.copy(this.meta.t); m.filtros("", null); m.flechas(null);
    if (this.cerca) { m.extra(""); m.panel("", null); return; }
    const S0 = SALAS.find(q => q.id === id)!, dice = bolsa.ultima && don ? `<b>¡Buena elección!</b> ${limpio(bolsa.ultima)} ya va contigo. ¿Algo más?` : don ? this.visto ? "<b>¡De vuelta!</b> ¿Ahora qué se te antoja?" : "<b>¡Pásale! Estás en tu tienda.</b> ¿Hoy toca sobre o vienes por alguien en especial?" : `<b>Don ALVur</b> ${S0.dice[this.vez % S0.dice.length]}`; m.extra(dice, don ? "globo don" : "globo chico");
    const al = (d: number) => parada(VUELTA[vuelta(this.i + d, 4)]!); m.panel(`<button data-a="gira" data-v="-1" class="va" aria-label="A la izquierda: ${al(-1)}"><i>◀</i><span>${al(-1)}</span></button><div class="hace">${don ? boton("comprar", "Conseguir sobres", "A", "compra") + boton("libro", "Mi libro", "X", "otra") : boton("comprar", `Entrar a ${S0.nombre}`, "A", "compra")}</div><button data-a="gira" data-v="1" class="va" aria-label="A la derecha: ${al(1)}"><span>${al(1)}</span><i>▶</i></button>`, { x: 10, y: H - abajo + 6, w: W - 20, h: abajo - 14 }, "menu");
  }
  override vive(dt: number) { if (!this.m.quieto) this.tambor.rotation.y += dt * .18; for (const c of this.m.L.gira.children) c.rotation.z -= dt * .8; if (this.don.gesto === "saludo" && this.tiempo % 14 < dt) this.don.toca(this.i ? "reposo" : "saludo"); }
}
