import { describe, expect, it } from "vitest";
import { crearArena, pasoArena, PASO } from "./arena";
import type { Forma } from "./arena-formas";
import type { Clase } from "./arena-poderes";

// Aparte de arena.test.ts porque juega decenas de partidas: así corre al mismo tiempo que las demás.
const gente = (n: number, cpu = false) => Array.from({ length: n }, (_, i) => ({ id: "j" + i, nombre: "J" + i, personaje: "iron-man", cpu }));

describe("arena: transformaciones", () => {
  it("la CPU se transforma y ninguna forma gana de más", () => {
    const veces: Record<string, number> = {}, gana: Record<string, number> = { hulk: 0, odin: 0, fuego: 0, nada: 0 }, N = 40; let segs = 0;
    for (let s = 1; s <= N; s++) {
      const F: (Forma | null)[] = ["hulk", "odin", "fuego", null, null, null, null, null], e = crearArena(gente(8, true).map((g, i) => { const f = F[(i + s) % 8]!; return { ...g, forma: f, poder: { clase: "rayo" as Clase } }; }), s); let n = 0;
      while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) if (x.k === "forma" && x.si) veces[x.f] = (veces[x.f] ?? 0) + 1; e.eventos.length = 0; } expect(e.fase).toBe("fin"); segs += e.t / 1000; const g = e.jugadores.find(j => j.id === e.ganador); if (g) gana[g.forma ?? "nada"]!++;
    }
    console.log(`arena formas CPU en ${N} partidas: ${JSON.stringify(veces)} · ganan ${JSON.stringify(gana)} (parejo sería ${N / 8} cada forma) · ${Math.round(segs / N)} s`); for (const f of ["hulk", "odin", "fuego"]) { expect(veces[f], f).toBeGreaterThan(3); expect(gana[f], f).toBeLessThan(N / 3); }
  }, 60000);
});
