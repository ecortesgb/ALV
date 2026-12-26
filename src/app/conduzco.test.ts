import { describe, expect, it } from "vitest";
import { aplicar, crearPartida, type EstadoPartida } from "../engine/partida";
import { armarArranque } from "../engine/nucleo";
import { vistaPublica } from "../engine/vistas";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { leerConduzco, puedeConducir, quienesJuegan } from "./conduzco";
import { necesitaCelular } from "./necesitaCelular";

const g = (n: number) => ["elias", "ana", "beto", "caro", "dani"].slice(0, n).map(id => ({ id, nombre: id }));
describe("el anfitrión puede solo conducir (Elías, 26 dic)", () => {
  it("sale de los jugadores solo en los juegos elegidos y si queda gente", () => {
    expect(quienesJuegan(g(4), "elias", "jeopardy", ["jeopardy"]).map(m => m.id)).toEqual(["ana", "beto", "caro"]);
    expect(quienesJuegan(g(4), "elias", "trivia", ["jeopardy"])).toHaveLength(4);
    expect(quienesJuegan(g(2), "elias", "jeopardy", ["jeopardy"])).toHaveLength(2);
    expect(puedeConducir(g(4), "elias", "tablero")).toBe(false);
    expect(puedeConducir([g(1)[0]!, { id: "c1", bot: true }, { id: "c2", bot: true }], "elias", "trivia")).toBe(false);
  });
  it("lo guardado que no sirve se ignora", () => {
    expect(leerConduzco("{")).toEqual([]);
    expect(leerConduzco('{"a":1}')).toEqual([]);
    expect(leerConduzco('["jeopardy",3]')).toEqual(["jeopardy"]);
  });
  it("Jeopardy: no aparece en el marcador, lleva el control y su celular tiene la respuesta", () => {
    const a = armarArranque(quienesJuegan(g(4), "elias", "jeopardy", ["jeopardy"]), "jeopardy", 5, 1, 7)!;
    let e: EstadoPartida = { ...crearPartida(JUEGOS.find(j => j.id === "jeopardy")!, a.cfg, a.semilla, CONTENIDO, a.rondas), control: "elias" };
    e = aplicar(e, { id: "x1", tipo: "comenzar" } as never, CONTENIDO);
    e = aplicar(e, { id: "x2", tipo: "navidad", que: "elegir", datos: { casilla: 0 } } as never, CONTENIDO);
    const v = vistaPublica(e), o = { explicando: false, soloPantalla: true, secreto: false };
    expect(v.jugadores.map(j => j.id)).toEqual(["ana", "beto", "caro"]);
    expect((e.privado.elias as { respuesta?: string }).respuesta).toBeTruthy();
    expect(e.privado.ana).toBeUndefined();
    expect(necesitaCelular(v as never, "elias", o)).toBe(true);
    expect(necesitaCelular(v as never, "mirón", o)).toBe(false);
  });
});
