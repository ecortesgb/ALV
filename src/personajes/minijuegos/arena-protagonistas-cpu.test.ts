import { expect, it } from "vitest";
import { crearArena, pasoArena, PASO, vistaDe } from "./arena";
import { REGLAS } from "../../content/arenaReglas";
import { PROTA, type Prota } from "./arena-protagonistas";

it("CPU: cada protagonista usa su poder y su definitiva, las partidas acaban y nadie gana de más", () => {
  const l = Object.keys(PROTA) as Prota[], K = l.length, cuenta: Record<string, { juega: number; gana: number; bajas: number }> = {}, usos: Record<string, number> = {}, N = 124; let largo = 0;
  for (let s = 0; s < N; s++) { // siete protagonistas y siete normales; los protagonistas rotan
    const e = crearArena(Array.from({ length: 14 }, (_, i) => { const p = i % 2 ? null : l[(s * 7 + i / 2) % K]!; return { id: p ?? "otro" + i, nombre: "", personaje: "x", cpu: true, prota: p, poder: { clase: (["rayo", "bomba", "onda", "escudo", "rapido", "hielo", "fuerza"] as const)[i >> 1]! } }; }), s + 1, 0.4, true, false, { ...REGLAS, espera: "0" }); let n = 0;
    while (e.fase !== "fin" && n++ < 620 / PASO) { const c = e.jugadores.find(j => j.prota === "optico"), apagado = !c?.activo; pasoArena(e); if (c?.activo && apagado) usos.laser = (usos.laser ?? 0) + 1; /* su rayo se prende, no se lanza */ for (const x of e.eventos) if (x.k === "poder" || (x.k === "forma" && x.si)) { const k = x.k === "poder" ? x.c : x.f; usos[k] = (usos[k] ?? 0) + 1; } e.eventos.length = 0; if (n % 120 === 0) largo = Math.max(largo, JSON.stringify(vistaDe(e, [])).length); }
    expect(e.fase).toBe("fin"); for (const j of e.jugadores) { const c = cuenta[j.prota ?? "otro"] ??= { juega: 0, gana: 0, bajas: 0 }; c.juega++; c.bajas += j.bajas; if (j.id === e.ganador) c.gana++; }
  }
  console.log(`protagonistas en ${N} partidas con CPU`, JSON.stringify({ cuenta, usos, largo }));
  for (const k of l) { expect(usos[PROTA[k].clase]! / cuenta[k]!.juega, k).toBeGreaterThan(k === "flash" ? 0.2 : 0.33); /* el de Flash es para escapar */ expect(usos[PROTA[k].forma], k).toBeGreaterThan(0); expect(cuenta[k]!.gana / cuenta[k]!.juega, k).toBeLessThan(0.45); } expect(largo).toBeLessThan(12000);
}, 240000);
