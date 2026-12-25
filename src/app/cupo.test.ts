import { describe, expect, it } from "vitest";
import { CUPO_LOBBY } from "./cupo";
import { COLORES_JUGADOR, PALETA_SALA, asignarColores, claveArchivo, colorJugador } from "./colorJugador";

describe("Cupo del lobby (14)", () => {
  it("el cupo es 14", () => { expect(CUPO_LOBBY).toBe(14); });
});

describe("14 colores", () => {
  const ANTES = ["#e8343a", "#2f7cf0", "#ffcf2e", "#2fbf4f", "#ff8a1f", "#9a4cf0", "#ff4fa8", "#1fc7c1", "#8a5634", "#e8ebf5", "#b5e61d", "#8c1d4a", "#9bd8ff", "#77809a"];
  it("hay 14 colores distintos, los de siempre y en su orden", () => {
    expect(COLORES_JUGADOR).toHaveLength(14);
    expect(COLORES_JUGADOR.map(c => c.base)).toEqual(ANTES);
    expect(Array.from({ length: 14 }, (_, i) => colorJugador(i).etiqueta)[13]).toBe("P14");
  });
  it("una sala de 14 reparte 14 colores distintos", () => {
    const ids = Array.from({ length: 14 }, (_, i) => "j" + i);
    const m = asignarColores(ids, "j0");
    expect(new Set([...m.values()].map(c => c.base)).size).toBe(14);
    expect(new Set(Object.values(PALETA_SALA).map(c => c.base)).size).toBe(14);
    expect(new Set([...m.values()].map(c => c.nombre))).toEqual(new Set(["Rojo", "Azul", "Amarillo", "Verde", "Naranja", "Rosa", "Morado", "Café", "Turquesa", "Blanco", "Lima", "Vino", "Celeste", "Gris"]));
  });
  it("el nombre de archivo del color va sin acentos", () => {
    expect(claveArchivo({ nombre: "Café" })).toBe("cafe");
  });
});
