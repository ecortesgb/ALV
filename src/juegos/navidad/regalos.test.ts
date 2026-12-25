import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CelularRegalos, TvRegalos } from "./regalos";
import type { Publico } from "../general/texto";
import { crearRegalos } from "../../engine/navidad/regalos";
import { crearAzar } from "../../engine/azar";
import { alcanceDe } from "../../app/pantallaMando";
import { pulsar } from "../../app/mando";

vi.mock("../../app/figura3d", () => ({
  enEscena: (id: string) => ({ id }),
  Escena3D: () => createElement("div", { "data-escena-prueba": "" }),
}));

describe("pantalla del dado de regalos", () => {
  const viejo = { navidad: { juego: "regalos", etapa: "jugando", regalos: [] }, jugadores: [] } as unknown as Publico;
  it("tolera una partida guardada con las reglas anteriores", () => {
    expect(renderToStaticMarkup(createElement(TvRegalos, { v: viejo, miembros: [] }))).toContain("reglas anteriores");
  });
  it("el celular sin control solo muestra el turno, sin formularios", () => {
    const v = { jugadores: [{ id: "b", nombre: "Beto" }], navidad: { juego: "regalos", orden: ["b", "a"], vuelta: 1, turno: 0, activo: "b", etapa: "tirar", regalos: [{ id: "r", de: null, color: 0 }], ultimo: null, tiradas: 0, semillaDado: 3, historial: [] } } as unknown as Publico;
    const html = renderToStaticMarkup(createElement(CelularRegalos, { v, miembros: [] }));
    expect(html).toContain("Beto");
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<button");
  });
  it("la pantalla monta una escena y el botón del dado dentro del alcance del turno", () => {
    const t = crearRegalos(["ana", "beto"], crearAzar(4));
    const v = { jugadores: [{ id: "ana", nombre: "Ana" }, { id: "beto", nombre: "Beto" }], navidad: t } as unknown as Publico;
    const html = renderToStaticMarkup(createElement(CelularRegalos, { v, miembros: [], controlar: vi.fn(), escenario: true }));
    expect(html.match(/data-escena-prueba/g)).toHaveLength(1);
    expect(html).toContain('data-equipo=""><button type="button" data-b="x"');
    expect(html.match(/class="rob-cara rob-cara-/g)).toHaveLength(6);
  });
  it("el mando del activo pulsa el dado, otro no, y deshacer queda fuera de su alcance", () => {
    vi.useFakeTimers();
    const click = vi.fn();
    class Elemento {
      disabled = false;
      classList = { add: vi.fn(), remove: vi.fn() };
      getBoundingClientRect() { return { width: 80, height: 44, left: 0, top: 0, bottom: 44, right: 80 }; }
      closest() { return null; }
      click() { click(); }
    }
    const boton = new Elemento();
    const dentro = { querySelectorAll: (s: string) => s === '[data-b="x"]' ? [boton] : [], contains: () => false } as unknown as ParentNode;
    vi.stubGlobal("HTMLElement", Elemento);
    vi.stubGlobal("document", { querySelectorAll: () => [], activeElement: null });
    vi.stubGlobal("getComputedStyle", () => ({ visibility: "visible" }));
    vi.stubGlobal("innerHeight", 540); vi.stubGlobal("innerWidth", 960);
    try {
      const e = { sala: { id: "s", codigo: "ABCDEF", anfitrion: "ana" }, celulares: ["ana", "beto", "caro"], equipo: ["beto"] };
      const recibir = (id: string) => alcanceDe(id, e) === "turno" ? pulsar("x", dentro) : false;
      expect(recibir("beto")).toBe(true);
      expect(click).toHaveBeenCalledTimes(1);
      expect(recibir("caro")).toBe(false);
      expect(click).toHaveBeenCalledTimes(1);
      expect(pulsar("o", dentro)).toBe(false);
    } finally { vi.runAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
});
