import { beforeEach, describe, expect, it, vi } from "vitest";
import { CONTENIDO } from "../content";
import { MIN_CARTAS } from "./cartasQuitadas";
import { calificar, esCalificable, esMala, leerCalificadas, malasDeTotales, malasLocales, marcarSubidas, pendientesDeSubir, quitarMalas } from "./cartasCalificadas";

const ids = CONTENIDO.cartas.slice(0, 12).map(c => c.id);

describe("cartas calificadas", () => {
  beforeEach(() => {
    // El entorno de pruebas no trae localStorage: uno simple en memoria.
    const datos = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), clear: () => datos.clear() });
  });
  it("solo se califican cartas del contenido", () => {
    expect(esCalificable(ids[0])).toBe(true);
    expect(esCalificable("dado-3")).toBe(false);
    expect(esCalificable(undefined)).toBe(false);
  });
  it("califica, recuerda y cambia de opinión", () => {
    calificar(ids[0]!, "menos");
    expect(leerCalificadas().get(ids[0]!)).toBe("menos");
    calificar(ids[0]!, "mas");
    expect(leerCalificadas().get(ids[0]!)).toBe("mas");
  });
  it("tocar el mismo voto otra vez lo quita", () => {
    calificar(ids[1]!, "menos");
    calificar(ids[1]!, "menos");
    expect(leerCalificadas().has(ids[1]!)).toBe(false);
  });
  it("ignora lo guardado que no es una carta o un voto", () => {
    localStorage.setItem("alv-cartas-calificadas", JSON.stringify({ [ids[2]!]: "menos", zzz: "menos", [ids[3]!]: "raro" }));
    expect([...leerCalificadas().keys()]).toEqual([ids[2]]);
  });
  it("quitarMalas quita las 👎 pero deja el mínimo por mazo", () => {
    const cartas = Array.from({ length: MIN_CARTAS + 3 }, (_, i) => ({ id: `m-${i}`, mazo: "m" }));
    const malas = new Set(cartas.map(c => c.id));
    const q = quitarMalas(cartas, new Set(), malas);
    expect(q.size).toBe(3);
    expect(cartas.length - q.size).toBe(MIN_CARTAS);
  });
  it("quitarMalas respeta lo ya quitado y no toca las 👍", () => {
    const cartas = Array.from({ length: 10 }, (_, i) => ({ id: `m-${i}`, mazo: "m" }));
    const q = quitarMalas(cartas, new Set(["m-0"]), malasLocales(new Map([["m-1", "menos"], ["m-2", "mas"]])));
    expect([...q].sort()).toEqual(["m-0", "m-1"]);
  });
  it("esMala: más 👎 que 👍; el empate no es mala", () => {
    expect(esMala({ mas: 1, menos: 2 })).toBe(true);
    expect(esMala({ mas: 2, menos: 2 })).toBe(false);
    expect(esMala({ mas: 3, menos: 0 })).toBe(false);
  });
  it("malasDeTotales usa los totales de la nube", () => {
    const t = new Map([["a", { mas: 0, menos: 3 }], ["b", { mas: 4, menos: 1 }], ["c", { mas: 1, menos: 1 }]]);
    expect([...malasDeTotales(t)]).toEqual(["a"]);
  });
  it("quitarMalas con totales de la nube respeta el mínimo", () => {
    const cartas = Array.from({ length: MIN_CARTAS + 2 }, (_, i) => ({ id: `m-${i}`, mazo: "m" }));
    const malas = malasDeTotales(new Map(cartas.map(c => [c.id, { mas: 0, menos: 2 }])));
    expect(quitarMalas(cartas, new Set(), malas).size).toBe(2);
  });
  it("pendientesDeSubir: una sola vez", () => {
    const local = new Map<string, "mas" | "menos">([["a", "mas"], ["b", "menos"]]);
    expect(pendientesDeSubir(local)).toEqual([{ carta: "a", voto: 1 }, { carta: "b", voto: -1 }]);
    marcarSubidas();
    expect(pendientesDeSubir(local)).toEqual([]);
  });
});
