import { describe, expect, it } from "vitest";
import { selloDe } from "../estilos";
import { REGLAS } from "../../content/arenaReglas";
import { ARMAS, crearArena, pasoArena, PASO, QUIETO, type Arena, type Jugador } from "./arena";
import { CAIDA_ESTILO, GOLPE, SORPRESAS } from "./arena-estilos";

const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
const pon = (j: Jugador, x: number, z: number, y = 0) => { Object.assign(j, { x, y, z, vx: 0, vz: 0, vy: 0, piso: y === 0 }); j.e = { ...QUIETO, yaw: 0 }; };
/** `a` pelea con su estilo; `b` está enfrente, `c` atrás. Sin poderes de protagonista: el estilo no depende de ellos. */
function trio(personaje: string, lejos = 2.5) {
  const e = crearArena(["a", "b", "c"].map(id => ({ id, nombre: id, personaje, cpu: false, estilo: id === "a" ? selloDe(personaje)!.estilo : null })), 7, 0.4, false, true, { ...REGLAS, recarga: "auto" }); while (e.fase === "cuenta") pasoArena(e);
  const [a, b, c] = e.jugadores as [Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, lejos); pon(c, 40, -lejos); e.eventos.length = 0; return { e, a, b, c };
}
const vacia = (a: Jugador) => { a.balas.pistola = 0; a.recargaHasta = 0; a.e = { ...a.e, tira: true, tiros: a.e.tiros + 1 }; };
const deEstilo = (e: Arena, h: string) => e.eventos.filter(x => x.k === "estilo" && x.h === h).length;

describe("arena: movimientos por estilo", () => {
  it("con balas dispara como siempre; vacía y con un rival cerca, sale el golpe", () => {
    const { e, a, b } = trio("superman"); a.e = { ...a.e, tira: true, tiros: 1 }; pasos(e, 0.1); expect(deEstilo(e, "golpe")).toBe(0); expect(a.balas.pistola).toBe(ARMAS.pistola.cargador - 1);
    const v = b.vida; vacia(a); pasos(e, 0.1); expect(deEstilo(e, "golpe")).toBe(1); expect(b.vida).toBe(v - GOLPE.titan!.dano); pasos(e, 0.5); expect(b.z).toBeGreaterThan(6); expect(a.recargaHasta).toBeGreaterThan(0);
  });
  it("no se puede repetir seguido, ni sale sin nadie a su alcance", () => {
    const { e, a, b } = trio("thanos"); for (let i = 0; i < 5; i++) { pon(b, 40, 2.5); vacia(a); pasos(e, 0.1); } expect(deEstilo(e, "golpe")).toBe(1);
    const s = trio("thanos", 20); vacia(s.a); pasos(s.e, 0.1); expect(deEstilo(s.e, "golpe")).toBe(0);
  });
  it("Coloso pega a todo su alrededor, Titán solo al frente y Mente desde lejos", () => {
    for (const [p, lejos, atras] of [["thanos", 2.5, true], ["superman", 2.5, false], ["luke-skywalker", 6, false]] as const) { const { e, a, b, c } = trio(p, lejos); vacia(a); pasos(e, 0.05); expect(b.vida, p).toBeLessThan(100); expect(c.vida < 100, p).toBe(atras); }
  });
  it("Arácnido jala, Arcano deja lento, Táctico aturde y los tres le pegan solo al más cercano", () => {
    const { e, a, b, c } = trio("spider-man", 7); pon(c, 40, 9); vacia(a); pasos(e, 0.6); expect(b.z).toBeLessThan(6); expect(b.z).toBeGreaterThan(0.5); expect(c.vida).toBe(100);
    const s = trio("loki", 5); vacia(s.a); pasos(s.e, 0.05); expect(s.b.lento).toBeGreaterThan(0.5);
    const t = trio("batman"); vacia(t.a); pasos(t.e, 0.05); expect(t.b.mareo).toBeGreaterThan(0.3); pasos(t.e, 1); expect(t.b.mareo).toBe(0);
  });
  it("Fiera salta encima y Arsenal se hace para atrás", () => {
    const f = trio("black-panther", 4.5); vacia(f.a); pasos(f.e, 0.3); expect(f.a.z).toBeGreaterThan(1); const r = trio("rocket"); vacia(r.a); pasos(r.e, 0.3); expect(r.a.z).toBeLessThan(-1);
  });
  it("Caos: salen las tres sorpresas, y Hulk no se aturde", () => {
    const { e, a, b } = trio("joker"), salio = new Set<number>(); for (let i = 0; i < 30; i++) { pon(a, 40, 0); pon(b, 40, 2.5); b.vida = 100; a.golpeDesde = 0; b.mareo = 0; vacia(a); pasos(e, 0.05); const v = e.eventos.filter(x => x.k === "estilo").pop(); if (v?.k === "estilo") { salio.add(v.n!); expect(b.vida).toBe(100 - SORPRESAS[v.n!]!.dano); } }
    expect(salio.size).toBe(3); const h = trio("batman"); Object.assign(h.b, { prota: "coloso", forma: "hulk", puesta: 5 }); vacia(h.a); pasos(h.e, 0.05); expect(h.b.mareo).toBe(0); expect(h.b.vida).toBe(100);
  });
  it("los doce estilos pegan y caen", () => {
    for (const p of ["harry-potter", "sonic", "thor", "black-panther", "rocket", "batman", "ant-man"]) { const { e, a, b } = trio(p); vacia(a); pasos(e, 0.05); expect(b.vida, p).toBe(100 - GOLPE[selloDe(p)!.estilo].dano); const s = trio(p); pon(s.a, 40, 0, 9); pasos(s.e, 1.2); expect(deEstilo(s.e, "caida"), p).toBe(1); }
  });
  it("caer desde alto avienta; un brinco normal no", () => {
    for (const p of ["superman", "thanos", "yoda"]) { const { e, a, b } = trio(p); a.e = { ...a.e, salta: 1 }; pasos(e, 1.2); expect(deEstilo(e, "caida"), p).toBe(0); pon(a, 40, 0, 9); a.e.salta = 1; pon(b, 40, 2.5); pasos(e, 1.2); expect(deEstilo(e, "caida"), p).toBe(1); expect(b.vida, p).toBe(100 - CAIDA_ESTILO[selloDe(p)!.estilo]!.dano); }
  });
  it("Banner no pega como coloso hasta ser Hulk, y quien no tiene estilo no hace nada", () => {
    const { e, a, b } = trio("hulk"); a.prota = "coloso"; vacia(a); pasos(e, 0.1); expect(b.vida).toBe(100); const s = trio("superman"); s.a.estilo = null; vacia(s.a); pasos(s.e, 0.1); expect(s.b.vida).toBe(100);
  });
});
