import { describe, expect, it } from "vitest";
import { JUEGOS_TORNEO, leerPedido, textoPedido } from "../../app/pedidoJuego";
import { lugaresDeSerie } from "../../personajes/minijuegos/regresoTablero";
import { TARJETAS } from "../mando/catalogoMando";
import { alternar, elegirTorneo, pedidoDeLista } from "./modalidad";
import { motivoSerie } from "./serieAbrir";

describe("modalidades", () => {
  it("el tablero y la Copa ya no son juegos del catálogo", () => {
    expect(TARJETAS.filter(t => ["juego:tablero", "mini:copa"].includes(textoPedido(t.p)))).toEqual([]);
  });
  it("lo escogido arma un pedido que se puede abrir", () => {
    const lista = ["mini:bala", "juego:trivia"];
    expect(leerPedido(textoPedido(pedidoDeLista("torneo", lista)!))?.lista).toEqual(lista);
    expect(pedidoDeLista("torneo", ["mini:bala"])).toBeNull();
    expect(textoPedido(pedidoDeLista("tablero", [])!)).toBe("juego:tablero");
    expect(leerPedido(textoPedido(pedidoDeLista("tablero", lista)!))).not.toBeNull();
  });
  it("agregar, quitar y sus topes", () => {
    expect(alternar("torneo", [], { tipo: "juego", id: "trivia" })).toEqual(["juego:trivia"]);
    expect(alternar("torneo", ["juego:trivia"], { tipo: "juego", id: "trivia" })).toEqual([]);
    expect(alternar("torneo", Array(JUEGOS_TORNEO.max).fill("mini:bala"), { tipo: "juego", id: "trivia" })).toBe("Máximo 7 juegos.");
    expect(typeof alternar("tablero", [], { tipo: "reto", id: "piramide" })).toBe("string");
  });
  it("«Elígelos por mí» mezcla tipos y todos coinciden en cuántos juegan", () => {
    const l = elegirTorneo(TARJETAS, 3, () => 0);
    expect(l).toHaveLength(3);
    expect(new Set(l.map(x => x.split(":")[0])).size).toBeGreaterThan(1);
    expect(l.every(x => !!leerPedido(x))).toBe(true);
  });
  it("dice cuándo no se puede llevar el marcador", () => {
    const p = pedidoDeLista("torneo", ["juego:trivia", "mini:bala"])!, yo = { id: "yo" };
    expect(motivoSerie(p, [yo, { id: "a" }], "yo", true)).toMatch(/CPU/);
    expect(motivoSerie(p, [yo, { id: "a" }], "yo", false)).toBeNull();
    expect(motivoSerie(p, [yo, { id: "c", bot: true }], "yo", true)).toBeNull();
    expect(motivoSerie(pedidoDeLista("torneo", ["juego:trivia", "reto:piramide"])!, [yo, { id: "c", bot: true }], "yo", false)).toMatch(/CPU/);
  });
  it("el podio del minijuego se reparte entre quien juega, los CPU de la sala y los demás", () => {
    const miembros = [{ id: "u1", nombre: "Ana" }, { id: "c1", nombre: "Chuy", bot: true }, { id: "c2", nombre: "Beto", bot: true }];
    const r = { partida: "serie-x", ronda: 1, ranking: [{ id: "bot2", lugar: 1 }, { id: "pc-tactil", lugar: 2 }, { id: "bot1", lugar: 3 }, { id: "bot3", lugar: 4 }], jugadores: [] };
    expect(lugaresDeSerie(r, miembros, "u1").map(x => [x.id, x.lugar])).toEqual([["c2", 1], ["u1", 2], ["c1", 3]]);
    const red = { partida: "serie-x", ronda: 1, ranking: [{ id: "z", lugar: 4 }], jugadores: [{ id: "z", nombre: "ana" }] };
    expect(lugaresDeSerie(red, miembros, "otro")).toEqual([{ id: "u1", nombre: "Ana", lugar: 4 }]);
  });
});
