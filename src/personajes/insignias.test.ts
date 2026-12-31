import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { SELLOS, SIN_FIGURA, VERSION_DE } from "./estilos";
import { PERSONAJES_OCULTOS } from "./cabezas";
import { CLASE_DE, CLASES, insigniaDe } from "./insignias";

const raiz = new URL("../../", import.meta.url);
// Las cartas de personaje que existen, según las migraciones de cartas.
const cartas = [...new Set(["083_sobres_cartas", "088_cartas_personajes_nuevos", "089_cartas_the_batman"].flatMap(m =>
  [...readFileSync(new URL(`supabase/migrations/${m}.sql`, raiz), "utf8").matchAll(/\('personaje', '([a-z0-9-]+)', '(?:comun|rara|epica|legendaria)'\)/g)].map(x => x[1]!)))];
const SIN_NIVEL = ["clasico", "crack", "civil", "anfitrion"];

describe("insignias de clase y nivel", () => {
  it("todo personaje a la vista tiene insignia", () => {
    expect(cartas.length).toBeGreaterThan(150);
    expect([...cartas, ...Object.keys(SELLOS), ...Object.keys(VERSION_DE)].filter(id => !insigniaDe(id) && !PERSONAJES_OCULTOS.has(id))).toEqual([]);
  });
  it("cada quien tiene una sola clase, y nivel si su clase lo lleva", () => {
    for (const id of CLASE_DE.keys()) { const i = insigniaDe(id)!; expect(i.nivel === null, id).toBe(SIN_NIVEL.includes(i.clase)); expect(CLASES[i.clase], id).toBeDefined(); }
    const texto = readFileSync(new URL("src/personajes/insignias.ts", raiz), "utf8"), de = texto.slice(texto.indexOf("const DE:"), texto.indexOf("/** Nivel de"));
    for (const id of CLASE_DE.keys()) expect(de.split(/[\s"`()[\],]+/).filter(x => x === id && !Object.hasOwn(CLASES, x)), id).toHaveLength(1);
    expect([...CLASE_DE.keys()].filter(id => !(id in FICHAS_PERSONAJES) && !SIN_FIGURA.includes(id))).toEqual(["don-alvur"]);
  });
  it("el nivel de quien pelea con estilo propio es el de su estilo", () => {
    for (const [id, s] of Object.entries(SELLOS)) { const i = insigniaDe(id)!; if (i.nivel) expect(i.nivel, id).toBe(s.rango); }
  });
  it("las versiones heredan; sin traje van de Civil", () => {
    expect(insigniaDe("star-lord-pelicula-casco")).toEqual(insigniaDe("star-lord-pelicula")); expect(insigniaDe("star-lord")!.nombre).toBe("Cósmico / Gamma");
    expect(insigniaDe("doctor-strange")!.nombre).toBe("Hechicero / Omega");
    for (const id of ["steve-rogers", "bruce-pattinson", "tony-stark"]) expect(insigniaDe(id)!.nombre, id).toBe("Civil");
    expect(insigniaDe("nadie")).toBeNull();
  });
  it("cada insignia tiene su arte y no hay arte de sobra", () => {
    const usadas = new Set([...CLASE_DE.keys()].map(id => insigniaDe(id)!.arte)), carpeta = new URL("public/arte/insignias/", raiz);
    for (const a of usadas) expect(existsSync(new URL(`${a}.webp`, carpeta)), a).toBe(true);
    expect(readdirSync(carpeta).map(f => f.replace(".webp", "")).filter(a => !usadas.has(a))).toEqual([]);
  });
});
