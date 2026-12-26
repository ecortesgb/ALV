import { describe, expect, it } from "vitest";
import { limpiarForma, preguntaForma } from "./forma";

describe("las tres formas de jugar", () => {
  it("lo guardado solo vale si es una de las tres", () => {
    expect(["mando", "solo", "rapido"].map(limpiarForma)).toEqual(["mando", "solo", "rapido"]);
    expect(["", "tv", null, 3, undefined].map(limpiarForma)).toEqual([null, null, null, null, null]);
  });
  it("pregunta en el inicio, nunca a quien llega por un código ni a la pantalla grande", () => {
    expect(preguntaForma({ ruta: "inicio", forma: null, grande: false })).toBe(true);
    expect(preguntaForma({ ruta: "sala", forma: null, grande: false })).toBe(false);
    expect(preguntaForma({ ruta: "control", forma: null, grande: false })).toBe(false);
    expect(preguntaForma({ ruta: "inicio", forma: null, grande: true })).toBe(false);
    expect(preguntaForma({ ruta: "inicio", forma: "solo", grande: false })).toBe(false);
  });
});
