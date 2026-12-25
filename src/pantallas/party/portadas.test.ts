import { describe, expect, it } from "vitest";
import { CATEGORIAS_PARTY, MINIJUEGOS } from "../../content/party";
import { portadasCategoria } from "./portadas";

describe("portadas de las categorías de Party", () => {
  it("muestra hasta tres juegos y una portada frontal distinta por categoría", () => {
    const frentes = ["copa", "todos", ...CATEGORIAS_PARTY.map(c => c.id)].map(id => {
      const juegos = id === "copa" || id === "todos" ? MINIJUEGOS : MINIJUEGOS.filter(m => m.categoria === id);
      const portadas = portadasCategoria(id, juegos);
      expect(portadas.length).toBeLessThanOrEqual(3);
      expect(new Set(portadas.map(m => m.id)).size).toBe(portadas.length);
      expect(portadas.every(m => juegos.includes(m))).toBe(true);
      return portadas[Math.floor(portadas.length / 2)]!.id;
    });
    expect(new Set(frentes).size).toBe(frentes.length);
  });
});
