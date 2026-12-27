import { describe, expect, it } from "vitest";
import { IDS_RISA } from "../../content/risa";
import { flujoFisico, premiosReloj } from "./flujo";

const v = (juegoId: string, seleccion: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => ({ juegoId, motor: "fisico", fase: "contestando", ronda: 1, turnoDe: "a", carta: { id: "x", texto: "t", tipo: "10" },
  jugadores: ["a", "b", "c"].map(id => ({ id, nombre: id })), puntos: {}, seleccion: { deltas: {}, ...seleccion }, ...extra }) as never;
const crono = { herr: { tipo: "cronometro", n: 1, segundos: 5 } };

describe("botones de los juegos físicos", () => {
  it("todo juego tiene un ✕ que hace algo y ningún botón repetido", () => {
    for (const id of [...IDS_RISA, "fisico"]) for (const s of [{}, crono, { ...crono, mostrar: "z" }, { reloj: { a: 9000 } }]) {
      const l = flujoFisico(v(id, s), "herr" in s ? 3 : null);
      expect(new Set(l.map(p => p.b)).size, id).toBe(l.length);
      if (id !== "para-el-reloj" || "reloj" in s) expect(l.find(p => p.b === "x")?.manda.length, id).toBeGreaterThan(0);
    }
  });
  it("cinco segundos: primero arranca; bien da punto y otra; a la tercera pasa el turno", () => {
    expect(flujoFisico(v("dame-tres"), null)[0]!.manda).toEqual([{ herramienta: "cronometro", segundos: 5 }]);
    expect(flujoFisico(v("dame-tres", { ...crono, vuelta: 1 }), 3)[0]!.manda).toEqual([{ puntos: { jugador: "a", delta: 1 } }, { otro: true }]);
    expect(flujoFisico(v("dame-tres", { ...crono, vuelta: 3 }), 3)[0]!.manda.at(-1)).toBe("listo");
    expect(flujoFisico(v("dame-tres", crono), 0)[1]).toMatchObject({ b: "o", manda: ["listo"] });
  });
  it("el retrato da puntos a los dos", () => expect(flujoFisico(v("retrato-hablado", crono), 9)[0]!.manda).toEqual([{ puntos: { jugador: "a", delta: 2 } }, { puntos: { jugador: "b", delta: 2 } }, "listo"]));
  it("las que traen respuesta la enseñan antes de cerrar", () => {
    expect(flujoFisico(v("al-reves"), null)[0]!.manda).toEqual([{ mostrar: true }]);
    expect(flujoFisico(v("al-reves", { mostrar: "z" }), null)[0]!.manda).toEqual(["listo"]);
  });
  it("para el reloj premia a los dos más cercanos", () => expect(premiosReloj({ a: 9000, b: 10100, c: 12000 }, 10000)).toEqual([{ puntos: { jugador: "b", delta: 2 } }, { puntos: { jugador: "a", delta: 1 } }]));
  it("con la ronda cerrada no hay botones", () => expect(flujoFisico(v("pinzas", {}, { fase: "revelada" }), null)).toEqual([]));
});
