import { describe, expect, it } from "vitest";
import { leerAvance, puntosAlVolver, VIGENCIA_AVANCE_MS } from "./avance";
import { crearPartida, empezar } from "./desenfunda";
const T = 1e12, base = { t: T, ronda: 3, puntos: { a: 2, b: 1, bot1: 0 }, rivales: ["thor"] };
const leer = (x: object, ya = T) => leerAvance(JSON.stringify(x), ya);
describe("retomar una partida por rondas", () => {
  it("lee el avance reciente y lo reparte a quienes volvieron", () => {
    const a = leer({ ...base, modalidad: "equipos", equipo: { a: 0, b: 1 }, empieza: 2 })!;
    expect(a).toMatchObject({ ronda: 3, rivales: ["thor"], modalidad: "equipos", equipo: { a: 0, b: 1 }, empieza: 2 });
    expect(puntosAlVolver(a, ["a", "nuevo", "bot1"])).toEqual({ a: 2, nuevo: 0, bot1: 0 });
    expect(puntosAlVolver(a, ["otro", "bot1"])).toBeNull();
  });
  it("rechaza lo viejo, lo roto y la primera ronda", () => {
    expect(leer(base, T + VIGENCIA_AVANCE_MS + 1)).toBeNull();
    for (const x of [{ ronda: 1 }, { ronda: 2.5 }, { ronda: 99 }, { puntos: { a: "2" } }, { puntos: [] }, { t: "x" }]) expect(leer({ ...base, ...x })).toBeNull();
    expect(leerAvance("{", T)).toBeNull(); expect(leerAvance(null, T)).toBeNull();
    expect(leer({ ...base, modalidad: "x", equipo: { a: 9 }, empieza: -1 })).toEqual(base);
  });
  it("la partida sigue en la misma ronda, con sus puntos", () => {
    const p = crearPartida([{ id: "a" }, { id: "b" }], {}, 1), a = leer(base)!;
    p.ronda = a.ronda - 1; p.puntos = new Map(Object.entries(puntosAlVolver(a, ["a", "b"])!));
    expect(empezar(p, 0)).toEqual([{ tipo: "ronda", ronda: 3 }]); expect([...p.puntos]).toEqual([["a", 2], ["b", 1]]);
  });
});
