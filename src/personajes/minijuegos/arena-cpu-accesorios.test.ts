import { describe, expect, it } from "vitest";
import { crearArena, pasoArena, PASO } from "./arena";

// Aparte de arena.test.ts porque juega decenas de partidas: así corre al mismo tiempo que las demás.
const gente = (n: number, cpu = false) => Array.from({ length: n }, (_, i) => ({ id: "j" + i, nombre: "J" + i, personaje: "iron-man", cpu }));

describe("arena: disparo propio, mochila y accesorios", () => {
  it("la CPU usa todo y la mochila no decide la partida", () => {
    let pym = 0, bat = 0, cuelga = 0, con = 0; const N = 40; for (let s = 1; s <= N; s++) { const e = crearArena(gente(8, true).map((g, i) => ({ ...g, mochila: i % 2 === 0, cable: i % 4 === 1 })), s); let n = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) { if (x.k === "pym") pym++; if (x.k === "tiro" && x.arma === "batarang") bat++; } e.eventos.length = 0; cuelga += e.jugadores.filter(j => j.cuelga).length * PASO; for (const j of e.jugadores) if (j.armas.length - 1 > j.cupo) throw new Error("de más"); } expect(e.fase).toBe("fin"); if (Number(e.ganador?.slice(1)) % 2 === 0) con++; }
    console.log(`arena accesorios, CPU en ${N} partidas: ${pym} Pym · ${bat} batarangs · ${Math.round(cuelga)} s colgados · gana quien trae mochila ${con}`); expect(pym).toBeGreaterThan(5); expect(bat).toBeGreaterThan(10); expect(cuelga).toBeGreaterThan(5); expect(con).toBeGreaterThan(8); expect(con).toBeLessThan(32);
  }, 60000);
});
