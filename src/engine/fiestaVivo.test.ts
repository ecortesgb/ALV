import { describe, expect, it } from "vitest";
import { COPA_NAVIDENA, RETOS_FIESTA } from "../content/fiestaVivo";
import * as F from "./fiestaVivo";
const crear = (n: number, retos = ["pong"], forma?: F.FormaReto) => { const f = F.crearFiesta(Array.from({ length: n }, (_, i) => `J${i + 1}`), retos, RETOS_FIESTA); return forma ? F.cambiarForma(f, forma) : f; };
const jugar = (f: F.Fiesta, seg = 60) => F.terminarRonda(F.avanzarReloj(F.iniciarFiesta(f, 0), 3000), 3000 + seg * 1000);

describe("Retos en persona", () => {
  it("20 retos únicos y ocho en la copa, cada uno con su forma de jugarse", () => {
    expect(new Set(RETOS_FIESTA.map(r => r.id)).size).toBe(20); expect(COPA_NAVIDENA).toHaveLength(8);
    expect(RETOS_FIESTA.every(r => !r.trago && r.seguridad && r.pasos.length === 2 && r.formas.length > 0)).toBe(true);
  });
  it("valida jugadores y retos", () => {
    for (const [n, r] of [[["Ana", "ana"], "pong"], [["Ana"], "pong"], [Array.from({ length: 15 }, (_, i) => String(i)), "pong"], [["Ana", "Luis"], "fake"]] as [string[], string][])
      expect(() => F.crearFiesta(n, [r], RETOS_FIESTA)).toThrow();
  });
  it("cuenta regresiva, pausa y tiempo exacto aun si la pestaña estuvo oculta", () => {
    let f = F.iniciarFiesta(crear(2), 1000); expect(F.segundosFiesta(f, 1000)).toBe(3);
    f = F.pausarFiesta(F.avanzarReloj(f, 4000), 14000); expect(F.segundosFiesta(f, 99999)).toBe(50);
    expect(F.avanzarReloj(F.pausarFiesta(f, 99000), 149000).fase).toBe("resultado");
  });
  it.each([2, 3, 4, 5, 8, 13, 14])("duelos con %i: n-1 duelos, siempre dos distintos, un campeón y nadie pierde dos veces", n => {
    let f = crear(n, ["piramide"], "duelo"), duelos = 0;
    while (f.fase !== "final") {
      const [a, b] = F.enTurno(f); expect(a![0]).not.toBe(b![0]);
      expect(F.avanceTanda(f)).toEqual({ va: ++duelos, de: n - 1 });
      f = F.ganaLado(jugar(f), duelos % 2);
    }
    expect(duelos).toBe(n - 1);
    expect(new Set(f.tanda.fuera.map(x => x.id)).size).toBe(n - 1);
    const [uno, dos] = f.resultados[0]!; expect(uno).toHaveLength(1); expect(dos).toHaveLength(1);
    expect(f.tanda.fuera.some(x => x.id === uno![0])).toBe(false);
    expect(f.puntos[uno![0]!]).toBe(3);
  });
  it("un empate repite el mismo duelo", () => {
    const f = crear(5, ["piramide"], "duelo"), r = F.repetirTurno(jugar(f));
    expect(r.fase).toBe("preparar"); expect(F.enTurno(r)).toEqual(F.enTurno(f));
  });
  it("por turnos pasa cada quien una vez; gana la mejor marca y los empatados comparten lugar", () => {
    let f = crear(4, ["pong"], "turnos"); const orden: string[] = [];
    for (const m of [2, 5, 5, null]) { orden.push(F.enTurno(f)[0]![0]!); f = F.anotarMarca(jugar(f), m, "mas"); }
    expect(orden).toEqual(["1", "2", "3", "4"]); expect(f.fase).toBe("final");
    expect(f.resultados[0]).toEqual([["2", "3"], ["1"]]); expect(f.puntos).toEqual({ "1": 2, "2": 3, "3": 3, "4": 0 });
    expect(F.lugaresPorMarca({ a: 20.5, b: 12, c: null }, "tiempo")).toEqual([["b"], ["a"]]);
  });
  it("guarda cuánto tardó quien terminó antes del tiempo", () => { expect(jugar(crear(2), 12.34).tanda.usado).toBe(12.3); expect(F.avanzarReloj(F.avanzarReloj(F.iniciarFiesta(crear(2), 0), 3000), 63000).tanda.usado).toBeNull(); });
  it("por equipos reparte a todos y suma a todo el equipo", () => {
    const f = crear(13, ["equipo"]); expect(F.enTurno(f).map(l => l.length)).toEqual([7, 6]);
    const g = F.ganaLado(jugar(f), 1); expect(Object.values(g.puntos).filter(p => p === 3)).toHaveLength(6);
  });
  it("todos a la vez: primero, segundo y tercero, sin repetir", () => {
    const f = jugar(crear(3, ["pong"], "todos")); expect(F.podioTodos(f, ["1", "1"])).toBe(f);
    expect(F.podioTodos(f, ["2", "1", "3"]).puntos).toEqual({ "1": 2, "2": 3, "3": 1 });
  });
  it("la forma y el orden solo cambian antes de empezar el reto", () => {
    const f = F.ganaLado(jugar(crear(4, ["piramide"], "duelo")), 0);
    expect(F.cambiarForma(f, "todos")).toBe(f); expect(F.sortearTanda(f)).toBe(f);
    expect(F.sortearTanda(crear(3), () => 0).tanda.lados.flat()).toEqual(["2", "3", "1"]);
  });
  it("la copa enseña los lugares de cada reto y sigue; terminar antes no se traba", () => {
    let f = F.terminarReto(crear(3, ["pong", "gato"]), "mas"); expect(f.fase).toBe("podio");
    f = F.siguienteReto(f, "duelo"); expect([f.ronda, f.fase]).toEqual([1, "preparar"]);
    expect(F.terminarReto(f, "mas").fase).toBe("final");
  });
  it("el anfitrión corrige puntos y sobreviven al siguiente resultado", () => {
    let f = F.ajustarPuntos(crear(2, ["pong"], "todos"), "1", 5); expect(F.ajustarPuntos(f, "9", 1)).toBe(f);
    f = F.podioTodos(jugar(f), ["2"]); expect(f.puntos).toEqual({ "1": 5, "2": 3 });
  });
});
