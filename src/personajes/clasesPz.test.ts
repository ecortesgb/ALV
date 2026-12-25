import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const estilos = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? estilos(join(dir, e.name)) : e.name.endsWith(".css") ? [join(dir, e.name)] : []);

// 25 dic 2026: la hoja de «Dibújalo» también se llamaba «pz» y dejaba en cero la lista de personajes del editor.
it("solo el editor de personajes usa las clases «pz»", () => {
  const ajenos = estilos("src").filter(f => !/constructor\.css$/.test(f) && /\.pz(?![a-z0-9])/i.test(readFileSync(f, "utf8")));
  expect(ajenos).toEqual([]);
});
