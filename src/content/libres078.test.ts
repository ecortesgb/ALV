// Todo desbloqueado menos los trajes secundarios (078): la lista del código y la de la migración son la misma.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { conseguidoEnAlbum } from "../pantallas/filtroAlbumPersonajes";
import { NUMEROS_PERSONAJES } from "./numerosPersonajes";
import { esLibre, ofertasPersonajes, rarezaPersonaje, TRAJES_SECUNDARIOS } from "./personajesTienda";

const sql = readFileSync(new URL("../../supabase/migrations/078_todo_desbloqueado.sql", import.meta.url), "utf8");
const sql077 = readFileSync(new URL("../../supabase/migrations/077_coleccion_simple.sql", import.meta.url), "utf8");

describe("todo desbloqueado menos los trajes secundarios", () => {
  it("la misma lista en el código y en la 078, sin retirados ni iniciales", () => {
    const lista = /where activo and id not in \(([^)]+)\)/.exec(sql)![1]!;
    expect([...lista.matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1]).sort()).toEqual([...TRAJES_SECUNDARIOS].sort());
    for (const id of TRAJES_SECUNDARIOS) {
      expect(NUMEROS_PERSONAJES[id], id).toBeTypeOf("number");
      expect(rarezaPersonaje(id), id).not.toBe("comun");
      expect(sql077.includes(`'${id}'`), id).toBe(false);
    }
  });
  it("los demás son de todos y solo los trajes se venden", () => {
    expect(esLibre("elsa")).toBe(true);
    expect(esLibre("batman-returns")).toBe(false);
    expect(conseguidoEnAlbum({ id: "elsa" }, new Set())).toBe(true);
    expect(conseguidoEnAlbum({ id: "batman-returns" }, new Set())).toBe(false);
    expect(ofertasPersonajes([{ id: "elsa", saga: "disney", tamano: "normal" }, { id: "batman-returns", saga: "dc", tamano: "normal" }]).map(o => o.id)).toEqual(["batman-returns"]);
  });
});
