import { describe, expect, it } from "vitest";
import { moverEnMenu, OPCIONES_ALV } from "./MenuAlv";

describe("menú del botón ALV", () => {
  it("trae las secciones, el modo y el perfil", () => {
    expect(OPCIONES_ALV.map(o => o.id)).toEqual(["mando", "juegos", "sala", "tu", "modo", "perfil"]);
  });
  it("las flechas recorren dos filas de tres y se detienen en la orilla", () => {
    expect(moverEnMenu(0, "der")).toBe(1); expect(moverEnMenu(2, "der")).toBe(2);
    expect(moverEnMenu(1, "aba")).toBe(4); expect(moverEnMenu(4, "aba")).toBe(4);
    expect(moverEnMenu(3, "izq")).toBe(3); expect(moverEnMenu(5, "arr")).toBe(2);
    expect(moverEnMenu(4, "x")).toBe(4);
  });
});
