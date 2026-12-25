import { describe, expect, it } from "vitest";
import { conseguidoEnAlbum, filtrarAlbum } from "./filtroAlbumPersonajes";
import { NUMEROS_PERSONAJES } from "../content/numerosPersonajes";
import type { Tarjeta } from "../personajes/integracion";

const tarjeta = (id: string, nombre: string, saga: string, grupo = saga): Tarjeta => ({ id, nombre, saga, grupo, bando: "heroe", familia: "minifig", tamano: "normal", foto: null, prueba: false });
const catalogo = [tarjeta("atlas-orbita", "Atlas en Órbita", "alv", "exploradores"), tarjeta("yoda", "Yoda", "star-wars"), tarjeta("batman-returns", "Rayo-Azul", "alv", "campeones")];
const comprados = new Set(["atlas-orbita"]);
const ids = (lista: Tarjeta[]) => lista.map(t => t.id);

describe("búsqueda y progreso del álbum", () => {
  it("sin consulta conserva todas las cartas y su orden", () => expect(filtrarAlbum(catalogo, "", "todos", comprados)).toEqual(catalogo));
  it("encuentra acentos, mayúsculas y varias palabras", () => expect(ids(filtrarAlbum(catalogo, "ORBITA atlas", "todos", comprados))).toEqual(["atlas-orbita"]));
  it("permite buscar nombres sin guiones y por grupo o saga", () => {
    expect(ids(filtrarAlbum(catalogo, "rayoazul", "todos", comprados))).toEqual(["batman-returns"]);
    expect(ids(filtrarAlbum(catalogo, "exploradores", "todos", comprados))).toEqual(["atlas-orbita"]);
    expect(ids(filtrarAlbum(catalogo, "star wars", "todos", comprados))).toEqual(["yoda"]);
  });
  it("busca exactamente por número, incluso con almohadilla y ceros", () => {
    const n = NUMEROS_PERSONAJES.yoda!;
    expect(ids(filtrarAlbum(catalogo, `#${String(n).padStart(3, "0")}`, "todos", comprados))).toEqual(["yoda"]);
    expect(filtrarAlbum(catalogo, "#99999", "todos", comprados)).toEqual([]);
  });
  it("considera conseguidos los iniciales y las compras y filtra los pendientes", () => {
    expect(conseguidoEnAlbum(catalogo[1]!, comprados)).toBe(true);
    expect(ids(filtrarAlbum(catalogo, "", "conseguidos", comprados))).toEqual(["atlas-orbita", "yoda"]);
    expect(ids(filtrarAlbum(catalogo, "", "pendientes", comprados))).toEqual(["batman-returns"]);
    expect(filtrarAlbum(catalogo, "Atlas", "pendientes", comprados)).toEqual([]);
    expect(conseguidoEnAlbum(catalogo[2]!, new Set(["batman-returns"]))).toBe(true);
  });
  it("una consulta inexistente o solo de signos no devuelve cartas", () => {
    expect(filtrarAlbum(catalogo, "xyz", "todos", comprados)).toEqual([]);
    expect(filtrarAlbum(catalogo, "#", "todos", comprados)).toEqual([]);
  });
});
