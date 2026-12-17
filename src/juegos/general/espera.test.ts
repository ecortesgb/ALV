import { describe, expect, it } from "vitest";
import { quienFalta } from "./espera";

const v = (esperados: string[], contestaron: string[]) => ({
  esperados, contestaron, jugadores: [{ id: "a", nombre: "Ana" }, { id: "b", nombre: "Beto" }, { id: "c", nombre: "Carla" }],
}) as never;

describe("quienFalta", () => {
  it("nombra a quienes se espera y aún no contestan", () => {
    expect(quienFalta(v(["a", "b", "c"], ["b"]))).toEqual(["Ana", "Carla"]);
  });
  it("queda vacío si todos contestaron", () => {
    expect(quienFalta(v(["a", "b"], ["a", "b"]))).toEqual([]);
  });
  it("usa «alguien» si el jugador ya no está en la lista", () => {
    expect(quienFalta({ esperados: ["z"], contestaron: [], jugadores: [] } as never)).toEqual(["alguien"]);
  });
});
