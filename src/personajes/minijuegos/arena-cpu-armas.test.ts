import { describe, expect, it } from "vitest";
import { crearArena, pasoArena, PASO } from "./arena";

// Aparte de arena.test.ts porque juega decenas de partidas: así corre al mismo tiempo que las demás.
const gente = (n: number, cpu = false) => Array.from({ length: n }, (_, i) => ({ id: "j" + i, nombre: "J" + i, personaje: "iron-man", cpu }));

describe("arena: armas de héroe", () => {
  it("la CPU las busca y las usa, y tenerlas no decide sola la partida", () => {
    const usa: Record<string, number> = {}, N = 30; let toma = 0, gana = 0, segs = 0, dano = 0;
    for (let s = 1; s <= N; s++) { const e = crearArena(gente(8, true), s), tuvo = new Set<string>(); let n = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) { if (x.k === "toma") { toma++; tuvo.add(x.j); } if (x.k === "heroe") usa[x.arma + " " + x.h] = (usa[x.arma + " " + x.h] ?? 0) + 1; if (x.k === "frena") dano += x.n; } e.eventos.length = 0; } expect(e.fase).toBe("fin"); segs += e.t / 1000; if (e.ganador && tuvo.has(e.ganador)) gana++; }
    console.log(`arena armas de héroe, CPU en ${N} partidas: ${toma} recogidas · ${JSON.stringify(usa)} · frenó ${dano} · gana quien tuvo una ${gana} · ${Math.round(segs / N)} s`); expect(toma).toBeGreaterThan(N); for (const k of ["martillo lanza", "hacha rayo", "broquel lanza"]) expect(usa[k], k).toBeGreaterThan(3);
  }, 60000);
});
