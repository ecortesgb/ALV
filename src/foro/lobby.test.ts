import { describe, expect, it } from "vitest";
import { ALTO, ANCHO, lineal } from "./dibujos";
import { columnaEn, escalaFigura, paredLobby, queCambio, type EstadoLugar, type ForoLobby } from "./lobby";

const TONOS = ["#e8343a", "#2f7cf0", "#ffcf2e", "#2fbf4f", "#ff4fa8", "#ff8a1f", "#8b45d6", "#8a5634"].map(lineal);
const foro = (...l: [string, string, EstadoLugar][]): ForoLobby => ({ pie: .6, lugares: l.map(([id, color, estado]) => ({ id, color, estado })) });

describe("pared del lobby", () => {
  it("reparte la pantalla en columnas iguales y no se sale por las orillas", () => {
    expect(columnaEn(-1, 4)).toEqual({ i: 0, u: 0 });
    expect(columnaEn(0, 4).i).toBe(2);
    expect(columnaEn(-.75, 4)).toEqual({ i: 0, u: .5 });
    expect(columnaEn(1, 4)).toEqual({ i: 3, u: 1 });
    expect(columnaEn(-3, 8).i).toBe(0);
    expect(columnaEn(3, 8).i).toBe(7);
  });
  it("pinta con colores válidos de 1 a 8 lugares, en celular y en pantalla ancha", () => {
    for (const n of [1, 4, 8]) for (const mitad of [2.9, 9.3, 13]) for (const e of ["listo", "espera", "libre"] as const) for (const t of [0, 5.3]) {
      const d = paredLobby(TONOS.slice(0, n), Array.from({ length: n }, () => e), mitad);
      for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
        const [c, sale] = d(x, y, t);
        expect(c.every(k => k >= 0 && k <= 1), `${n} ${e} ${x},${y}`).toBe(true);
        expect(sale >= 0 && sale < .8).toBe(true);
      }
    }
  });
  it("el que ya está listo brilla más que el que falta y que el lugar libre", () => {
    const suma = (e: EstadoLugar) => { const d = paredLobby(TONOS.slice(0, 1), [e], 3); let s = 0; for (let y = 0; y < 16; y++) for (let x = 26; x < 36; x++) s += d(x, y, 0)[0][0]; return s; };
    expect(suma("listo")).toBeGreaterThan(suma("espera"));
    expect(suma("espera")).toBeGreaterThan(suma("libre"));
  });
  it("solo se voltea la columna que cambió; si llega otro lugar, todas", () => {
    const a = foro(["ana", "#e8343a", "espera"], ["", "#2f7cf0", "libre"]);
    expect(queCambio(a, foro(["ana", "#e8343a", "listo"], ["", "#2f7cf0", "libre"]))).toEqual([true, false]);
    expect(queCambio(a, foro(["ana", "#e8343a", "espera"], ["beto", "#2f7cf0", "espera"], ["", "#ffcf2e", "libre"]))).toEqual([true, true, true]);
  });
  it("la figura se achica con la columna y nunca pasa de su tope", () => {
    expect(escalaFigura(1.45, 8)).toBeLessThan(escalaFigura(2.9, 4));
    expect(escalaFigura(9, 4)).toBe(1.12);
    expect(escalaFigura(9, 1, true)).toBe(1.3);
  });
});
