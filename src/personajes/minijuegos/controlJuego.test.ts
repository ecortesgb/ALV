import { describe, expect, it } from "vitest";
import { ajustesDeFabrica, ponerFuncion } from "../../app/mandoAjustes";
import { delMenu, enElJuego } from "./controlJuego";

const { juego, menus } = ajustesDeFabrica(), TODOS = ["a", "b", "x", "y", "lb", "rb", "sel", "start"];
describe("control de Xbox en los minijuegos", () => {
  it("de fábrica cada botón es el suyo", () => { for (const b of [...TODOS, "lt", "rt", "arriba"]) expect(enElJuego(b, juego)).toBe(b); });
  it("respeta los cambios de cada quien, menos en Digno", () => {
    const r = ponerFuncion(juego, "x", "golpe");
    expect([enElJuego("a", r), enElJuego("b", r)]).toEqual(["b", "a"]);
    expect([enElJuego("a", r, true), enElJuego("b", r, true)]).toEqual(["a", "b"]);
  });
  it("en las opciones usa el reparto de los menús y las flechas", () => {
    expect(["a", "b", "x", "y", "arriba", "abajo", "lt"].map(b => delMenu(b, menus))).toEqual(["x", "o", "c", "t", "arr", "aba", null]);
    expect(delMenu("b", ponerFuncion(menus, "o", "x"))).toBe("x");
  });
});
