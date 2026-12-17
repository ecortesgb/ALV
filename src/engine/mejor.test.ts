// La mejor respuesta (Elías, 16 dic): una pregunta divertida; todos escriben su respuesta en secreto y luego se vota la mejor.
// Cada voto a tu respuesta da 1 punto y la más votada da 1 más. No se puede votar la propia.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS, TEMAS_MEJOR } from "../content/catalogo";
import { aplicar, crearPartida, quienesContestan, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import type { Configuracion } from "./types";
import { vistaJugador, vistaPublica } from "./vistas";

const jugadores = ["Ana", "Beto", "Caro", "Dani"].map((nombre, i) => ({ id: `j${i}`, nombre }));
const cfg = (extra: Partial<Configuracion> = {}): Configuracion => ({ jugadores, lugar: "interior", intensidad: 2, dificultad: 2, adulto: false, drunk: false, ...extra });
const juego = JUEGOS.find(j => j.id === "mejor-respuesta")!;
let n = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `m${++n}` } as Accion, CONTENIDO);
const contesta = (e: EstadoPartida, j: string, valor: unknown) => juega(e, { tipo: "contestar", jugador: j, valor });
const nueva = (c = cfg(), rondas = 3, semilla = 5) => crearPartida(juego, c, semilla, CONTENIDO, rondas);
const opciones = (e: EstadoPartida) => ((e.seleccion as { opciones?: string[] } | undefined)?.opciones ?? []);
const idx = (e: EstadoPartida, t: string) => opciones(e).indexOf(t);
const escriben = (e: EstadoPartida, textos: Record<string, string>) => Object.entries(textos).reduce((x, [j, t]) => contesta(x, j, t), e);
const aVotar = (e: EstadoPartida = nueva()) => escriben(e, { j0: "Respuesta de Ana", j1: "Respuesta de Beto", j2: "Respuesta de Caro", j3: "Respuesta de Dani" });
type Rev = { opciones: { texto: string; autores: string[]; votos: string[] }[]; ganadoras: number[] };
const revelado = (e: EstadoPartida) => e.revelado as Rev;

describe("El banco de preguntas", () => {
  const cartas = CONTENIDO.cartas.filter(c => c.mazo.startsWith("mejor-"));
  it("tiene 4 temas con 12 preguntas cada uno, todas distintas", () => {
    expect(TEMAS_MEJOR).toHaveLength(4);
    for (const t of TEMAS_MEJOR) expect(cartas.filter(c => c.mazo === t.id), t.id).toHaveLength(12);
    expect(new Set(cartas.map(c => c.texto)).size).toBe(cartas.length);
  });
  it("el juego usa esos mazos y pide 3 jugadores como mínimo", () => {
    expect(juego.mazo!.split("+")).toEqual(TEMAS_MEJOR.map(t => t.id));
    expect(juego.minJugadores).toBe(3);
  });
});

