import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { RETOS_FIESTA } from "./fiestaVivo";
import { ARTE_CATEGORIAS, ARTE_FORMAS, ARTE_RETOS } from "./arteRetos";

const arte = (ruta: string) => resolve(process.cwd(), "public", "arte", ruta);

describe("arte de retos y categorías", () => {
  it("registra una portada para cada reto", () => {
    for (const reto of RETOS_FIESTA) {
      expect(ARTE_RETOS[reto.id]).toBe(`retos/${reto.id}.webp`);
      expect(existsSync(arte(ARTE_RETOS[reto.id]!))).toBe(true);
    }
  });

  it("registra las ocho categorías y las tres formas", () => {
    expect(Object.keys(ARTE_CATEGORIAS)).toHaveLength(8);
    expect(Object.keys(ARTE_FORMAS)).toHaveLength(3);
    for (const ruta of [...Object.values(ARTE_CATEGORIAS), ...Object.values(ARTE_FORMAS)]) {
      expect(ruta.endsWith(".webp")).toBe(true);
    }
  });
});
