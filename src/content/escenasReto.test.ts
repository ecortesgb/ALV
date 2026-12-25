import { describe, expect, it } from "vitest";
import { CONTENIDO } from ".";
import { ESCENAS_RETO } from "./escenasReto";
import { RETOS_FIESTA } from "./fiestaVivo";

describe("retos actuados en la mesa", () => {
  it("cada reto de Fiesta en Vivo tiene su escena, y su carta en Globos y vasos", () => {
    expect(Object.keys(ESCENAS_RETO).sort()).toEqual(RETOS_FIESTA.map(r => r.id).sort());
    expect(CONTENIDO.cartas.filter(c => c.mazo === "risa-globos-vasos").map(c => c.texto).sort()).toEqual(RETOS_FIESTA.map(r => r.nombre).sort());
  });
  it("toda la vuelta da posiciones válidas y se mueve", () => {
    for (const [id, f] of Object.entries(ESCENAS_RETO)) {
      const cuadros = Array.from({ length: 41 }, (_, i) => f(i / 40));
      for (const p of cuadros.flat()) for (const n of [p.x, "y" in p ? p.y : 0]) expect(Number.isFinite(n), id).toBe(true);
      expect(new Set(cuadros.map(c => JSON.stringify(c))).size, id).toBeGreaterThan(8);
    }
  });
});
