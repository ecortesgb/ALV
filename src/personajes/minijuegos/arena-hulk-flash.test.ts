import { afterEach, describe, expect, it } from "vitest";
import { CAJAS, camaraDe, crearArena, herir, pasoArena, PASO, QUIETO, rayoMapa, romper, vistaDe, type Arena, type Jugador } from "./arena";
import { CALMA, ESQUIVA, PROTA } from "./arena-protagonistas";

afterEach(() => romper([]));
const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
/** Dos de pie, ya jugando. */
function duelo(personaje: string, prota: "coloso" | "flash") {
  const e = crearArena([{ id: "a", nombre: "A", personaje, prota, forma: PROTA[prota].forma, clase: PROTA[prota].clase, vidaMax: PROTA[prota].vida }, { id: "b", nombre: "B", personaje: "krusty" }] as never, 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e); const [a, b] = e.jugadores as [Jugador, Jugador]; return { e, a, b };
}
const auto = () => CAJAS.findIndex(c => c.tipo === "auto");
const pon = (j: Jugador, x: number, z: number) => Object.assign(j, { x, z, y: 0, vx: 0, vy: 0, vz: 0, piso: true, trepa: null, cubre: null });

const apunta = (a: Jugador, b: Jugador) => { a.pone = 1; for (let i = 0; i < 6; i++) { const c = camaraDe(a, a.e.yaw, a.e.pitch, 1).pos; a.e = { ...a.e, mira: true, yaw: Math.atan2(b.x - c.x, b.z - c.z), pitch: Math.atan2(b.y + 1.4 - c.y, Math.hypot(b.x - c.x, b.z - c.z)) }; } };

describe("Hulk", () => {
  it("dieciocho segundos sin daño; al calmarse queda Banner con poca vida", () => {
    const { e, a, b } = duelo("hulk", "coloso"); pon(a, 40, 40); pon(b, 40, 46); a.furia = 1; a.e = { ...a.e, poder: a.e.poder + 1 }; pasos(e, 0.1); expect(a.puesta).toBeGreaterThan(17); expect(a.puesta).toBeLessThanOrEqual(18);
    const v = a.vida, q = a.puesta; herir(e, a, 500, b); expect(a.vida).toBe(v); expect(a.puesta).toBe(q); pasos(e, 18.2); expect(a.puesta).toBe(0); expect(a.vida).toBeLessThanOrEqual(CALMA); herir(e, a, 10, b); expect(a.vida).toBeLessThan(CALMA);
  });
  it("de un golpe rompe el auto entero, se puede pasar por ahí y los demás lo saben; de Banner no", () => {
    const i = auto(), c = CAJAS[i]!, { e, a, b } = duelo("hulk", "coloso"), rayo = () => rayoMapa({ x: c.x - 8, y: 0.6, z: c.z }, { x: 1, y: 0, z: 0 }, 16); pon(b, 90, 90); pon(a, c.x, c.z - c.d / 2 - 1.5);
    const antes = rayo(); expect(antes).toBeLessThan(9); expect("ro" in vistaDe(e, [])).toBe(false);
    a.puesta = 10; a.e = { ...QUIETO, yaw: 0, tira: true }; pasos(e, 0.3);
    expect(e.rotas).toContain(i); for (const n of e.rotas) expect(["auto", "caja"]).toContain(CAJAS[n]!.tipo); expect(e.rotas.length).toBeGreaterThan(1); expect(rayo()).toBeGreaterThan(antes); expect(vistaDe(e, []).ro).toEqual(e.rotas); expect(e.eventos.some(v => v.k === "rompe")).toBe(true);
    const d = duelo("hulk", "coloso"); pon(d.b, 90, 90); pon(d.a, c.x, c.z - c.d / 2 - 1.5); d.a.e = { ...QUIETO, yaw: 0, tira: true }; pasos(d.e, 0.3); expect(d.e.rotas).toEqual([]); expect(rayo()).toBe(antes); // otra partida empieza con todo en su lugar
  });
});
describe("Flash", () => {
  const dispara = (racha: number, aguante = 1) => { const { e, a, b } = duelo("flash", "flash"); pon(a, 40, 8); pon(b, 40, 0); apunta(b, a); const mira = b.e; Object.assign(a, { racha, aguante }); b.arma = "fusil"; b.armas.push("fusil"); b.balas.fusil = 30; b.e = { ...mira, arma: 2, tira: true }; const v = a.vida; for (let i = 0; i < 90 && !e.eventos.some(x => x.k === "tiro"); i++) { Object.assign(a, { racha, aguante }); pasoArena(e); } return { e, a, v }; };
  it("a toda velocidad esquiva la bala y le cuesta aguante", () => { const { e, a, v } = dispara(1); expect(e.eventos.some(x => x.k === "tiro")).toBe(true); expect(e.eventos.some(x => x.k === "esquiva")).toBe(true); expect(a.vida).toBe(v); expect(a.aguante).toBeCloseTo(1 - ESQUIVA.gasta, 1); });
  it("quieto o sin aguante le pega, y con dos tiros cae", () => { for (const [r, g] of [[0, 1], [1, 0]] as const) { const { a, v } = dispara(r, g); expect(a.vida).toBeLessThan(v); } expect(PROTA.flash.vida).toBeLessThanOrEqual(44); });
});
