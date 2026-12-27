// La migración 058 lleva a mano personajes y accesorios de la tienda v2: esta prueba revisa que sean iguales a content/. Los sobres vigentes son los de la 083 (cartas083.test.ts).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCESORIOS } from "./accesoriosTienda";
import { PRECIO_ACCESORIO, PRECIO_PERSONAJE, rarezaPersonaje } from "./personajesTienda";
import { NUMEROS_PERSONAJES } from "./numerosPersonajes";

const sql = readFileSync(new URL("../../supabase/migrations/058_tienda_v2.sql", import.meta.url), "utf8");
const sql077 = readFileSync(new URL("../../supabase/migrations/077_coleccion_simple.sql", import.meta.url), "utf8");
const bloque = (nombre: string) => sql.slice(sql.indexOf("-- generado: " + nombre), sql.indexOf("-- fin generado", sql.indexOf("-- generado: " + nombre)));

describe("058 igual a content/", () => {
  it("personajes: misma rareza y los básicos fuera de venta", () => {
    const filas = [...bloque("personajes").matchAll(/\('([a-z0-9-]+)', '([a-z0-9-]+)', '(\w+)', (true|false)\)/g)];
    expect(filas.length).toBeGreaterThan(200);
    for (const [, id, , rareza] of filas) expect(rarezaPersonaje(id!), id).toBe(id === "capitan-america" ? "comun" : id === "capitan-america-clasico" ? "rara" : rareza);
    const libres = [...sql.matchAll(/update privado\.catalogo_tienda_personajes set activo = false where id in \(([^)]+)\)/g)]
      .flatMap(m => [...m[1]!.matchAll(/'([a-z0-9-]+)'/g)].map(x => x[1]!));
    expect(libres.length).toBe(23);
    const actuales = libres.map(id => id === "capitan-america-clasico" ? "capitan-america" : id);
    expect(actuales.length).toBe(23);
    for (const id of actuales) expect(rarezaPersonaje(id), id).toBe("comun");
    expect(rarezaPersonaje("capitan-america-clasico")).not.toBe("comun");
    expect(sql077).toContain("where id = 'capitan-america'");
    for (const [, id] of filas) expect(NUMEROS_PERSONAJES[id!], id).toBeTypeOf("number");
  });
  it("accesorios: mismas cartas y precios", () => {
    const filas = [...bloque("accesorios").matchAll(/\('([a-z0-9-]+--\w+)', '([a-z0-9-]+)', '(\w+)'\)/g)].map(m => [m[1], m[2], m[3]]);
    expect(filas).toEqual(ACCESORIOS.map(a => [a.id, a.donante, a.parte]));
    expect(sql).toContain(`when 'rara' then ${PRECIO_ACCESORIO.rara} when 'epica' then ${PRECIO_ACCESORIO.epica} when 'legendaria' then ${PRECIO_ACCESORIO.legendaria}`);
    expect(PRECIO_ACCESORIO.rara).toBeLessThan(PRECIO_PERSONAJE.rara);
  });
});
