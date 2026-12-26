import { describe, expect, it } from "vitest";
import { cuadrar, nombresLibres } from "./relleno";

describe("jugadores para completar", () => {
  it("no repite nombres ni usa los de la sala", () => {
    const l = nombresLibres(13, ["chuy"], () => .5);
    expect(new Set(l).size).toBe(13); expect(l).not.toContain("Chuy");
  });
  it("si se acaban los nombres, sigue con números", () => { expect(nombresLibres(16, []).every(x => x.length >= 2)).toBe(true); });
});

describe("rivales de «Juego rápido» en la pantalla", () => {
  const cpus = ["cpu-aaaaaaaaaa", "cpu-bbbbbbbbbb", "cpu-cccccccccc"], beto = "inv-dddddddddd";
  it("no se acumulan de una partida a otra", () => {
    expect(cuadrar({ como: "cpu", n: 3 }, 1, [])).toEqual({ quitar: [], faltan: 3 });
    expect(cuadrar({ como: "cpu", n: 3 }, 1, cpus)).toEqual({ quitar: [], faltan: 0 });
    expect(cuadrar({ como: "cpu", n: 1 }, 1, cpus)).toEqual({ quitar: cpus.slice(1), faltan: 0 });
  });
  it("a las personas no se les quita, y si uno lleva a los demás sale el CPU", () => {
    expect(cuadrar({ como: "cpu", n: 1 }, 2, [beto, ...cpus])).toEqual({ quitar: cpus, faltan: 0 });
    expect(cuadrar({ como: "yo", n: 3 }, 1, [beto, ...cpus])).toEqual({ quitar: cpus, faltan: 2 });
  });
});
