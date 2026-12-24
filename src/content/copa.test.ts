import { describe, expect, it } from "vitest";
import { anotarCopa, copaNueva, elegirCopa, leerCopa, listoParaEmpezar, PUNTOS_COPA, puntosDe, tablaCopa, tamanosCopa } from "./copa";
import { MINIJUEGOS, miniDe, motivoParty, leerAvisoParty, urlsParty, urlSolo, copaValida, type IdMini } from "./party";

const fijo = (xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
const J = (...ids: string[]) => ids.map((id, n) => ({ id, nombre: id.toUpperCase(), personaje: "hulk", n, bot: false }));

describe("Copa ALV: reglas", () => {
  it("se juega a 3, 5 o todos los minijuegos", () => {
    expect(tamanosCopa()).toEqual([3, 5, MINIJUEGOS.length]);
  });

  it("los juegos salen al azar sin repetir y con categorías distintas mientras alcancen", () => {
    const azares = [fijo([0.1, 0.7, 0.4, 0.9]), fijo([0.99]), fijo([0]), Math.random, Math.random, Math.random];
    for (const a of azares) for (const n of tamanosCopa()) {
      const c = elegirCopa(n, a);
      expect(c).toHaveLength(n); expect(new Set(c).size).toBe(n);
      const cats = c.map(id => miniDe(id)!.categoria);
      expect(new Set(cats).size).toBe(Math.min(n, 4));
      if (n < 7) for (let i = 1; i < cats.length; i++) expect(cats[i]).not.toBe(cats[i - 1]);
    }
  });

  it("10, 6, 4 y 2 puntos; el último juego vale doble; del quinto en adelante, cero", () => {
    expect(PUNTOS_COPA).toEqual([10, 6, 4, 2]);
    expect([1, 2, 3, 4, 5, 8].map(l => puntosDe(l, false))).toEqual([10, 6, 4, 2, 0, 0]);
    expect(puntosDe(1, true)).toBe(20);
    expect(puntosDe(0, false)).toBe(0); expect(puntosDe(1.5, false)).toBe(0);
  });

  it("suma los puntos de cada juego, y quien empata se lleva los mismos", () => {
    let c = copaNueva(["bala", "alto", "piso"]);
    c = anotarCopa(c, 0, J("a", "b", "c"), [{ id: "a", lugar: 1 }, { id: "b", lugar: 1 }, { id: "c", lugar: 3 }]);
    expect(tablaCopa(c).map(f => [f.id, f.total, f.lugar])).toEqual([["a", 10, 1], ["b", 10, 1], ["c", 4, 3]]);
    c = anotarCopa(c, 1, J("a", "b", "c"), [{ id: "c", lugar: 1 }, { id: "a", lugar: 2 }, { id: "b", lugar: 3 }]);
    c = anotarCopa(c, 2, J("a", "b", "c"), [{ id: "b", lugar: 1 }, { id: "c", lugar: 2 }, { id: "a", lugar: 3 }]);
    expect(tablaCopa(c).map(f => [f.id, f.total, f.gano])).toEqual([["b", 34, 20], ["c", 26, 12], ["a", 24, 8]]);
  });

  it("anotar dos veces el mismo juego no suma doble, y no se salta juegos", () => {
    let c = copaNueva(["bala", "alto", "piso"]);
    const r = [{ id: "a", lugar: 1 }, { id: "b", lugar: 2 }];
    c = anotarCopa(c, 0, J("a", "b"), r); const otra = anotarCopa(c, 0, J("a", "b"), r);
    expect(tablaCopa(otra)).toEqual(tablaCopa(c)); expect(otra.puntos).toHaveLength(1);
    expect(anotarCopa(c, 2, J("a", "b"), r).puntos).toHaveLength(1);
  });

  it("con el mismo total gana quien tiene más primeros lugares; luego quien quedó mejor en el último juego", () => {
    let c = copaNueva(["bala", "alto", "piso", "martillazo", "paracaidas"]);
    const pon = (i: number, l: [string, number][]) => { c = anotarCopa(c, i, J("a", "b"), l.map(([id, lugar]) => ({ id, lugar }))); };
    // a: 10+2 = 12 con un primero; b: 6+6 = 12 sin primeros.
    pon(0, [["a", 1], ["b", 2]]); pon(1, [["b", 2], ["a", 4]]);
    expect(tablaCopa(c).map(f => [f.id, f.lugar])).toEqual([["a", 1], ["b", 2]]);
    c = copaNueva(["bala", "alto", "piso"]);
    pon(0, [["a", 1], ["b", 2]]); pon(1, [["b", 1], ["a", 2]]);
    expect(tablaCopa(c).map(f => [f.id, f.lugar])).toEqual([["b", 1], ["a", 2]]);
    c = copaNueva(["bala", "alto", "piso"]);
    pon(0, [["a", 1], ["b", 1]]);
    expect(tablaCopa(c).map(f => f.lugar)).toEqual([1, 1]);
  });

  it("quien se fue conserva sus puntos y quien llega tarde empieza en cero", () => {
    let c = copaNueva(["bala", "alto", "piso"]);
    c = anotarCopa(c, 0, J("a", "b"), [{ id: "a", lugar: 1 }, { id: "b", lugar: 2 }]);
    c = anotarCopa(c, 1, J("a", "z"), [{ id: "z", lugar: 1 }, { id: "a", lugar: 2 }]);
    expect(tablaCopa(c).map(f => [f.id, f.total])).toEqual([["a", 16], ["z", 10], ["b", 6]]);
  });

  it("lo guardado en el navegador se revisa antes de usarlo", () => {
    let c = copaNueva(["bala", "alto", "piso"]);
    c = anotarCopa(c, 0, J("a", "b"), [{ id: "a", lugar: 1 }, { id: "b", lugar: 2 }]);
    expect(leerCopa(JSON.stringify(c), ["bala", "alto", "piso"])).toEqual(c);
    expect(leerCopa(JSON.stringify(c), ["bala", "alto", "martillazo"])).toBeNull();
    for (const malo of [null, "", "{", "[]", "{}", JSON.stringify({ ...c, puntos: [{ a: "x" }] }), JSON.stringify({ ...c, puntos: [{ a: 9e9 }] }), JSON.stringify({ ...c, gente: { a: 1 } }), JSON.stringify({ ...c, puntos: [{}, {}, {}, {}] })])
      expect(leerCopa(malo, ["bala", "alto", "piso"])).toBeNull();
  });

  it("empieza cuando ya se leyó la tarjeta y cargaron todos; si alguien no regresa, no espera para siempre", () => {
    const b = { ms: 0, esperados: 4, listos: 4, cargando: 0, saltar: false };
    expect(listoParaEmpezar(b)).toBe(false);
    expect(listoParaEmpezar({ ...b, ms: 6000 })).toBe(true);
    expect(listoParaEmpezar({ ...b, ms: 800, saltar: true })).toBe(true);
    expect(listoParaEmpezar({ ...b, ms: 6000, cargando: 1 })).toBe(false);
    expect(listoParaEmpezar({ ...b, ms: 6000, listos: 3 })).toBe(false);
    expect(listoParaEmpezar({ ...b, ms: 26000, listos: 3 })).toBe(true);
    expect(listoParaEmpezar({ ...b, ms: 90000, listos: 1 })).toBe(false);
  });
});

describe("Copa ALV: direcciones y avisos", () => {
  const copa: IdMini[] = ["plataforma", "bala", "alto"];
  it("solo vale una lista de 3 a todos, sin repetir y que empiece con el juego elegido", () => {
    expect(copaValida(copa, "plataforma")).toBe(true);
    expect(copaValida(copa, "bala")).toBe(false);
    for (const mala of [[], ["bala"], ["bala", "bala", "alto"], ["bala", "x", "alto"], "bala", null, [...MINIJUEGOS.map(m => m.id), "bala"]]) expect(copaValida(mala, "bala")).toBe(false);
  });
  it("la TV recibe los juegos y el paso; dentro de la Copa ALVacío es individual", () => {
    const { tv, mando } = urlsParty({ juego: "plataforma", ambiente: "dia", copa, jugadores: 4 }, "ABCD", "https://x.test/ALV/");
    const q = new URL(tv).searchParams;
    expect(tv).toContain("tv-plataforma.html"); expect(q.get("copa")).toBe("plataforma,bala,alto"); expect(q.get("paso")).toBe("0"); expect(q.get("modalidad")).toBe("solos");
    expect(new URL(mando).searchParams.get("copa")).toBeNull();
    const s = new URL(urlSolo({ juego: "plataforma", ambiente: "dia", nivel: "facil", copa }, "https://x.test/ALV/"));
    expect(s.searchParams.get("copa")).toBe("plataforma,bala,alto"); expect(s.searchParams.get("solo")).toBe("facil");
    expect(new URL(urlSolo({ juego: "bala", ambiente: "dia", nivel: "facil" }, "https://x.test/")).searchParams.has("copa")).toBe(false);
  });
  it("con Copa no se pide elegir individual o equipos, y el aviso la revisa", () => {
    expect(motivoParty({ juego: "plataforma", ambiente: "dia", copa })).toBeNull();
    expect(motivoParty({ juego: "bala", ambiente: "dia", copa })).toBe("Elige los juegos de la Copa");
    expect(leerAvisoParty({ sala: "ABCD", juego: "plataforma", ambiente: "dia", copa })).toEqual({ sala: "ABCD", juego: "plataforma", ambiente: "dia", copa });
    expect(leerAvisoParty({ sala: "ABCD", juego: "plataforma", ambiente: "dia", copa: ["plataforma", "nada", "alto"] })).toBeNull();
  });
});
