import { describe, expect, it } from "vitest";
import { JUEGOS_NAVIDAD } from "./configurar";
import { DEMO_NAVIDAD } from "./demoNavidad";
import { EXPLICACIONES } from "./narradorVoz";

describe("cómo se juega, actuado", () => {
  it("cada juego de NALVideños tiene sus pasos y la explicación de Don ALVur", () => {
    expect(Object.keys(DEMO_NAVIDAD).sort()).toEqual([...JUEGOS_NAVIDAD].sort());
    for (const id of JUEGOS_NAVIDAD) expect(EXPLICACIONES).toHaveProperty(id);
  });
  it("solo tres personas en escena y renglones cortos", () => {
    for (const p of Object.values(DEMO_NAVIDAD).flat()) {
      expect(p.pie.length).toBeLessThanOrEqual(44);
      for (const [q] of p.hacen) expect([0, 1, 2]).toContain(q);
    }
  });
});
