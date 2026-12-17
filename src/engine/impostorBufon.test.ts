// El Bufón (Elías, 16 dic): un jugador que gana solo si logra que lo voten. Ocupa el lugar de un civil (ve la palabra),
// desde 4 jugadores y solo con la opción `bufon`; sin ella la partida se reparte igual que antes.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { aplicar, crearPartida, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import { armarArranque } from "./nucleo";
import { vistaPublica } from "./vistas";
import type { OpcionesImpostor } from "./types";

const impostorDef = JUEGOS.find(j => j.id === "impostor")!;
const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `J${i}` }));
let k = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `b${++k}` } as Accion, CONTENIDO);

function partida(n: number, semilla: number, nave: Partial<OpcionesImpostor> = {}) {
  const a = armarArranque(gente(n), "impostor", 8, 2, semilla, { impostor: { cantidad: 1, tema: null, nave: true, bufon: true, ...nave } })!;
  return crearPartida(impostorDef, a.cfg, a.semilla, CONTENIDO, a.rondas);
}
const quienes = (e: EstadoPartida, rol: string) => Object.entries(e.privado).filter(([, p]) => (p as { rol: string }).rol === rol).map(([j]) => j);
/** Una vuelta completa en la que todos votan por `objetivo`. */
function expulsan(e: EstadoPartida, objetivo: string) {
  for (const j of vistaPublica(e).impostor!.orden) e = juega(e, { tipo: "pista", jugador: j, texto: `dice ${j}` });
  const otro = vistaPublica(e).esperados.find(j => j !== objetivo)!;
  for (const j of vistaPublica(e).esperados) e = juega(e, { tipo: "contestar", jugador: j, valor: j === objetivo ? otro : objetivo });
  return juega(e, { tipo: "revelar" });
}
type Rev = { fin: string | null; palabra?: string; impostores?: string[]; bufon?: string; castigos?: Record<string, unknown> };
const rev = (e: EstadoPartida) => e.revelado as Rev;
const todos = (e: EstadoPartida) => Object.keys(e.privado).sort();

describe("El Bufón", () => {
  it("con 4 jugadores reparte un bufón que ve la palabra, sin quitar impostores", () => {
    const e = partida(4, 3);
    expect(quienes(e, "bufon")).toHaveLength(1);
    expect(quienes(e, "impostor")).toHaveLength(1);
    expect(quienes(e, "civil")).toHaveLength(2);
    const palabra = (j: string) => (e.privado[j] as { palabra?: string }).palabra;
    expect(palabra(quienes(e, "bufon")[0]!)).toBe(palabra(quienes(e, "civil")[0]!));
  });

  it("con 3 jugadores no hay bufón", () => {
    expect(quienes(partida(3, 3), "bufon")).toHaveLength(0);
  });

  it("apagado, no hay bufón y los impostores salen igual que con él", () => {
    const sin = partida(5, 7, { bufon: false }), con = partida(5, 7);
    expect(quienes(sin, "bufon")).toHaveLength(0);
    expect(quienes(sin, "impostor")).toEqual(quienes(con, "impostor"));
  });

  it("si lo sacan gana él solo, con 5 puntos, y todos los demás cumplen castigo", () => {
    const e0 = partida(5, 11);
    const bufon = quienes(e0, "bufon")[0]!;
    const e = expulsan(e0, bufon);
    expect(rev(e)).toMatchObject({ fin: "bufon", bufon, impostores: quienes(e0, "impostor") });
    expect(rev(e).palabra).toBeTruthy();
    expect(e.puntos[bufon]).toBe(5);
    for (const j of quienes(e0, "civil")) expect(e.puntos[j]).toBe(0);
    for (const j of quienes(e0, "impostor")) expect(e.puntos[j]).toBe(1); // sobrevivió la votación
    expect(Object.keys(rev(e).castigos!).sort()).toEqual(todos(e0).filter(j => j !== bufon));
    expect(juega(e, { tipo: "siguiente" }).fase).toBe("terminada");
  });

  it("acaba y se revela aunque la partida no revele a los expulsados", () => {
    const e0 = partida(5, 11, { revelar: false });
    const e = expulsan(e0, quienes(e0, "bufon")[0]!);
    expect(rev(e).fin).toBe("bufon");
    expect(rev(e).bufon).toBe(quienes(e0, "bufon")[0]);
  });

  it("si ganan los civiles, el bufón no cobra premio y cumple castigo con los impostores", () => {
    const e0 = partida(5, 11);
    const bufon = quienes(e0, "bufon")[0]!, imp = quienes(e0, "impostor")[0]!;
    const e = expulsan(e0, imp);
    expect(rev(e).fin).toBe("civiles");
    expect(e.puntos[bufon]).toBe(1); // solo el punto por votar bien
    for (const j of quienes(e0, "civil")) expect(e.puntos[j]).toBe(4);
    expect(Object.keys(rev(e).castigos!).sort()).toEqual([bufon, imp].sort());
    expect(rev(e).bufon).toBe(bufon);
  });

  it("si ganan los impostores, el bufón tampoco cobra", () => {
    let e = partida(4, 5);
    const bufon = quienes(e, "bufon")[0]!, [c1, c2] = quienes(e, "civil");
    e = expulsan(e, c1!);
    expect(rev(e).fin).toBeNull();
    expect(rev(e).bufon).toBeUndefined(); // mientras sigue, no se dice quién es
    e = juega(e, { tipo: "siguiente" });
    e = expulsan(e, c2!);
    expect(rev(e).fin).toBe("impostores");
    expect(e.puntos[bufon]).toBe(0);
    expect(Object.keys(rev(e).castigos!)).toContain(bufon);
  });

  it("con la última oportunidad, al fallar el impostor el bufón no cobra y cumple castigo", () => {
    const e0 = partida(5, 11, { adivina: true });
    const bufon = quienes(e0, "bufon")[0]!, imp = quienes(e0, "impostor")[0]!;
    let e = expulsan(e0, imp);
    e = juega(e, { tipo: "saltar" } as AccionSinId);
    expect(rev(e)).toMatchObject({ fin: "civiles", bufon });
    expect(e.puntos[bufon]).toBe(1);
    expect(Object.keys(rev(e).castigos!).sort()).toEqual([bufon, imp].sort());
  });
});
