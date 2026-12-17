// «Revisar mazo» (Elías, 16 dic): el anfitrión quita cartas antes de empezar y el motor no las saca.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { cartasPermitidas } from "./filtros";
import { armarArranque } from "./nucleo";
import { aplicar, crearPartida, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import type { Configuracion } from "./types";
import { codificarSalieron, yaSalio } from "./yaSalieron";

const jugadores = ["Ana", "Beto", "Caro", "Dani"].map((nombre, i) => ({ id: `j${i}`, nombre }));
const cfg = (extra: Partial<Configuracion> = {}): Configuracion => ({ jugadores, lugar: "interior", intensidad: 2, dificultad: 1, adulto: false, drunk: false, ...extra });
const juego = (id: string) => JUEGOS.find(j => j.id === id)!;
const pool = (c: Configuracion, mazos: string[]) => cartasPermitidas(c, CONTENIDO.cartas, mazos).map(x => x.id);

describe("Cartas quitadas", () => {
  it("no salen del mazo, con o sin Temperatura y Voltaje", () => {
    for (const c of [cfg(), cfg({ ejes: { temperatura: 1, voltaje: 1 } })]) {
      const todas = pool(c, ["verdad"]);
      const fuera = todas.slice(0, 3);
      expect(pool({ ...c, quitadas: codificarSalieron(fuera) }, ["verdad"])).toEqual(todas.slice(3));
    }
  });

  it("si de un mazo se quitaron todas las que tocan, ese mazo sale completo y el otro sigue filtrado", () => {
    const verdad = pool(cfg(), ["verdad"]), reto = pool(cfg(), ["reto"]);
    const q = codificarSalieron([...verdad, reto[0]!]);
    const salen = pool(cfg({ quitadas: q }), ["verdad", "reto"]);
    expect(salen.filter(id => id.startsWith("verdad-"))).toEqual(verdad);
    expect(salen).not.toContain(reto[0]);
  });

  it("una partida completa nunca saca una quitada", () => {
    const c = cfg({ ejes: { temperatura: 1, voltaje: 1 } });
    const todas = pool(c, ["yo-nunca"]);
    const quedan = todas.slice(-5);
    const quitadas = codificarSalieron(todas.slice(0, -5));
    let n = 0;
    const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `q${++n}` } as Accion, CONTENIDO);
    for (const semilla of [1, 7, 99]) {
      let e = crearPartida(juego("yo-nunca"), { ...c, quitadas }, 8, CONTENIDO, semilla);
      for (let r = 0; r < 8 && e.carta; r++) {
        expect(quedan).toContain(e.carta.id);
        e = juega(e, { tipo: "revelar" });
        e = juega(e, { tipo: "siguiente" });
      }
    }
  });

  it("el arranque limpia lo que manda el configurador", () => {
    const a = armarArranque(jugadores, "yo-nunca", 3, 2, 9, { quitadas: { "yo-nunca": "3", "x y": "1" } as Record<string, string> })!;
    expect(a.cfg.quitadas).toEqual({ "yo-nunca": "3" });
    expect(armarArranque(jugadores, "yo-nunca", 3, 2, 9, {})!.cfg.quitadas).toBeUndefined();
  });

  it("todas las cartas de los juegos con mazo se pueden marcar", () => {
    const mazos = new Set(JUEGOS.flatMap(j => (j.mazo ?? "").split("+")));
    const sinMarca = CONTENIDO.cartas.filter(c => mazos.has(c.mazo) && !yaSalio(codificarSalieron([c.id]), c.id));
    expect(sinMarca.map(c => c.id)).toEqual([]);
  });
});
