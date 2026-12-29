import { describe, expect, it } from "vitest";
import { destinoValido, juegoValido, leerGuardado, VIGENCIA_JUEGO_MS } from "./marco";
const O = "https://x.test", U = `${O}/ALV/tools/personajes/minijuegos/control.html?sala=ABCD`, T = 1e12;
describe("el minijuego dentro de ALV", () => {
  it("solo abre páginas de minijuego de esta misma app", () => {
    expect(juegoValido(U, O)).toBe(U);
    expect(juegoValido(`${O}/ALV/tools/personajes/minijuegos/tv-alto-total.html`, O)).not.toBeNull(); expect(juegoValido(`${O}/ALV/tools/personajes/minijuegos/arena.html?solo=1`, O)).not.toBeNull();
    for (const x of ["https://mal.test/tools/personajes/minijuegos/control.html", `${O}/ALV/index.html`, `${O}/tools/personajes/minijuegos/mesa.html`, "javascript:1", null, 4]) expect(juegoValido(x, O)).toBeNull();
  });
  it("al recargar vuelve al juego, si es reciente", () => {
    const g = (t: number, url: string = U) => JSON.stringify({ url, t });
    expect(leerGuardado(g(T - 1000), O, T)).toBe(U);
    expect(leerGuardado(g(T - VIGENCIA_JUEGO_MS), O, T)).toBeNull();
    expect(leerGuardado(g(T, "https://mal.test/"), O, T)).toBeNull();
    expect(leerGuardado("{", O, T)).toBeNull(); expect(leerGuardado(null, O, T)).toBeNull();
  });
  it("al cerrar solo regresa a pantallas conocidas", () => {
    expect(destinoValido("#/sala/TKW5UP")).toBe("#/sala/TKW5UP"); expect(destinoValido("#/inicio")).toBe("#/inicio");
    for (const x of ["https://mal.test", "#/admin", "#/sala/../x", "javascript:1", undefined]) expect(destinoValido(x)).toBeNull();
  });
});
