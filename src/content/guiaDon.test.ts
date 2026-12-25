import { describe, expect, it } from "vitest";
import { GUIA_DON } from "./guiaDon";
describe("guía de Don ALVur", () => {
  it("cada sección se explica en pasos cortos y no habla de alcohol", () => {
    for (const [k, g] of Object.entries(GUIA_DON)) {
      expect(g.pasos.length, k).toBeGreaterThan(0); expect(g.pasos.length, k).toBeLessThanOrEqual(3);
      for (const t of [...g.pasos, ...(g.visita ?? [])]) { expect(t.length, t).toBeLessThanOrEqual(150); expect(t).not.toMatch(/\b(trago|shot|cerveza|tequila|borrach)/i); }
    }
  });
});
