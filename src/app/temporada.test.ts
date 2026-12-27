import { describe, expect, it } from "vitest";
import { enTemporadaNieve, preferenciaModo } from "./temporada";

describe("enTemporadaNieve", () => {
  const d = (a: number, m: number, dia: number) => new Date(a, m, dia, 12);
  it("del 1 de diciembre al 6 de enero", () => {
    expect(enTemporadaNieve(d(2026, 10, 30), "auto")).toBe(false);
    expect(enTemporadaNieve(d(2026, 11, 1), "auto")).toBe(true);
    expect(enTemporadaNieve(d(2026, 11, 24), "auto")).toBe(true);
    expect(enTemporadaNieve(d(2027, 0, 6), "auto")).toBe(true);
    expect(enTemporadaNieve(d(2027, 0, 7), "auto")).toBe(false);
  });
  it("encendida, siempre; y el interruptor no la deja puesta para todo el año si ya es temporada", () => {
    expect(enTemporadaNieve(d(2027, 6, 1), "encendida")).toBe(true);
    expect(preferenciaModo(true, d(2026, 11, 24))).toBe("auto");
    expect(preferenciaModo(true, d(2027, 6, 1))).toBe("encendida");
    expect(preferenciaModo(false, d(2026, 11, 24))).toBe("apagada");
  });
  it("apagada, nunca", () => { expect(enTemporadaNieve(d(2026, 11, 24), "apagada")).toBe(false); });
});
