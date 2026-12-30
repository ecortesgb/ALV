import { describe, expect, it } from "vitest";
import { medios, placas } from "./arena-hud";

describe("corazones y placas de la Arena", () => {
  it("redondea hacia arriba: con vida siempre hay al menos medio corazón", () => {
    expect([medios(100, 100), medios(75, 100), medios(1, 100), medios(0, 100), medios(150, 150), medios(999, 100)]).toEqual([20, 15, 1, 0, 20, 20]);
  });
  it("las placas se quitan enteras", () => expect([placas(1), placas(0.31), placas(0.3), placas(0), placas(2)]).toEqual([10, 4, 3, 0, 10]));
});
