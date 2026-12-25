import { describe, expect, it } from "vitest";
import { leerPalanca } from "./palanca";
describe("joystick del mando", () => {
  it("da la dirección y no se sale de su base", () => {
    expect(leerPalanca(40, 5, 60, false).hacia).toBe("der"); expect(leerPalanca(-3, -50, 60, false).hacia).toBe("arr");
    expect(leerPalanca(8, 8, 60, false).hacia).toBeNull();
    const p = leerPalanca(300, 0, 60, false); expect(p.x).toBe(60); expect(p.y).toBe(0);
  });
  it("girado: hacia abajo de la ventana es a la derecha del mando", () => {
    expect(leerPalanca(0, 50, 60, true).hacia).toBe("der"); expect(leerPalanca(50, 0, 60, true).hacia).toBe("arr"); expect(leerPalanca(-50, 0, 60, true).hacia).toBe("aba");
  });
});
