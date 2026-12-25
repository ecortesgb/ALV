import { describe, expect, it } from "vitest";
import { ARMADO, avance, CAIDA, caida, COLUMNAS, FILAS, ladrillos, tacos } from "./ladrillos";

describe("letrero de ladrillos de la carga", () => {
  const l = ladrillos();
  it("los ladrillos no se enciman, no se salen y ninguno es un pedacito", () => {
    for (let y = 0; y < FILAS; y++) for (const [a, d] of [["ia", "da"], ["ib", "db"]] as const) {
      const fila = l.filter(b => b.y === y).sort((p, q) => p[a] - q[a]);
      expect(fila.length).toBeGreaterThanOrEqual(3);
      fila.forEach((b, i) => {
        expect(b[a]).toBeGreaterThanOrEqual(0); expect(b[d]).toBeLessThanOrEqual(COLUMNAS + 1e-9);
        expect(b[d] - b[a]).toBeGreaterThan(0.6); expect(b[d] - b[a]).toBeLessThan(4.6);
        if (i) expect(b[a]).toBeGreaterThanOrEqual(fila[i - 1]![d] - 1e-9);
      });
    }
  });
  it("la A lleva travesaño y hueco, y la V termina en punta", () => {
    const orillas = (y: number, desde: number, hasta: number) => l.filter(b => b.y === y && b.ia >= desde && b.da <= hasta);
    const hueco = (y: number) => { const f = orillas(y, 0, 13.6); return f.some((b, i) => i && b.ia - f[i - 1]!.da > 0.2); };
    expect(hueco(6)).toBe(false); expect(hueco(4)).toBe(true); expect(hueco(9)).toBe(true);
    const v = l.filter(b => b.y === FILAS - 1 && b.ia > 21.7); expect(Math.max(...v.map(b => b.db)) - Math.min(...v.map(b => b.ib))).toBeCloseTo(4);
  });
  it("los tacos caben en su ladrillo", () => {
    for (const b of l) for (const x of tacos(b)) { expect(x - 0.42).toBeGreaterThanOrEqual(b.ia - 0.2); expect(x + 0.42).toBeLessThanOrEqual(b.da + 0.2); }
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
