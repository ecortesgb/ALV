import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GRITOS, vozDeGrito } from "./gritos";

describe("gritos", () => {
  it("cada uno tiene su audio, y no sobra ninguno", () => {
    const hay = readdirSync(new URL("../../public/audio/gritos/", import.meta.url)).sort();
    const pide = ["m", "h"].flatMap(v => Object.entries(GRITOS).flatMap(([g, n]) => Array.from({ length: n }, (_, i) => `${v}-${g}-${i + 1}.mp3`)));
    expect(pide.sort()).toEqual(hay);
  });
  it("voz por personaje: mujer, hombre, gigante grave y caricatura aguda", () => {
    expect(vozDeGrito("mujer-maravilla")).toEqual({ voz: "m", tono: 1 });
    expect(vozDeGrito("batman")).toEqual({ voz: "h", tono: 1 });
    expect(vozDeGrito("hulk", 4.1).tono).toBeLessThan(1);
    expect(vozDeGrito("minnie-mouse")).toEqual({ voz: "m", tono: 1.35 });
  });
});
