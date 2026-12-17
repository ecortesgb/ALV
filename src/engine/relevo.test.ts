// Relevo del anfitrión (Elías, 17 dic): si se cae su celular, otro que él nombró lleva la partida.
import { describe, expect, it } from "vitest";
import { armarArranque, reconstruir, type FilaAccion } from "./nucleo";
import { datosDeRepeticion } from "./estadisticas";
import { vistaPublica } from "./vistas";

const J = ["ana", "beto", "caro"].map(id => ({ id, nombre: id }));
let n = 0;
const fila = (jugador: string, tipo: FilaAccion["tipo"], datos: Record<string, unknown>): FilaAccion => ({ id: `f-${++n}`.padEnd(8, "0"), jugador, tipo, datos, creada: "" });
const arranque = () => fila("ana", "control", { que: "arranque", ...armarArranque(J as never, "que-prefieres", 5, 1, 77)! });
const nombra = (quien: string, a: string) => fila(quien, "control", { que: "relevo", jugador: a });
const pausa = (quien: string) => fila(quien, "control", { que: "pausar" });

describe("relevo del anfitrión", () => {
  it("el relevo nombrado por el anfitrión puede llevar la partida", () => {
    const e = reconstruir([arranque(), nombra("ana", "beto"), pausa("beto")], "ana")!;
    expect(e.pausada).toBe(true);
  });
  it("nadie más la lleva, ni puede nombrarse solo", () => {
    expect(reconstruir([arranque(), nombra("ana", "beto"), pausa("caro")], "ana")!.pausada).toBeFalsy();
    expect(reconstruir([arranque(), nombra("caro", "caro"), pausa("caro")], "ana")!.pausada).toBeFalsy();
  });
  it("un relevo no puede nombrar a otro", () => {
    expect(reconstruir([arranque(), nombra("ana", "beto"), nombra("beto", "caro"), pausa("caro")], "ana")!.pausada).toBeFalsy();
  });
  it("lo que hizo un relevo anterior sigue contando al repetir la partida", () => {
    const e = reconstruir([arranque(), nombra("ana", "beto"), pausa("beto"), nombra("ana", "caro")], "ana")!;
    expect(e.pausada).toBe(true);
  });
  it("toma el control y el anfitrión lo recupera al volver", () => {
    const filas = [arranque(), nombra("ana", "beto"), fila("beto", "control", { que: "pasar-control", jugador: "beto" })];
    expect(vistaPublica(reconstruir(filas, "ana")!).control).toBe("beto");
    filas.push(fila("ana", "control", { que: "pasar-control", jugador: "ana" }));
    expect(vistaPublica(reconstruir(filas, "ana")!).control).toBe("ana");
  });
  it("nombrar no cambia la partida (no se publica nada)", () => {
    const a = arranque();
    expect(reconstruir([a, nombra("ana", "beto")], "ana")).toEqual(reconstruir([a], "ana"));
  });
  it("las estadísticas repiten lo mismo que la partida con relevo", () => {
    const filas = [arranque(), nombra("ana", "beto"), ...J.map(j => fila(j.id, "contestar", { valor: "a" })), fila("beto", "control", { que: "revelar" })];
    expect(reconstruir(filas, "ana")!.fase).toBe("revelada");
    expect(Object.keys(datosDeRepeticion(filas, "ana")).sort()).toEqual(["ana", "beto", "caro"]);
  });
});
