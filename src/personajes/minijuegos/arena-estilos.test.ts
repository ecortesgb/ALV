import { describe, expect, it } from "vitest";
import { selloDe } from "../estilos";
import { ARMAS, crearArena, pasoArena, PASO, QUIETO, type Arena, type Jugador } from "./arena";
import { CAIDA_ESTILO, GOLPE } from "./arena-estilos";

const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
const pon = (j: Jugador, x: number, z: number, y = 0) => { Object.assign(j, { x, y, z, vx: 0, vz: 0, vy: 0, piso: y === 0 }); j.e = { ...QUIETO, yaw: 0 }; };
/** `a` pelea con su estilo; `b` está enfrente, `c` atrás. Sin poderes de protagonista: el estilo no depende de ellos. */
function trio(personaje: string, lejos = 2.5) {
  const e = crearArena(["a", "b", "c"].map(id => ({ id, nombre: id, personaje, cpu: false, estilo: id === "a" ? selloDe(personaje)!.estilo : null })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e);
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
  it("caer desde alto avienta; un brinco normal no", () => {
    for (const p of ["superman", "thanos", "yoda"]) { const { e, a, b } = trio(p); a.e = { ...a.e, salta: 1 }; pasos(e, 1.2); expect(deEstilo(e, "caida"), p).toBe(0); pon(a, 40, 0, 9); a.e.salta = 1; pon(b, 40, 2.5); pasos(e, 1.2); expect(deEstilo(e, "caida"), p).toBe(1); expect(b.vida, p).toBe(100 - CAIDA_ESTILO[selloDe(p)!.estilo]!.dano); }
  });
  it("Banner no pega como coloso hasta ser Hulk, y quien no tiene estilo no hace nada", () => {
    const { e, a, b } = trio("hulk"); a.prota = "coloso"; vacia(a); pasos(e, 0.1); expect(b.vida).toBe(100); const s = trio("superman"); s.a.estilo = null; vacia(s.a); pasos(s.e, 0.1); expect(s.b.vida).toBe(100);
  });
});
