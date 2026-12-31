import { describe, expect, it } from "vitest";
import { adelantar } from "./adelanto";

describe("adelanto de pantallas", () => {
  it("baja de una en una, sigue si una falla y solo corre una vez", async () => {
    const orden: string[] = [];
    const carga = (n: string, falla = false) => async () => { orden.push(n); if (falla) throw new Error("sin red"); };
    adelantar([carga("a"), carga("b", true), carga("c")], f => f());
    adelantar([carga("d")], f => f());
    await new Promise(r => setTimeout(r, 0));
    expect(orden).toEqual(["a", "b", "c"]);
  });
});
