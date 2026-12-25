import { describe, expect, it } from "vitest";
import { TARJETAS, filtrosDe, razonDe, tarjetasDe } from "../pantallas/mando/catalogoMando";
import { destinoPedido, leerPedido, olvidarPedido, pedidoDe, pedirJuego, textoPedido } from "./pedidoJuego";

describe("abrir un juego desde el celular", () => {
  it("solo pasan juegos que existen", () => {
    expect(["juego:trivia", "mini:desenfunda", "mini:copa", "reto:piramide", "reto:copa"].map(leerPedido).every(Boolean)).toBe(true);
    expect(["juego:nada", "juego:copa", "juego:constructor", "juego:toString", "mini:trivia", "trivia", "reto:../x", 4, null, undefined, "juego:trivia "].map(leerPedido).filter(Boolean)).toEqual([]);
  });
  it("cada quien a su pantalla y su modo", () => {
    const d = (x: string) => { const r = destinoPedido(leerPedido(x)!); return [r.ruta, r.modo]; };
    expect(d("juego:trivia")).toEqual(["configurar", "desmadre"]);
    expect(d("juego:jeopardy")).toEqual(["configurar", "navidad"]);
    expect(d("juego:mimica-navidad")).toEqual(["configurar", "navidad"]);
    expect(d("juego:tablero")).toEqual(["configurar", "tablero"]);
    expect(d("juego:pinzas")).toEqual(["configurar", "fisico"]);
    expect(d("mini:copa")).toEqual(["party", "party"]);
    expect(d("reto:pong")).toEqual(["modos", null]);
  });
  it("el pedido es de su sala y de su pantalla, y se olvida al abrir", () => {
    pedirJuego("ABC123", { tipo: "mini", id: "desenfunda" });
    expect([pedidoDe("ABC123", "mini"), pedidoDe("ABC123", "juego"), pedidoDe("ZZZ999", "mini")]).toEqual(["desenfunda", null, null]);
    olvidarPedido("reto"); expect(pedidoDe("ABC123", "mini")).toBe("desenfunda");
    olvidarPedido("mini"); expect(pedidoDe("ABC123", "mini")).toBeNull();
  });
});

describe("el catálogo del celular", () => {
  it("todo lo que enseña se puede abrir, sin repetidos", () => {
    const ids = TARJETAS.map(t => textoPedido(t.p));
    expect(ids.filter(x => !leerPedido(x))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(TARJETAS.length).toBeGreaterThan(50);
  });
  it("fuera de temporada no salen los navideños, y cada filtro trae algo", () => {
    expect(tarjetasDe("todos", false).some(t => t.p.id === "jeopardy")).toBe(false);
    expect(tarjetasDe("navidad", true).some(t => t.p.id === "jeopardy")).toBe(true);
    for (const nav of [true, false]) for (const f of filtrosDe(nav)) expect(tarjetasDe(f.id, nav).length, f.id).toBeGreaterThan(0);
    expect(filtrosDe(false).some(f => f.id === "navidad")).toBe(false);
  });
  it("dice cuánta gente falta", () => {
    const de = (x: string) => TARJETAS.find(t => textoPedido(t.p) === x)!;
    expect(razonDe(de("mini:desenfunda"), 1)).toBe("Falta 1");
    expect(razonDe(de("mini:desenfunda"), 2)).toBeNull();
    expect(razonDe(de("juego:impostor"), 1)).toMatch(/^Faltan \d/);
    expect(razonDe(de("juego:conoces"), 3)).toBe("Número par");
    expect(razonDe(de("reto:pong"), 14)).toBeNull();
  });
});
