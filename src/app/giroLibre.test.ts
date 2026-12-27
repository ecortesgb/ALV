import { expect, it } from "vitest";
import { pasosDe } from "./giroLibre";

it("al soltar la palanca se queda en la cara más cercana", () => {
  expect([0, 80, 100, -100, 370, -20].map(g => pasosDe(g))).toEqual([0, 0, 1, -1, 2, 0]);
  expect(pasosDe(-75, 40)).toBe(-2);
});
