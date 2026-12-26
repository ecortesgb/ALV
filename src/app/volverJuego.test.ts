import { describe, expect, it } from "vitest";
import { leerVuelta, VIGENCIA_VUELTA_MS } from "./volverJuego";
const O = "https://x.test", U = `${O}/ALV/tools/personajes/minijuegos/control.html?sala=ABCD`, T = 1e12;
const de = (x: object, ya = T) => leerVuelta(JSON.stringify(x), O, ya);
describe("regresar al juego", () => {
  it("recuerda el minijuego o la sala mientras es reciente", () => {
    expect(de({ url: U, t: T })).toEqual({ url: U });
    expect(de({ codigo: "ln63a4", t: T })).toEqual({ codigo: "LN63A4" });
    expect(de({ url: U, t: T }, T + VIGENCIA_VUELTA_MS + 1)).toBeNull();
  });
  it("no lleva a otra página ni a datos rotos", () => {
    for (const x of [{ url: "https://mal.test/tools/personajes/minijuegos/control.html", t: T }, { url: `${O}/otra.html`, t: T }, { url: "javascript:1", t: T }, { codigo: "x", t: T }, { url: U }]) expect(de(x)).toBeNull();
    expect(leerVuelta("{", O, T)).toBeNull(); expect(leerVuelta(null, O, T)).toBeNull();
  });
});
