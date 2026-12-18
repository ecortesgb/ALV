import { describe, expect, it } from "vitest";
import { manoRisa } from "./manoRisa";

const v = (extra: Record<string, unknown> = {}) => ({
  juegoId: "pinzas", fase: "contestando", ronda: 2, turnoDe: "b", jugadores: [{ id: "a" }, { id: "b" }, { id: "c" }], seleccion: {}, ...extra,
}) as never;
const todos = () => true;

describe("manoRisa: a quién se le pasa el teléfono en los juegos de risa", () => {
  it("con carta tapada, a quien tiene el turno", () => {
    expect(manoRisa(v(), { enAparato: todos, anfitrion: "a", turnoListo: false })).toBe("b");
  });
  it("cuando termina su turno, o si el turno es del anfitrión, regresa a él", () => {
    expect(manoRisa(v(), { enAparato: todos, anfitrion: "a", turnoListo: true })).toBeUndefined();
    expect(manoRisa(v({ turnoDe: "a" }), { enAparato: todos, anfitrion: "a", turnoListo: false })).toBeUndefined();
  });
  it("no se le pasa a quien juega en su propio celular ni con la ronda ya cerrada", () => {
    expect(manoRisa(v(), { enAparato: id => id !== "b", anfitrion: "a", turnoListo: false })).toBeUndefined();
    expect(manoRisa(v({ fase: "revelada" }), { enAparato: todos, anfitrion: "a", turnoListo: false })).toBeUndefined();
  });
  it("con la carta a la vista de todos no hace falta pasarlo", () => {
    expect(manoRisa(v({ juegoId: "rima-o-paga" }), { enAparato: todos, anfitrion: "a", turnoListo: false })).toBeUndefined();
  });
  it("Para el reloj: pasa por cada quien que aún no para su cronómetro", () => {
    const reloj = (r: Record<string, number>) => v({ juegoId: "para-el-reloj", turnoDe: undefined, seleccion: { reloj: r } });
    const o = { enAparato: todos, anfitrion: "a", turnoListo: false };
    expect(manoRisa(reloj({}), o)).toBe("a");
    expect(manoRisa(reloj({ a: 900 }), o)).toBe("b");
    expect(manoRisa(reloj({ a: 900, b: 900, c: 900 }), o)).toBeUndefined();
  });
  it("castigo de contacto pendiente: el teléfono es de la persona castigada, antes que el turno", () => {
    const c = (estado: string) => v({ seleccion: { deltas: {}, castigo: { jugador: "c", texto: "x", contacto: true, estado, n: 1 } } });
    const o = { enAparato: todos, anfitrion: "a", turnoListo: true };
    expect(manoRisa(c("pregunta"), o)).toBe("c");
    expect(manoRisa(c("puesto"), o)).toBeUndefined();
    expect(manoRisa(c("pregunta"), { ...o, enAparato: id => id !== "c" })).toBeUndefined();
  });
});
