// Trivia ALV (Elías, 16 dic): cuatro opciones, 2 puntos por acertar y 1 extra al primero.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS, TEMAS_TRIVIA } from "../content/catalogo";
import { armarArranque, claveTurno } from "./nucleo";
import { aplicar, crearPartida, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import type { Configuracion } from "./types";
import { vistaPublica } from "./vistas";

const jugadores = ["Ana", "Beto", "Caro", "Dani"].map((nombre, i) => ({ id: `j${i}`, nombre }));
const cfg = (extra: Partial<Configuracion> = {}): Configuracion => ({ jugadores, lugar: "interior", intensidad: 2, dificultad: 2, adulto: false, drunk: false, ...extra });
const juego = JUEGOS.find(j => j.id === "trivia")!;
let n = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `t${++n}` } as Accion, CONTENIDO);
const carta = (e: EstadoPartida) => CONTENIDO.cartas.find(c => c.id === e.carta!.id)!;
const opciones = (e: EstadoPartida) => (e.seleccion as { opciones: string[] }).opciones;
const buena = (e: EstadoPartida) => opciones(e).indexOf(carta(e).opciones![0]!);
const mala = (e: EstadoPartida) => (buena(e) + 1) % 4;
const nueva = (c = cfg(), rondas = 5, semilla = 3) => crearPartida(juego, c, semilla, CONTENIDO, rondas);
const contesta = (e: EstadoPartida, j: string, valor: unknown) => juega(e, { tipo: "contestar", jugador: j, valor });
const revelado = (e: EstadoPartida) => e.revelado as { correcta: number; texto: string; aciertos: string[]; primero?: string; castigos?: Record<string, { texto: string }> };

describe("El banco de preguntas", () => {
  const cartas = CONTENIDO.cartas.filter(c => c.mazo.startsWith("trivia-"));
  it("tiene 8 temas con 30 preguntas y 4 opciones distintas", () => {
    expect(TEMAS_TRIVIA).toHaveLength(8);
    for (const t of TEMAS_TRIVIA) expect(cartas.filter(c => c.mazo === t.id), t.id).toHaveLength(30);
    for (const c of cartas) expect(new Set(c.opciones).size, c.id).toBe(4);
    expect(new Set(cartas.map(c => c.texto)).size).toBe(240);
  });
  it("el juego usa esos mazos", () => {
    expect(juego.mazo!.split("+")).toEqual(TEMAS_TRIVIA.map(t => t.id));
  });
});

describe("Una ronda", () => {
  it("saca una pregunta con sus cuatro opciones revueltas, sin decir cuál es", () => {
    const e = nueva();
    expect([...opciones(e)].sort()).toEqual([...carta(e).opciones!].sort());
    expect(vistaPublica(e).revelado).toBeUndefined();
    const posiciones = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(s => buena(nueva(cfg(), 5, s))));
    expect(posiciones.size).toBeGreaterThan(1);
  });
  it("2 puntos por acertar y 1 más al primero que acertó", () => {
    let e = nueva();
    e = contesta(e, "j1", mala(e));
    e = contesta(e, "j2", buena(e));
    e = contesta(e, "j0", buena(e));
    e = contesta(e, "j3", mala(e));
    e = juega(e, { tipo: "revelar" });
    expect(e.puntos).toEqual({ j0: 2, j1: 0, j2: 3, j3: 0 });
    expect(revelado(e)).toMatchObject({ correcta: buena(e), aciertos: ["j2", "j0"], primero: "j2", texto: carta(e).opciones![0] });
  });
  it("qué eligió cada quien solo se sabe al revelar", () => {
    let e = nueva();
    e = contesta(e, "j1", mala(e));
    e = contesta(e, "j2", buena(e));
    expect(JSON.stringify(vistaPublica(e))).not.toContain("elegidas");
    expect(vistaPublica(e).contestaron).toEqual(["j1", "j2"]);
    for (const j of ["j0", "j3"]) e = contesta(e, j, buena(e));
    e = juega(e, { tipo: "revelar" });
    expect((vistaPublica(e).revelado as { elegidas: unknown }).elegidas).toEqual({ j0: buena(e), j1: mala(e), j2: buena(e), j3: buena(e) });
  });
  it("en un solo teléfono no hay punto por rapidez", () => {
    let e = nueva(cfg({ trivia: { sinRapidez: true } }));
    for (const j of ["j0", "j1", "j2", "j3"]) e = contesta(e, j, buena(e));
    e = juega(e, { tipo: "revelar" });
    expect(e.puntos).toEqual({ j0: 2, j1: 2, j2: 2, j3: 2 });
    expect(revelado(e).primero).toBeUndefined();
  });
  it("no vale una respuesta que no sea de la 0 a la 3", () => {
    const e = nueva();
    for (const v of [4, -1, 1.5, "0", null]) expect(contesta(e, "j0", v).respuestas).toEqual({});
  });
  it("si se acaba el tiempo se revela con lo que haya", () => {
    let e = nueva(cfg({ temporizador: 15 }));
    expect(claveTurno(e)).toBeTruthy();
    e = contesta(e, "j3", buena(e));
    e = juega(e, { tipo: "tiempo" });
    expect(e.fase).toBe("revelada");
    expect(e.puntos).toEqual({ j0: 0, j1: 0, j2: 0, j3: 3 });
  });
  it("no repite preguntas en la partida", () => {
    let e = nueva(cfg(), 12);
    const vistas: string[] = [];
    for (let r = 0; r < 12; r++) {
      vistas.push(e.carta!.id);
      for (const j of ["j0", "j1", "j2", "j3"]) e = contesta(e, j, 0);
      e = juega(juega(e, { tipo: "revelar" }), { tipo: "siguiente" });
    }
    expect(new Set(vistas).size).toBe(12);
  });
});

