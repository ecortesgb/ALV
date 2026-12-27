import { describe, expect, it } from "vitest";
import { JUEGOS } from "./catalogo";
import { CATEGORIAS } from "./categorias";
import { MODALIDADES_JUEGO } from "./configurar";
import { RETOS_FIESTA } from "./fiestaVivo";
import { MINIJUEGOS } from "./party";
import { TARJETAS, tarjetasDe } from "../pantallas/mando/catalogoMando";

describe("los juegos por tema", () => {
  it("todos los que se pueden jugar tienen tema, y ninguno inventado", () => {
    const con = new Set(CATEGORIAS.flatMap(c => c.juegos));
    // El tablero es una modalidad; «mimica» es la anterior, y en el menú queda una sola Mímica (27 dic 2026).
    expect(JUEGOS.filter(j => j.motor && j.id !== "tablero" && j.id !== "mimica" && j.id in MODALIDADES_JUEGO && !con.has(j.id)).map(j => j.id)).toEqual([]);
    expect([...con].filter(id => !JUEGOS.some(j => j.id === id && j.motor))).toEqual([]);
  });
  it("cada tema trae juegos, y todos salen en «Todos»", () => {
    for (const c of CATEGORIAS) expect(tarjetasDe(c.id).length, c.id).toBeGreaterThan(1);
    expect(tarjetasDe("todos")).toHaveLength(TARJETAS.length);
  });
  it("los minijuegos y los retos van con los demás, y todos traen imagen", () => {
    expect(tarjetasDe("minijuegos")).toHaveLength(MINIJUEGOS.length);
    expect(tarjetasDe("fisicos").filter(t => t.p.tipo === "reto")).toHaveLength(RETOS_FIESTA.length);
    expect(TARJETAS.filter(t => !t.arte).map(t => t.nombre)).toEqual([]);
  });
});
