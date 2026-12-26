// El anfitrión que solo conduce (26 dic): la pantalla de su celular se dibuja en todos los juegos que lo permiten, sin
// ofrecerle una respuesta que el motor no le va a contar.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { puedeConducir, quienesJuegan, soloMira } from "../../app/conduzco";
import { CONTENIDO } from "../../content";
import { JUEGOS } from "../../content/catalogo";
import { armarArranque, paraPublicar } from "../../engine/nucleo";
import { aplicar, crearPartida, type EstadoPartida } from "../../engine/partida";
import { vistaPublica } from "../../engine/vistas";
import { HerramientaCelular, type MiVista } from "./celular";
import type { Publico } from "./texto";

vi.mock("react", async o => { const r = await o<typeof import("react")>(); return { ...r, useSyncExternalStore: (_: unknown, leer: () => unknown) => leer() }; });

vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
const gente = ["elias", "ana", "beto", "caro", "dani", "eva", "fer"].map(id => ({ id, nombre: id, listo: true }));
const mi: MiVista = { yo: "elias", mio: null, miRespuesta: null, miMano: [], misComodines: [], misObjetivos: {}, cuenta: false };
describe("el celular del anfitrión que solo conduce", () => {
  const juegos = JUEGOS.filter(j => puedeConducir(gente, "elias", j.id));
  it("sirve en casi todo el catálogo de mesa", () => expect(juegos.length).toBeGreaterThan(10));
  for (const j of juegos) it(j.id, () => {
    const a = armarArranque(quienesJuegan(gente, "elias", j.id, [j.id]), j.id, 3, 1, 11, {});
    if (!a) return; // pide equipos o parejas: lo decide el configurador
    let e: EstadoPartida = { ...crearPartida(j, a.cfg, a.semilla, CONTENIDO, a.rondas), control: "elias" };
    e = aplicar(e, { id: "c", tipo: "comenzar" } as never, CONTENIDO);
    expect(e.cfg.jugadores.some(x => x.id === "elias")).toBe(false);
    const v = vistaPublica(e) as unknown as Publico;
    const h = renderToStaticMarkup(createElement(HerramientaCelular, { v, mi, miembros: gente as never, mandar: async () => true, controlar: () => {} } as never));
    expect(h.length, j.id).toBeGreaterThan(20);
    // Si ve botones de contestar, tienen que ser suyos.
    if (/Elige en secreto|Contesta en secreto|Señala a alguien/.test(h)) expect(soloMira(v.motor)).toBe(true);
    if (process.env.VER) console.log(`#${j.id} [${j.motor}] espera=${v.esperados.includes("elias")} ` + h.replace(/<button[^>]*>/g, " [B:").replace(/<\/button>/g, "] ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 260));
  });
  const partida = (id: string) => {
    const a = armarArranque(quienesJuegan(gente, "elias", id, [id]), id, 3, 1, 11, {})!;
    return aplicar({ ...crearPartida(JUEGOS.find(j => j.id === id)!, a.cfg, a.semilla, CONTENIDO, a.rondas), control: "elias" }, { id: "c", tipo: "comenzar" } as never, CONTENIDO);
  };
  it("Jeopardy: la respuesta viaja solo a él", () => {
    const e = aplicar(partida("jeopardy"), { id: "n", tipo: "navidad", que: "elegir", datos: { casilla: 0 } } as never, CONTENIDO);
    const { publico, privados } = paraPublicar(e, null), r = (privados.elias as { mio: { respuesta: string } }).mio.respuesta;
    expect(r).toBeTruthy();
    expect(JSON.stringify(publico)).not.toContain(JSON.stringify(r));
    expect(JSON.stringify({ ...privados, elias: null })).not.toContain(JSON.stringify(r));
  });
  it("Reto del lugar: él marca quién ganó, y los demás no pueden", () => {
    const e = partida("reto-lugar");
    expect(vistaPublica(e).esperados).toEqual(["elias"]);
    const marca = (quien: string) => aplicar(e, { id: "m", tipo: "contestar", jugador: quien, valor: "ana" } as never, CONTENIDO);
    expect(marca("beto").respuestas).toEqual({});
    const f = aplicar(marca("elias"), { id: "r", tipo: "revelar" } as never, CONTENIDO);
    expect(f.puntos.ana).toBe(3);
    expect(f.puntos.elias).toBeUndefined();
  });
});
