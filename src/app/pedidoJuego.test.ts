import { describe, expect, it } from "vitest";
import { FILTROS, TARJETAS, razonDe, tarjetasDe } from "../pantallas/mando/catalogoMando";
import { destinoPedido, leerPedido, listaPedida, olvidarPedido, pedidoDe, pedidoYa, pedirJuego, textoPedido } from "./pedidoJuego";

describe("abrir un juego desde el celular", () => {
  it("solo pasan juegos que existen", () => {
    expect(["juego:trivia", "mini:desenfunda", "mini:copa", "reto:piramide", "reto:copa"].map(leerPedido).every(Boolean)).toBe(true);
    expect(["juego:nada", "juego:copa", "juego:constructor", "juego:toString", "mini:trivia", "trivia", "reto:../x", 4, null, undefined, "juego:trivia "].map(leerPedido).filter(Boolean)).toEqual([]);
  });
  it("puede traer con cuántos se juega, hasta 13 más", () => {
    expect(leerPedido("juego:trivia+cpu3")).toEqual({ tipo: "juego", id: "trivia", gente: { como: "cpu", n: 3 } });
    expect(textoPedido(leerPedido("mini:copa+yo13")!)).toBe("mini:copa+yo13");
    expect(["juego:trivia+cpu0", "juego:trivia+cpu14", "juego:trivia+bot3", "juego:trivia+cpu"].map(leerPedido)).toEqual([null, null, null, null]);
  });
  it("cada quien a su pantalla", () => {
    expect(["juego:trivia", "juego:jeopardy", "juego:tablero", "mini:copa", "reto:pong"].map(x => destinoPedido(leerPedido(x)!))).toEqual(["configurar", "configurar", "configurar", "party", "modos"]);
  });
  it("el pedido es de su sala y de su pantalla, y se olvida al abrir", () => {
    pedirJuego("ABC123", { tipo: "mini", id: "desenfunda" });
    expect([pedidoDe("ABC123", "mini"), pedidoDe("ABC123", "juego"), pedidoDe("ZZZ999", "mini")]).toEqual(["desenfunda", null, null]);
    olvidarPedido("reto"); expect(pedidoDe("ABC123", "mini")).toBe("desenfunda");
    olvidarPedido("mini"); expect(pedidoDe("ABC123", "mini")).toBeNull();
  });
});

describe("modalidades en el pedido", () => {
  const torneo = "juego:trivia~torneo=juego:trivia,mini:bala,reto:piramide";
  it("el torneo y el tablero viajan con su lista", () => {
    expect(textoPedido(leerPedido(torneo)!)).toBe(torneo);
    expect(leerPedido("juego:tablero=juego:trivia,mini:bala")?.lista).toEqual(["juego:trivia", "mini:bala"]);
    expect(leerPedido("juego:tablero+cpu3")?.lista).toBeUndefined();
    expect(leerPedido("juego:trivia+cpu3~mejor3")?.modo).toBe("mejor3");
  });
  it("una lista mal hecha no pasa", () => {
    const muchos = ["trivia", "lista", "impostor", "mimica", "sombras", "chisme", "pasala", "momia-navidena"].map(x => "juego:" + x);
    expect([
      "juego:trivia~torneo", "juego:trivia~torneo=juego:trivia", "juego:trivia~torneo=mini:bala,juego:trivia", "juego:trivia~torneo=juego:trivia,juego:trivia",
      "juego:trivia~torneo=juego:trivia,mini:copa", `juego:trivia~torneo=${muchos.join(",")}`, "juego:trivia=juego:trivia", "juego:tablero=reto:piramide",
      "juego:tablero=juego:tablero", "juego:tablero=juego:nada", `juego:tablero=${Array(13).fill("mini:bala").join(",")}`,
    ].map(leerPedido).filter(Boolean)).toEqual([]);
  });
  it("el configurador del tablero lee la lista de su sala", () => {
    pedirJuego("ABC123", { tipo: "juego", id: "tablero", lista: ["mini:bala"] });
    expect([listaPedida("ABC123"), listaPedida("OTRA22")]).toEqual([["mini:bala"], null]);
    olvidarPedido("juego"); expect(listaPedida("ABC123")).toBeNull();
  });
});

describe("el catálogo del celular", () => {
  it("todo lo que enseña se puede abrir, sin repetidos", () => {
    const ids = TARJETAS.map(t => textoPedido(t.p));
    expect(ids.filter(x => !leerPedido(x))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(TARJETAS.length).toBeGreaterThan(50);
  });
  it("cada filtro trae algo y los navideños salen todo el año, en su tema", () => {
    for (const f of FILTROS) expect(tarjetasDe(f.id).length, f.id).toBeGreaterThan(0);
    expect(tarjetasDe("familiares").some(t => t.p.id === "jeopardy")).toBe(true);
    expect(tarjetasDe("logica")[0]!.p.id).toBe("trivia");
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

describe("juego rápido", () => {
  it("solo empieza sola cuando se pide así, y dice cuánta gente espera", () => {
    pedirJuego("ABC123", { tipo: "juego", id: "trivia", gente: { como: "cpu", n: 3 } });
    expect(pedidoYa("ABC123", "juego")).toBeNull();
    pedirJuego("ABC123", { tipo: "juego", id: "trivia", gente: { como: "cpu", n: 3 } }, true);
    expect(pedidoYa("ABC123", "juego")).toBe(4);
    expect(pedidoYa("OTRA22", "juego")).toBeNull();
    olvidarPedido("juego"); expect(pedidoYa("ABC123", "juego")).toBeNull();
  });
});
