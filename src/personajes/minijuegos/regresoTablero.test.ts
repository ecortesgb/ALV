import { describe, expect, it } from "vitest";
import { claveRegreso, guardarRegreso, leerRegreso, podioAJugadores, type RegresoTablero } from "./regresoTablero";

function almacen(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: k => m.get(k) ?? null,
    key: i => [...m.keys()][i] ?? null,
    removeItem: k => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";

describe("regreso del minijuego al tablero", () => {
  it("la clave lleva la partida", () => {
    expect(claveRegreso("p1")).toBe("alv-tablero-podio-p1");
  });

  it("lo guardado se lee igual", () => {
    const s = almacen();
    guardarRegreso(s, { partida: "p1", ronda: 3, ranking: [{ id: "c1", lugar: 1 }, { id: "c2", lugar: 2 }], jugadores: [{ id: "c1", cuenta: UUID_A, nombre: "Ana" }, { id: "c2", nombre: "Beto" }] });
    expect(leerRegreso(s, "p1")).toEqual({ partida: "p1", ronda: 3, ranking: [{ id: "c1", lugar: 1 }, { id: "c2", lugar: 2 }], jugadores: [{ id: "c1", cuenta: UUID_A, nombre: "Ana" }, { id: "c2", nombre: "Beto" }] });
  });

  it("otra partida o datos rotos dan null", () => {
    const s = almacen();
    guardarRegreso(s, { partida: "p1", ronda: 1, ranking: [{ id: "c1", lugar: 1 }], jugadores: [{ id: "c1", nombre: "Ana" }] });
    expect(leerRegreso(s, "p2")).toBeNull();
    s.setItem(claveRegreso("p3"), "{no es json");
    expect(leerRegreso(s, "p3")).toBeNull();
    s.setItem(claveRegreso("p4"), JSON.stringify({ partida: "p4", ronda: "x", ranking: [], jugadores: [] }));
    expect(leerRegreso(s, "p4")).toBeNull();
    s.setItem(claveRegreso("p5"), JSON.stringify({ partida: "otra", ronda: 1, ranking: [], jugadores: [] }));
    expect(leerRegreso(s, "p5")).toBeNull();
  });

  it("empareja por cuenta, luego por nombre, e ignora lo ajeno, repetido o fuera de rango", () => {
    const r: RegresoTablero = {
      partida: "p1", ronda: 2,
      ranking: [{ id: "c1", lugar: 1 }, { id: "c2", lugar: 2 }, { id: "c3", lugar: 3 }, { id: "c4", lugar: 2 }, { id: "c5", lugar: 9 }],
      jugadores: [
        { id: "c1", cuenta: UUID_B, nombre: "Otro nombre" },
        { id: "c2", nombre: "ana" },
        { id: "c3", nombre: "Desconocido" },
        { id: "c4", cuenta: UUID_B, nombre: "Beto" },
        { id: "c5", nombre: "Carla" },
      ],
    };
    const partida = [{ id: "ana", nombre: "Ana" }, { id: "beto", cuenta: UUID_B, nombre: "Beto" }, { id: "carla", nombre: "Carla" }];
    expect(podioAJugadores(r, partida)).toEqual([{ jugador: "beto", lugar: 1 }, { jugador: "ana", lugar: 2 }]);
  });
});
