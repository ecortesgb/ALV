import { afterEach, describe, expect, it } from "vitest";
import { fallaPortada, ponerPortadas, portadaPrivada, portadasValidas } from "./portadas";
import { CARTAS_ESPECIALES, cartasDeSaga } from "../content/cartasEspeciales";
afterEach(() => ponerPortadas(null));
describe("portadas privadas", () => {
  it("solo acepta nombres con la forma esperada", () => {
    expect(portadasValidas(["juegos/trivia.webp", "../x.webp", "juegos/../a.webp", 3, "otro/a.webp", "party/digno.png", "party/digno.webp"])).toEqual(["juegos/trivia.webp", "party/digno.webp"]);
    expect(portadasValidas(null)).toEqual([]);
  });
  it("acepta las cartas especiales de la colección y solo muestra las que llegaron", () => {
    ponerPortadas({ base: "http://x/portadas/", nombres: portadasValidas(["cartas/x-men-1.webp", "cartas/../x.webp"]) });
    expect(cartasDeSaga("marvel").map(c => c.id)).toEqual(["x-men-1"]);
    expect(cartasDeSaga("dc")).toEqual([]);
    expect(new Set(CARTAS_ESPECIALES.map(c => c.id)).size).toBe(CARTAS_ESPECIALES.length);
  });
  it("cada carta especial trae su ficha: fecha, autores, quién sale, un dato y, si es cómic, su número", () => {
    for (const c of CARTAS_ESPECIALES) {
      expect([c.fecha, c.autores, c.personajes, c.dato].every(Boolean), c.id).toBe(true);
      expect(c.fecha, c.id).toMatch(/\b(19|20)\d\d$/);
      expect(Boolean(c.numero?.includes("#")), c.id).toBe(c.tipo === "Cómic");
    }
  });
  it("da la privada si existe y vuelve a la pública si no bajó", () => {
    expect(portadaPrivada("juegos/trivia.webp")).toBeNull();
    ponerPortadas({ base: "http://x/portadas/", nombres: ["juegos/trivia.webp"] });
    expect(portadaPrivada("juegos/trivia.webp")).toBe("http://x/portadas/juegos/trivia.webp");
    expect(portadaPrivada("juegos/lista.webp")).toBeNull();
    expect(fallaPortada("http://y/otra.webp")).toBeNull();
    expect(fallaPortada("http://x/portadas/juegos/trivia.webp")).toBe("juegos/trivia.webp");
    expect(portadaPrivada("juegos/trivia.webp")).toBeNull();
  });
});