describe("Temas y castigo", () => {
  it("solo salen los temas elegidos", () => {
    for (const semilla of [1, 2, 3, 4, 5]) expect(nueva(cfg({ trivia: { temas: ["trivia-musica"] } }), 5, semilla).carta!.id).toMatch(/^trivia-musica-/);
  });
  const jugarUna = (c: Configuracion) => {
    let e = nueva(c, 1);
    e = contesta(e, "j0", buena(e));
    e = contesta(e, "j1", buena(e));
    e = contesta(e, "j2", mala(e));
    e = contesta(e, "j3", mala(e));
    return juega(e, { tipo: "revelar" });
  };
  it("al final, quienes quedan al último tienen castigo si está prendido", () => {
    const e = jugarUna(cfg({ trivia: { castigo: true }, ejes: { temperatura: 1, voltaje: 1 } }));
    expect(Object.keys(revelado(e).castigos!).sort()).toEqual(["j2", "j3"]);
    expect(Object.values(revelado(e).castigos!).every(x => x.texto && !/nave|espacial|gravedad|astronaut|tripula|alien|planeta|robot/i.test(x.texto))).toBe(true);
  });
  it("cada castigado recibe uno distinto y ninguno habla de la nave ni de turnos", () => {
    for (const semilla of [1, 2, 3, 4, 5, 6]) {
      let e = nueva(cfg({ trivia: { castigo: true }, ejes: { temperatura: 1, voltaje: 1 } }), 1, semilla);
      e = contesta(e, "j0", buena(e));
      for (const j of ["j1", "j2", "j3"]) e = contesta(e, j, mala(e));
      const textos = Object.values(revelado(juega(e, { tipo: "revelar" })).castigos!).map(x => x.texto);
      expect(new Set(textos).size, textos.join(" | ")).toBe(3);
      for (const t of textos) expect(t).not.toMatch(/nave|espacial|gravedad|astronaut|aterriz|piloto|expuls|impostor|sospech|turno|te retó|la pregunta/i);
    }
  });
  it("sin la opción no hay castigo", () => {
    expect(revelado(jugarUna(cfg())).castigos).toBeUndefined();
  });
});

describe("El arranque", () => {
  it("pone 15 segundos y limpia los temas; en un solo teléfono no hay reloj", () => {
    const a = armarArranque(jugadores, "trivia", 8, 2, 9, { trivia: { temas: ["trivia-cine", "trivia-musica"], castigo: true } })!;
    expect(a.cfg.temporizador).toBe(15);
    expect(a.cfg.trivia).toEqual({ temas: ["trivia-musica"], castigo: true });
    const local = armarArranque(jugadores, "trivia", 8, 2, 9, { trivia: { sinRapidez: true } })!;
    expect(local.cfg.temporizador).toBeUndefined();
    expect(local.cfg.trivia).toEqual({ sinRapidez: true });
  });
});
