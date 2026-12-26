import { describe, expect, it } from "vitest";
import { ESCENARIOS, hayPisoEn, losasDe, salidas, vientoEn } from "./escenarios";

describe("escenarios de ALVacio", () => {
  it("conserva el centro con piso al inicio y al final", () => {
    for (const escenario of ESCENARIOS) {
      if (escenario.id === "azotea") continue;
      const losas = losasDe(escenario.id);
      expect(hayPisoEn(losas, 0, 0, 0), escenario.id).toBe(true);
      expect(hayPisoEn(losas, 0, 0, 1), escenario.id).toBe(true);
    }
  });

  it("pone de 2 a 14 jugadores sobre piso al empezar", () => {
    for (const escenario of ESCENARIOS) {
      if (escenario.id === "azotea") continue;
      for (let n = 2; n <= 14; n++) {
        for (const salida of salidas(escenario.id, n)) expect(hayPisoEn(losasDe(escenario.id), salida.x, salida.z, 0), `${escenario.id}/${n}`).toBe(true);
      }
    }
  });

  it("barco y tren generan viento; los demas no agregan viento propio", () => {
    expect(Math.hypot(vientoEn("barco", 5).x, vientoEn("barco", 5).z)).toBeGreaterThan(0);
    expect(Math.hypot(vientoEn("tren", 5).x, vientoEn("tren", 5).z)).toBeGreaterThan(0);
    expect(vientoEn("alberca", 5)).toEqual({ x: 0, z: 0, llega: false });
  });
});
