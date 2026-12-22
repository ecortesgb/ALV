import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearVidaVarios } from "./vidaVarios";
import { alVida, alVidaPropia, emitirVidaEscena, reiniciarVida } from "./vidaPerfil";
import { CON_VIDA, ESPACIADO, azarSembrado, type Accion, type Perfil } from "./perfiles";
import type { FiguraV2 } from "../content/personaje";

const con = (perfil: Perfil) => ({ extensiones: { alv: { personalidad: { perfil } } } }) as unknown as FiguraV2;
const accion: Accion = { cual: "saludo", respaldo: "saludo", prio: 0.5, vel: 1, int: 1 };

beforeEach(() => { vi.useFakeTimers(); reiniciarVida(); });
afterEach(() => { vi.useRealTimers(); });

describe("vida de varios jugadores en un aparato", () => {
  it("la mesa tiene vida, más espaciada que el lobby", () => {
    expect(CON_VIDA).toContain("mesa");
    expect(ESPACIADO.mesa).toBe(2.2);
  });

  it("cada quien empieza a su propio tiempo (desfase)", () => {
    const primera = new Map<string, number>();
    const parar = crearVidaVarios({
      jugadores: [{ id: "a", figura: con("comico") }, { id: "b", figura: con("comico") }], contexto: "lobby",
      azar: azarSembrado(7), separacionMs: 0,
      emitir: id => { if (!primera.has(id)) primera.set(id, Date.now()); },
    });
    vi.advanceTimersByTime(120_000);
    parar();
    expect(primera.get("a")).toBeDefined();
    expect(primera.get("b")).toBeDefined();
    expect(primera.get("a")).not.toBe(primera.get("b"));
  });

  it("nunca dos emisiones a menos de la separación", () => {
    const tiempos: number[] = [];
    const parar = crearVidaVarios({
      jugadores: ["a", "b", "c", "d", "e", "f", "g", "h"].map(id => ({ id, figura: con("comico") })), contexto: "hub",
      separacionMs: 900, emitir: () => { tiempos.push(Date.now()); },
    });
    vi.advanceTimersByTime(60_000);
    parar();
    expect(tiempos.length).toBeGreaterThan(3);
    for (let i = 1; i < tiempos.length; i++) expect(tiempos[i]! - tiempos[i - 1]!).toBeGreaterThanOrEqual(900);
  });

  it("sin personalidad no se mueve", () => {
    const emitir = vi.fn();
    const parar = crearVidaVarios({ jugadores: [{ id: "a", figura: null }, { id: "b", figura: undefined }], contexto: "lobby", emitir });
    vi.advanceTimersByTime(60_000);
    parar();
    expect(emitir).not.toHaveBeenCalled();
  });

  it("con la pantalla oculta no emite", () => {
    const emitir = vi.fn();
    const parar = crearVidaVarios({ jugadores: [{ id: "a", figura: con("comico") }], contexto: "hub", oculto: () => true, emitir });
    vi.advanceTimersByTime(60_000);
    parar();
    expect(emitir).not.toHaveBeenCalled();
  });

  it("al parar ya no emite", () => {
    const emitir = vi.fn();
    const parar = crearVidaVarios({ jugadores: [{ id: "a", figura: con("comico") }], contexto: "hub", emitir });
    parar();
    vi.advanceTimersByTime(60_000);
    expect(emitir).not.toHaveBeenCalled();
  });
});

describe("vida solo para las escenas de este aparato", () => {
  it("llega a las escenas y no a la red", () => {
    const escenas = vi.fn(), red = vi.fn();
    const q1 = alVida(escenas), q2 = alVidaPropia(red);
    const e = emitirVidaEscena("a", accion);
    q1(); q2();
    expect(e).not.toBeNull();
    expect(escenas).toHaveBeenCalledTimes(1);
    expect(red).not.toHaveBeenCalled();
  });
});

describe("vida que sale a la red", () => {
  it("sale la de cualquier miembro que decidió este aparato, con el mismo formato; nunca la de alguien de fuera", async () => {
    const { vidaQueSale } = await import("../servicios/gestosSala");
    const m = new Set(["ana", "beto"]);
    const e = { jugador: "beto", n: 5, a: "saludar", r: "saludar", vel: 1, int: 1, dur: 2 };
    expect(vidaQueSale(e, m)).toEqual({ j: "beto", n: 5, a: "saludar", r: "saludar", vel: 1, int: 1, dur: 2 });
    expect(vidaQueSale({ ...e, jugador: "carla" }, m)).toBeNull();
  });
});
