import { describe, expect, it } from "vitest";
import { escalaAjuste, estadoDe, momentosMesa, ordenFila, reaccionesRonda, entradaDon, planoDe } from "./mesaEstado";
import { sugeridosDe } from "../engine/vistas";
import type { Publico } from "../juegos/general/texto";

let juego = 0;
const base = (extra: Partial<Publico> = {}) => ({
  jugadores: ["a", "b", "c", "d"].map(id => ({ id, nombre: id.toUpperCase() })), fase: "contestando", esperados: [], contestaron: [],
  puntos: {}, ronda: 1, juegoId: "j", cartasEnMano: {}, ...extra,
}) as unknown as Publico;

describe("estado de cada jugador en la ronda", () => {
  it("eliminado sale fuera aunque tenga el turno", () => {
    const v = base({ turnoDe: "a", impostor: { eliminados: ["a"] } } as Partial<Publico>);
    expect(estadoDe(v, "a", {})).toBe("fuera");
  });
  it("contestando: quien falta piensa, quien contestó está listo; el del turno brilla", () => {
    const v = base({ esperados: ["a", "b", "c"], contestaron: ["b"] });
    expect(estadoDe(v, "a", {})).toBe("pensando");
    expect(estadoDe(v, "b", {})).toBe("listo");
    expect(estadoDe(base({ turnoDe: "c" }), "c", {})).toBe("turno");
    expect(estadoDe(base({ esperados: ["a"] }), "a", {})).toBe("");
  });
  it("la reacción gana sobre el turno", () => {
    expect(estadoDe(base({ turnoDe: "a" }), "a", { a: { tipo: "festeja", delta: 2 } })).toBe("festeja");
  });
});

describe("reacciones al revelar", () => {
  it("festeja quien sumó y se lamenta quien debía contestar y no sumó", () => {
    const id = `r${++juego}`;
    reaccionesRonda(base({ juegoId: id, esperados: ["a", "b"], puntos: { a: 0, b: 0 } }));
    const r = reaccionesRonda(base({ juegoId: id, fase: "revelada", esperados: [], puntos: { a: 2, b: 0 } } as Partial<Publico>));
    expect(r).toEqual({ a: { tipo: "festeja", delta: 2 }, b: { tipo: "lamenta", delta: 0 } });
  });
  it("verdad o reto: solo quien responde se lamenta, nunca quien pregunta", () => {
    const id = `r${++juego}`;
    const vr = { herramienta: "dados", pregunta: "a", responde: "c", etapa: "elegir" as const, verdadUsada: [] as string[] };
    reaccionesRonda(base({ juegoId: id, verdadReto: vr, esperados: ["a", "c"] }));
    const r = reaccionesRonda(base({ juegoId: id, verdadReto: vr, fase: "revelada" } as Partial<Publico>));
    expect(r).toEqual({ c: { tipo: "lamenta", delta: 0 } });
  });
});

describe("momentos de la mesa", () => {
  it("contestar saluda, en orden y con número por ronda", () => {
    const v = base({ ronda: 3, contestaron: ["a", "c"], esperados: ["a", "b", "c"] });
    expect(momentosMesa(v, {})).toEqual([{ id: "a", cual: "saludar", n: 3000 }, { id: "c", cual: "saludar", n: 3001 }]);
    expect(momentosMesa(v, {})).toEqual(momentosMesa(v, {}));
  });
  it("al revelar: festejo es victoria y lamento es derrota", () => {
    const v = base({ ronda: 3, fase: "revelada" } as Partial<Publico>);
    expect(momentosMesa(v, { a: { tipo: "festeja", delta: 1 }, b: { tipo: "lamenta", delta: 0 } }))
      .toEqual([{ id: "a", cual: "victoria", n: 3999 }, { id: "b", cual: "derrota", n: 3999 }]);
  });
});

