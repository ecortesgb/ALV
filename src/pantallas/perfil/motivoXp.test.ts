import { describe, expect, it } from "vitest";
import { motivoXp } from "./motivoXp";

describe("motivoXp", () => {
  it("nombra los juegos en español", () => {
    expect(motivoXp("partida:solo:mj-desenfunda")).toBe("Solo · ¡Desenfunda!");
    expect(motivoXp("partida:solo:mj-piso")).toBe("Solo · Piso falso");
    expect(motivoXp("partida:mimica")).toBe("Partida · Mímica");
  });
  it("lo desconocido dice Minijuego y lo demás queda igual", () => {
    expect(motivoXp("partida:solo:mj-nuevo")).toBe("Solo · Minijuego");
    expect(motivoXp("extra:Reto")).toBe("extra:Reto");
  });
});
