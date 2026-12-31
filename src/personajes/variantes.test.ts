import { describe, expect, it } from "vitest";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { cartaDe } from "./formas";
import type { Tarjeta } from "./galeriaDatos";
import { figurasDe, GRUPOS_VARIANTES, principalDeFigura, principales } from "./variantes";

const t = (id: string, saga = "marvel"): Tarjeta => ({ id, nombre: id, saga, grupo: saga, bando: "heroe", familia: "minifig", tamano: "normal", foto: null, prueba: false });
const lista = ["peter-parker", "spider-man", "spider-man-negro", "miles-morales", "spider-gwen", "gwen-stacy", "thor", "ant-man"].map(id => t(id));

describe("personaje, variante y estilo", () => {
  it("todos los Spider-Man van en un solo personaje, cada variante con sus estilos", () => {
    const s = principalDeFigura(principales(lista), "miles-morales")!;
    expect(s.nombre).toBe("Spider-Man");
    expect(s.variantes.map(v => v.corto)).toEqual(["Peter Parker", "Miles Morales", "Spider-Gwen"]);
    expect(s.variantes[0]!.trajes.map(x => x.t.id)).toEqual(["peter-parker", "spider-man", "spider-man-negro"]);
    expect(principalDeFigura(principales(lista), "gwen-stacy")).toMatchObject({ id: "spider-man" });
  });
  it("nadie se pierde ni se repite, y lo que falta en el catálogo no estorba", () => {
    const l = principales(lista);
    expect(l.flatMap(figurasDe).map(x => x.id).sort()).toEqual(lista.map(x => x.id).sort());
    expect(l.find(p => p.id === "ant-man")!.variantes).toHaveLength(1);
    expect(l.find(p => p.id === "thor")!.variantes[0]!.corto).toBe("thor");
  });
  it("cada figura de los grupos existe y está en un solo grupo", () => {
    const ids = GRUPOS_VARIANTES.flatMap(g => g.variantes.map(([id]) => id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter(id => !(cartaDe(id) in FICHAS_PERSONAJES) && !["joker-arthur", "joker-leto"].includes(id))).toEqual([]);
  });
});
