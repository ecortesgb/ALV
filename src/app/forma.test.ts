import { describe, expect, it } from "vitest";
import { limpiarForma, preguntaForma } from "./forma";

describe("las tres formas de jugar", () => {
  it("lo guardado solo vale si es una de las tres", () => {
    expect(["mando", "solo", "rapido"].map(limpiarForma)).toEqual(["mando", "solo", "rapido"]);
    expect(["", "tv", null, 3, undefined].map(limpiarForma)).toEqual([null, null, null, null, null]);
  });
  it("pregunta en el inicio, nunca a quien llega por un código", () => {
    expect(preguntaForma({ ruta: "inicio", forma: null, grande: false })).toBe(true);
    expect(preguntaForma({ ruta: "sala", forma: null, grande: false })).toBe(false);
    expect(preguntaForma({ ruta: "control", forma: null, grande: false })).toBe(false);
    expect(preguntaForma({ ruta: "inicio", forma: "solo", grande: false })).toBe(false);
  });
  it("la computadora también pregunta, salvo si ya es pantalla, solo proyecta o abrió la liga de una sala (Elías, 26 dic)", () => {
    const o = { ruta: "inicio" as const, forma: null, grande: true, pase: false, tele: false };
    expect(preguntaForma(o)).toBe(true);
    expect(preguntaForma({ ...o, ruta: "tienda" })).toBe(true);
    expect(preguntaForma({ ...o, forma: "mando" })).toBe(false);
    expect(preguntaForma({ ...o, pase: true })).toBe(false);
    expect(preguntaForma({ ...o, tele: true })).toBe(false);
    for (const ruta of ["tele", "sala", "tv", "control", "modo"] as const) expect(preguntaForma({ ...o, ruta })).toBe(false);
  });
});
