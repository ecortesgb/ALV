import { describe, expect, it } from "vitest";
import { puertaCerrada } from "./puerta";

const base = { pantalla: true, exige: true, pase: false, ruta: "inicio" as const };
describe("Puerta de la pantalla grande", () => {
  it("sin celular conectado no se llega a ningún menú", () => {
    for (const ruta of ["inicio", "modos", "tienda", "ajustes", "configurar", "party", "solo", "perfil", "admin"] as const) expect(puertaCerrada({ ...base, ruta })).toBe(true);
  });
  it("con un celular de mando se abre", () => expect(puertaCerrada({ ...base, pase: true })).toBe(false));
  it("para jugar en la computadora no hace falta celular", () => {
    for (const forma of ["solo", "rapido"]) expect(puertaCerrada({ ...base, forma })).toBe(false);
    expect(puertaCerrada({ ...base, forma: "mando" })).toBe(true);
  });
  it("a los celulares nunca se les pide", () => expect(puertaCerrada({ ...base, pantalla: false })).toBe(false));
  it("no estorba a quien abre la liga de una sala ni a la pantalla que proyecta", () => {
    for (const ruta of ["sala", "tv", "control"] as const) expect(puertaCerrada({ ...base, ruta })).toBe(false);
  });
});
