import { expect, it } from "vitest";
import { puedePortadaViva } from "./puede";

it("la portada en 3D se queda en foto si el aparato pide menos o puede poco", () => {
  const bien = { quieto: false, calidad: "auto" };
  expect(puedePortadaViva(bien)).toBe(true);
  expect(puedePortadaViva({ ...bien, memoria: 8 })).toBe(true);
  for (const mal of [{ quieto: true }, { calidad: "baja" }, { ahorro: true }, { memoria: 2 }]) expect(puedePortadaViva({ ...bien, ...mal })).toBe(false);
});
