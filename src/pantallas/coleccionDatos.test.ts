import { afterEach, describe, expect, it } from "vitest";
import { ponerPortadas } from "../app/portadas";
import { CARTAS_ESPECIALES } from "../content/cartasEspeciales";
import { COMODINES } from "../content/tienda";
import type { Tarjeta } from "../personajes/integracion";
import { SAGA_COMODINES, acomodo, armarAlbum, avance, filtrarAlbum, mejorNueva, repetidas } from "./coleccionDatos";

const t = (id: string, nombre: string, saga: string): Tarjeta => ({ id, nombre, saga, grupo: saga, bando: "heroe", familia: id, tamano: "normal", foto: null, prueba: false } as Tarjeta);
const gente = [t("thor", "Thor", "marvel"), t("thanos", "Thanos", "marvel"), t("harry-potter", "Harry Potter", "harry-potter")];
const todas = () => { ponerPortadas({ base: "x/", nombres: CARTAS_ESPECIALES.map(c => `cartas/${c.id}.webp`) }); return armarAlbum(gente, { "personaje:thor": 3, "coleccionable:endgame": 1 }, { turno: 2 }); };
afterEach(() => ponerPortadas(null));

describe("carta ganada", () => {
  const mapa = new Map(gente.map(x => [x.id, x]));
  it("va a la página de la mejor carta nueva; las repetidas y las tácticas no cuentan", () => {
    const p = (id: string, cantidad: number) => ({ tipo: "personaje" as const, id, rareza: "comun" as const, cantidad }), arte = { tipo: "coleccionable" as const, id: "endgame", rareza: "legendaria" as const, cantidad: 1 };
    expect(mejorNueva([p("thor", 1), { tipo: "comodin", id: "turno", especial: false }], mapa)).toEqual({ pagina: "s.marvel.avengers", clave: "personaje:thor" });
    expect(mejorNueva([p("thor", 1), arte], mapa)).toEqual({ pagina: "s.marvel.avengers", clave: "coleccionable:endgame" });
    expect(mejorNueva([p("thor", 2), { ...arte, cantidad: 3 }], mapa)).toBeNull();
    expect(mejorNueva([p("no-existe", 1)], mapa)).toBeNull();
  });
});
describe("colección", () => {
  it("junta los tres tipos, lo mejor primero, y cuenta las que tienes", () => {
    const l = todas();
    expect(l).toHaveLength(3 + 21 + COMODINES.length);
    expect(l[0]!.rareza).toBe("legendaria"); expect(l.at(-1)!.rareza).toBe("comun");
    expect(avance(l)).toEqual({ mias: 3, total: l.length });
    ponerPortadas(null);
    expect(armarAlbum(gente, {}, {}).some(c => c.tipo === "coleccionable")).toBe(false); // sin acceso no hay portada que enseñar
  });
  it("se divide por rareza, saga y tipo, y busca por nombre o número", () => {
    const l = todas();
    expect(filtrarAlbum(l, { rareza: "legendaria", tipo: "personaje" }).map(c => c.id)).toEqual(["thanos"]);
    expect(filtrarAlbum(l, { saga: SAGA_COMODINES })).toHaveLength(COMODINES.length);
    expect(filtrarAlbum(l, { saga: "harry-potter" }).map(c => c.tipo).sort()).toEqual(["coleccionable", "personaje"]);
    expect(filtrarAlbum(l, { estado: "mias" })).toHaveLength(3);
    expect(filtrarAlbum(l, { estado: "faltan" })).toHaveLength(l.length - 3);
    expect(filtrarAlbum(l, { texto: "hárry pot", tipo: "personaje" }).map(c => c.id)).toEqual(["harry-potter"]);
    expect(filtrarAlbum(l, { texto: "#99999" })).toHaveLength(0);
  });
  it("las repetidas dejan una y no tocan los comodines", () => expect(repetidas(todas())).toEqual([{ tipo: "personaje", id: "thor", rareza: "comun", cuantas: 2 }]));
  it("un personaje que se puede usar cuenta como tuyo aunque no haya salido su carta", () => {
    const l = armarAlbum(gente, {}, {}, id => id === "thor"), thor = l.find(c => c.clave === "personaje:thor")!;
    expect(thor).toMatchObject({ mia: true, cuantas: 0 }); expect(avance(l).mias).toBe(1); expect(repetidas(l)).toEqual([]);
  });
  it("las cartas siempre caben sin bajar", () => {
    for (const [w, h, m] of [[340, 330, 92], [900, 560, 128], [1500, 800, 150], [560, 190, 84], [200, 90, 92]] as const) {
      const a = acomodo(w, h, m, 10);
      expect(a.columnas * a.carta + 10 * (a.columnas - 1)).toBeLessThanOrEqual(w + 1); expect(a.filas * a.carta * 7 / 5 + 10 * (a.filas - 1)).toBeLessThanOrEqual(h + 1);
    }
  });
});
