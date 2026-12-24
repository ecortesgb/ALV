import { describe, expect, it } from "vitest";
import { ARMADO, avance, CAIDA, caida, COLUMNAS, FILAS, ladrillos } from "./ladrillos";

describe("letrero de ladrillos de la carga", () => {
  const l = ladrillos();
  it("los ladrillos no se enciman ni se salen y miden de 1 a 4 tacos", () => {
    const usados = new Set<string>();
    for (const b of l) {
      expect(b.ancho).toBeGreaterThanOrEqual(1); expect(b.ancho).toBeLessThanOrEqual(4);
      expect(b.x + b.ancho).toBeLessThanOrEqual(COLUMNAS); expect(b.y).toBeLessThan(FILAS);
      for (let i = 0; i < b.ancho; i++) { const k = `${b.x + i},${b.y}`; expect(usados.has(k)).toBe(false); usados.add(k); }
    }
    expect(usados.size).toBeGreaterThan(80);
  });
  it("se arma de abajo hacia arriba y termina a tiempo", () => {
    expect(l[0]!.y).toBe(FILAS - 1);
    l.forEach((b, i) => { if (i) { expect(b.cae).toBeGreaterThanOrEqual(l[i - 1]!.cae); expect(b.y).toBeLessThanOrEqual(l[i - 1]!.y); } });
    for (const b of l) { expect(b.cae + CAIDA).toBeLessThanOrEqual(ARMADO + 1e-9); expect(caida(ARMADO, b.cae)).toBeCloseTo(1); expect(caida(b.cae, b.cae)).toBe(0); }
  });
  it("el avance solo llega a 100 cuando todo terminó", () => {
    expect(avance({ sesion: true, letras: true, personajes: true, escena: true })).toBeCloseTo(1);
    expect(avance({ sesion: true, letras: true, personajes: true, escena: false })).toBeLessThan(0.75);
    expect(avance({ sesion: false, letras: false, personajes: false, escena: false })).toBeCloseTo(0.1);
  });
});
