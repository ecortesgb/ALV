import { describe, expect, it } from "vitest";
import { TARJETAS } from "../mando/catalogoMando";
import { conCpu, deInicio, itemConCpu, rango } from "./rapido";

describe("juego rápido", () => {
  it("con cualquier juego se llega a un número de jugadores que sí se puede", () => {
    for (const t of TARJETAS) { const r = rango(t), n = deInicio(t) + 1;
      expect(n, t.nombre).toBeGreaterThanOrEqual(t.min); expect(n, t.nombre).toBeLessThanOrEqual(t.max); expect(r.min, t.nombre).toBeLessThanOrEqual(r.max);
      if (t.pares) expect(n % 2, t.nombre).toBe(0); }
  });
  it("los retos con cosas no los juega el CPU", () => {
    expect(conCpu(TARJETAS.find(t => t.p.tipo === "reto")!)).toBe(false); expect(conCpu(TARJETAS.find(t => t.p.id === "trivia")!)).toBe(true);
    for (const id of ["dame-tres", "mimica", "dibujalo", "reto-lugar"]) expect(itemConCpu(`juego:${id}`), id).toBe(false);
    expect(itemConCpu("mini:bala")).toBe(true);
  });
});
