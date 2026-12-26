import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ligaApp } from "./liga";

describe("ligas completas", () => {
  it("conserva /ALV/ con la base relativa de la página publicada", () => {
    for (const p of ["https://ecortesgb.github.io/ALV/", "https://ecortesgb.github.io/ALV/index.html", "https://ecortesgb.github.io/ALV/?v=3#/tele", "https://ecortesgb.github.io/ALV/?x=a/b#/s/K"])
      expect(ligaApp("control/ABC", "./", p)).toBe("https://ecortesgb.github.io/ALV/#/control/ABC");
  });
  it("sirve igual en local", () => expect(ligaApp("tv/KY", "/", "http://localhost:4183/?yo=Ana#/sala/KY")).toBe("http://localhost:4183/#/tv/KY"));
  it("nadie vuelve a pegar la base al dominio", () => {
    const ver = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? ver(join(d, e.name)) : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [join(d, e.name)] : []);
    expect(ver("src").filter(f => /location\.origin\}\$\{import\.meta\.env\.BASE_URL|location\.origin \+ import\.meta\.env\.BASE_URL/.test(readFileSync(f, "utf8")))).toEqual([]);
  });
});
