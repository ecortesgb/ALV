// Navidad en familia (22 dic 2026): la fila sale solo en temporada (1 dic – 6 ene) y si no se apagó en Configuración.
import { describe, expect, it } from "vitest";
import { filasCatalogo } from "./Catalogo";
import { ordenPasos } from "./ConfigurarPartida";
import { ejesDeJuego } from "./Intensidad";
import { JUEGOS } from "../content/catalogo";

const navidad = (fecha: Date, pref: "auto" | "apagada" = "auto") => filasCatalogo(fecha, pref).find(f => f.id === "navidad");

describe("fila «Navidad en familia»", () => {
  it("sale el 24 de diciembre con Robo de regalos y el Jeopardy", () => {
    const f = navidad(new Date(2026, 11, 24));
    expect(f?.nombre).toBe("Navidad en familia");
    expect(f?.juegos).toEqual(expect.arrayContaining(["regalos", "jeopardy"]));
  });
  it("no sale el 10 de enero ni con la temporada apagada", () => {
    expect(navidad(new Date(2027, 0, 10))).toBeUndefined();
    expect(navidad(new Date(2026, 11, 24), "apagada")).toBeUndefined();
  });
  it("las demás filas siguen igual", () => {
    const ids = (d: Date) => filasCatalogo(d, "auto").map(f => f.id).filter(id => id !== "navidad");
    expect(ids(new Date(2026, 11, 24))).toEqual(ids(new Date(2027, 2, 1)));
  });
});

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
