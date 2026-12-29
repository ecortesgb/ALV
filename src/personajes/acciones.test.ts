import { describe, expect, it } from "vitest";
import { accionesDe, leerAcciones } from "./acciones";
import { SETS, setsDe } from "./sets";

const movsDe = (id: string) => setsDe(id).flatMap(s => Object.entries(SETS[s]!.movs).map(([m, d]) => ({ id: `${s}-${m}`, nombre: d.nombre })));

describe("movimientos en las cuatro flechas", () => {
  it("un personaje completo trae cuatro en cada flecha, sin repetir ninguno", () => {
    for (const id of ["havok", "carnage", "darth-vader", "elsa", "bruce-banner", "homero-simpson"]) {
      const a = accionesDe(id, movsDe(id)), todos = Object.values(a).flat();
      expect(Object.values(a).map(l => l.length), id).toEqual([4, 4, 4, 4]);
      expect(new Set(todos.map(x => x.g ?? x.id)).size, id).toBe(16);
      expect([a.arr[0]!.g, a.der[0]!.g, a.aba[0]!.g]).toEqual(["festejo", "saludo", "derrota"]);
      expect(a.izq[0]!.id, id).toMatch(/^base-bailar/);
    }
  });
  it("van con su carácter: Vader saca el sable, Spider-Man baila como Peter", () => {
    expect(accionesDe("darth-vader", movsDe("darth-vader")).arr[1]!.id).toBe("espada-desenvainar");
    expect(accionesDe("spider-man", movsDe("spider-man")).izq[0]!.id).toBe("base-bailar3");
  });
  it("sin movimientos quedan solo los cuatro principales", () => {
    const a = accionesDe("sin-sets", []);
    expect([a.arr, a.der, a.aba, a.izq].map(l => l.map(x => x.g))).toEqual([["festejo"], ["saludo"], ["derrota"], ["especial"]]);
  });
  it("un mismo clip no sale dos veces y lo que no tiene se salta", () => {
    const a = accionesDe("sin-sets", [], { festejo: "a.glb#CHEER", saludo: "a.glb#CHEER", derrota: null });
    expect([a.arr.length, a.der.length, a.aba.length]).toEqual([1, 0, 0]);
  });
  it("de la red solo entra lo bien formado", () => {
    expect(leerAcciones({ arr: [{ g: "festejo", nombre: "Festejo" }, { g: "volar", nombre: "x" }, { id: "<b>", nombre: "x" }, 3], izq: "x" }))
      .toEqual({ arr: [{ g: "festejo", nombre: "Festejo" }], der: [], aba: [], izq: [] });
    expect(leerAcciones(null)).toEqual({ arr: [], der: [], aba: [], izq: [] });
  });
});
