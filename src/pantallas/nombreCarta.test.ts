import { describe, expect, it } from "vitest";
import { CARTAS_V2, cartaV2, overall } from "../content/cartasV2";
import { acomodaNombre, mide } from "./nombreCarta";

describe("nombre de la carta", () => {
  it("corto en una línea; largo en dos parejas", () => {
    expect(acomodaNombre("Thor", 40, 6.4, 3.7, 4.3)).toEqual({ lineas: ["Thor"], letra: 6.4 });
    expect(acomodaNombre("Soldado del Invierno", 40, 6.4, 3.7, 4.3).lineas).toHaveLength(2);
  });
  it("una sola palabra larga se achica, no se parte", () => {
    const n = acomodaNombre("Supercalifragilístico", 40, 6.4, 3.7, 4.3);
    expect(n.lineas).toHaveLength(1);
    expect(mide(n.lineas[0]!) * n.letra).toBeLessThanOrEqual(40.001);
  });
  it("ninguno de los 182 se sale de su placa, ni en grande ni en chica", () => {
    for (const c of Object.values(CARTAS_V2)) for (const [ancho, max, min, max2] of [[40, 6.4, 3.7, 4.3], [66, 9.4, 4.7, 4.7]] as const) {
      const n = acomodaNombre(c.nombre, ancho, max, min, max2);
      for (const l of n.lineas) expect(mide(l) * n.letra, c.nombre).toBeLessThanOrEqual(ancho + .001);
      expect(n.letra, c.nombre).toBeGreaterThan(2.4);
    }
  });
  it("cada carta trae seis habilidades y su overall es el promedio", () => {
    for (const [id, c] of Object.entries(CARTAS_V2)) { expect(c.habilidades, id).toHaveLength(6); expect(overall(c), id).toBe(c.habilidades.reduce((a, b) => a + b) / 6); }
    expect(cartaV2("constructor")).toBeUndefined();
  });
});
