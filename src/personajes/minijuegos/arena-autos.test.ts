import { afterEach, describe, expect, it } from "vitest";
import { crearArena, leerEntrada, pasoArena, QUIETO, type Arena, type Jugador } from "./arena";
import { AUTO, AUTOS, calles, danaAuto, enAuto, lejosDeAuto, manejar, nuevoAuto, ruta, velAuto } from "./arena-autos";
import { elegirMapa, romper, CAJAS } from "./arena-mapa";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: "j" + i, nombre: "J" + i, personaje: "x", cpu: false }));
/** Partida ya en juego, sin nave, con un solo auto en medio de la carretera. */
function pista(n = 2) {
  const e = crearArena(gente(n), 7, 0.4, false, true);
  e.fase = "juego"; e.desde = 0; e.t = 4000; e.cofres = []; e.sueltas = [];
  const a = nuevoAuto(900, 0, 0, -20, 50, Math.PI / 2); e.autos = [a];
  e.jugadores.forEach((j, i) => Object.assign(j, { x: -20, z: 30 + i * 3, y: 0 }));
  pasoArena(e); // el primer paso solo apunta cómo traía los botones
  return { e, a, j: e.jugadores[0]!, o: e.jugadores[1]! };
}
const anda = (e: Arena, s: number) => { for (let i = 0; i < s * 60; i++) pasoArena(e); };
const usa = (e: Arena, j: Jugador) => { j.e = { ...j.e, usa: j.e.usa + 1 }; pasoArena(e); };
const junto = (j: Jugador, a: ReturnType<typeof nuevoAuto>) => Object.assign(j, enAuto(a, AUTOS[a.tipo]!.ancho / 2 + 0.8, 0, 0));
afterEach(() => { elegirMapa("puerto"); romper([]); });

describe("autos de la Arena", () => {
  it("acelera, gira a la derecha y frena", () => {
    elegirMapa("puerto"); const a = nuevoAuto(1, 0, 0, -20, 50, Math.PI / 2);
    for (let i = 0; i < 60; i++) manejar(a, 1, 0, false, 1 / 60);
    expect(velAuto(a)).toBeGreaterThan(7);
    const yaw = a.yaw; for (let i = 0; i < 20; i++) manejar(a, 1, 1, false, 1 / 60);
    expect(a.yaw).toBeLessThan(yaw);
    for (let i = 0; i < 40; i++) manejar(a, -1, 0, false, 1 / 60);
    expect(velAuto(a)).toBeLessThan(2);
  });
  it("no atraviesa una caja y avisa el golpe", () => {
    elegirMapa("puerto"); const a = nuevoAuto(1, 0, 0, 0, 14, Math.PI / 2); // la caja está en (9, 14)
    let golpe = 0; for (let i = 0; i < 90; i++) golpe = Math.max(golpe, manejar(a, 1, 0, false, 1 / 60));
    expect(golpe).toBeGreaterThan(AUTO.chocaDesde); expect(lejosDeAuto(a, 9, 14)).toBeGreaterThan(0.9);
  });
  it("se sube, maneja, lleva a otro y se baja", () => {
    const { e, a, j, o } = pista(3); junto(j, a); usa(e, j);
    expect(j.auto).toBe(900); expect(a.lugares[0]).toBe("j0"); expect(a.estacion).toBeGreaterThan(0);
    o.equipo = j.equipo; junto(o, a); usa(e, o); expect(o.asiento).toBe(1);
    j.e = { ...j.e, mz: 1 }; anda(e, 1);
    expect(j.x).toBeGreaterThan(-18); expect(Math.hypot(j.x - a.x, j.z - a.z)).toBeLessThan(2);
    j.e = { ...j.e, mz: 0 }; usa(e, j); expect(j.auto).toBe(0); expect(a.lugares[0]).toBeNull(); expect(lejosDeAuto(a, j.x, j.z)).toBeGreaterThan(0.3);
  });
  it("a un rival solo se le quita parado; a un transeúnte, despacio", () => {
    const { e, a, j, o } = pista(3); junto(j, a); usa(e, j);
    a.vx = 8; junto(o, a); usa(e, o); expect(o.auto).toBe(0);
    a.vx = 0; junto(o, a); usa(e, o); expect(o.asiento).toBe(0); expect(o.auto).toBe(900); expect(j.auto).toBe(0);
    usa(e, o); a.civil = true; a.a = 1; junto(j, a); usa(e, j);
    expect(a.civil).toBe(false); expect(j.auto).toBe(900); expect(e.eventos.some(v => v.k === "auto" && v.h === "roba")).toBe(true);
  });
  it("arde, truena a los 3 s y lastima más al que va dentro", () => {
    const { e, a, j, o } = pista(3); junto(j, a); usa(e, j); Object.assign(o, enAuto(a, 5, 0, 0));
    danaAuto(e, a, 999, o.id); anda(e, 2.5); expect(e.autos.length).toBe(1);
    anda(e, 1); expect(e.autos.length).toBe(0); expect(j.auto).toBe(0);
    expect(100 - j.vida).toBeGreaterThan(100 - o.vida); expect(o.vida).toBeLessThan(100);
  });
  it("atropellar lastima al rival y el pasajero dispara solo con su disparo", () => {
    const { e, a, j, o } = pista(); junto(j, a); usa(e, j); Object.assign(o, { x: -10, z: 50 });
    j.e = { ...j.e, mz: 1, tira: true, tiros: 5 }; const balas = j.balas.pistola; anda(e, 1.5);
    expect(o.vida).toBeLessThan(100); expect(j.balas.pistola).toBe(balas);
  });
  it("lee freno y estación de quien manda", () => {
    expect(leerEntrada({ ...QUIETO, tira: 0, freno: 1, radio: 3 })).toMatchObject({ freno: true, radio: 3 });
  });
  for (const mapa of ["puerto", "mexico", "valle"] as const) it(`las calles de ${mapa} quedan conectadas`, () => {
    elegirMapa(mapa); romper(CAJAS.flatMap((c, i) => (c.tipo === "auto" ? [i] : [])));
    const c = calles();
    expect(c.n.length).toBeGreaterThan(30);
    c.n.forEach((_, i) => expect(ruta(c, i, 0).at(-1)).toBe(0));
    console.log(mapa, c.n.length, "nodos", Math.min(...c.n.map(p => p[0])).toFixed(0), Math.max(...c.n.map(p => p[0])).toFixed(0), Math.min(...c.n.map(p => p[1])).toFixed(0), Math.max(...c.n.map(p => p[1])).toFixed(0));
  });
  for (const mapa of ["puerto", "valle"] as const) it(`una partida de CPU en ${mapa} usa autos y termina`, () => {
    elegirMapa(mapa);
    const e = crearArena(Array.from({ length: 8 }, (_, i) => ({ id: "c" + i, nombre: "", personaje: "x", cpu: true })), 11, 0.4, true, false, undefined, 10);
    expect(e.autos.length).toBe(10);
    let subidas = 0; for (let i = 0; i < 60 * 60 * 12 && e.fase !== "fin"; i++) { pasoArena(e); subidas += e.eventos.filter(v => v.k === "auto" && v.h === "sube").length; e.eventos.length = 0; }
    expect(e.fase).toBe("fin"); expect(subidas).toBeGreaterThan(0);
  }, 60000);
});
