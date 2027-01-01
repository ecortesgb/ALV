import { describe, expect, it } from "vitest";
import { COMODINES } from "../../content/tienda";
import { CARTAS_ESPECIALES } from "../../content/cartasEspeciales";
import { CARTAS_V2 } from "../../content/cartasV2";
import { sitioDe } from "../album/sitios";
import type { CartaAlbum } from "../coleccionDatos";
import { acomodaMazos, alternar, cuidar, figuraDe, PRINCIPAL, ALTO, camino, conFavoritas, dejar, enAbanico, guardaDe, leerCuidado, leerMontones, repartir, sacar, soloMias, type Mazo } from "./mesaDatos";

const carta = (id: string, mia = true, cuantas = 1) => ({ clave: "personaje:" + id, id, nombre: id, tipo: "personaje", edicion: "comun", rareza: "comun", saga: "marvel", mia, cuantas }) as unknown as CartaAlbum;
const mazo = (clave: string, cartas: CartaAlbum[], hijos: Mazo[] = []): Mazo => ({ clave, nombre: clave, color: "#fff", color2: "#fff", lugar: "otros", cartas, hijos });

describe("la mesa del Coleccionador", () => {
  const a = carta("a"), b = carta("b", false, 0), c = carta("c", true, 3), sagas = [mazo("s.x", [a, b], [mazo("p.a", [a]), mazo("p.b", [b])]), mazo("s.y", [c])];
  it("las otras formas de repartir no pierden ni repiten cartas", () => {
    for (const como of ["sagas", "rarezas", "tipos"] as const) expect(repartir(como, [a, b, c], sagas).flatMap(m => m.cartas.map(x => x.clave)).sort()).toEqual([a, b, c].map(x => x.clave));
    expect(repartir("repetidas", [a, b, c], sagas).flatMap(m => m.cartas)).toEqual([c]);
  });
  it("en la mesa solo salen las que son mías, y la cuenta conserva el total", () => {
    const l = soloMias(sagas); expect(l.flatMap(m => m.cartas)).toEqual([a, c]); expect(l[0]!.hijos.map(m => m.clave)).toEqual(["p.a"]); expect(l[0]!.total).toBe(2); expect(soloMias([mazo("s.z", [b])])).toEqual([]);
  });
  it("vuelve al mazo donde se estaba y se detiene si ya no existe", () => {
    expect(camino(sagas, ["s.x"]).map(m => m.clave)).toEqual(["s.x"]);
    expect(camino(sagas, ["s.x", "p.a"]).map(m => m.clave)).toEqual(["s.x"]);
    expect(camino(sagas, ["nada"])).toEqual([]);
  });
  it("los mazos caben en la mesa sin encimarse", () => {
    for (const n of [1, 2, 7, 13, 14, 20]) for (const [w, h] of [[14, 6], [4, 7]] as const) {
      const area = { x0: -w / 2, x1: w / 2, y0: -h / 2, y1: h / 2 }, r = acomodaMazos(n, area, .5, 1.5, .5); expect(r.lugares).toHaveLength(n);
      r.lugares.forEach((p, i) => r.lugares.slice(i + 1).forEach(q => expect(Math.abs(p.x - q.x) >= r.escala * .99 || Math.abs(p.y - q.y) >= ALTO * r.escala).toBe(true)));
      if (!r.corre) for (const p of r.lugares) { expect(Math.abs(p.x) + r.escala / 2).toBeLessThanOrEqual(w / 2 + .01); expect(Math.abs(p.y - .25) + ALTO * r.escala / 2).toBeLessThanOrEqual(h / 2 + .3); }
    }
  });
  it("el abanico pone al frente la del centro", () => { const m = enAbanico(0, 9, 12, 2), l = enAbanico(3, 9, 12, 2); expect(m.x).toBe(0); expect(m.z).toBeGreaterThan(l.z); expect(l.x).toBeGreaterThan(0); expect(enAbanico(-3, 9, 12, 2).x).toBe(-l.x); });
  it("una carta está en un solo montón", () => {
    let l = dejar([], "a", { x: .2, y: .5 }); l = dejar(l, "b", { en: l[0]!.id }); expect(l.map(m => m.cartas)).toEqual([["a", "b"]]);
    l = dejar(l, "a", { x: .8, y: .5 }); expect(l.map(m => m.cartas)).toEqual([["b"], ["a"]]); expect(new Set(l.map(m => m.id)).size).toBe(2);
    expect(sacar(l, "b").map(m => m.cartas)).toEqual([["a"]]);
  });
  it("lo guardado en el aparato se revisa: ni cartas ajenas, ni repetidas, ni lugares raros", () => {
    expect(leerMontones("no es json", () => true)).toEqual([]); expect(leerMontones('{"a":1}', () => true)).toEqual([]); expect(leerMontones("[null,{}]", () => true)).toEqual([]);
    const l = leerMontones(JSON.stringify([{ x: 9, y: .3, cartas: ["a", "ajena", 4] }, { x: .1, y: .1, cartas: ["a"] }]), k => k === "a"); expect(l).toEqual([{ id: "a@0", x: .5, y: .3, cartas: ["a"] }]);
  });
  it("las mejores ediciones van en acrílico y las demás en funda", () => { expect((["comun", "poco", "rara", "epica", "legendaria", "unica"] as const).map(guardaDe)).toEqual(["funda", "funda", "funda", "acrilico", "acrilico", "acrilico"]); });
  it("las favoritas son un mazo aparte, solo con cartas mías, y no salen de su saga", () => {
    const l = conFavoritas(soloMias(sagas), [a, b, c], [a.clave, b.clave, "personaje:nadie", c.clave]);
    expect(l[0]!.cartas).toEqual([c, a]); expect(l.slice(1).flatMap(m => m.cartas)).toEqual([a, c]); expect(conFavoritas(sagas, [a, b, c], [b.clave])).toEqual(sagas);
  });
  it("marcar dos veces deja todo como estaba, y lo guardado se revisa", () => {
    expect(alternar(alternar(["x"], "y"), "y")).toEqual(["x"]);
    for (const malo of [null, "no es json", "null", "[]", '{"favoritas":7}']) expect(leerCuidado(malo)).toEqual({ guardadas: [], favoritas: [] });
    expect(leerCuidado(JSON.stringify({ favoritas: ["a", "a", 3, ""], guardadas: ["b"] }))).toEqual({ favoritas: ["a"], guardadas: ["b", "a"] });
  });
  it("favorita = protegida: recibe su funda, no se le quita mientras lo sea y al dejar de serlo la conserva", () => {
    const marcada = cuidar({ favoritas: [], guardadas: [] }, "favoritas", "a");
    expect(marcada).toEqual({ favoritas: ["a"], guardadas: ["a"] });
    expect(cuidar(marcada, "guardadas", "a")).toEqual(marcada);
    expect(cuidar(marcada, "favoritas", "a")).toEqual({ favoritas: [], guardadas: ["a"] });
    expect(cuidar(marcada, "guardadas", "b")).toEqual({ favoritas: ["a"], guardadas: ["a", "b"] });
    expect(cuidar({ favoritas: [], guardadas: ["a"] }, "favoritas", "a")).toEqual(marcada);
  });
  it("la figura en 3D es de la carta de personaje, sea favorita o no, o del principal de un arte o una táctica", () => {
    const hay = () => true, suelta = (tipo: string, id: string) => ({ tipo, id, saga: "marvel" }) as unknown as CartaAlbum;
    expect(figuraDe(carta("iron-man"), hay)).toBe("iron-man");
    expect(figuraDe(suelta("comodin", "repulsor"), hay)).toBe("iron-man");
    expect(figuraDe(suelta("coleccionable", "endgame"), hay)).toBe("capitan-america");
    expect([figuraDe(carta("iron-man"), () => false), figuraDe(suelta("comodin", "jumanji"), hay), figuraDe(carta("harley-quinn"), hay)]).toEqual([null, null, null]);
  });
  it("los personajes que salen en artes y tácticas existen", () => {
    const sueltas = [...CARTAS_ESPECIALES.map(c => ({ tipo: "coleccionable", id: c.id, saga: c.saga })), ...COMODINES.map(c => ({ tipo: "comodin", id: c.id, saga: "" }))];
    const ids = [...Object.values(PRINCIPAL), ...sueltas.flatMap(c => sitioDe(c).junto ?? [])];
    expect(ids.filter(id => !Object.hasOwn(CARTAS_V2, id))).toEqual([]);
    expect(Object.keys(PRINCIPAL).filter(id => !CARTAS_ESPECIALES.some(c => c.id === id))).toEqual([]);
  });
});
