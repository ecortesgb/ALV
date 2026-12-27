import { describe, expect, it } from "vitest";
import { nivelEnSala, nivelesSala, type ClienteRpc } from "./aros";

const falso = (r: { data?: unknown; error?: { message: string } }): ClienteRpc => ({ rpc: async () => ({ data: r.data ?? null, error: r.error ?? null }) });

describe("niveles de la sala", () => {
  it("arma el mapa y descarta lo que no sirve", async () => {
    const m = await nivelesSala("ev", falso({ data: [{ jugador: "a", nivel: 12, aro: "saga-noche" }, { jugador: "b", nivel: 100 }, { jugador: "c", nivel: "x" }] }));
    expect([...m]).toEqual([["a", 12], ["b", 100]]);
  });
  it("sin servidor devuelve mapa vacío", async () => {
    expect((await nivelesSala("ev", falso({ error: { message: "no existe" } }))).size).toBe(0);
    expect((await nivelesSala("ev", null)).size).toBe(0);
  });
  it("usa el de la sala; si no está y soy yo, el mío; a los demás nada", () => {
    const m = new Map([["b", 40]]);
    expect(nivelEnSala(m, "b", "a", 7)).toEqual({ nivel: 40 });
    expect(nivelEnSala(m, "a", "a", 7)).toEqual({ nivel: 7 });
    expect(nivelEnSala(m, "c", "a", 7)).toEqual({ nivel: null });
  });
});
