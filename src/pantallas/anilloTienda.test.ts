import { describe, expect, it } from "vitest";
import { EN_ANILLO, haciaDiseno } from "./Tienda";

describe("anillo de sobres", () => {
  it("llega al diseño tocado por el lado más corto, también con vueltas negativas", () => {
    expect([haciaDiseno(0, 0, 4), haciaDiseno(0, 1, 4), haciaDiseno(0, 3, 4), haciaDiseno(-1, 0, 4)]).toEqual([0, 1, -1, 1]);
    for (let i = -20; i < 20; i++) for (let k = 0; k < 4; k++) expect((((i + haciaDiseno(i, k, 4)) % EN_ANILLO + EN_ANILLO) % EN_ANILLO) % 4).toBe(k);
  });
});
