import { describe, expect, it } from "vitest";
import { JUEGOS_NAVIDAD } from "./configurar";
import { DEMO_NAVIDAD } from "./demoNavidad";
import { EXPLICACIONES, EXPLICACIONES_POR_GRABAR } from "./narradorVoz";

describe("cómo se juega, actuado", () => {
  it("cada juego de NALVideños tiene sus pasos y la explicación de Don ALVur", () => {
    expect(Object.keys(DEMO_NAVIDAD).sort()).toEqual([...JUEGOS_NAVIDAD].sort());
    for (const id of JUEGOS_NAVIDAD) expect({ ...EXPLICACIONES, ...EXPLICACIONES_POR_GRABAR }).toHaveProperty(id);
  });
  it("regalos explica el dado en cuatro pasos y nadie cae", () => {
    expect(DEMO_NAVIDAD.regalos!.map(p => p.pie)).toEqual(["Tira el dado", "Par: toma un regalo", "Impar: te quedas igual", "Tres vueltas"]);
    expect(DEMO_NAVIDAD.regalos!.flatMap(p => p.hacen).some(([, gesto]) => gesto === "derrota")).toBe(false);
    expect(EXPLICACIONES).not.toHaveProperty("regalos");
    expect(EXPLICACIONES_POR_GRABAR.regalos).toMatch(/par.*impar/i);
    expect(EXPLICACIONES_POR_GRABAR.regalos!.length).toBeLessThan(170);
  });
  it("solo tres personas en escena y renglones cortos", () => {
    for (const p of Object.values(DEMO_NAVIDAD).flat()) {
      expect(p.pie.length).toBeLessThanOrEqual(44);
      for (const [q] of p.hacen) expect([0, 1, 2]).toContain(q);
    }
  });
});
