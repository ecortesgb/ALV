// Los tres sobres: contenido, carta asegurada, repetidas y que descartarlo todo nunca devuelva la mitad del precio.
import { describe, expect, it } from "vitest";
import { nivelRareza, tirarSobre, type CartaSobre, type Pozo } from "./sobresTienda";
import { CARTAS_ESPECIALES } from "../content/cartasEspeciales";
import { PAGO_REPETIDA, SOBRES_ALV, TOPE_COMODIN, COMODINES, comodinPorId, rarezaComodin } from "../content/tienda";

const azar = (semilla: number) => () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pozo: Pozo = { personaje: (["comun", "rara", "epica", "legendaria"] as const).flatMap(r => Array.from({ length: 20 }, (_, i) => ({ id: `${r}-${i}`, rareza: r }))), coleccionable: CARTAS_ESPECIALES };
const nada = { cartas: {}, comodines: {} };
const conRareza = (c: CartaSobre) => c.tipo === "personaje" || c.tipo === "coleccionable" ? [c.rareza] : [];

describe("los tres sobres", () => {
  it("21 coleccionables: 6 comunes, 6 raras, 6 épicas y 3 legendarias", () => {
    expect((["comun", "rara", "epica", "legendaria"] as const).map(r => CARTAS_ESPECIALES.filter(c => c.rareza === r).length)).toEqual([6, 6, 6, 3]);
  });
  it.each(SOBRES_ALV.map((s, i) => [s.id, s, i] as const))("%s: siempre un comodín, un personaje y un coleccionable, sin repetir dentro del sobre", (_, s, i) => {
    const az = azar(7); let vuelve = 0, n = 4000, leg = 0;
    for (let k = 0; k < n; k++) {
      const { cartas } = tirarSobre(s, pozo, nada, az);
      expect(cartas).toHaveLength(3 + i);
      for (const t of ["comodin", "personaje", "coleccionable"]) expect(cartas.some(c => c.tipo === t)).toBe(true);
      expect(new Set(cartas.map(c => c.tipo + ("id" in c ? c.id : ""))).size).toBe(cartas.length);
      const r = cartas.flatMap(conRareza);
      if (s.asegura) expect(Math.max(...r.map(nivelRareza))).toBeGreaterThanOrEqual(nivelRareza(s.asegura));
      const com = cartas.flatMap(c => c.tipo === "comodin" ? [rarezaComodin(comodinPorId(c.id)!)] : []);
      if (com[0] === "legendaria") leg++;
      vuelve += [...r, ...com].reduce((t, x) => t + PAGO_REPETIDA[x], 0);
    }
    expect(vuelve / n).toBeLessThan(s.precio / 2);
    expect(Math.abs(100 * leg / n - s.pesos.legendaria)).toBeLessThan(1.5); // el comodín sale con los pesos del sobre
  });
  it("las repetidas salen y se cuentan; un comodín lleno se cambia por monedas", () => {
    const uno: Pozo = { personaje: [{ id: "hulk", rareza: "comun" }], coleccionable: [{ id: "hulk", rareza: "rara" }] };
    const lleno = Object.fromEntries(COMODINES.map(c => [c.id, TOPE_COMODIN]));
    const r = tirarSobre(SOBRES_ALV[0]!, uno, { cartas: { "personaje:hulk": 2 }, comodines: lleno }, azar(1));
    expect(r.mias).toEqual({ "personaje:hulk": 3, "coleccionable:hulk": 1 });
    expect(r.cartas.find(c => c.tipo === "personaje")).toMatchObject({ cantidad: 3 });
    expect(r.extra).toBe(10); expect(r.comodines).toEqual(lleno);
  });
});
