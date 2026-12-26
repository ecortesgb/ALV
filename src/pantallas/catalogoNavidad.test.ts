// Los juegos navideños en el configurador (22 dic 2026). Desde el 25 dic van en los temas de todos: content/categorias.test.ts.
import { describe, expect, it } from "vitest";
import { ordenPasos } from "./ConfigurarPartida";
import { ejesDeJuego } from "./Intensidad";
import { JUEGOS } from "../content/catalogo";

describe("configurador de Navidad en familia", () => {
  it("Robo de regalos admite de 2 a 14 jugadores", () => {
    expect(JUEGOS.find(j => j.id === "regalos")).toMatchObject({ minJugadores: 2, maxJugadores: 14 });
  });
  it("sin Temperatura, Voltaje ni escenario", () => {
    expect(ejesDeJuego("regalos")).toEqual([]);
    expect(ejesDeJuego("jeopardy")).toEqual([]);
  });
  it("Robo de regalos: juego, opciones y resumen", () => {
    expect(ordenPasos("regalos", false)).toEqual(["juego", "tipo", "resumen"]);
  });
  it("Jeopardy: individual o equipos (con equipos se arman)", () => {
    expect(ordenPasos("jeopardy", false)).toEqual(["juego", "tipo", "resumen"]);
    expect(ordenPasos("jeopardy", true)).toEqual(["juego", "tipo", "grupos", "resumen"]);
  });
});
