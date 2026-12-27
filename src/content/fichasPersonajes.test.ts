import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FICHAS_PERSONAJES } from "./fichasPersonajes";

// Las cartas de personaje que salen en los sobres: la lista de la 083.
const sql = readFileSync(new URL("../../supabase/migrations/083_sobres_cartas.sql", import.meta.url), "utf8");
const cartas = [...sql.matchAll(/\('personaje', '([a-z0-9-]+)', '(?:comun|rara|epica|legendaria)'\)/g)].map(m => m[1]!);

describe("fichas de personaje", () => {
  it("todo personaje a la vista tiene su ficha", () => {
    expect(cartas.length).toBeGreaterThan(150);
    expect(cartas.filter(id => !FICHAS_PERSONAJES[id])).toEqual([]);
  });
  it("cada ficha está completa y cabe en la vitrina", () => {
    for (const [id, f] of Object.entries(FICHAS_PERSONAJES)) {
      expect(f.descripcion.length, id).toBeGreaterThan(15); expect(f.primera, id).toMatch(/\d{4}/); expect(f.dato.length, id).toBeGreaterThan(15);
      expect(f.descripcion.length + f.primera.length + f.autores.length + f.dato.length, id).toBeLessThan(340);
    }
  });
});
