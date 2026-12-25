import { beforeEach, describe, expect, it } from "vitest";

const memoria = new Map<string, string>();
beforeEach(() => {
  memoria.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => memoria.get(k) ?? null, setItem: (k: string, v: string) => void memoria.set(k, v), removeItem: (k: string) => void memoria.delete(k),
  };
});

describe("Cupo de la sala Local (14)", () => {
  it("permite 14 jugadores y rechaza el 15", async () => {
    const { modoLocal } = await import("./enlace");
    const sala = modoLocal.abrir({ id: "local-ana", nombre: "Ana", figura: null });
    for (let i = 2; i <= 14; i++) expect(modoLocal.agregarBot(sala), `jugador ${i}`).not.toBeNull();
    expect(modoLocal.agregarBot(sala)).toBeNull();
    expect(modoLocal.agregar(sala, { nombre: "Extra", figura: null })).toBeNull();
    expect(modoLocal.agregarCuenta(sala, { id: "cuenta-x", nombre: "Extra", figura: null, cuenta: "rapida" })).toBe(false);
  });
});
