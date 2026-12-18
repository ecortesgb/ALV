import { describe, expect, it } from "vitest";
import { momentosFisico } from "./escenaFisicoDatos";

const v = (seleccion: unknown, extra: Record<string, unknown> = {}) => ({ fase: "contestando", ronda: 2, jugadores: [{ id: "a" }, { id: "b" }, { id: "c" }], seleccion, ...extra }) as never;

describe("momentosFisico", () => {
  it("+3 a B: B celebra", () => {
    expect(momentosFisico(v({ deltas: {}, ultimo: { jugador: "b", delta: 3, n: 1 } })).map(m => [m.id, m.cual])).toEqual([["b", "victoria"]]);
  });
  it("-2 a C: C pierde", () => {
    expect(momentosFisico(v({ deltas: {}, ultimo: { jugador: "c", delta: -2, n: 1 } })).map(m => [m.id, m.cual])).toEqual([["c", "derrota"]]);
  });
  it("dos +1 seguidos dan n distintos", () => {
    const a = momentosFisico(v({ deltas: {}, ultimo: { jugador: "b", delta: 1, n: 1 } }))[0]!;
    const b = momentosFisico(v({ deltas: {}, ultimo: { jugador: "b", delta: 1, n: 2 } }))[0]!;
    expect(a.n).not.toBe(b.n);
  });
  it("sin puntos dados, nadie reacciona", () => {
    expect(momentosFisico(v({ deltas: {} }))).toEqual([]);
  });
  it("revelada: ganan y pierden según su delta; quien tiene 0 no reacciona", () => {
    const m = momentosFisico(v({ deltas: {} }, { fase: "revelada", revelado: { deltas: { a: 2, b: -1, c: 0 } } }));
    expect(m.map(x => [x.id, x.cual])).toEqual([["a", "victoria"], ["b", "derrota"]]);
  });
});
