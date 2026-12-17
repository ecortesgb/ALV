// La nube (migración 068) y la pantalla deben promediar por equipo en los mismos juegos.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { JUEGOS } from "../content/catalogo";
import { MOTORES_PROMEDIO } from "./partida";

const carpeta = "supabase/migrations/";
describe("equipos por promedio en la nube", () => {
  it("la última versión de guardar_resultados lista los mismos juegos que promedia la pantalla", () => {
    const ultima = readdirSync(carpeta).sort().map(f => readFileSync(carpeta + f, "utf8"))
      .filter(t => t.includes("function privado.guardar_resultados(")).at(-1)!;
    const lista = /v_prom boolean := p_juego = any \(array\[([^\]]*)\]\)/.exec(ultima)?.[1] ?? "";
    const pantalla = JUEGOS.filter(j => j.motor && MOTORES_PROMEDIO.includes(j.motor)).map(j => j.id);
    expect([...lista.matchAll(/'([^']+)'/g)].map(m => m[1]).sort()).toEqual(pantalla.sort());
  });
});
