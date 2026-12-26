import { expect, it } from "vitest";
import { faltantes } from "./faltantes";
const base = { vistos: new Set(["a", "b"]), celulares: ["a"], jugadores: ["a", "b", "c"], miembros: ["a", "b", "c"], sin: new Set<string>() };
it("falta quien traía celular y dejó de contestar", () => { expect(faltantes(base)).toEqual(["b"]); });
it("no cuenta a quien nunca trajo celular, a quien salió de la sala ni a quien ya no se espera", () => {
  expect(faltantes({ ...base, celulares: ["a", "b"] })).toEqual([]);
  expect(faltantes({ ...base, miembros: ["a", "c"] })).toEqual([]);
  expect(faltantes({ ...base, sin: new Set(["b"]) })).toEqual([]);
});
