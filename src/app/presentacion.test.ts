import { beforeEach, describe, expect, it, vi } from "vitest";
import { duracionPresentacion, leerPresentados, llegadasNuevas, marcarPresentados, porPresentar, llegadasRecientes, decidirPresentacion } from "./presentacion";

const almacen = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() }; };

beforeEach(() => { vi.stubGlobal("localStorage", almacen()); vi.stubGlobal("sessionStorage", almacen()); });

describe("presentación", () => {
  it("la primera vez presenta a todos y luego solo a los nuevos", () => {
    expect(porPresentar(["a", "b", "c"], [])).toEqual(["a", "b", "c"]);
    expect(porPresentar(["a", "b", "c", "d"], ["a", "b", "c"])).toEqual(["d"]);
    expect(porPresentar(["a", "b"], ["a", "b"])).toEqual([]);
  });
  it("duración con 0, 3, 8, 9 y 16", () => {
    expect(duracionPresentacion(0)).toBe(0);
    expect(duracionPresentacion(3)).toBe(6500);
    expect(duracionPresentacion(8)).toBe(14000);
    expect(duracionPresentacion(9)).toBe(11200);
    expect(duracionPresentacion(16)).toBe(16800);
    expect(duracionPresentacion(40)).toBe(20000);
  });
  it("marca y lee por sala", () => { marcarPresentados("S1", ["a"]); expect(leerPresentados("S1")).toEqual(["a"]); expect(leerPresentados("S2")).toEqual([]); });
  it("marcar suma a los que ya estaban, sin repetir", () => { marcarPresentados("S1", ["a", "b"]); marcarPresentados("S1", ["b", "c"]); expect(leerPresentados("S1")).toEqual(["a", "b", "c"]); });
  it("sin almacenamiento no truena", () => { vi.stubGlobal("localStorage", undefined); expect(leerPresentados("S1")).toEqual([]); expect(() => marcarPresentados("S1", ["a"])).not.toThrow(); });
  it("llegadas: los que ya estaban no se arman; los que entran después sí; recargar no los vuelve a armar", () => {
    expect([...llegadasNuevas("L1", ["a", "b"])]).toEqual([]);
    expect([...llegadasNuevas("L1", ["a", "b", "c"])]).toEqual(["c"]);
    expect([...llegadasNuevas("L1", ["a", "b", "c"])]).toEqual([]);
  });
});

describe("llegadasRecientes (la marca de «acaba de llegar» caduca)", () => {
  it("dentro de 3 s da lo mismo; después, nadie (volver de un juego o pasar de página no arma)", () => {
    expect([...llegadasRecientes("R1", ["a"], 1000)]).toEqual([]);
    expect([...llegadasRecientes("R1", ["a", "b"], 2000)]).toEqual(["b"]);
    expect([...llegadasRecientes("R1", ["a", "b"], 4500)]).toEqual(["b"]);
    expect([...llegadasRecientes("R1", ["a", "b"], 5100)]).toEqual([]);
  });
  it("con la lista vacía (la TV aún carga) no gasta la primera vez", () => {
    expect([...llegadasRecientes("R2", [], 0)]).toEqual([]);
    expect([...llegadasRecientes("R2", ["a", "b"], 10)]).toEqual([]);
    expect([...llegadasRecientes("R2", ["a", "b", "c"], 20)]).toEqual(["c"]);
  });
});

describe("limpieza de salas viejas", () => {
  it("solo se recuerdan las últimas 20 salas", () => {
    for (let i = 1; i <= 25; i++) marcarPresentados("S" + i, ["a"]);
    expect(leerPresentados("S1")).toEqual([]);
    expect(leerPresentados("S5")).toEqual([]);
    expect(leerPresentados("S6")).toEqual(["a"]);
    expect(leerPresentados("S25")).toEqual(["a"]);
  });
  it("volver a una sala la pone al final (no se borra mientras se usa)", () => {
    for (let i = 1; i <= 20; i++) marcarPresentados("S" + i, ["a"]);
    marcarPresentados("S1", ["b"]);
    marcarPresentados("S21", ["a"]);
    expect(leerPresentados("S1")).toEqual(["a", "b"]);
    expect(leerPresentados("S2")).toEqual([]);
  });
});

describe("decidirPresentacion (la sala puede llegar después que la partida)", () => {
  it("sin sala todavía no decide; cuando llega, decide una sola vez", () => {
    const sin = decidirPresentacion(null, undefined, ["a", "b"]);
    expect(sin).toEqual({ sala: null, ids: [] });
    const con = decidirPresentacion(sin, "T1", ["a", "b"]);
    expect(con).toEqual({ sala: "T1", ids: ["a", "b"] });
    marcarPresentados("T1", ["a", "b"]);
    expect(decidirPresentacion(con, "T1", ["a", "b"])).toBe(con);
  });
  it("si ya se presentaron en esta sala, decide que a nadie", () => {
    marcarPresentados("T2", ["a"]);
    expect(decidirPresentacion(null, "T2", ["a", "b"]).ids).toEqual(["b"]);
  });
});
