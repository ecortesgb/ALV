import { describe, expect, it } from "vitest";
import type { Miembro } from "../servicios/enlace";
import { lugaresLobby, lugaresSala } from "./SalaEspera";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `J${i}`, listo: false }) as unknown as Miembro);

describe("lugares del lobby", () => {
  it("respeta el mínimo de 4 y el cupo de 14", () => {
    expect([0, 4, 5, 14].map(n => lugaresSala(n))).toEqual([4, 4, 5, 14]);
    expect(lugaresSala(8, true)).toBe(9);
    expect(lugaresSala(14, true)).toBe(14);
  });
  // 24 dic 2026: con 9 personas en la base (acepta 16) sobraba una sin lugar y el lobby quedaba en blanco.
  it("si entraron más de 14, cada quien tiene lugar y color", () => {
    for (const n of [15, 16]) for (const libre of [false, true]) {
      const l = lugaresLobby(gente(n), libre);
      expect(l).toHaveLength(n);
      expect(l.every(x => x.m && x.c.base)).toBe(true);
    }
  });
});
