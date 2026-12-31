import { describe, expect, it } from "vitest";
import type { Tarjeta } from "./galeriaDatos";
import { cartaDe } from "./formas";
import { fijarNumeros, numeroAlbum, numerosDe, ordenAlbum, totalAlbum, tresCifras } from "./numeroAlbum";
import { figurasDe, principales } from "./variantes";

const t = (id: string, saga: string, nombre = id): Tarjeta => ({ id, nombre, saga, grupo: saga, bando: "heroe", familia: "minifig", tamano: "normal", foto: null, prueba: false });
const LISTA = [t("wolverine", "marvel", "Wolverine"), t("thor", "marvel", "Thor"), t("falcon", "marvel", "Falcon"), t("groot", "marvel", "Groot"), t("batman", "dc", "Batman"),
  t("star-lord-pelicula", "marvel", "Star-Lord"), t("star-lord-pelicula-casco", "marvel", "Star-Lord"), t("star-lord-pelicula-abierto", "marvel", "Star-Lord")];

describe("número del álbum", () => {
  it("va del 1 al total, sin huecos y en el orden del álbum", () => {
    const n = numerosDe(LISTA);
    expect([...n.values()]).toEqual([...n.keys()].map((_, k) => k + 1));
    const orden = ordenAlbum(principales(LISTA)).flatMap(figurasDe).map(x => cartaDe(x.id));
    expect([...n.keys()]).toEqual([...new Set(orden)]);
    // Avengers, X-Men y Guardianes antes que DC.
    expect([n.get("falcon"), n.get("thor"), n.get("wolverine"), n.get("batman")]).toEqual([1, 2, 3, n.size]);
  });
  it("los estilos de una carta llevan su número y no suman", () => {
    fijarNumeros(LISTA);
    expect(totalAlbum()).toBe(6);
    expect(numeroAlbum("star-lord-pelicula-casco")).toBe(numeroAlbum("star-lord-pelicula"));
    expect(numeroAlbum("nadie")).toBeUndefined();
  });
  it("una carta nueva entra en su lugar y recorre a las demás", () => {
    const antes = numerosDe(LISTA), ahora = numerosDe([...LISTA, t("hulk", "marvel", "Hulk")]);
    expect(ahora.get("falcon")).toBe(1); expect(ahora.get("hulk")).toBe(2);
    expect(ahora.get("batman")).toBe(antes.get("batman")! + 1);
  });
  it("se escribe con tres cifras", () => expect([1, 42, 182].map(tresCifras)).toEqual(["001", "042", "182"]));
});
