import { describe, expect, it } from "vitest";
import { camaraDe, crearArena, herir, pasoArena, PASO, puedePoder, QUIETO, VEL, vistaDe, type Arena, type Jugador } from "./arena";
import { ALZA, AREA, COPIA, DEVORA, PEGA, PROTA, RECIBE, REGRESA, VUELVE, type Prota } from "./arena-protagonistas";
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
const tira = (e: Arena, a: Jugador) => { a.tiroDesde = 0; a.balas.pistola = 12; a.previa = { ...a.e }; a.e = { ...a.e, tiros: a.e.tiros + 1, v: e.t }; pasoArena(e); };

describe("arena: protagonistas, segunda tanda", () => {
  it("Batman pega más por la espalda, y su humo tapa a quien esté adentro", () => {
    const { e, a, b } = duelo("murcielago"); herir(e, b, 20, a); expect(b.vida).toBe(80); b.vida = 100; b.e = { ...b.e, yaw: 0 }; herir(e, b, 20, a); expect(b.vida).toBeCloseTo(100 - 20 * PEGA.espalda);
    poder(e, a, 0.1); expect(a.oculto).toBe(1); expect(b.oculto).toBe(0); expect(vistaDe(e, []).j[0]!.oc).toBe(1); pasos(e, AREA.humo.efecto + 0.1); expect(a.oculto).toBe(0); expect(e.areas).toHaveLength(0);
  });
  it("de noche la CPU rival deja de ver de lejos", () => {
    const ve = (noche: boolean) => { const { e, a, b } = duelo("murcielago", 18); b.cpu = true; a.vida = b.vida = 1e6; if (noche) definitiva(e, a); e.desde = -1e6; pon(b, 40, 18, Math.PI); pasos(e, 0.4); return b.mente!.blanco; }; expect(ve(false)).toBe("j0"); expect(ve(true)).toBeNull();
  });
  it("Loki quieto y agachado se esconde; al moverse o tirar se le ve", () => {
    const { e, a } = duelo("engano"); a.e = { ...QUIETO, postura: 1 }; pasos(e, 0.6); expect(a.oculto).toBe(2); a.e = { ...a.e, mz: 1 }; pasos(e, 0.4); expect(a.oculto).toBe(0); a.e = { ...a.e, mz: 0 }; pasos(e, 1); expect(a.oculto).toBe(2); tira(e, a); expect(a.oculto).toBe(0);
  });
  it("la copia corre sola, se deshace de un tiro y solo caben tres", () => {
    const { e, a, b } = duelo("engano", 30); poder(e, a, 0.6); expect(e.copias).toHaveLength(1); const c = e.copias[0]!; expect(Math.hypot(c.x - a.x, c.z - a.z)).toBeGreaterThan(2); expect(vistaDe(e, []).pr!.s).toHaveLength(1);
    Object.assign(c, { x: 40, z: 15, y: 0, vx: 0, vz: 0 }); apunta(b, { ...a, x: 40, z: 15 }); tira(e, b); expect(e.copias).toHaveLength(0); expect(e.eventos.some(x => x.k === "copia")).toBe(true);
    for (let i = 0; i < 5; i++) { a.carga = 1; poder(e, a); } expect(e.copias).toHaveLength(COPIA.tope); expect(new Set(e.copias.map(x => x.n)).size).toBe(3); pasos(e, COPIA.dura + 0.1); expect(e.copias).toHaveLength(0);
  });
  it("con tres copias, el mismo botón lo cambia de lugar con una", () => {
    const { e, a } = duelo("engano"); definitiva(e, a, 1); expect(e.copias).toHaveLength(3); const x = a.x, z = a.z; poder(e, a); expect(Math.hypot(a.x - x, a.z - z)).toBeGreaterThan(3); expect(e.copias.some(c => Math.hypot(c.x - x, c.z - z) < 0.5)).toBe(true); expect(e.eventos.some(v => v.k === "cruza" && v.como === "copia")).toBe(true);
  });
  it("Magneto regresa las balas mientras le dura; los golpes de cerca le duelen más", () => {
    const { e, a, b } = duelo("iman", 10); apunta(b, a); poder(e, a); tira(e, b); expect(a.vida).toBe(100); expect(b.vida).toBeLessThan(100 - 22 * REGRESA + 1); const v = b.vida; pasos(e, PODER.imanta.dura + 0.1); tira(e, b); expect(a.vida).toBeLessThan(100); expect(b.vida).toBe(v);
    a.vida = 100; herir(e, a, 20, b, false, false, "cerca"); expect(a.vida).toBeCloseTo(100 - 20 * RECIBE.cerca);
  });
  it("sus contenedores avisan y se pueden esquivar; las trampas del piso no lo tocan", () => {
    const { e, a, b } = duelo("iman", 12); definitiva(e, a, AREA.chatarra.aviso - 0.1); expect(b.vida).toBe(100); pasos(e, 0.2); expect(b.vida).toBe(100 - AREA.chatarra.efecto); const d = duelo("iman", 12); definitiva(d.e, d.a); pon(d.b, 40, 20); pasos(d.e, 2); expect(d.b.vida).toBe(100);
    const j = duelo("joker", 12, "iman"); poder(j.e, j.a); const c = j.e.falsas[0]!; pon(j.b, c.x, c.z + 1); pasos(j.e, 1); expect(j.b.vida).toBe(100); expect(j.e.falsas).toHaveLength(1);
  });
  it("Vader no corre, y caminando aguanta más", () => {
    const { e, a, b } = duelo("sith"); a.e = { ...QUIETO, mz: 1, corre: true }; pon(a, 40, -40); a.e.mz = 1; pasos(e, 1); expect(a.corriendo).toBe(false); expect(a.vz).toBeCloseTo(VEL.trota * ALZA.vel, 1); herir(e, a, 20, b); expect(a.vida).toBeCloseTo(100 - 20 * RECIBE.paso); a.vida = 100; a.vx = a.vz = 0; herir(e, a, 20, b); expect(a.vida).toBe(80);
  });
  it("levanta a un rival: ni se mueve ni dispara, y lo suelta si alguien avienta a Vader", () => {
    const { e, a, b } = duelo("sith", 10); poder(e, a, 0.6); expect(b.alzado).toBeGreaterThan(0.4); expect(b.y).toBeGreaterThan(1.6); b.e = { ...b.e, tiros: 3, mz: 1 }; const n = b.balas.pistola, z = b.z; pasos(e, 0.5); expect(b.balas.pistola).toBe(n); expect(b.z).toBeCloseTo(z); pasos(e, 1.5); expect(b.alzado).toBe(0); expect(b.y).toBeLessThan(0.1); expect(b.vida).toBeLessThan(85); expect(b.vida).toBeGreaterThan(55);
    const d = duelo("sith", 10); poder(d.e, d.a, 0.5); d.a.aventado = 0.5; pasos(d.e, 0.05); expect(d.b.alzado).toBe(0);
  });
  it("el lado oscuro apaga los poderes de los cercanos ocho segundos", () => {
    const { e, a, b, c } = duelo("sith", 10); b.carga = 1; b.activo = 20; definitiva(e, a, AREA.silencio.aviso + 0.05); expect(b.mudo).toBeGreaterThan(7.5); expect(b.activo).toBe(0); b.carga = 1; expect(puedePoder(b, b.e, false)).toBe(false); expect(c.mudo).toBe(0); pasos(e, AREA.silencio.efecto + 0.1); b.carga = 1; expect(puedePoder(b, b.e, false)).toBe(true);
  });
  it("Pantera guarda el daño y lo suelta; de lejos pega menos", () => {
    const suelta = (dano: number) => { const { e, a, b } = duelo("pantera", 4); poder(e, a); if (dano) herir(e, a, dano, b); expect(a.vida).toBeCloseTo(100 - dano * RECIBE.guarda); pasos(e, PODER.cinetica.dura + 0.1); expect(a.guarda).toBe(0); return 100 - b.vida; }; expect(suelta(60)).toBeGreaterThan(suelta(0) + 20);
    const { e, a, b } = duelo("pantera", 30); herir(e, b, 20, a); expect(b.vida).toBe(100 - 20 * PEGA.lejos);
  });
  it("de cacería corre más", () => { const v = (si: boolean) => { const { e, a } = duelo("pantera"); pon(a, 40, -40); if (si) definitiva(e, a); a.e = { ...QUIETO, poder: a.e.poder, mz: 1, corre: true }; pasos(e, 1); return a.vz; }; expect(v(true)).toBeGreaterThan(v(false) * 1.2); });
  it("Venom trepa una pared alta y jala al rival; el fuego le duele más", () => {
    const { e, a, b } = duelo("simbionte", 16); poder(e, a, 1.2); expect(b.z).toBeLessThan(8); expect(b.vida).toBeLessThan(100); const v = a.vida; herir(e, a, 20, b, false, false, "fuego"); expect(a.vida).toBeCloseTo(v - 20 * RECIBE.fuego);
const sube = (p: Prota) => { const d = duelo(p); let alto = 0; pon(d.a, -87.5, 73.8); d.a.e = { ...QUIETO, mz: 1, salta: d.a.e.salta + 1 }; for (let i = 0; i < 240; i++) { pasoArena(d.e); alto = Math.max(alto, d.a.y); } return alto; }; expect(sube("simbionte")).toBeGreaterThan(7.5); expect(sube("garras")).toBeLessThan(3); // dos contenedores encimados
  });
  it("Venom se traga a uno con poca vida y se cura; a los sanos solo los lastima", () => {
    const { e, a, b } = duelo("simbionte", 3); a.vida = 40; b.vida = DEVORA.vida - 5; definitiva(e, a, AREA.devora.aviso + 0.05); expect(b.vivo).toBe(false); expect(a.vida).toBe(40 + DEVORA.cura); const d = duelo("simbionte", 3); d.a.vida = 40; definitiva(d.e, d.a, 1); expect(d.b.vida).toBe(100 - DEVORA.dano); expect(d.a.vida).toBe(40);
  });
  it("Deadpool se levanta una sola vez y sus tiros pegan menos", () => {
    const { e, a, b } = duelo("mercenario"); herir(e, a, 500, b); expect(a.vivo).toBe(true); expect(a.vida).toBe(VUELVE.vida); herir(e, a, 500, b); expect(a.vida).toBe(VUELVE.vida); pasos(e, VUELVE.salvo / 1000 + 0.1); herir(e, b, 20, a); expect(b.vida).toBe(100 - 20 * PEGA.mercenario); herir(e, a, 500, b); expect(a.vivo).toBe(false);
  });
  it("aparece a donde apunta sin pasar paredes, y su balacera pega alrededor", () => {
    const { e, a, b } = duelo("mercenario", 40); a.e = { ...a.e, yaw: 0, pitch: -0.05 }; poder(e, a); const l = Math.hypot(a.x - 40, a.z); expect(l).toBeGreaterThan(5); expect(l).toBeLessThan(PODER.puf.alcance + 1); pon(b, a.x, a.z - 6); definitiva(e, a, 3.2); expect(b.vida).toBeLessThan(65); expect(b.vida).toBeGreaterThan(35);
  });
  it("cada quien trae su color, su punto débil y un poder distinto", () => { const l = Object.values(PROTA); for (const k of ["clase", "forma", "color", "rasgo", "debil"] as const) expect(new Set(l.map(p => p[k])).size, k).toBe(l.length); });
});
