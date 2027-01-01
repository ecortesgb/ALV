import { describe, expect, it } from "vitest";
import { estaCompleto, hojaDe, paginasDelGiro, primeraDe, sellosVistos } from "./albumMotion";

describe("sello de completado", () => {
  it("solo con todas, y nunca en una página vacía", () => { expect([estaCompleto(5, 5), estaCompleto(4, 5), estaCompleto(0, 0)]).toEqual([true, false, false]); });
  it("lo guardado que no sirve se descarta", () => { expect(sellosVistos('["s.dc",3,null]')).toEqual(["s.dc"]); expect(sellosVistos("{mal")).toEqual([]); expect(sellosVistos(null)).toEqual([]); });
});
describe("paso de hojas", () => {
  it("en pliego de dos, sale una cara y entra la otra de la misma hoja", () => {
    const g = (de: number, a: number) => Object.fromEntries(paginasDelGiro(de, a, true).map(p => [p.n, p.papel + (p.vieja ? "-vieja" : "")]));
    expect(g(0, 1)).toEqual({ 0: "quieta-vieja", 1: "sale-vieja", 2: "entra", 3: "quieta" });
    expect(g(1, 0)).toEqual({ 0: "quieta", 1: "entra", 2: "sale-vieja", 3: "quieta-vieja" });
  });
  it("en celular gira una sola", () => {
    expect(paginasDelGiro(0, 1, false).map(p => p.papel)).toEqual(["quieta", "sale"]);
    expect(paginasDelGiro(1, 0, false).map(p => p.papel)).toEqual(["quieta", "entra"]);
  });
  it("cada carta se encuentra en la hoja que la enseña, con y sin portada", () => {
    for (const dos of [true, false]) for (const antes of [0, 1]) for (const por of [1, 4, 9]) for (let h = 0; h < 6; h++) {
      const c = primeraDe(h, por, antes, dos); expect(hojaDe(c, por, antes, dos)).toBe(h);
    }
    expect(primeraDe(0, 6, 1, true)).toBe(-1); expect(hojaDe(0, 6, 1, false)).toBe(1);
  });
});
