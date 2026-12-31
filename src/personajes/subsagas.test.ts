import { describe, expect, it } from "vitest";
import { SUBSAGAS, subsagaDe, subsagasCon } from "./subsagas";

const VISIBLES: Record<string, string> = {
  marvel: "abominacion ant-man ant-man-pelicula antorcha-humana arcangel avispa bestia black-panther black-widow blade bruce-banner hulk hulk-rojo magneto spider-man venom-grande deadpool stan-lee wolverine-mascara thor-minifig",
  dc: "batgirl batman batman-excalibur bruce-pattinson chico-bestia cyborg flash harley-quinn joker-leto mujer-maravilla raven robin starfire superman-ojos-rojos",
  "star-wars": "anakin-skywalker c-3po darth-maul darth-vader emperador-palpatine han-solo jango-fett luke-skywalker mace-windu mandaloriano yoda",
  "harry-potter": "bellatrix-lestrange harry-potter harry-potter-quidditch hermione-granger ron-weasley voldemort",
};

describe("subsagas", () => {
  it("ningún personaje está en dos subsagas", () => {
    const ids = Object.values(SUBSAGAS).flatMap(l => l.flatMap(s => [...s.ids]));
    expect(ids.length).toBe(new Set(ids).size);
  });
  it("cada visible de una saga partida cae en una sola", () => {
    for (const [saga, l] of Object.entries(VISIBLES)) for (const id of l.split(" "))
      expect(SUBSAGAS[saga]!.filter(s => s.id === subsagaDe(id, saga)!.id)).toHaveLength(1);
  });
  it("las sagas chicas no se parten y no salen subsagas vacías", () => {
    expect(subsagaDe("bart-simpson", "simpsons")).toBeNull();
    expect(subsagasCon("harry-potter", VISIBLES["harry-potter"]!.split(" ")).map(s => s.id)).toEqual(["gryffindor", "slytherin"]);
  });
});
