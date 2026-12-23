import { describe, expect, it } from "vitest";
import { leerNivelDe, publicarNiveles } from "./nivelesPantalla";

describe("niveles de la sala para los medallones de toda la partida", () => {
  it("sin sala publicada, cada quien sale sin nivel y con el aro blanco", () => {
    expect(leerNivelDe()("ana")).toEqual({ nivel: null, aro: null });
  });
  it("lo que publica la sala lo leen todos los medallones; al irse, se limpia solo si sigue siendo el suyo", () => {
    const fn = (id: string) => ({ nivel: id === "ana" ? 12 : null, aro: null });
    const quitar = publicarNiveles(fn);
    expect(leerNivelDe()("ana")).toEqual({ nivel: 12, aro: null });
    const otro = (id: string) => ({ nivel: id.length, aro: null });
    const quitarOtro = publicarNiveles(otro);
    quitar(); // la sala vieja se va después de que llegó la nueva: no borra la nueva
    expect(leerNivelDe()("beto")).toEqual({ nivel: 4, aro: null });
    quitarOtro();
    expect(leerNivelDe()("beto")).toEqual({ nivel: null, aro: null });
  });
});
