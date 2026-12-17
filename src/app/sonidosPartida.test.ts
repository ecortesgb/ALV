import { describe, expect, it } from "vitest";
import { sonidoDeReloj, suenaMiTurno } from "./sonidosPartida";

describe("sonidoDeReloj", () => {
  it("hace tic en cada segundo de la cuenta atrás (5 a 1)", () => {
    expect(sonidoDeReloj(5, 6)).toBe("tic");
    expect(sonidoDeReloj(1, 2)).toBe("tic");
  });
  it("suena «tiempo» al llegar a 0 y calla fuera de la cuenta atrás", () => {
    expect(sonidoDeReloj(0, 1)).toBe("tiempo");
    expect(sonidoDeReloj(6, 7)).toBeNull();
    expect(sonidoDeReloj(3, 3)).toBeNull();
    expect(sonidoDeReloj(0, 0)).toBeNull();
    expect(sonidoDeReloj(4, 0)).toBeNull(); // el reloj se reinició: no es una cuenta atrás
  });
});

describe("suenaMiTurno", () => {
  it("solo cuando el turno pasa a mí", () => {
    expect(suenaMiTurno("b", "a", "a")).toBe(true);
    expect(suenaMiTurno(undefined, "a", "a")).toBe(true);
    expect(suenaMiTurno("a", "a", "a")).toBe(false);
    expect(suenaMiTurno("a", "b", "a")).toBe(false);
    expect(suenaMiTurno("a", undefined, "a")).toBe(false);
  });
});
