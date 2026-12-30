import { describe, expect, it } from "vitest";
import { REGLAS, type ReglasArena } from "../../content/arenaReglas";
import { crearArena, pasoArena } from "./arena";
import { aQuienVer, conductor, cuerpoDe, relevar, RELEVO, revancha, REVANCHA, type Conduce } from "./arena-final";

/** Ana y un CPU contra Beto y un CPU, ya en tierra. */
const arena = (reglas: Partial<ReglasArena> = {}) => {
  const e = crearArena([["ana", 0], ["cpu0", 0], ["beto", 1], ["cpu1", 1]].map(([id, equipo]) => ({ id: id as string, nombre: id as string, personaje: "x", cpu: (id as string).startsWith("cpu"), equipo: equipo as number })), 7, 0.4, false, true, { ...REGLAS, ...reglas });
  while (e.fase === "cuenta") pasoArena(e);
  return { e, r: new Map() as Conduce, esperas: new Map<string, number>(), j: (id: string) => e.jugadores.find(x => x.id === id)! };
};

describe("arena 2: fin", () => {
  it("en equipo no se ve a un rival mientras viva un compañero, y sin equipo vivo a cualquiera", () => {
    const l = [{ id: "a", vivo: false }, { id: "b", vivo: true }, { id: "c", vivo: true }];
    expect(aQuienVer(l, j => j.id === "a" || j.id === "b").map(j => j.id)).toEqual(["b"]);
    expect(aQuienVer(l, j => j.id === "a").map(j => j.id)).toEqual(["b", "c"]);
  });
  it("el relevo solo toma compañeros del CPU, cambia quién maneja y deja los cuerpos igual", () => {
    const { e, r, esperas, j } = arena();
    expect(relevar(e, r, esperas, "ana", "cpu1")).toBe(false); // rival
    expect(relevar(e, r, esperas, "ana", "beto")).toBe(false); // persona
    expect(relevar(e, r, esperas, "ana", "cpu0")).toBe(true);
    expect(cuerpoDe(r, "ana")).toBe("cpu0"); expect(conductor(r, "ana")).toBe("cpu0"); expect(j("cpu0").cpu).toBe(true);
    expect(relevar(e, r, esperas, "ana", "ana")).toBe(false); // en vida, 20 s de espera
    e.t += RELEVO.espera; expect(relevar(e, r, esperas, "ana", "ana")).toBe(true); expect(r.size).toBe(0);
  });
  it("muerto entra sin espera; con relevo apagado, nunca; noqueado en vida, tampoco", () => {
    const a = arena(); a.esperas.set("ana", 1e9); a.j("ana").vivo = false;
    expect(relevar(a.e, a.r, a.esperas, "ana", "cpu0")).toBe(true);
    const b = arena({ relevo: "no" }); b.j("ana").vivo = false; expect(relevar(b.e, b.r, b.esperas, "ana", "cpu0")).toBe(false);
    const c = arena(); c.j("ana").noq = true; expect(relevar(c.e, c.r, c.esperas, "ana", "cpu0")).toBe(false);
  });
  it("la revancha espera a todos o 20 s, y sin quien lleva la partida se cierra", () => {
    const si = new Set(["ana"]), tarde = REVANCHA.plazo;
    expect(revancha(["ana", "beto"], si, ["ana"], 1000)).toBe("espera");
    expect(revancha(["ana", "beto"], si, ["ana"], 10000)).toBe("espera");
    expect(revancha(["ana", "beto"], si, ["ana"], tarde)).toBe("empieza");
    expect(revancha(["ana"], si, ["ana"], REVANCHA.minimo)).toBe("empieza");
    expect(revancha(["ana", "beto"], new Set(["beto"]), ["ana"], tarde)).toBe("cierra");
    expect(revancha(["ana"], new Set(), [], tarde)).toBe("cierra");
    expect(revancha([], new Set(), [], 0)).toBe("cierra");
  });
});
