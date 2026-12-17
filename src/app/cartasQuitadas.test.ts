import { describe, expect, it } from "vitest";
import { MIN_CARTAS, puedeQuitar } from "./cartasQuitadas";

const carta = (mazo: string, i: number) => ({ id: `${mazo}-${String(i).padStart(3, "0")}`, mazo });
const pool = [...Array.from({ length: MIN_CARTAS + 1 }, (_, i) => carta("verdad", i + 1)), ...Array.from({ length: 3 }, (_, i) => carta("reto", i + 1))];

describe("Mínimo de cartas al revisar el mazo", () => {
  it("deja quitar mientras queden más de las mínimas de su mazo", () => {
    expect(puedeQuitar(pool, new Set(), pool[0]!)).toBe(true);
    expect(puedeQuitar(pool, new Set([pool[0]!.id]), pool[1]!)).toBe(false);
  });
  it("un mazo que ya es chico no se toca", () => {
    expect(puedeQuitar(pool, new Set(), carta("reto", 1))).toBe(false);
  });
});
