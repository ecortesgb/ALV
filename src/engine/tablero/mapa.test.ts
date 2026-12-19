import { describe, expect, it } from "vitest";
import { CASILLA_SALIDA, MAPA_CIUDAD, casillasPosiblesCorona, paso, type Casilla } from "./mapa";

const de = (id: number) => MAPA_CIUDAD.find(c => c.id === id)!;
/** Recorre desde la salida eligiendo siempre `i` en los desvíos; devuelve las casillas visitadas hasta volver. */
function vuelta(i: 0 | 1): number[] {
  const vistas: number[] = [];
  let c = CASILLA_SALIDA;
  for (let n = 0; n < 60; n++) {
    vistas.push(c);
    const s = paso(MAPA_CIUDAD, c);
    c = s === "elige" ? (paso(MAPA_CIUDAD, c, i) as number) : s;
    if (c === CASILLA_SALIDA) return vistas;
  }
  throw new Error("no volvió a la salida");
}
const tiposDe = (ids: number[], t: Casilla["tipo"]) => ids.filter(id => de(id).tipo === t).length;

describe("mapa de la ciudad", () => {
  it("es un circuito cerrado por cualquier rama y entre ambas se pisa todo", () => {
    const a = vuelta(0), b = vuelta(1);
    expect(new Set([...a, ...b]).size).toBe(MAPA_CIUDAD.length);
  });

  it("tiene entre 30 y 34 casillas, ids únicos y exactamente 2 desvíos de 2 salidas", () => {
    expect(MAPA_CIUDAD.length).toBeGreaterThanOrEqual(30);
    expect(MAPA_CIUDAD.length).toBeLessThanOrEqual(34);
    expect(new Set(MAPA_CIUDAD.map(c => c.id)).size).toBe(MAPA_CIUDAD.length);
    const desvios = MAPA_CIUDAD.filter(c => c.siguiente.length > 1);
    expect(desvios).toHaveLength(2);
    for (const d of desvios) { expect(d.tipo).toBe("desvio"); expect(d.siguiente).toHaveLength(2); }
    for (const c of MAPA_CIUDAD.filter(c => c.siguiente.length === 1)) expect(c.tipo).not.toBe("desvio");
  });

  it("la rama corta tiene más rojas y la larga más tiendas", () => {
    for (const d of MAPA_CIUDAD.filter(c => c.siguiente.length > 1)) {
      const rama = (k: 0 | 1) => {
        const ids: number[] = [];
        let c = d.siguiente[k]!;
        while (ids.length < 20) {
          const entran = MAPA_CIUDAD.filter(x => x.siguiente.includes(c)).length;
          if (entran > 1) break; // donde se juntan las dos ramas
          ids.push(c);
          c = de(c).siguiente[0]!;
        }
        return ids;
      };
      const [x, y] = [rama(0), rama(1)];
      const [corta, larga] = x.length < y.length ? [x, y] : [y, x];
      expect(tiposDe(corta, "roja")).toBeGreaterThan(tiposDe(larga, "roja"));
      expect(tiposDe(larga, "tienda")).toBeGreaterThan(tiposDe(corta, "tienda"));
    }
  });

  it("trae de todo: al menos 4 sociales, 2 duelos, 3 eventos y 3 tiendas", () => {
    const todas = MAPA_CIUDAD.map(c => c.id);
    expect(tiposDe(todas, "social")).toBeGreaterThanOrEqual(4);
    expect(tiposDe(todas, "duelo")).toBeGreaterThanOrEqual(2);
    expect(tiposDe(todas, "evento")).toBeGreaterThanOrEqual(3);
    expect(tiposDe(todas, "tienda")).toBeGreaterThanOrEqual(3);
  });

  it("en un desvío sin elección pide elegir; con elección va a esa salida", () => {
    const d = MAPA_CIUDAD.find(c => c.siguiente.length > 1)!;
    expect(paso(MAPA_CIUDAD, d.id)).toBe("elige");
    expect(paso(MAPA_CIUDAD, d.id, 1)).toBe(d.siguiente[1]);
    const n = MAPA_CIUDAD.find(c => c.siguiente.length === 1)!;
    expect(paso(MAPA_CIUDAD, n.id)).toBe(n.siguiente[0]);
  });

  it("el puesto de corona no cae en ocupadas, desvíos ni la salida", () => {
    const libres = casillasPosiblesCorona(MAPA_CIUDAD, [1, 2, 3]);
    expect(libres.length).toBeGreaterThan(10);
    for (const id of libres) {
      expect([1, 2, 3, CASILLA_SALIDA]).not.toContain(id);
      expect(de(id).tipo).not.toBe("desvio");
    }
  });

  it("cada casilla tiene posición en el plano y no hay dos en el mismo lugar", () => {
    const claves = MAPA_CIUDAD.map(c => c.pos.map(v => v.toFixed(1)).join(","));
    expect(new Set(claves).size).toBe(MAPA_CIUDAD.length);
    for (const c of MAPA_CIUDAD) for (const v of c.pos) expect(Number.isFinite(v)).toBe(true);
  });
});
