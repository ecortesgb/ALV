import { describe, expect, it } from "vitest";
import { nombresLibres } from "./relleno";

describe("jugadores para completar", () => {
  it("no repite nombres ni usa los de la sala", () => {
    const l = nombresLibres(13, ["chuy"], () => .5);
    expect(new Set(l).size).toBe(13); expect(l).not.toContain("Chuy");
  });
  it("si se acaban los nombres, sigue con números", () => { expect(nombresLibres(16, []).every(x => x.length >= 2)).toBe(true); });
});
