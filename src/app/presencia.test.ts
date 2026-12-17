import { describe, expect, it } from "vitest";
import { anfitrionCaido, desconectados } from "./presencia";

describe("desconectados", () => {
  const vistos = new Set(["a", "b", "c"]);
  it("quien se oyó y ahora calla está caído", () => {
    expect(desconectados({ candidatos: ["a", "b"], vistos, oyendo: ["a"], excluir: [] })).toEqual(["b"]);
  });
  it("quien nunca se oyó no cuenta", () => {
    expect(desconectados({ candidatos: ["z"], vistos, oyendo: [], excluir: [] })).toEqual([]);
  });
  it("quien se oye ahora no está caído", () => {
    expect(desconectados({ candidatos: ["a", "b"], vistos, oyendo: ["a", "b"], excluir: [] })).toEqual([]);
  });
  it("el anfitrión y los que juegan en su aparato quedan fuera", () => {
    expect(desconectados({ candidatos: ["a", "b", "c"], vistos, oyendo: [], excluir: ["a", "c"] })).toEqual(["b"]);
  });
  it("solo mira a los candidatos", () => {
    expect(desconectados({ candidatos: [], vistos, oyendo: [], excluir: [] })).toEqual([]);
  });
});

describe("anfitrionCaido", () => {
  const vistos = new Set(["ana"]);
  it("avisa solo si ya se oyó al anfitrión y ahora calla", () => {
    expect(anfitrionCaido("ana", vistos, [])).toBe(true);
    expect(anfitrionCaido("ana", vistos, ["ana", "beto"])).toBe(false);
  });
  it("no avisa si nunca se ha oído (aún conecta, o su app es vieja)", () => {
    expect(anfitrionCaido("ana", new Set(["beto"]), [])).toBe(false);
    expect(anfitrionCaido(undefined, vistos, [])).toBe(false);
  });
});
