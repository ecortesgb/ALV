import { describe, expect, it } from "vitest";
import { CUPO_LOBBY } from "./cupo";
import { COLORES_JUGADOR, PALETA_SALA, asignarColores, claveArchivo, colorJugador } from "./colorJugador";

describe("Cupo del lobby (8)", () => {
  it("el cupo es 8", () => { expect(CUPO_LOBBY).toBe(8); });
});

describe("8 colores", () => {
  const ANTES = ["#e8343a", "#2f7cf0", "#ffcf2e", "#2fbf4f", "#ff8a1f", "#9a4cf0", "#ff4fa8", "#1fc7c1"];
  it("hay 8 colores distintos, los de siempre y en su orden", () => {
    expect(COLORES_JUGADOR).toHaveLength(8);
    expect(COLORES_JUGADOR.map(c => c.base)).toEqual(ANTES);
    expect(Array.from({ length: 8 }, (_, i) => colorJugador(i).etiqueta)[7]).toBe("P8");
  });
  it("una sala de 8 reparte 8 colores distintos", () => {
    const ids = Array.from({ length: 8 }, (_, i) => "j" + i);
    const m = asignarColores(ids, "j0");
    expect(new Set([...m.values()].map(c => c.base)).size).toBe(8);
    expect(new Set(Object.values(PALETA_SALA).map(c => c.base)).size).toBe(8);
    expect(new Set([...m.values()].map(c => c.nombre))).toEqual(new Set(["Rojo", "Azul", "Amarillo", "Verde", "Naranja", "Rosa", "Morado", "Café"]));
  });
  it("el nombre de archivo del color va sin acentos", () => {
    expect(claveArchivo({ nombre: "Café" })).toBe("cafe");
  });
});
