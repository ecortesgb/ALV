import { describe, expect, it } from "vitest";
import { enTemporadaNavidad } from "./temporada";

describe("enTemporadaNavidad", () => {
  const d = (a: number, m: number, dia: number) => new Date(a, m, dia, 12);
  it("del 1 de diciembre al 6 de enero", () => {
    expect(enTemporadaNavidad(d(2026, 10, 30), "auto")).toBe(false);
    expect(enTemporadaNavidad(d(2026, 11, 1), "auto")).toBe(true);
    expect(enTemporadaNavidad(d(2026, 11, 24), "auto")).toBe(true);
    expect(enTemporadaNavidad(d(2027, 0, 6), "auto")).toBe(true);
    expect(enTemporadaNavidad(d(2027, 0, 7), "auto")).toBe(false);
  });
  it("apagada, nunca", () => { expect(enTemporadaNavidad(d(2026, 11, 24), "apagada")).toBe(false); });
});
