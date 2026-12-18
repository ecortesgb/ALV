import { describe, expect, it } from "vitest";
import { totalesDeFilas } from "./votosCarta";

describe("votosCarta", () => {
  it("arma el mapa de totales y normaliza mi voto", () => {
    const m = totalesDeFilas([{ carta: "a", mas: 3, menos: 5, mio: -1 }, { carta: "b", mas: 1, menos: 0, mio: 0 }, { carta: "c", mas: -2, menos: 1, mio: 9 }]);
    expect(m.get("a")).toEqual({ mas: 3, menos: 5, mio: -1 });
    expect(m.get("b")?.mio).toBe(0);
    expect(m.get("c")).toEqual({ mas: 0, menos: 1, mio: 1 });
  });
  it("sin filas, mapa vacío", () => {
    expect(totalesDeFilas(null).size).toBe(0);
  });
});
