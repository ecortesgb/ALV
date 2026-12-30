import { beforeEach, describe, expect, it } from "vitest";
import { crearArena } from "./arena";
import { CAJAS, elegirMapa, escondido } from "./arena-mapa";
import { balazoObjetos, claseDe, COSAS, golpeaObjetos, pelar, sueltos, type Clase } from "./arena-rompe";

const nueva = () => crearArena([{ id: "a", nombre: "A", personaje: "x", cpu: false }], 7, 0.4, false);
const primera = (k: Clase) => CAJAS.findIndex(c => claseDe(c) === k);
const pega = (e: ReturnType<typeof nueva>, i: number, fuerza: number) => { const c = CAJAS[i]!; return golpeaObjetos(e, c.x, c.y + 0.3, c.z, 0.2, fuerza, "a"); };

describe("cosas que se rompen", () => {
  beforeEach(() => elegirMapa("valle"));
  it("acumula golpes y deja de chocar", () => {
    const e = nueva(), i = primera("arbol"), vida = COSAS.arbol.vida;
    expect(pega(e, i, vida - 1)).toBe(0); expect(e.rotas).toEqual([]);
    expect(pega(e, i, 1)).toBeGreaterThan(0); expect(e.rotas).toContain(i); expect(e.eventos.at(-1)).toMatchObject({ k: "derriba", j: "a" });
    expect(pega(e, i, 999)).toBe(0);
  });
  it("los disparos solo rompen lo frágil", () => {
    const e = nueva(), arbol = CAJAS[primera("arbol")]!, farol = CAJAS[primera("farol")]!;
    expect(balazoObjetos(e, arbol.x, 1, arbol.z, 9999)).toBe(0);
    expect(balazoObjetos(e, farol.x, 1, farol.z, COSAS.farol.vida)).toBeGreaterThan(0);
  });
  it("un arbusto roto deja de esconder, y en la partida siguiente vuelve", () => {
    const i = sueltos().findIndex(s => { const p = { x: s.x, y: 0, z: s.z }; if (s.clase !== "arbusto" || !escondido(p)) return false; pelar([sueltos().indexOf(s)]); const ya = !escondido(p); pelar([]); return ya; });
    expect(i).toBeGreaterThanOrEqual(0); expect(escondido({ x: sueltos()[i]!.x, y: 0, z: sueltos()[i]!.z })).toBe(true);
  });
  it("no rompe edificios, escaleras ni pisos", () => {
    const e = nueva(); golpeaObjetos(e, 0, 0, 0, 900, 9999);
    expect(e.rotas.length).toBeGreaterThan(50);
    for (const i of e.rotas) { const c = CAJAS[i]!; expect(["muro", "loma", "auto", "piedra", "roca"]).not.toContain(c.tipo); expect(claseDe(c)).not.toBeNull(); }
    expect(e.podadas.length).toBe(sueltos().length);
  });
  it("hay cosas que romper en los tres mapas", () => {
    for (const m of ["puerto", "mexico", "valle"]) { elegirMapa(m); expect(CAJAS.filter(c => claseDe(c)).length, m).toBeGreaterThan(10); }
    elegirMapa("mexico"); expect(sueltos().every(s => s.clase === "farol")).toBe(true);
  });
});
