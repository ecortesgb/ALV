import { expect, it } from "vitest";
import { calidadPortada, masSencilla, puedePortadaViva } from "./puede";

it("la portada en 3D no se arma si el aparato pide menos o puede poco", () => {
  expect(puedePortadaViva({ quieto: false })).toBe(true);
  expect(puedePortadaViva({ quieto: false, memoria: 8 })).toBe(true);
  for (const mal of [{ quieto: true }, { ahorro: true }, { memoria: 2 }]) expect(puedePortadaViva({ quieto: false, ...mal })).toBe(false);
});
it("si va lenta baja de calidad antes de quitarse", () => {
  expect(calidadPortada("auto", false)).toBe("alta"); expect(calidadPortada("auto", true)).toBe("media"); expect(calidadPortada("baja", false)).toBe("baja");
  expect(masSencilla("alta")).toBe("media"); expect(masSencilla("media")).toBe("baja"); expect(masSencilla("baja")).toBeNull();
});
