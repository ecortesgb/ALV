import { describe, expect, it } from "vitest";
import { ARMAS, LISTA_ARMAS, camaraDe, crearArena, pasoArena, PASO, type Arena, type Jugador } from "./arena";
import { HEROE } from "./arena-heroe";
import { COLORES_SABLE, colorSable, SABLE } from "./arena-sable";
import { REGLAS } from "../../content/arenaReglas";

const gente = (p: string[]) => p.map((personaje, i) => ({ id: "j" + i, nombre: "J" + i, personaje, cpu: false }));
const enJuego = (p = ["batman", "iron-man"]): Arena => { const e = crearArena(gente(p), 7, 0.4, false, true, { ...REGLAS, recarga: "auto" }); while (e.fase === "cuenta") pasoArena(e); return e; };
const pon = (j: Jugador, x: number, z: number, yaw = 0) => { Object.assign(j, { x, y: 0, z, vx: 0, vz: 0, vy: 0, piso: true, rastro: [] }); j.e = { ...j.e, yaw, pitch: 0 }; };
const saca = (j: Jugador) => { if (!j.armas.includes("sable")) j.armas.push("sable"); Object.assign(j, { arma: "sable", tiroDesde: 0 }); j.balas.sable = HEROE.sable.usos; j.e = { ...j.e, arma: LISTA_ARMAS.indexOf("sable") }; };
const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
const jala = (e: Arena, j: Jugador) => { j.e = { ...j.e, tiros: j.e.tiros + 1 }; pasos(e, 0.1); };
const frente = (d: number) => { const e = enJuego(), [a, b] = e.jugadores as [Jugador, Jugador]; pon(a, 0, 40, 0); pon(b, 0, 40 + d, Math.PI); a.escudo = b.escudo = 0; a.salvo = b.salvo = 0; return { e, a, b }; };
const vida = (j: Jugador) => j.vida + j.escudo;

describe("sable de luz", () => {
  it("corta en combo de tres y el tercero pega más", () => {
    const { e, a, b } = frente(2); saca(a); const antes: number[] = [];
    for (let i = 0; i < 3; i++) { const v = vida(b); pon(b, 0, 42, Math.PI); jala(e, a); antes.push(v - vida(b)); pasos(e, 0.35); }
    expect(antes).toEqual([...SABLE.dano]);
    expect(a.balas.sable).toBe(HEROE.sable.usos - SABLE.corte * 3);
  });
  it("en guardia devuelve disparos de frente y gasta", () => {
    const { e, a, b } = frente(10); saca(b); b.pone = 1; b.e = { ...b.e, mira: true };
    a.e = { ...a.e, mira: true }; a.pone = 1; const c = camaraDe(a, 0, 0, 1).pos; a.e = { ...a.e, yaw: Math.atan2(b.x - c.x, b.z - c.z) };
    const [va, vb] = [vida(a), vida(b)]; jala(e, a);
    expect(vida(b)).toBe(vb); expect(vida(a)).toBeLessThan(va); expect(b.balas.sable).toBeLessThan(HEROE.sable.usos);
    expect(ARMAS.pistola.dano * SABLE.devuelve).toBeGreaterThan(0);
  });
  it("chocan dos sables y no pasa el corte", () => {
    const { e, a, b } = frente(2); saca(a); saca(b); b.pone = 1; b.e = { ...b.e, mira: true }; const v = vida(b); e.eventos.length = 0; jala(e, a);
    expect(vida(b)).toBe(v); expect(e.eventos.some(x => x.k === "heroe" && x.h === "choca")).toBe(true);
  });
  it("por la espalda no lo frena", () => {
    const { e, a, b } = frente(2); saca(a); saca(b); b.pone = 1; b.e = { ...b.e, yaw: 0, mira: true }; const v = vida(b); jala(e, a); expect(vida(b)).toBeLessThan(v);
  });
  it("apuntando se lanza, corta y regresa", () => {
    const { e, a, b } = frente(10); saca(a); a.e = { ...a.e, mira: true }; a.pone = 1; const c = camaraDe(a, 0, 0, 1).pos; a.e = { ...a.e, yaw: Math.atan2(b.x - c.x, b.z - c.z) };
    const v = vida(b); jala(e, a); expect(a.fuera).toBeGreaterThan(0); pasos(e, 1.2);
    expect(vida(b)).toBe(v - HEROE.sable.dano); expect(a.fuera).toBe(0); expect(a.balas.sable).toBe(HEROE.sable.usos - SABLE.lanza);
  });
  it("su dueño lo trae de entrada y no se le gasta", () => {
    const e = enJuego(["darth-vader", "iron-man"]), a = e.jugadores[0]!; expect(a.armas).toContain("sable"); saca(a); a.balas.sable = 1; pasos(e, 0.1); expect(a.balas.sable).toBe(HEROE.sable.usos);
  });
  it("el color sale del personaje", () => {
    expect(colorSable("darth-vader")).toBe(COLORES_SABLE.rojo); expect(colorSable("luke")).toBe(COLORES_SABLE.verde); expect(colorSable("hulk")).toBe(colorSable("hulk")); expect(Object.values(COLORES_SABLE)).toContain(colorSable("hulk"));
  });
});
