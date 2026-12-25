import { describe, expect, it } from "vitest";
import { enPedazos, leerTrazo, sumarTrazo, type Trazo } from "./trazos";

describe("trazos del dibujo", () => {
  it("rechaza lo que no tiene forma de trazo", () => {
    expect(leerTrazo({ i: 1, t: 0, g: 0, p: [10, 20] })).toEqual({ i: 1, t: 0, g: 0, p: [10, 20] });
    for (const x of [null, "x", {}, { i: 1, t: 99, g: 0, p: [1, 1] }, { i: 1, t: 0, g: 0, p: [1] }, { i: 1, t: 0, g: 0, p: [1, 5000] }, { i: 1, t: 0, g: 0, p: Array(402).fill(1) }, { i: 1, t: "red", g: 0, p: [1, 1] }]) expect(leerTrazo(x)).toBeNull();
  });
  it("alarga un trazo y lo vuelve a armar igual en pedazos", () => {
    let hoja: Trazo[] = [];
    for (let k = 0; k < 6; k++) hoja = sumarTrazo(hoja, { i: 1, t: 1, g: 0, p: Array(200).fill(k) });
    hoja = sumarTrazo(hoja, { i: 2, t: 0, g: 1, p: [1, 2] });
    expect(hoja).toHaveLength(2);
    expect(enPedazos(hoja).reduce(sumarTrazo, [] as Trazo[])).toEqual(hoja);
  });
});
