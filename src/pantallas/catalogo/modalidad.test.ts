import { describe, expect, it } from "vitest";
import { JUEGOS_TORNEO, leerPedido, textoPedido } from "../../app/pedidoJuego";
import { lugaresDeSerie } from "../../personajes/minijuegos/regresoTablero";
import { TARJETAS } from "../mando/catalogoMando";
import { existsSync } from "node:fs";
import { AMBIENTES_PARTY, CLIMAS_PARTY, ESCENARIOS_PISTA, LUGARES_CIUDAD } from "../../content/party";
import { MODALIDADES, admiteModo, alternar, elegirTorneo, falta, pedidoDeLista, razonCon, razonModo } from "./modalidad";
import { conRivales } from "../formas/rapido";
import { completar, motivoSerie } from "./serieAbrir";

describe("modalidades", () => {
  it("el tablero y la Copa ya no son juegos del catálogo", () => {
    expect(TARJETAS.filter(t => ["juego:tablero", "mini:copa"].includes(textoPedido(t.p)))).toEqual([]);
  });
  it("parejas y equipos: solo los juegos que los tienen, y viajan en el pedido", () => {
    const de = (x: string) => TARJETAS.find(t => textoPedido(t.p) === x)!;
    expect([admiteModo(de("juego:trivia"), "parejas"), admiteModo(de("juego:impostor"), "equipos"), admiteModo(de("mini:plataforma"), "equipos"), admiteModo(de("mini:bala"), "parejas")]).toEqual([true, false, true, false]);
    for (const m of ["parejas", "equipos"] as const) for (const t of TARJETAS) expect(!!leerPedido(`${textoPedido(t.p)}~${m}`), `${textoPedido(t.p)}~${m}`).toBe(admiteModo(t, m));
    expect(leerPedido("juego:trivia~handicap")).toBeNull();
  });
  it("dice cuánta gente falta para cada modalidad", () => {
    const trivia = TARJETAS.find(t => t.p.id === "trivia")!, conoces = TARJETAS.find(t => t.p.id === "conoces")!;
    expect([razonModo(trivia, "parejas", 3), razonModo(trivia, "parejas", 5), razonModo(trivia, "equipos", 5), razonModo(conoces, "parejas", 2)]).toEqual(["Falta 1", "Número par", null, null]);
    expect([falta("normal", 1), falta("handicap", 1), falta("equipos", 1), falta("equipos", 4)]).toEqual([null, "Falta 1", null, null]);
  });
  it("solo o con pocos se puede escoger: el CPU completa, menos en lo que se hace en persona", () => {
    const de = (id: string) => TARJETAS.find(t => t.p.id === id)!, trivia = de("trivia");
    expect(conRivales(trivia, 1)).toBe(4); expect(conRivales(trivia, 4)).toBeNull(); expect(conRivales(trivia, 3, "parejas")).toBe(4); expect(razonCon(trivia, "normal", 1)).toBeNull();
    const enPersona = TARJETAS.find(t => t.p.tipo === "reto")!; expect(conRivales(enPersona, 1)).toBeNull(); expect(razonCon(enPersona, "normal", 1)).toBe("Falta 1");
    expect(completar(trivia.p, 1).gente).toEqual({ como: "cpu", n: 3, ajustar: true }); expect(completar(trivia.p, 5)).toEqual(trivia.p); expect(completar(de("bala").p, 1).gente).toBeUndefined();
    expect(leerPedido(textoPedido(completar(trivia.p, 1)))).toEqual(completar(trivia.p, 1));
  });
  it("cada modalidad, escenario, hora y clima tiene su imagen", () => {
    const v = (g: string, l: readonly { id: string }[]) => l.filter(x => !["azar", "mezcla", "seco"].includes(x.id)).map(x => `party/vistas/${g}-${x.id}.webp`);
    const todas = [...MODALIDADES.map(m => m.arte), ...v("esc", ESCENARIOS_PISTA), ...v("lugar", LUGARES_CIUDAD), ...v("hora", AMBIENTES_PARTY), ...v("clima", CLIMAS_PARTY)];
    expect(todas.filter(x => !existsSync(`public/arte/${x}`))).toEqual([]);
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
