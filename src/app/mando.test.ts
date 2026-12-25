import { describe, expect, it } from "vitest";
import { apretados, botonDeTecla, vecino, teclaVale } from "./mando";

const boton = (i: number[]) => Array.from({ length: 16 }, (_, k) => ({ pressed: i.includes(k) }));
const caja = (left: number, top: number, width = 100, height = 50) => ({ left, top, width, height });

describe("mando de los menús", () => {
  it("cada tecla corresponde a un botón y las demás a ninguno", () => {
    expect([" ", "Enter", "Escape", "t", "C", "q", "E", "ArrowLeft"].map(botonDeTecla)).toEqual(["x", "x", "o", "t", "c", "l1", "r1", "izq"]);
    expect(botonDeTecla("a")).toBeNull();
    expect(botonDeTecla("Backspace")).toBeNull();
  });
  it("lee los botones del control y la palanca, con zona muerta", () => {
    expect([...apretados({ buttons: boton([0, 5]), axes: [0, 0] })]).toEqual(["x", "r1"]);
    expect([...apretados({ buttons: boton([]), axes: [.4, -.5] })]).toEqual([]);
    expect([...apretados({ buttons: boton([]), axes: [-.9, .7] })]).toEqual(["izq"]);
    expect([...apretados({ buttons: boton([]), axes: [.1, .8] })]).toEqual(["aba"]);
    expect([...apretados({ buttons: [], axes: [] })]).toEqual([]);
  });
  it("la flecha va al botón más cercano de ese lado", () => {
    const otros = [caja(0, 0), caja(200, 0), caja(400, 0), caja(0, 100), caja(0, 300)];
    expect(vecino(otros[0]!, otros, "der")).toBe(1);
    expect(vecino(otros[2]!, otros, "izq")).toBe(1);
    expect(vecino(otros[0]!, otros, "aba")).toBe(3);
    expect(vecino(otros[4]!, otros, "arr")).toBe(3);
  });
  it("prefiere el que está enfrente al que está cerca pero de lado, y no inventa si no hay", () => {
    const de = caja(0, 0);
    expect(vecino(de, [caja(120, 400), caja(320, 0)], "der")).toBe(1);
    expect(vecino(de, [caja(200, 0)], "izq")).toBe(-1);
    expect(vecino(de, [caja(60, 90), caja(140, 0)], "der")).toBe(1);
  });
});

describe("respuestas que no se deshacen", () => {
  it("Esc no las aprieta, pero sí un «Atrás» normal; las demás teclas siguen igual", () => {
    expect(teclaVale("Escape", true)).toBe(false);
    expect(teclaVale("Escape", false)).toBe(true);
    expect(teclaVale("t", true)).toBe(true);
    expect(teclaVale("Enter", true)).toBe(true);
  });
});
