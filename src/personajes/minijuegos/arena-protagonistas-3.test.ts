import { describe, expect, it } from "vitest";
import { ALTO, camaraDe, crearArena, herir, pasoArena, PASO, puedePoder, QUIETO, VEL, vistaDe, type Arena, type Jugador } from "./arena";
import { AREA, BOLA, BOTAS, CAPA_CUBRE, CHAPARRO, EGO, ERIZO, IRA, KRIPTONITA, LAZO, PATRONUS, PROTA, RULETA, SACUDE, SILBA, SIN_MUSICA, type Prota } from "./arena-protagonistas";
import { PODER } from "./arena-poderes";

const pon = (j: Jugador, x: number, z: number, yaw = 0, y = 0) => { Object.assign(j, { x, y, z, vx: 0, vz: 0, vy: 0, piso: true, rastro: [] }); j.e = { ...j.e, yaw, pitch: 0 }; };
const apunta = (a: Jugador, b: Jugador) => { a.pone = 1; for (let i = 0; i < 6; i++) { const c = camaraDe(a, a.e.yaw, a.e.pitch, 1).pos; a.e = { ...a.e, mira: true, yaw: Math.atan2(b.x - c.x, b.z - c.z), pitch: Math.atan2(b.y + 1.4 - c.y, Math.hypot(b.x - c.x, b.z - c.z)) }; } };
const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
function duelo(prota: Prota, lejos = 8, otro: Prota | null = null) {
  const e = crearArena([0, 1, 2].map(i => ({ id: "j" + i, nombre: "J" + i, personaje: "x", cpu: false, prota: i === 0 ? prota : i === 1 ? otro : null })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e);
  const [a, b, c] = e.jugadores as [Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, lejos, Math.PI); pon(c, -40, 30); a.carga = 1; apunta(a, b); e.eventos.length = 0; return { e, a, b, c };
}
const poder = (e: Arena, a: Jugador, s = PASO) => { a.e = { ...a.e, poder: a.e.poder + 1, v: e.t }; pasos(e, s); };
const definitiva = (e: Arena, a: Jugador, s = PASO) => { a.furia = 1; poder(e, a, s); };


describe("arena: protagonistas, tercera tanda", () => {
  it("todos son distintos: rasgo, debilidad, color, poder y definitiva", () => { for (const k of ["rasgo", "debil", "color", "clase", "forma"] as const) expect(new Set(Object.values(PROTA).map(p => p[k])).size, k).toBe(Object.keys(PROTA).length); });
  it("Superman vuela, se cansa y la kriptonita lo apaga", () => {
    const { e, a, b } = duelo("acero"); a.e = { ...QUIETO, salta: 1 }; pasos(e, 0.2); a.e = { ...a.e, salta: 2, sube: 1 }; pasos(e, 1); expect(a.vuela).toBe(true); expect(a.y).toBeGreaterThan(4); a.e = { ...a.e, sube: 0.4 }; pasos(e, 34); expect(a.vuela).toBe(false);
    const c = e.cofres[1]!; pon(a, c.x, c.z + 1.5, 0, c.y); a.e = { ...a.e, usa: a.e.usa + 1 }; pasoArena(e); expect(a.mudo).toBeGreaterThan(KRIPTONITA.dura - 0.1); a.carga = 1; expect(puedePoder(a, a.e, false)).toBe(false); a.escudo = 0; a.vida = 100; herir(e, a, 20, b); expect(a.vida).toBeCloseTo(100 - 20 * KRIPTONITA.duele);
  });
  it("su soplo empuja y hace lento; su caída se puede esquivar", () => {
    const { e, a, b } = duelo("acero", 9); poder(e, a, 0.5); expect(b.z).toBeGreaterThan(11); expect(b.frio).toBeGreaterThan(2);
    const d = duelo("acero", 14); definitiva(d.e, d.a, 0.6); expect(d.a.y).toBeGreaterThan(6); expect(d.b.vida).toBe(100); pasos(d.e, 0.8); expect(d.b.vida).toBeLessThan(65); expect(d.a.z).toBeGreaterThan(9); expect(d.e.eventos.some(x => x.k === "cruza" && x.como === "cielo")).toBe(true); const f = duelo("acero", 14); definitiva(f.e, f.a, 0.3); pon(f.b, 40, 30); pasos(f.e, 1.5); expect(f.b.vida).toBe(100);
  });
  it("Mujer Maravilla sacude al caer de alto, pero no al brincar", () => {
    const { e, a, b } = duelo("amazona", 3); a.e = { ...QUIETO, salta: 1 }; pasos(e, 0.4); a.e = { ...a.e, salta: 2 }; pasos(e, 2); expect(a.piso).toBe(true); expect(b.vida).toBe(100); a.y = 14; a.piso = false; pasos(e, 1.5); expect(b.vida).toBe(100 - SACUDE.dano);
  });
  it("el lazo amarra y deja ver a todo el equipo; en su combo nadie la detiene", () => {
    const { e, a, b, c } = duelo("amazona", 12); c.equipo = b.equipo; poder(e, a); expect(b.pegado).toBeGreaterThan(LAZO.amarra - 0.1); expect(vistaDe(e, []).j.map(j => j.vi)).toEqual([undefined, a.equipo, a.equipo]); pasos(e, LAZO.revela + 0.1); expect(c.marcado).toBeNull();
    const d = duelo("amazona", 3); definitiva(d.e, d.a); d.a.mareo = d.a.pegado = 2; d.a.e = { ...d.a.e, tira: true, mira: false, yaw: 0 }; pasos(d.e, 0.8); expect(d.a.mareo).toBe(0); expect(d.b.vida).toBeLessThan(80);
  });
  it("Harley da una voltereta más y su mazo manda a volar", () => {
    const { e, a, b } = duelo("arlequin", 3); a.e = { ...a.e, yaw: 0 }; poder(e, a, 0.5); expect(b.z).toBeGreaterThan(8); const alto = (k: Prota) => { const d = duelo(k, 30); let m = 0; for (let i = 1; i <= 4; i++) { d.a.e = { ...QUIETO, salta: i }; for (let s = 0; s < 20; s++) { pasoArena(d.e); m = Math.max(m, d.a.y); } } return m; }; expect(alto("arlequin")).toBeGreaterThan(alto("joker") + 1);
  });
  it("su ruleta tiene tres resultados", () => {
    const sale = (v: number) => { const { e, a, b } = duelo("arlequin", 5); a.vida = 40; e.azar = () => v; definitiva(e, a, 1); return { a, b }; }; expect(sale(0.1).b.vida).toBeLessThan(85); expect(sale(0.5).a.vida).toBe(40 + RULETA.cura); const r = sale(0.9); expect(r.a.baila).toBeGreaterThan(0.5); expect(r.b.baila).toBeGreaterThan(0.5);
  });
  it("Yoda es chaparro desde que empieza y corta una vez a cada quien", () => {
    const { e, a, b } = duelo("maestro", 5); expect(a.alto).toBeCloseTo(ALTO * CHAPARRO); a.e = { ...a.e, yaw: 0 }; poder(e, a, 1); expect(b.vida).toBe(100 - PODER.giro.dano); expect(a.talla).toBeCloseTo(CHAPARRO);
    const d = duelo("maestro", 6); definitiva(d.e, d.a, 0.5); expect(d.b.vida).toBe(100); pasos(d.e, 3.4); expect(d.b.vida).toBeLessThan(80); expect(d.b.vida).toBeGreaterThan(30);
  });
  it("Mandaloriano vuela un rato; si aterriza antes, espera menos", () => {
    const { e, a } = duelo("cazador"); poder(e, a, 1); expect(a.vuela).toBe(true); a.e = { ...a.e, sube: -1 }; pasos(e, 3); expect(a.piso).toBe(true); expect(a.activo).toBe(0); expect(a.carga).toBeGreaterThan(0.2); a.carga = 1; a.e = { ...a.e, sube: 0.5 }; poder(e, a, PODER.jet.dura + 0.1); expect(a.vuela).toBe(false); expect(a.carga).toBeLessThan(0.1);
  });
  it("sus misiles siguen al rival, y una pared los para", () => {
    const { e, a, b } = duelo("cazador", 20); b.e = { ...QUIETO, mx: 1 }; definitiva(e, a, SILBA.dura); expect(b.vida).toBeLessThan(100 - 2 * SILBA.dano); expect(e.telas).toHaveLength(0);
  });
  it("Sonic junta anillos corriendo, los pierde antes que la vida y le cuesta frenar", () => {
    const { e, a, b } = duelo("erizo", 40); pon(a, 40, -40); a.e = { ...QUIETO, mz: 1, corre: true }; pasos(e, 2); expect(a.vz).toBeCloseTo(VEL.corre * ERIZO.vel, 0); const n = Math.floor(a.anillos); expect(n).toBeGreaterThan(1); expect(vistaDe(e, []).j[0]!.an).toBe(n); a.e = QUIETO; pasos(e, 0.3); expect(a.vz).toBeGreaterThan(2); a.anillos = 12; herir(e, a, 20, b); expect(a.vida).toBe(80 - 8); expect(a.anillos).toBe(0);
  });
  it("la bolita derriba una vez; de súper casi no le hacen daño", () => {
    const { e, a, b } = duelo("erizo", 7); a.e = { ...a.e, yaw: 0 }; poder(e, a, 1.2); expect(b.vida).toBe(100 - BOLA.bolita!.dano); expect(a.bola).toBe(false); a.anillos = 0; definitiva(e, a); a.vida = 80; herir(e, a, 20, b); expect(a.vida).toBeCloseTo(80 - 20 * ERIZO.recibe); a.carga = 1; poder(e, a, 0.2); expect(a.bola).toBe(true);
  });
  it("Harry le tira el arma al rival y la capa lo cubre por la espalda", () => {
    const { e, a, b } = duelo("mago", 15); Object.assign(b, { armas: ["pistola", "fusil"], arma: "fusil" }); b.balas.fusil = 20; poder(e, a); expect(b.armas).toEqual(["pistola"]); expect(e.sueltas.some(s => s.arma === "fusil" && s.usos === 20)).toBe(true); expect(b.tiroDesde).toBeGreaterThan(e.t + 2000); const s = e.sueltas.find(s => s.arma === "fusil")!; pon(a, s.x, s.z); a.e = { ...a.e, usa: a.e.usa + 1 }; pasoArena(e); expect(a.armas).toContain("fusil"); expect(a.balas.fusil).toBe(20);
    pon(a, 40, 0, Math.PI); a.vida = 85; herir(e, a, 20, b); expect(a.vida).toBeCloseTo(85 - 20 * CAPA_CUBRE);
  });
  it("su Patronus camina en línea, pega una vez y cura a los suyos", () => {
    const { e, a, b, c } = duelo("mago", 20); c.equipo = a.equipo; pon(c, 40, -5); c.vida = 50; a.vida = 30; a.e = { ...a.e, yaw: 0 }; definitiva(e, a, 0.2); expect([a.vida, c.vida]).toEqual([30 + PATRONUS.cura, 50 + PATRONUS.cura]); expect(b.vida).toBe(100); pasos(e, 2); expect(b.vida).toBe(100 - AREA.patronus.efecto);
  });
  it("Star-Lord flota, aturde y sin música pega poco", () => {
    const { e, a, b } = duelo("forajido", 6); herir(e, b, 20, a); expect(b.vida).toBeCloseTo(100 - 20 * SIN_MUSICA); poder(e, a); expect(b.mareo).toBeGreaterThan(1.4); const n = b.balas.pistola; b.e = { ...b.e, tiros: 5, mz: 1 }; pasos(e, 1); expect(b.balas.pistola).toBe(n); a.y = 12; a.piso = false; a.doble = true; pasos(e, 1); expect(a.vy).toBeCloseTo(-BOTAS.cae);
  });
  it("su música lo sigue, avienta a los rivales y cura a los suyos", () => { const { e, a, b, c } = duelo("forajido", 4); c.equipo = a.equipo; pon(c, 42, 0); c.vida = a.vida = 40; definitiva(e, a, AREA.musica.aviso + 0.1); expect(b.vida).toBeLessThan(100); expect(b.vy).toBeGreaterThan(5); a.e = { ...QUIETO, poder: a.e.poder, mx: 1 }; pasos(e, 2); expect(e.areas[0]!.x).toBeCloseTo(a.x, 0); expect(a.vida).toBeGreaterThan(55); expect(c.vida).toBeGreaterThan(48); });
  it("Omni-Man embiste, pega más con poca vida y una explosión lo baja", () => {
    const { e, a, b } = duelo("viltrumita", 7); a.e = { ...a.e, yaw: 0 }; poder(e, a, 0.8); expect(b.vida).toBe(100 - BOLA.embestida!.dano); b.vida = 100; a.vida = 50; herir(e, b, 20, a); expect(b.vida).toBeCloseTo(100 - 20 * (1 + IRA / 2));
    Object.assign(a, { y: 9, piso: false, vuela: true, gas: 1 }); herir(e, a, 5, b); expect(a.vuela).toBe(true); herir(e, a, 5, b, false, false, "fuego"); expect(a.vuela).toBe(false); expect(a.mareo).toBeGreaterThan(0);
  });
  it("su golpe avisa y pega fuerte de cerca", () => { const { e, a, b } = duelo("viltrumita", 3); definitiva(e, a, AREA.sismo.aviso - 0.1); expect(b.vida).toBe(100); pasos(e, 0.2); expect(b.vida).toBeLessThan(55); expect(a.vida).toBe(100); });
  it("Homelander barre a todos los de enfrente; sin control, una y otra vez; tras una baja todos lo ven", () => {
    const { e, a, b, c } = duelo("patriota", 12); pon(c, 43, 14); poder(e, a); expect(b.vida).toBeLessThan(85); expect(c.vida).toBeLessThan(85); pon(c, 40, -12); a.carga = 0; definitiva(e, a); const v = b.vida; pasos(e, 1.5); poder(e, a); expect(b.vida).toBeLessThan(v); expect(c.vida).toBeGreaterThan(75);
    herir(e, b, 500, a); expect(vistaDe(e, []).j[0]!.vi).toBe(-1); pasos(e, EGO + 0.1); expect(a.marcado).toBeNull();
  });
});
