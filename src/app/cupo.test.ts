import { describe, expect, it } from "vitest";
import { CUPO_LOBBY, paginaDeLugar, paginaLobby } from "./cupo";
import { COLORES_JUGADOR, PALETA_SALA, asignarColores, claveArchivo, colorJugador } from "./colorJugador";

describe("Cupo del lobby (16)", () => {
  it("el cupo es 16", () => { expect(CUPO_LOBBY).toBe(16); });
  it("hasta 8 lugares hay una sola página y todo igual que antes", () => {
    for (const t of [4, 5, 8]) expect(paginaLobby(t, 0)).toEqual({ pagina: 0, paginas: 1, desde: 0, lugares: t });
    expect(paginaLobby(6, 3).pagina).toBe(0);
  });
  it("de 9 a 16 se reparten en dos páginas de 8 (la última, con 4 lugares como mínimo)", () => {
    expect(paginaLobby(9, 0)).toEqual({ pagina: 0, paginas: 2, desde: 0, lugares: 8 });
    expect(paginaLobby(9, 1)).toEqual({ pagina: 1, paginas: 2, desde: 8, lugares: 4 });
    expect(paginaLobby(16, 1)).toEqual({ pagina: 1, paginas: 2, desde: 8, lugares: 8 });
    expect(paginaLobby(12, 1)).toMatchObject({ desde: 8, lugares: 4 });
  });
  it("la página se acota", () => {
    expect(paginaLobby(16, 9).pagina).toBe(1);
    expect(paginaLobby(16, -3).pagina).toBe(0);
  });
  it("cada lugar cae en su página", () => {
    expect([0, 7, 8, 15].map(paginaDeLugar)).toEqual([0, 0, 1, 1]);
  });
});

describe("16 colores", () => {
  const ANTES = ["#e8343a", "#2f7cf0", "#ffcf2e", "#2fbf4f", "#ff8a1f", "#9a4cf0", "#ff4fa8", "#1fc7c1"];
  it("hay 16 colores distintos y los 8 primeros son los de siempre, en su orden", () => {
    expect(COLORES_JUGADOR).toHaveLength(16);
    expect(new Set(COLORES_JUGADOR.map(c => c.base)).size).toBe(16);
    expect(COLORES_JUGADOR.slice(0, 8).map(c => c.base)).toEqual(ANTES);
    expect(Array.from({ length: 16 }, (_, i) => colorJugador(i).etiqueta)[15]).toBe("P16");
  });
  it("una sala de 16 reparte 16 colores distintos y los 8 primeros no cambian", () => {
    const ids = Array.from({ length: 16 }, (_, i) => "j" + i);
    const m = asignarColores(ids, "j0");
    expect(new Set([...m.values()].map(c => c.base)).size).toBe(16);
    expect(new Set(Object.values(PALETA_SALA).map(c => c.base)).size).toBe(16);
    const ocho = asignarColores(ids.slice(0, 8), "j0");
    expect(new Set([...ocho.values()].map(c => c.nombre))).toEqual(new Set(["Rojo", "Azul", "Amarillo", "Verde", "Naranja", "Rosa", "Morado", "Café"]));
    expect(new Set([...ocho.values()].map(c => c.nombre)).size).toBe(8);
  });
  it("los colores nuevos usan el arte de un color base", () => {
    const bases = new Set(["rojo", "azul", "amarillo", "verde", "naranja", "morado", "rosa", "turquesa", "cafe"]);
    for (const c of COLORES_JUGADOR.slice(8)) expect(bases.has(claveArchivo(c))).toBe(true);
    expect(claveArchivo({ nombre: "Café" })).toBe("cafe");
  });
});

import { juegosCompatibles } from "../engine/filtros";
import { JUEGOS } from "../content/catalogo";

describe("Con 9 a 16 jugadores", () => {
  it("solo quedan los juegos que admiten tantos (Aldeanos sí, los de máximo 8 no)", () => {
    const cfg = { jugadores: Array.from({ length: 12 }, (_, i) => ({ id: "j" + i, nombre: "J" + i })), lugar: "casa", intensidad: 5, adulto: true } as never;
    const ids = juegosCompatibles(cfg, JUEGOS).map(j => j.id);
    expect(ids).toContain("aldeanos");
    for (const j of JUEGOS) if (j.maxJugadores < 12) expect(ids).not.toContain(j.id);
  });
});
