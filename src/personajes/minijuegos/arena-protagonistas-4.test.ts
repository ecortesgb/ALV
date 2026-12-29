import { describe, expect, it } from "vitest";
import { ALTO, camaraDe, crearArena, herir, pasoArena, PASO, ponMuros, puedePoder, QUIETO, rayoMapa, VEL, vistaDe, type Arena, type Jugador } from "./arena";
import { ABANICO, AREA, BANNER, BUSTER, CARGADO, ESCUDO_PASA, GIGANTE, HIERRO, HORMIGA, MURO, PLANEA, PROTA, RAIZ, SALTA, type Prota } from "./arena-protagonistas";
import { FORMA, FURIA } from "./arena-formas";
import { PODER } from "./arena-poderes";

const pon = (j: Jugador, x: number, z: number, yaw = 0, y = 0) => { Object.assign(j, { x, y, z, vx: 0, vz: 0, vy: 0, piso: true, rastro: [] }); j.e = { ...j.e, yaw, pitch: 0 }; };
const apunta = (a: Jugador, b: Jugador) => { a.pone = 1; for (let i = 0; i < 6; i++) { const c = camaraDe(a, a.e.yaw, a.e.pitch, 1).pos; a.e = { ...a.e, mira: true, yaw: Math.atan2(b.x - c.x, b.z - c.z), pitch: Math.atan2(b.y + 1.4 - c.y, Math.hypot(b.x - c.x, b.z - c.z)) }; } };
const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
function duelo(prota: Prota, lejos = 8, otro: Prota | null = null, equipos?: number[]) {
  const e = crearArena([0, 1, 2].map(i => ({ id: "j" + i, nombre: "J" + i, personaje: "x", cpu: false, prota: i === 0 ? prota : i === 1 ? otro : null, ...(equipos && { equipo: equipos[i]! }) })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e);
  const [a, b, c] = e.jugadores as [Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, lejos, Math.PI); pon(c, -40, 30); a.carga = 1; apunta(a, b); e.eventos.length = 0; return { e, a, b, c };
}
const poder = (e: Arena, a: Jugador, s = PASO) => { a.e = { ...a.e, poder: a.e.poder + 1, v: e.t }; pasos(e, s); };
const definitiva = (e: Arena, a: Jugador, s = PASO) => { a.furia = 1; poder(e, a, s); };
const tira = (e: Arena, a: Jugador) => { a.e = { ...a.e, tiros: a.e.tiros + 1, v: e.t }; a.balas.pistola = 12; pasos(e, 0.3); };

describe("arena: protagonistas, cierre", () => {
  it("Iron Man: el repulsor avienta al rival y a él lo echa hacia atrás", () => { const { e, a, b } = duelo("hierro"); poder(e, a, 0.3); expect(b.vida).toBe(100 - PODER.repulsor.dano); expect(b.z).toBeGreaterThan(8.5); expect(a.z).toBeLessThan(-1); });
  it("Iron Man: sin energía cae y queda lento", () => { const { e, a } = duelo("hierro"); a.e = { ...QUIETO, salta: 1 }; pasos(e, 0.2); a.e = { ...a.e, salta: 2, sube: 1 }; pasos(e, 1); expect(a.vuela).toBe(true); a.gas = 0.001; pasos(e, 0.1); expect(a.vuela).toBe(false); expect(a.agota).toBeGreaterThan(HIERRO.agota - 0.3); });
  it("Hulkbuster: crece, golpea sin armas, nadie lo avienta y aguanta más; se acaba solo", () => { const { e, a, b } = duelo("hierro", 3); definitiva(e, a, 0.5); expect(a.talla).toBeCloseTo(FORMA.hulkbuster.talla); a.vida = 95; herir(e, a, 20, b); expect(a.vida).toBeCloseTo(95 - 20 * BUSTER.recibe); a.e = { ...a.e, tira: true }; pasos(e, 0.3); expect(b.vida).toBeLessThan(80); a.e = { ...a.e, tira: false }; pasos(e, 13); expect(a.talla).toBe(1); expect(a.agota).toBe(0); });
  it("Capitán: el escudo frena de frente, no por la espalda ni mientras vuela", () => {
    const { e, a, b } = duelo("capitan"); herir(e, a, 20, b); expect(a.vida).toBeCloseTo(100 - 20 * ESCUDO_PASA); a.vida = 100; a.e.yaw += Math.PI; herir(e, a, 20, b); expect(a.vida).toBe(80); a.e.yaw -= Math.PI; a.vida = 100;
    poder(e, a); expect(a.activo).toBeGreaterThan(0.3); herir(e, a, 20, b); expect(a.vida).toBe(80); pasos(e, 1); expect(b.vida).toBe(100 - PODER.escudazo.dano); expect(a.activo).toBe(0);
  });
  it("Capitán: el escudo rebota en dos y su carga derriba a los que estén en línea, una vez a cada uno", () => {
    const { e, a, b, c } = duelo("capitan"); pon(c, 43, 13); poder(e, a, 1.5); expect([b.vida, c.vida]).toEqual([100 - PODER.escudazo.dano, 100 - PODER.escudazo.dano]);
    pon(a, 40, 0); pon(b, 40, 6, Math.PI); pon(c, 40, 13, Math.PI); a.e = { ...a.e, yaw: 0, pitch: 0 }; e.eventos.length = 0; definitiva(e, a, 1.6); const dados = e.eventos.flatMap(x => (x.k === "choca" ? x.q : [])); expect(dados.filter(x => x === "j1").length).toBe(1); expect(dados).toContain("j2"); expect(a.z).toBeGreaterThan(12);
  });
  it("Groot: quieto se cura, caminando no, y el fuego le duele más", () => { const { e, a, b } = duelo("arbol"); a.e = { ...QUIETO }; a.vida = 60; pasos(e, 1); expect(a.vida).toBe(60); pasos(e, 2.5); expect(a.vida).toBeGreaterThan(65); expect(vistaDe(e, []).j[0]!.rz).toBe(1); a.e = { ...QUIETO, mz: 1 }; pasos(e, 0.5); expect(a.quieto).toBe(0); const v = a.vida; herir(e, a, 10, b, false, false, "fuego"); expect(a.vida).toBeCloseTo(v - 10 * RAIZ.fuego); });
  it("Groot: el muro tapa los tiros y el paso, se ve en todas las pantallas y se quita solo", () => {
    const { e, a, b } = duelo("arbol", 9); a.e = { ...a.e, yaw: 0, pitch: 0 }; poder(e, a); expect(e.muros.length).toBe(1); apunta(b, a); tira(e, b); expect(a.vida).toBe(PROTA.arbol.vida); b.e = { ...QUIETO, mz: 1, yaw: Math.PI }; pasos(e, 3); expect(b.z).toBeGreaterThan(MURO.lejos);
    const pr = vistaDe(e, []).pr!, o = { x: 40, y: 1.5, z: 0 }, d = { x: 0, y: 0, z: 1 }; ponMuros([]); expect(rayoMapa(o, d, 6)).toBe(6); ponMuros(pr.m); expect(rayoMapa(o, d, 6)).toBeLessThan(3); pasos(e, MURO.dura); expect(e.muros.length).toBe(0); expect(rayoMapa(o, d, 6)).toBe(6);
  });
  it("Groot: caben dos muros y cubrirse junto a uno no truena", () => { const { e, a } = duelo("arbol", 9); for (let i = 0; i < 3; i++) { a.carga = 1; poder(e, a); a.e = { ...a.e, yaw: a.e.yaw + 1.5 }; } expect(e.muros.length).toBe(MURO.tope); a.e = { ...a.e, mz: 1, cubre: a.e.cubre + 1 }; pasos(e, 0.5); expect(a.cubre).toBe(null); });
  it("Groot: el domo cubre a su equipo de lo de afuera; de adentro sí pega", () => { const { e, a, b, c } = duelo("arbol", 20, null, [0, 1, 0]); pon(c, 42, 1); definitiva(e, a, AREA.domo.aviso + 0.1); herir(e, a, 20, b); herir(e, c, 20, b); expect([a.vida, c.vida]).toEqual([PROTA.arbol.vida, 100]); pon(b, 40, 4); herir(e, c, 20, b); expect(c.vida).toBe(80); pon(b, 40, 20); pasos(e, AREA.domo.efecto + 0.5); herir(e, c, 20, b); expect(c.vida).toBe(60); });
  it("Gambito: cada tercera carta explota y de lejos no llega", () => { const { e, a, b } = duelo("cartas", 8); for (let i = 0; i < 6; i++) tira(e, a); expect(e.eventos.filter(x => x.k === "carta").length).toBe(2); expect(b.vida).toBeLessThan(100); const v = b.vida; pon(b, 40, 45); apunta(a, b); for (let i = 0; i < 3; i++) tira(e, a); expect(b.vida).toBe(v); });
  it("Gambito: el objeto cargado espera, avisa y explota; al suyo no le regresa el poder", () => { const { e, a, b } = duelo("cartas", 30); a.e = { ...a.e, pitch: -0.25 }; poder(e, a, 0.1); const o = e.falsas[0]!; expect(o.o).toBe(true); expect(vistaDe(e, []).pr!.c[0]![5]).toBe(1); pasos(e, 1); expect(e.falsas.length).toBe(1); pon(b, o.x + 1, o.z); pasos(e, CARGADO.mecha + 0.1); expect(b.vida).toBeLessThan(75); expect(a.vida).toBe(95); expect(a.carga).toBeLessThan(0.5); });
  it("Gambito: la baraja les da varias veces a los de enfrente y a nadie atrás", () => { const { e, a, b, c } = duelo("cartas", 9); pon(c, 40, -6); definitiva(e, a, 1.5); expect(b.vida).toBeLessThanOrEqual(100 - ABANICO.dano * 3); expect(c.vida).toBe(100); });
  it("Ant-Man: chiquito cabe por donde de pie no, corre más y le duele más", () => {
    const { e, a, b } = duelo("hormiga"); poder(e, a, 0.6); expect(a.talla).toBeCloseTo(0.36); expect(a.alto).toBeLessThan(ALTO * 0.4); herir(e, a, 10, b); expect(a.vida).toBeCloseTo(105 - 10 * HORMIGA.recibe);
    // Un hueco de 0.8 entre dos columnas: de pie no pasa.
    const pasa = (chico: boolean) => { const { e, a } = duelo("hormiga"); const caja = (x: number) => ({ x, z: 4, w: 2, d: 1, h: 6, y: 0, tipo: "roca" as const, color: 0 }); e.muros.push({ id: 99, de: "j2", x: 40, y: 0, z: 4, yaw: 0, fin: 1e9, c: [caja(38.6), caja(41.4)] }); if (chico) poder(e, a, 0.6); a.e = { ...QUIETO, mz: 1, poder: a.e.poder }; pasos(e, 2.5); return a.z; };
    expect(pasa(false)).toBeLessThan(4); expect(pasa(true)).toBeGreaterThan(5);
  });
  it("Ant-Man gigante: alcanza más lejos, recibe menos y regresa a su tamaño", () => { const { e, a, b } = duelo("hormiga", 5); definitiva(e, a, 0.8); expect(a.alto).toBeGreaterThan(ALTO * 1.7); a.vida = 95; herir(e, a, 10, b); expect(a.vida).toBeCloseTo(95 - 10 * GIGANTE.recibe); a.e = { ...a.e, tira: true }; pasos(e, 0.3); expect(b.vida).toBeLessThan(100); a.e = { ...a.e, tira: false }; pasos(e, 13); expect(a.talla).toBe(1); });
  it("Cíclope: el rayo prende, pega, se acaba rápido y vuelve a cargar", () => { const { e, a, b } = duelo("optico", 12); poder(e, a, 1); expect(b.vida).toBeLessThan(70); a.e = { ...a.e, yaw: 3 }; pasos(e, 16); expect(a.activo).toBe(0); expect(a.carga).toBeLessThan(0.2); expect(puedePoder(a, a.e, false)).toBe(a.carga > 0.08); });
  it("Cíclope sin visor: atraviesa un muro y lo deshace, y mientras no dispara otra cosa", () => { const { e, a, b } = duelo("optico", 12, "arbol"); b.carga = 1; poder(e, b); expect(e.muros.length).toBe(1); apunta(a, b); definitiva(e, a, 0.5); expect(e.muros.length).toBe(0); expect(b.vida).toBeLessThan(PROTA.arbol.vida); e.eventos.length = 0; tira(e, a); expect(e.eventos.some(x => x.k === "tiro")).toBe(false); });
  it("Banner: el daño lo enoja más que a los demás, y de Hulk tarda en cambiar de rumbo", () => {
    const { e, a, b } = duelo("coloso"); a.furia = 0; herir(e, a, 20, b); expect(a.furia).toBeCloseTo(20 * FURIA.recibe * BANNER.enoja); const giro = (p: Prota) => { const { e, a } = duelo(p); pon(a, 40, -40); if (p === "coloso") definitiva(e, a); a.e = { ...QUIETO, mz: 1, poder: a.e.poder }; pasos(e, 1); a.e = { ...a.e, yaw: Math.PI }; pasos(e, 0.15); return a.vz; }; expect(giro("coloso")).toBeGreaterThan(0); expect(giro("cartas")).toBeLessThan(-1);
  });
  it("Banner aplaude y avienta solo a los de enfrente", () => { const { e, a, b, c } = duelo("coloso", 5); pon(c, 40, -5); poder(e, a, 0.3); expect(b.vida).toBe(100 - PODER.aplauso.dano); expect(b.z).toBeGreaterThan(7); expect(c.vida).toBe(100); });
  it("Thor: su tiro salta a otro rival cerca y su rayo cae donde apunta", () => { const { e, a, b, c } = duelo("trueno", 9); pon(c, 40 + SALTA.alcance - 4, 11); for (let i = 0; i < 2; i++) { apunta(a, b); tira(e, a); } expect(b.vida).toBeLessThan(100); expect(c.vida).toBeLessThan(100); expect(100 - c.vida).toBeLessThan(100 - b.vida); const v = b.vida; apunta(a, b); poder(e, a); expect(b.vida).toBeLessThan(v - 25); });
  it("Thor con el poder de Odín no se cura", () => { const { e, a } = duelo("trueno"); definitiva(e, a, 0.1); a.vida = 40; a.botiquines = 1; a.e = { ...a.e, cura: a.e.cura + 1 }; pasos(e, 0.2); expect(a.curaHasta).toBe(0); });
  it("Antorcha: planea después del segundo salto, quema de cerca y el soplo la apaga", () => {
    const { e, a, b } = duelo("antorcha", 2.5); a.e = { ...QUIETO, salta: 1, mz: 1, corre: true, yaw: Math.PI }; pasos(e, 0.3); a.e = { ...a.e, salta: 2 }; pasos(e, 1.2); expect(a.piso).toBe(false); expect(a.vy).toBeGreaterThanOrEqual(-PLANEA.cae - 0.01); expect(-a.vz).toBeGreaterThan(VEL.corre);
    pon(a, 40, 0); pasos(e, 0.5); a.carga = 1; poder(e, a, 1.2); expect(b.vida).toBeLessThan(100); const d = duelo("acero", 6, "antorcha"); d.b.furia = 1; poder(d.e, d.b, 0.3); expect(d.b.puesta).toBeGreaterThan(100); pon(d.b, 40, 6); d.b.alto = ALTO; apunta(d.a, d.b); d.a.carga = 1; poder(d.e, d.a, 0.1); expect(d.b.puesta).toBe(0);
  });
});
