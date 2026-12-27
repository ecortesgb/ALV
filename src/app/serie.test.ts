import { describe, expect, it } from "vitest";
import { acabo, campeones, limpiarSerie, nuevaSerie, otraSerie, siguienteJuego, sumar } from "./serie";

const l = (...ids: string[]) => ids.map((id, i) => ({ id, nombre: id.toUpperCase(), lugar: i + 1 }));
describe("el formato de la partida", () => {
  it("al mejor de 3 gana quien junta dos", () => {
    let s = nuevaSerie("s", "mejor3", ["trivia"]);
    s = sumar(s, "p1", l("a", "b")); expect([acabo(s), siguienteJuego(s)]).toEqual([false, "juego:trivia"]);
    s = sumar(s, "p2", l("b", "a")); expect(acabo(s)).toBe(false);
    s = sumar(s, "p3", l("b", "a")); expect([acabo(s), siguienteJuego(s), campeones(s).map(x => x.id)]).toEqual([true, null, ["b"]]);
  });
  it("un empate en el primer lugar no corona a dos: se juega otra", () => {
    let s = nuevaSerie("s", "mejor3", ["trivia"]);
    const empate = [{ id: "a", nombre: "A", lugar: 1 }, { id: "b", nombre: "B", lugar: 1 }];
    s = sumar(sumar(s, "p1", empate), "p2", empate); expect(acabo(s)).toBe(false);
    expect(campeones(sumar(s, "p3", l("a", "b"))).map(x => x.id)).toEqual(["a"]);
  });
  it("el torneo suma por lugar y se acaba con la lista", () => {
    let s = nuevaSerie("s", "torneo", ["trivia", "lista"]);
    s = sumar(s, "p1", l("a", "b", "c", "d")); expect(siguienteJuego(s)).toBe("juego:lista");
    s = sumar(s, "p2", l("b", "c", "a", "d"));
    expect(s.marcador.map(x => [x.id, x.puntos])).toEqual([["b", 13], ["a", 9], ["c", 8], ["d", 3]]);
    expect(acabo(s)).toBe(true);
  });
  it("la misma partida no cuenta dos veces, ni una después del final", () => {
    const s = sumar(nuevaSerie("s", "torneo", ["trivia", "lista"]), "p1", l("a", "b"));
    expect(sumar(s, "p1", l("b", "a"))).toBe(s);
    const f = sumar(s, "p2", l("a", "b")); expect(sumar(f, "p3", l("b", "a"))).toBe(f);
  });
  it("lo guardado que no tiene forma se descarta", () => {
    expect(limpiarSerie(nuevaSerie("s", "torneo", ["trivia"]))).not.toBeNull();
    expect([null, {}, { sala: "s", formato: "otro", juegos: ["x"], hechas: [], marcador: [] }, { sala: "s", formato: "torneo", juegos: [], hechas: [], marcador: [] }].map(limpiarSerie)).toEqual([null, null, null, null]);
  });
});

describe("hándicap y revancha", () => {
  const ini = [{ id: "a", nombre: "A", puntos: 0 }, { id: "b", nombre: "B", puntos: 2 }];
  it("se juega a 3 y la ventaja cuenta como partidas ganadas", () => {
    let s = nuevaSerie("s", "handicap", ["mini:bala"], ini);
    expect([acabo(s), siguienteJuego(s), s.marcador[0]!.id]).toEqual([false, "mini:bala", "b"]);
    s = sumar(sumar(s, "p1", l("a", "b")), "p2", l("a", "b")); expect(acabo(s)).toBe(false);
    expect(campeones(sumar(s, "p3", l("b", "a"))).map(x => x.id)).toEqual(["b"]);
    expect(campeones(sumar(s, "p3", l("a", "b"))).map(x => x.id)).toEqual(["a"]);
  });
  it("la revancha empieza de cero con las mismas ventajas", () => {
    const s = sumar(nuevaSerie("s", "handicap", ["mini:bala"], ini), "p1", l("b", "a")), r = otraSerie(limpiarSerie(JSON.parse(JSON.stringify(s)))!);
    expect(acabo(s)).toBe(true); expect(r).toEqual(nuevaSerie("s", "handicap", ["mini:bala"], ini));
    expect(limpiarSerie({ ...s, inicio: [{ id: 4 }] })).toBeNull();
  });
});

describe("el torneo mixto", () => {
  const mixto = ["juego:trivia", "mini:martillazo", "reto:piramide"];
  it("mezcla partidas, minijuegos y retos, y lo guardado viejo se lee como partida", () => {
    expect(limpiarSerie(nuevaSerie("s", "torneo", mixto))?.juegos).toEqual(mixto);
    expect(limpiarSerie({ sala: "s", formato: "torneo", juegos: ["trivia", "lista"], hechas: [], marcador: [] })?.juegos).toEqual(["juego:trivia", "juego:lista"]);
  });
  it("lo que no está en el catálogo se descarta", () => {
    for (const j of ["mini:copa", "juego:tablero", "juego:nada", "reto:../x", "otro:trivia"])
      expect(limpiarSerie({ sala: "s", formato: "torneo", juegos: [j], hechas: [], marcador: [] }), j).toBeNull();
  });
  it("el mismo podio no suma dos veces", () => {
    const s = sumar(nuevaSerie("s", "torneo", mixto), "mini-1", l("a", "b"));
    expect(sumar(s, "mini-1", l("a", "b"))).toBe(s);
    expect(s.marcador.map(x => x.puntos)).toEqual([5, 3]);
  });
});
