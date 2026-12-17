import { describe, expect, it } from "vitest";
import { nombreLibre } from "./nombreLibre";

describe("nombreLibre", () => {
  it("deja el nombre si nadie lo usa", () => {
    expect(nombreLibre(["Ana", "Beto"], "Carla")).toBe("Carla");
  });
  it("sufija el repetido, sin importar mayúsculas ni espacios", () => {
    expect(nombreLibre(["Ana"], "Ana")).toBe("Ana 2");
    expect(nombreLibre(["Ana"], "  ana ")).toBe("ana 2");
  });
  it("sigue contando si ya existen los sufijos", () => {
    expect(nombreLibre(["Ana", "Ana 2", "Ana 3"], "Ana")).toBe("Ana 4");
  });
  it("respeta el largo máximo de 20 recortando el nombre, no el número", () => {
    const largo = "A".repeat(20);
    const r = nombreLibre([largo], largo);
    expect(r.length).toBeLessThanOrEqual(20);
    expect(r.endsWith(" 2")).toBe(true);
  });
});
