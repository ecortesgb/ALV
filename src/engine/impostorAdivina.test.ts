// «El impostor adivina» (Elías, 16 dic): si atrapan al último impostor, todavía puede ganar acertando la palabra
// entre varias de su misma categoría. Solo con la opción `adivina`; sin ella la partida es igual que antes.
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
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `a${++k}` } as Accion, CONTENIDO);

function partida(n: number, semilla: number, nave: Partial<OpcionesImpostor> = {}) {
  const a = armarArranque(gente(n), "impostor", 8, 2, semilla, { impostor: { cantidad: 1, tema: null, nave: true, adivina: true, ...nave } })!;
  return crearPartida(impostorDef, a.cfg, a.semilla, CONTENIDO, a.rondas);
}
const quienes = (e: EstadoPartida, rol: string) => Object.entries(e.privado).filter(([, p]) => (p as { rol: string }).rol === rol).map(([j]) => j);
const palabraDe = (e: EstadoPartida) => (e.privado[quienes(e, "civil")[0]!] as { palabra: string }).palabra;
/** Una vuelta completa en la que todos los civiles votan por `objetivo`. */
function expulsan(e: EstadoPartida, objetivo: string) {
  for (const j of vistaPublica(e).impostor!.orden) e = juega(e, { tipo: "pista", jugador: j, texto: `dice ${j}` });
  const otro = vistaPublica(e).esperados.find(j => j !== objetivo)!;
  for (const j of vistaPublica(e).esperados) e = juega(e, { tipo: "contestar", jugador: j, valor: j === objetivo ? otro : objetivo });
  return juega(e, { tipo: "revelar" });
}
type Rev = { fin: string | null; palabra?: string; impostores?: string[]; castigos?: Record<string, unknown>; adivina?: { jugador: string; opciones: string[]; eleccion?: string; acierto?: boolean } };
const rev = (e: EstadoPartida) => e.revelado as Rev;

describe("El impostor adivina", () => {
  it("al atrapar al último impostor queda pendiente, sin decir la palabra ni repartir premio", () => {
    const e0 = partida(5, 11);
    const imp = quienes(e0, "impostor")[0]!;
    const e = expulsan(e0, imp);
    const r = rev(e);
    expect(r.fin).toBeNull();
    expect(r.palabra).toBeUndefined();
    expect(r.impostores).toBeUndefined();
    expect(r.castigos).toBeUndefined();
    expect(r.adivina!.jugador).toBe(imp);
    expect(r.adivina!.opciones).toContain(palabraDe(e0));
    expect(r.adivina!.opciones.length).toBe(6);
    expect(new Set(r.adivina!.opciones).size).toBe(6);
    // Solo el punto de quien votó bien; el premio final espera.
    for (const j of quienes(e0, "civil")) expect(e.puntos[j]).toBe(1);
    expect(e.puntos[imp]).toBe(0);
  });

  it("no se puede pasar de ronda sin resolverlo", () => {
    const e0 = partida(5, 11);
    const e = expulsan(e0, quienes(e0, "impostor")[0]!);
    expect(juega(e, { tipo: "siguiente" })).toBe(e);
  });

  it("si acierta, gana el impostor y se lleva el premio", () => {
    const e0 = partida(5, 11);
    const imp = quienes(e0, "impostor")[0]!;
    const e = juega(expulsan(e0, imp), { tipo: "contestar", jugador: imp, valor: palabraDe(e0) });
    expect(rev(e)).toMatchObject({ fin: "impostores", palabra: palabraDe(e0), impostores: [imp], adivina: { eleccion: palabraDe(e0), acierto: true } });
    expect(e.puntos[imp]).toBe(5);
    for (const j of quienes(e0, "civil")) expect(e.puntos[j]).toBe(1);
    expect(Object.keys(rev(e).castigos!).sort()).toEqual(quienes(e0, "civil").sort());
    expect(juega(e, { tipo: "siguiente" }).fase).toBe("terminada");
  });

  it("si falla, ganan los civiles", () => {
    const e0 = partida(5, 11);
    const imp = quienes(e0, "impostor")[0]!;
    const pendiente = expulsan(e0, imp);
    const mala = rev(pendiente).adivina!.opciones.find(p => p !== palabraDe(e0))!;
    const e = juega(pendiente, { tipo: "contestar", jugador: imp, valor: mala });
    expect(rev(e)).toMatchObject({ fin: "civiles", adivina: { acierto: false } });
    for (const j of quienes(e0, "civil")) expect(e.puntos[j]).toBe(4);
    expect(e.puntos[imp]).toBe(0);
    expect(Object.keys(rev(e).castigos!)).toEqual([imp]);
  });

  it("solo contesta el impostor atrapado, una vez y con una de las opciones", () => {
    const e0 = partida(5, 11);
    const imp = quienes(e0, "impostor")[0]!;
    const e = expulsan(e0, imp);
    expect(juega(e, { tipo: "contestar", jugador: quienes(e0, "civil")[0]!, valor: palabraDe(e0) })).toBe(e);
    expect(juega(e, { tipo: "contestar", jugador: imp, valor: "cualquier cosa" })).toBe(e);
    const hecho = juega(e, { tipo: "contestar", jugador: imp, valor: palabraDe(e0) });
    expect(juega(hecho, { tipo: "contestar", jugador: imp, valor: palabraDe(e0) })).toBe(hecho);
  });

  it("el anfitrión puede saltarlo y cuenta como fallo", () => {
    const e0 = partida(5, 11);
    const e = juega(expulsan(e0, quienes(e0, "impostor")[0]!), { tipo: "saltar" });
    expect(rev(e)).toMatchObject({ fin: "civiles", adivina: { acierto: false } });
  });

  it("sin la opción, atraparlo termina como antes", () => {
    const e0 = partida(5, 11, { adivina: false });
    const e = expulsan(e0, quienes(e0, "impostor")[0]!);
    expect(rev(e).fin).toBe("civiles");
    expect(rev(e).adivina).toBeUndefined();
  });

  it("si sale un civil no hay última oportunidad", () => {
    const e0 = partida(6, 11);
    const e = expulsan(e0, quienes(e0, "civil")[0]!);
    expect(rev(e).adivina).toBeUndefined();
  });

  it("con dos impostores solo se ofrece al atrapar al último", () => {
    const e0 = partida(7, 5, { cantidad: 2 });
    const [a, b] = quienes(e0, "impostor") as [string, string];
    const primera = expulsan(e0, a);
    expect(rev(primera).adivina).toBeUndefined();
    const segunda = expulsan(juega(primera, { tipo: "siguiente" }), b);
    expect(rev(segunda).adivina!.jugador).toBe(b);
  });
});
