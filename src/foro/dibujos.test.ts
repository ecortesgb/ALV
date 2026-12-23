import { describe, expect, it } from "vitest";
import { ALTO, ANCHO, DIBUJO, LUZ, PISO, SECCIONES_FORO, bordeEstrella, esLetra } from "./dibujos";

describe("dibujos de la pared del foro", () => {
  it("cada sección pinta toda la pared con colores válidos y sin sacar las piezas de más", () => {
    for (const s of SECCIONES_FORO) for (const t of [0, 3.7, 812]) for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
      const [c, sale] = DIBUJO[s](x, y, t);
      expect(c.every(v => v >= 0 && v <= 1), `${s} ${x},${y} color ${c}`).toBe(true);
      expect(sale > -.3 && sale < .8, `${s} ${x},${y} sale ${sale}`).toBe(true);
    }
  });
  it("todas las secciones tienen piso y luces", () => {
    for (const s of SECCIONES_FORO) { expect(PISO[s]).toHaveLength(2); expect(LUZ[s]).toHaveLength(2); }
  });
  it("el letrero ALV queda al centro y arriba de la ciudad", () => {
    const xs: number[] = [], ys: number[] = [];
    for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) if (esLetra(x, y)) { xs.push(x); ys.push(y); }
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBe(ANCHO / 2);
    expect(Math.min(...ys)).toBe(8);
    expect(Math.max(...ys)).toBe(16);
  });
  it("la estrella mide lo de afuera en la punta y lo de adentro en el hueco", () => {
    expect(bordeEstrella(0, 10, 4)).toBeCloseTo(10);
    expect(bordeEstrella(Math.PI / 5, 10, 4)).toBeCloseTo(4);
    expect(bordeEstrella(-Math.PI * 2 / 5, 10, 4)).toBeCloseTo(10);
  });
});
