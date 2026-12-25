import { describe, expect, it } from "vitest";
import { elegirElenco } from "./elenco";

const TODOS = new Set(["thor-minifig", "thor", "spider-man-minifig", "spider-man", "bruce-banner", "hulk", "iron-man", "sonic"]);
const hay = (id: string) => TODOS.has(id);

describe("elenco de la portada", () => {
  it("tu personaje va al centro y los demás hacen lo suyo", () => {
    const e = elegirElenco(hay, "sonic", false);
    expect(e.centro).toBe("sonic");
    expect(e.actores.map(a => a.papel)).toEqual(["martillo", "colgado", "gigante"]);
    expect(e.actores[1]!.ids).toEqual(["spider-man"]);
    expect(e.actores[2]!.ids).toEqual(["bruce-banner", "hulk"]);
  });
  it("no repite a tu héroe, tampoco con otro traje", () => {
    expect(elegirElenco(hay, "thor", false).actores.map(a => a.papel)).toEqual(["colgado", "gigante"]);
    expect(elegirElenco(hay, "hulk", false).actores.map(a => a.papel)).toEqual(["martillo", "colgado"]);
  });
  it("en celular parado salen dos y sin personaje entra un suplente", () => {
    expect(elegirElenco(hay, null, true)).toMatchObject({ centro: "iron-man" });
    expect(elegirElenco(hay, null, true).actores).toHaveLength(2);
  });
  it("sin catálogo no sale nadie; el gigante necesita sus dos formas", () => {
    expect(elegirElenco(() => false, "sonic", false)).toEqual({ centro: null, actores: [] });
    expect(elegirElenco(id => id !== "hulk" && hay(id), "sonic", false).actores.map(a => a.papel)).toEqual(["martillo", "colgado"]);
  });
});
