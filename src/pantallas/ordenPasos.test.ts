// Orden del configurador (Elías, 24 nov): el escenario se elige al final, justo antes del resumen, en todos los juegos;
// El impostor no pide escenario (juega en la nave) y en «Modo de juego» pone sus opciones y la categoría (Elías, 24 nov).
import { describe, expect, it } from "vitest";
import { candadoEscenario, ordenPasos, pasoDePedido } from "./ConfigurarPartida";
import { resumenPapeles } from "../juegos/aldeanos/OpcionesAldeanos";
import { ejesDeJuego } from "./Intensidad";
import { ESCENARIOS, JUEGOS } from "../content/catalogo";
import { MODALIDADES_JUEGO } from "../content/configurar";

describe("orden de pasos del configurador", () => {
  it("todos empiezan eligiendo el juego y terminan en escenario y resumen", () => {
    const o = ordenPasos("verdad-reto", false);
    expect(o[0]).toBe("juego");
    expect(o.slice(-3)).toEqual(["intensidad", "escenario", "resumen"]);
  });

  it("con equipos, los equipos van después del modo", () => {
    const conModos = Object.keys(MODALIDADES_JUEGO).find(id => MODALIDADES_JUEGO[id]!.length > 1)!;
    const o = ordenPasos(conModos, true);
    expect(o).toContain("tipo");
    expect(o.indexOf("grupos")).toBe(o.indexOf("tipo") + 1);
  });

  it("El impostor: sus opciones en «Modo de juego» y sin escenario", () => {
    expect(ordenPasos("impostor", false)).toEqual(["juego", "tipo", "opciones", "intensidad", "resumen"]);
  });

  it("ALV Tablero: sus opciones; Temperatura, Voltaje y lugar solo con lo social", () => {
    expect(ordenPasos("tablero", false)).toEqual(["juego", "tipo", "intensidad", "escenario", "resumen"]);
    expect(ordenPasos("tablero", false, false)).toEqual(["juego", "tipo", "resumen"]);
    expect(ejesDeJuego("tablero")).toEqual(["temperatura", "voltaje"]);
  });

  it("Aldeanos: como El impostor, sus opciones en «Modo de juego» y sin escenario", () => {
    expect(ordenPasos("aldeanos", false)).toEqual(["juego", "tipo", "opciones", "intensidad", "resumen"]);
  });

  it("Aldeanos: papeles que se muestran según los jugadores", () => {
    expect(resumenPapeles(5, true)).toEqual({ asesinos: 1, papeles: ["Detective", "Suertudo"] });
    expect(resumenPapeles(8, true).papeles).toContain("Doctor");
    expect(resumenPapeles(8, false)).toEqual({ asesinos: 2, papeles: [] });
  });

  it("el escenario se bloquea si no admite el juego elegido", () => {
    // Busca un par juego/escenario que no se lleven (el juego pide otros lugares).
    const par = JUEGOS.flatMap(j => ESCENARIOS.filter(e => j.lugares.length > 0 && !j.lugares.includes(e.lugar)).map(e => ({ j, e })))[0];
    expect(par).toBeDefined();
    expect(candadoEscenario(par!.e.id, par!.j)).toBe("No en este lugar");
    expect(candadoEscenario(undefined, par!.j)).toBeNull();
  });
});

describe("juegos físicos de Navidad en familia", () => {
  it("no piden escenario (el castigo es igual adentro y afuera)", () => {
    for (const id of ["mimica-navidad", "dibujalo", "globos-vasos", "tararea", "congelados", "momia-navidena", "galleta-frente"])
      expect(ordenPasos(id, false), id).not.toContain("escenario");
  });
});

describe("la modalidad ya viene escogida", () => {
  it("el configurador no la vuelve a preguntar, pero sí las opciones propias del juego", () => {
    expect(pasoDePedido("trivia", 4)).not.toBe("tipo");
    expect(pasoDePedido("trivia", 4, "equipos")).toBe("grupos");
    expect(pasoDePedido("jeopardy", 4)).toBe("resumen");
    expect(pasoDePedido("impostor", 5)).toBe("tipo");
  });
});
