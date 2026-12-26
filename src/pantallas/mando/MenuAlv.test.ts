import { describe, expect, it } from "vitest";
import { otrosPerfiles } from "./MenuAlv";

describe("menú del botón ALV", () => {
  it("ofrece los perfiles del aparato menos el que está puesto, aunque su nombre lleve acentos", () => {
    const l = [{ slug: "elias", nombre: "Elías" }, { slug: "beto", nombre: "Beto" }];
    expect(otrosPerfiles(l, "Elías").map(p => p.slug)).toEqual(["beto"]);
    expect(otrosPerfiles(l, "Ana").map(p => p.slug)).toEqual(["elias", "beto"]);
  });
});
