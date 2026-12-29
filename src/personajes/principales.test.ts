import { expect, it } from "vitest";
import { PERSONAJES_OCULTOS } from "./cabezas";
import { PRINCIPALES } from "./principales";

it("los principales son entre 40 y 60, sin repetir ni ocultos", () => {
  expect(PRINCIPALES.length).toBeGreaterThanOrEqual(40); expect(PRINCIPALES.length).toBeLessThanOrEqual(60);
  expect(new Set(PRINCIPALES).size).toBe(PRINCIPALES.length);
  expect(PRINCIPALES.filter(id => PERSONAJES_OCULTOS.has(id as never))).toEqual([]);
});
