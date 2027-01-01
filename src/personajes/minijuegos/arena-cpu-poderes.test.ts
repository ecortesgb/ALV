import { describe, expect, it } from "vitest";
import { crearArena, pasoArena, PASO } from "./arena";
import { PODER, type Clase } from "./arena-poderes";

// Aparte de arena.test.ts porque juega decenas de partidas: así corre al mismo tiempo que las demás.
const gente = (n: number, cpu = false) => Array.from({ length: n }, (_, i) => ({ id: "j" + i, nombre: "J" + i, personaje: "iron-man", cpu }));

describe("arena: poderes", () => {
  it("la CPU los usa todos", () => {
    const usos: Record<string, number> = {}; const l = (Object.keys(PODER) as Clase[]).filter(k => k !== "laser");
    for (let s = 1; s <= 50; s++) { const e = crearArena(gente(8, true).map((g, i) => ({ ...g, poder: { clase: l[(s * 8 + i) % l.length]! } })), s); let n = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) if (x.k === "poder") usos[x.c] = (usos[x.c] ?? 0) + 1; e.eventos.length = 0; } expect(e.fase).toBe("fin"); }
    console.log("arena poderes CPU en 50 partidas de ocho:", JSON.stringify(usos)); for (const k of l) expect(usos[k], k).toBeGreaterThan(0);
  }, 60000);
});
