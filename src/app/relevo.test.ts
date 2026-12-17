import { describe, expect, it } from "vitest";
import { elegirRelevo } from "./relevo";
import { anfitrionCaido } from "./presencia";

const base = { jugadores: ["ana", "beto", "caro", "dani"], anfitrion: "ana", excluir: [] as string[], actual: null as string | null };

describe("elegirRelevo", () => {
  it("toma al primer jugador conectado que no es el anfitrión", () => {
    expect(elegirRelevo({ ...base, oyendo: ["ana", "caro", "dani"] })).toBe("caro");
  });
  it("conserva al que ya estaba mientras siga conectado", () => {
    expect(elegirRelevo({ ...base, actual: "dani", oyendo: ["beto", "dani"] })).toBe("dani");
  });
  it("lo cambia si se desconectó", () => {
    expect(elegirRelevo({ ...base, actual: "dani", oyendo: ["beto"] })).toBe("beto");
  });
  it("no nombra a quien juega en el aparato del anfitrión ni a quien no está en la partida", () => {
    expect(elegirRelevo({ ...base, excluir: ["beto"], oyendo: ["beto", "zoe"] })).toBeNull();
  });
});

describe("anfitrionCaido con relevo", () => {
  it("quien recarga con la partida ya relevada sabe que el anfitrión no está, aunque nunca lo oyó", () => {
    expect(anfitrionCaido("ana", new Set(), ["caro"], "beto")).toBe(true);
    expect(anfitrionCaido("ana", new Set(), ["ana"], "beto")).toBe(false);
    expect(anfitrionCaido("ana", new Set(), ["caro"], "ana")).toBe(false);
  });
});
