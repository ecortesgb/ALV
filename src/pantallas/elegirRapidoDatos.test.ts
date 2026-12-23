import { describe, expect, it } from "vitest";
import { dondeGuardar, type EspacioRapido } from "./elegirRapidoDatos";

const vacio: EspacioRapido = { vacio: true, personaje: null, armado: false };
const tal = (p: string): EspacioRapido => ({ vacio: false, personaje: p, armado: false });
const armado: EspacioRapido = { vacio: false, personaje: null, armado: true };

describe("dondeGuardar (elegir personaje rápido)", () => {
  it("si ya lo tiene en un espacio, solo activa ese", () => {
    expect(dondeGuardar([tal("hulk"), tal("thor"), vacio], 0, "thor")).toEqual({ accion: "activar", espacio: 1 });
  });
  it("si ya es el que está en juego, no hace nada", () => {
    expect(dondeGuardar([tal("hulk"), vacio, vacio], 0, "hulk")).toEqual({ accion: "nada", espacio: 0 });
  });
  it("cuenta nueva: el primer espacio", () => {
    expect(dondeGuardar([vacio, vacio, vacio], null, "hulk")).toEqual({ accion: "guardar", espacio: 0 });
  });
  it("cambia el personaje en juego si era uno elegido tal cual", () => {
    expect(dondeGuardar([tal("hulk"), vacio, vacio], 0, "thor")).toEqual({ accion: "guardar", espacio: 0 });
  });
  it("no pisa la figura armada a mano en juego: usa un espacio vacío", () => {
    expect(dondeGuardar([armado, vacio, vacio], 0, "thor")).toEqual({ accion: "guardar", espacio: 1 });
  });
  it("sin vacíos, pisa uno elegido tal cual antes que uno armado", () => {
    expect(dondeGuardar([armado, armado, tal("hulk")], 0, "thor")).toEqual({ accion: "guardar", espacio: 2 });
  });
  it("los tres armados: deja el que está en juego y usa otro", () => {
    expect(dondeGuardar([armado, armado, armado], 0, "thor")).toEqual({ accion: "guardar", espacio: 2 });
    expect(dondeGuardar([armado, armado, armado], 2, "thor")).toEqual({ accion: "guardar", espacio: 1 });
  });
});