describe("Escribir y votar", () => {
  it("todos escriben en secreto y la votación abre cuando acaban, sin decir de quién es cada una", () => {
    let e = nueva();
    expect(quienesContestan(e)).toEqual(["j0", "j1", "j2", "j3"]);
    e = escriben(e, { j0: "Una", j1: "Dos", j2: "Tres" });
    expect(opciones(e)).toEqual([]);
    e = contesta(e, "j3", "Cuatro");
    expect([...opciones(e)].sort()).toEqual(["Cuatro", "Dos", "Tres", "Una"]);
    expect(e.respuestas).toEqual({});
    expect(JSON.stringify(vistaPublica(e))).not.toContain("autores");
  });
  it("no acepta vacío ni más de 40 letras", () => {
    const e = nueva();
    expect(contesta(e, "j0", "  ").respuestas).toEqual({});
    expect(contesta(e, "j0", "x".repeat(41)).respuestas).toEqual({});
  });
  it("cada quien sabe cuál es la suya y no puede votarla", () => {
    const e = aVotar();
    expect((vistaJugador(e, "j1").mio as { propia: number }).propia).toBe(idx(e, "Respuesta de Beto"));
    expect(contesta(e, "j1", idx(e, "Respuesta de Beto")).respuestas).toEqual({});
    expect(contesta(e, "j1", idx(e, "Respuesta de Caro")).respuestas).toEqual({ j1: idx(e, "Respuesta de Caro") });
  });
  it("dos respuestas iguales son una sola opción y las dos personas cobran por ella", () => {
    let e = escriben(nueva(), { j0: "La misma", j1: "la  misma", j2: "Otra", j3: "Más" });
    expect(opciones(e)).toHaveLength(3);
    e = contesta(e, "j2", idx(e, "La misma"));
    e = contesta(e, "j3", idx(e, "La misma"));
    e = contesta(e, "j0", idx(e, "Otra"));
    e = contesta(e, "j1", idx(e, "Otra"));
    e = juega(e, { tipo: "revelar" });
    // «La misma»: 2 votos para j0 y para j1; «Otra»: 2 votos para j2. Empatan: las dos ganan 1 más.
    expect(e.puntos).toEqual({ j0: 3, j1: 3, j2: 3, j3: 0 });
  });
  it("«seguir sin» pasa a votar con las que ya llegaron", () => {
    const e = juega(escriben(nueva(), { j0: "Una", j1: "Dos" }), { tipo: "seguir-sin" });
    expect(opciones(e)).toHaveLength(2);
  });
});

describe("Puntos", () => {
  it("1 por voto y 1 más a la más votada", () => {
    let e = aVotar();
    e = contesta(e, "j0", idx(e, "Respuesta de Caro"));
    e = contesta(e, "j1", idx(e, "Respuesta de Caro"));
    e = contesta(e, "j2", idx(e, "Respuesta de Dani"));
    e = contesta(e, "j3", idx(e, "Respuesta de Caro"));
    e = juega(e, { tipo: "revelar" });
    expect(e.puntos).toEqual({ j0: 0, j1: 0, j2: 4, j3: 1 });
    const r = revelado(e);
    expect(r.ganadoras).toEqual([idx(e, "Respuesta de Caro")]);
    expect(r.opciones[idx(e, "Respuesta de Caro")]).toEqual({ texto: "Respuesta de Caro", autores: ["j2"], votos: ["j0", "j1", "j3"] });
  });
  it("en empate, todas las más votadas ganan el punto extra", () => {
    let e = aVotar();
    e = contesta(e, "j0", idx(e, "Respuesta de Beto"));
    e = contesta(e, "j1", idx(e, "Respuesta de Caro"));
    e = contesta(e, "j2", idx(e, "Respuesta de Beto"));
    e = contesta(e, "j3", idx(e, "Respuesta de Caro"));
    e = juega(e, { tipo: "revelar" });
    expect(e.puntos).toEqual({ j0: 0, j1: 3, j2: 3, j3: 0 });
    expect(revelado(e).ganadoras).toHaveLength(2);
  });
  it("quien no vota no suma, aunque su respuesta haya recibido votos", () => {
    let e = aVotar();
    e = contesta(e, "j0", idx(e, "Respuesta de Beto"));
    e = contesta(e, "j1", idx(e, "Respuesta de Caro"));
    e = juega(e, { tipo: "seguir-sin" });
    expect(e.fase).toBe("revelada");
    // Las dos respuestas empatan con 1 voto (cada una gana 1 más), pero Caro no votó: no cobra.
    expect(e.puntos).toEqual({ j0: 0, j1: 2, j2: 0, j3: 0 });
  });
  it("la ronda siguiente vuelve a empezar escribiendo", () => {
    let e = aVotar();
    e = contesta(e, "j0", idx(e, "Respuesta de Beto"));
    e = juega(e, { tipo: "seguir-sin" });
    e = juega(e, { tipo: "siguiente" });
    expect(e.ronda).toBe(2);
    expect(opciones(e)).toEqual([]);
    expect(e.respuestas).toEqual({});
  });
});
