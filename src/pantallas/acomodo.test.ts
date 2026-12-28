import { describe, expect, it } from "vitest";
import { MAX_CUERPO, acomodo, type Escena } from "./acomodo";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `j${i}`), ESCENAS: Escena[] = ["rueda", "fila", "duelo", "reto", "centro", "asamblea", "votos"];
describe("acomodo de la tele", () => {
  it("de 2 a 14 nadie se sale de la pantalla y los círculos no se enciman", () => {
    for (let n = 2; n <= 14; n++) for (const e of ESCENAS) {
      const l = Object.entries(acomodo(ids(n), e, "j0", "j1")), caso = `${e} con ${n}`;
      if (e !== "reto" || n > MAX_CUERPO) expect(l.length, caso).toBe(n);
      for (const [, p] of l) { expect(p.x - 40, caso).toBeGreaterThan(0); expect(p.x + 40, caso).toBeLessThan(1280); expect(p.y, caso).toBeGreaterThanOrEqual(0); expect(p.y + p.h + p.n * 1.3, caso).toBeLessThan(721); }
      const c = l.filter(([, p]) => p.cir);
      c.forEach(([, a], i) => c.slice(i + 1).forEach(([, b]) => expect(Math.abs(a.x - b.x) >= a.h || Math.abs(a.y - b.y) >= a.h + a.n * 1.2, `${caso}: ${JSON.stringify([a, b])}`).toBe(true)));
    }
  });
  it("hasta 8 de cuerpo entero; desde 9 en círculo, menos quien protagoniza", () => {
    expect(Object.values(acomodo(ids(8), "fila")).some(p => p.cir)).toBe(false);
    expect(Object.values(acomodo(ids(9), "fila")).every(p => p.cir)).toBe(true);
    const d = acomodo(ids(9), "duelo", "j0", "j1"); expect([d.j0!.cir, d.j1!.cir, d.j2!.cir]).toEqual([undefined, undefined, true]);
    // Quien pregunta y quien responde, los dos, también junto a la carta y con el resultado.
    for (const e of ["reto", "centro"] as const) { const r = acomodo(ids(14), e, "j0", "j1"); expect([r.j0!.cir, r.j1!.cir, r.j2!.cir]).toEqual([undefined, undefined, true]); }
  });
});
