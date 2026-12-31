import { describe, expect, it } from "vitest";
import { CATEGORIAS, categoriaDe } from "../content/categoriasPersonajes";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { PERSONAJES_OCULTOS } from "./cabezas";
import type { Tarjeta } from "./galeriaDatos";
import { cercanas, cuantos, cumple, distancia, figuraPara, filtrarMazo, LADO, lugarEnMazo, pasosArrastre, sinSegmentos } from "./mazoDatos";
import { fijarNumeros, numeroAlbum } from "./numeroAlbum";
import { figurasDe, principales } from "./variantes";

const t = (id: string, bando: Tarjeta["bando"] = "heroe", saga = "marvel"): Tarjeta => ({ id, nombre: id.replace(/-/g, " "), saga, grupo: saga, bando, familia: "minifig", tamano: "normal", foto: null, prueba: false });
const todos = principales([t("peter-parker"), t("spider-man"), t("spider-man-negro"), t("miles-morales"), t("magneto", "villano"), t("gwen-stacy"), t("spider-gwen"), t("batman", "heroe", "dc"), t("joker", "villano", "dc")]);
const ids = (f: Parameters<typeof filtrarMazo>[1]) => filtrarMazo(todos, f).map(p => p.id), libre = sinSegmentos(null);

describe("segmentos y búsqueda del mazo", () => {
  it("cada segmento recorta, y se suman", () => {
    expect(ids(sinSegmentos("dc"))).toEqual(["batman", "joker"]);
    expect(ids({ ...libre, rol: "villano" })).toEqual(["magneto", "joker"]);
    expect(ids({ ...libre, rol: "villano", categoria: "mutante" })).toEqual(["magneto"]);
    expect(cuantos(todos, sinSegmentos("dc"), { categoria: "mutante" })).toBe(0);
  });
  it("busca por nombre, acentos, número, sección, grupo y tipo", () => {
    expect(ids({ ...libre, texto: "SPIDER man" })).toEqual(["spider-man", "miles-morales", "spider-gwen"]);
    expect(ids({ ...libre, texto: "gwen stacy" })).toEqual(["spider-gwen"]);
    fijarNumeros(todos.flatMap(figurasDe));
    expect(ids({ ...libre, texto: "#" + numeroAlbum("spider-gwen") })).toEqual(["spider-gwen"]);
    expect(ids({ ...libre, texto: "arácnido" })).toEqual(ids({ ...libre, texto: "aracnido" }));
    expect(ids({ ...libre, texto: "mutante" })).toEqual(["magneto"]);
    expect(ids({ ...libre, texto: "zzz" })).toEqual([]);
    expect(ids({ ...libre, texto: "¿?" })).toEqual([]);
  });
  it("enseña una figura que cumple y se puede usar", () => {
    const s = todos.find(p => p.id === "spider-man")!, f = { ...libre, texto: "traje negro" };
    expect(figuraPara(s, libre, () => true).id).toBe("spider-man");
    expect(figuraPara(s, libre, id => id === "peter-parker").id).toBe("peter-parker");
    expect(figuraPara(s, f, () => true).id).toBe("spider-man-negro"); expect(cumple(s, s.cara, f)).toBe(false);
  });
  it("todo personaje visible tiene una de las diez categorías", () => {
    expect(CATEGORIAS).toHaveLength(10);
    expect(Object.keys(FICHAS_PERSONAJES).filter(id => !PERSONAJES_OCULTOS.has(id) && !categoriaDe(id))).toEqual([]);
  });
});

describe("lugares del mazo", () => {
  it("pinta 9 como mucho, sin repetir, y da la vuelta", () => {
    expect(cercanas(0, 180)).toEqual([176, 177, 178, 179, 0, 1, 2, 3, 4]);
    for (const n of [1, 2, 3, 8, 9, 10]) for (let i = 0; i < n; i++) { const c = cercanas(i, n); expect(new Set(c).size).toBe(Math.min(n, 9)); expect(c).toContain(i); }
    expect(distancia(179, 0, 180)).toBe(-1); expect(distancia(1, 0, 2)).toBe(1);
  });
  it("la elegida va al centro y al frente; las demás caben a los lados y más atrás", () => {
    expect(lugarEnMazo(0, 500, 200)).toMatchObject({ x: 0, y: 0, giro: 0, escala: 1, opacidad: 1 });
    for (const [ancho, carta] of [[343, 150], [500, 220], [720, 260]] as const) for (let d = 1; d <= LADO; d++) {
      const a = lugarEnMazo(d, ancho, carta), b = lugarEnMazo(d - 1, ancho, carta);
      expect(a.x).toBeGreaterThan(b.x); expect(a.z).toBeLessThan(b.z); expect(a.x).toBe(-lugarEnMazo(-d, ancho, carta).x);
      expect(a.x + carta * a.escala / 2).toBeLessThan(ancho / 2 + carta * .15);
    }
  });
  it("soltar el arrastre avanza lo que se jaló", () => {
    expect(pasosArrastre(-100, 0, 100)).toBe(1); expect(pasosArrastre(210, 0, 100)).toBe(-2); expect(pasosArrastre(-45, 0, 100)).toBe(1);
    expect(pasosArrastre(12, 0, 100)).toBe(0); expect(pasosArrastre(-900, -3, 100)).toBe(LADO);
  });
});