describe("orden de la fila", () => {
  it("sin grupos: los jugadores en su orden", () => {
    expect(ordenFila(base({ jugadores: ["a", "b", "c"].map(id => ({ id, nombre: id })) } as Partial<Publico>))).toEqual({ ids: ["a", "b", "c"], grupos: [] });
  });
  it("con grupos: ordenados por id, sus jugadores seguidos y el rango de columnas", () => {
    const v = base({ grupos: [{ id: "g2", nombre: "Dos", jugadores: ["d"], puntos: 5 }, { id: "g1", nombre: "Uno", jugadores: ["a", "b", "c"], puntos: 3 }] } as Partial<Publico>);
    expect(ordenFila(v)).toEqual({
      ids: ["a", "b", "c", "d"],
      grupos: [{ titulo: "Uno", puntos: 3, desde: 0, hasta: 2 }, { titulo: "Dos", puntos: 5, desde: 3, hasta: 3 }],
    });
  });
});

describe("escalaAjuste", () => {
  it("no encoge lo que cabe", () => { expect(escalaAjuste(335, 300)).toBe(1); expect(escalaAjuste(335, 335)).toBe(1); });
  it("encoge justo lo que sobra", () => { expect(escalaAjuste(300, 400)).toBeCloseTo(0.75); });
  it("nunca baja de 0.6 (que se siga leyendo)", () => { expect(escalaAjuste(100, 1000)).toBe(0.6); });
  it("sin medidas no toca nada", () => { expect(escalaAjuste(0, 0)).toBe(1); expect(escalaAjuste(300, 0)).toBe(1); });
});

describe("pantalla de turno", () => {
  const vr = (etapa: string, fase = "contestando") => base({ fase, motor: "turnos-cartas", verdadReto: { herramienta: "orden", pregunta: "a", responde: "b", etapa, verdadUsada: [] } } as unknown as Partial<Publico>);
  it("los dos al elegir, uno con su reto y al centro con el resultado", () => {
    expect(["elegir", "fuente", "calificar"].map(e => planoDe(vr(e), "pregunta"))).toEqual(["duelo", "duelo", "reto"]);
    expect(planoDe(vr("calificar", "revelada"), "pregunta")).toBe("centro");
    expect(planoDe(vr("elegir"), "gira")).toBe("gira");
    expect(planoDe(base({ juegoId: "mimica", motor: "conteo", mazo: "palabra", carta: { id: "x", texto: "x" } } as unknown as Partial<Publico>), "pregunta")).toBe("centro");
    expect(planoDe(base({ juegoId: "impostor", motor: "rol-secreto" } as Partial<Publico>), "pregunta")).toBe("pregunta");
    // Juegan todos: la fila completa, y al frente quien ganó solo.
    expect(planoDe(base({ juegoId: "trivia", motor: "trivia" } as Partial<Publico>), "pregunta")).toBe("todos");
  });
  it("Don ALVur nunca entra sobre el reto", () => {
    for (const m of ["mesa-ronda", "mesa-ultimos", "mesa-relleno"]) expect(entradaDon(m, "reto", true)).toBe("franja");
    expect(entradaDon("mesa-ultimos", "centro", true)).toBe("cabeza");
    expect(entradaDon("mesa-relleno", "centro", true)).toBe("abajo");
    expect(entradaDon("mesa-punto", "centro", false)).toBe("lado");
    expect(entradaDon("mesa-ultimos", null, true)).toBe("lado");
  });
  it("sugiere los de la carta solo a quien la hace, y los de defensa a cualquiera", () => {
    const v = vr("calificar") as Parameters<typeof sugeridosDe>[0], usables = ["mesero", "turno", "rebaja", "rebote"];
    expect(sugeridosDe(v, "b", usables)).toEqual(["rebote", "rebaja", "turno"]);
    expect(sugeridosDe(v, "a", usables)).toEqual(["rebote"]);
    expect(sugeridosDe(vr("elegir") as typeof v, "b", usables)).toEqual(["rebote"]);
  });
});
