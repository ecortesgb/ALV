import { describe, expect, it } from "vitest";
import { escribeReglas, leerReglas, REGLAS } from "../../content/arenaReglas";
import { fasesZona } from "./arena";

describe("arena: duración", () => {
  const minutos = (duracion: string) => fasesZona(leerReglas(escribeReglas({ ...REGLAS, duracion } as typeof REGLAS))).reduce((s, f) => s + f.espera + f.cierra, 0) / 60;
  it("corta unos 5 min, normal 9 y larga 14; los textos viejos quedan en normal", () => {
    expect([minutos("corta"), minutos("normal"), minutos("larga")].map(Math.round)).toEqual([5, 9, 14]);
    expect(leerReglas("noche.todo.cartuchos.normal.manual.60.si").duracion).toBe("normal");
  });
});
