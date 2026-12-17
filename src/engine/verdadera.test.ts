// La verdadera (Elías, 16 dic): un dato con un hueco; todos inventan una respuesta falsa y luego se vota cuál es la verdadera.
// Acertar da 2 y cada voto que recibe tu falsa da 1. Quién escribió cada falsa no se sabe hasta revelar.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS, TEMAS_VERDADERA } from "../content/catalogo";
import { aplicar, crearPartida, normalizar, quienesContestan, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import type { Configuracion } from "./types";
import { vistaJugador, vistaPublica } from "./vistas";

const jugadores = ["Ana", "Beto", "Caro", "Dani"].map((nombre, i) => ({ id: `j${i}`, nombre }));
const cfg = (extra: Partial<Configuracion> = {}): Configuracion => ({ jugadores, lugar: "interior", intensidad: 2, dificultad: 2, adulto: false, drunk: false, ...extra });
const juego = JUEGOS.find(j => j.id === "verdadera")!;
let n = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `v${++n}` } as Accion, CONTENIDO);
const contesta = (e: EstadoPartida, j: string, valor: unknown) => juega(e, { tipo: "contestar", jugador: j, valor });
const nueva = (c = cfg(), rondas = 3, semilla = 5) => crearPartida(juego, c, semilla, CONTENIDO, rondas);
const real = (e: EstadoPartida) => CONTENIDO.cartas.find(c => c.id === e.carta!.id)!.opciones![0]!;
const opciones = (e: EstadoPartida) => ((e.seleccion as { opciones?: string[] } | undefined)?.opciones ?? []);
const idx = (e: EstadoPartida, t: string) => opciones(e).indexOf(t);
const escriben = (e: EstadoPartida, textos: Record<string, string>) => Object.entries(textos).reduce((x, [j, t]) => contesta(x, j, t), e);
/** Todos escriben una falsa distinta y la partida queda en la votación. */
const aVotar = (e: EstadoPartida = nueva()) => escriben(e, { j0: "Falsa de Ana", j1: "Falsa de Beto", j2: "Falsa de Caro", j3: "Falsa de Dani" });
type Rev = { texto: string; correcta: number; opciones: { texto: string; autores: string[]; votos: string[] }[]; aciertos: string[] };
const revelado = (e: EstadoPartida) => e.revelado as Rev;

describe("El banco de datos", () => {
  const cartas = CONTENIDO.cartas.filter(c => c.mazo.startsWith("verdadera-"));
  it("tiene 6 temas con 10 datos, cada uno con un hueco y una sola respuesta real", () => {
    expect(TEMAS_VERDADERA).toHaveLength(6);
    for (const t of TEMAS_VERDADERA) expect(cartas.filter(c => c.mazo === t.id), t.id).toHaveLength(10);
    for (const c of cartas) {
      expect(c.opciones, c.id).toHaveLength(1);
      expect(c.texto, c.id).toContain("___");
    }
    expect(new Set(cartas.map(c => c.texto)).size).toBe(cartas.length);
  });
  it("el juego usa esos mazos y pide 3 jugadores como mínimo", () => {
    expect(juego.mazo!.split("+")).toEqual(TEMAS_VERDADERA.map(t => t.id));
    expect(juego.minJugadores).toBe(3);
  });
});

describe("Escribir", () => {
  it("todos escriben su falsa en secreto y la votación no abre hasta que acaban", () => {
    let e = nueva();
    expect(e.carta!.texto).toContain("___");
    expect(quienesContestan(e)).toEqual(["j0", "j1", "j2", "j3"]);
    e = contesta(e, "j0", "Una mentira");
    expect(opciones(e)).toEqual([]);
    expect(vistaPublica(e).contestaron).toEqual(["j0"]);
    e = escriben(e, { j1: "Otra", j2: "Otra más" });
    expect(opciones(e)).toEqual([]);
  });
  it("no acepta un texto vacío ni uno de más de 40 letras", () => {
    const e = nueva();
    expect(contesta(e, "j0", "   ").respuestas).toEqual({});
    expect(contesta(e, "j0", "x".repeat(41)).respuestas).toEqual({});
    expect(contesta(e, "j0", 7).respuestas).toEqual({});
  });
  it("pasa a votar con las que ya escribieron cuando el anfitrión toca «seguir sin»", () => {
    let e = escriben(nueva(), { j0: "Una", j1: "Dos" });
    e = juega(e, { tipo: "seguir-sin" });
    expect(opciones(e)).toHaveLength(3);
    expect(e.fase).toBe("contestando");
  });
  it("«revelar» no salta la votación mientras se escribe", () => {
    const e = nueva();
    expect(juega(e, { tipo: "revelar" }).fase).toBe("contestando");
    expect(opciones(juega(escriben(e, { j0: "Una" }), { tipo: "revelar" }))).toEqual([]);
  });
});

describe("Votar", () => {
  it("las opciones son la verdadera y las falsas, revueltas, y la vista pública no dice quién escribió cuál", () => {
    const e = aVotar();
    const op = opciones(e);
    expect([...op].sort()).toEqual([real(e), "Falsa de Ana", "Falsa de Beto", "Falsa de Caro", "Falsa de Dani"].sort());
    expect(JSON.stringify(vistaPublica(e))).not.toContain("autores");
    expect(vistaPublica(e).revelado).toBeUndefined();
    expect(quienesContestan(e)).toEqual(["j0", "j1", "j2", "j3"]);
    expect(e.respuestas).toEqual({});
  });
  it("cada quien sabe cuál es la suya y los demás no la ven en su vista", () => {
    const e = aVotar();
    expect((vistaJugador(e, "j1").mio as { propia: number }).propia).toBe(idx(e, "Falsa de Beto"));
    expect(vistaJugador(e, "j0").mio).not.toEqual(vistaJugador(e, "j1").mio);
  });
  it("no se puede votar la propia falsa", () => {
    const e = aVotar();
    expect(contesta(e, "j1", idx(e, "Falsa de Beto")).respuestas).toEqual({});
    expect(contesta(e, "j1", idx(e, "Falsa de Caro")).respuestas).toEqual({ j1: idx(e, "Falsa de Caro") });
    expect(contesta(e, "j1", 9).respuestas).toEqual({});
    expect(contesta(e, "j1", "0").respuestas).toEqual({});
  });
  it("una falsa igual a la verdadera (sin importar acentos ni mayúsculas) no cuenta como opción", () => {
    const base = nueva();
    const verdadera = real(base);
    const e = escriben(base, { j0: verdadera.toUpperCase(), j1: "Falsa de Beto", j2: "Falsa de Caro", j3: "Falsa de Dani" });
    expect(opciones(e).filter(t => normalizar(t) === normalizar(verdadera))).toHaveLength(1);
    expect(opciones(e)).toHaveLength(4);
  });
  it("dos falsas iguales son una sola opción y las dos personas cobran por ella", () => {
    let e = escriben(nueva(), { j0: "La misma", j1: "la  misma", j2: "Falsa de Caro", j3: "Falsa de Dani" });
    expect(opciones(e)).toHaveLength(4);
    const misma = idx(e, "La misma");
    e = contesta(e, "j2", misma);
    e = contesta(e, "j3", idx(e, real(e)));
    e = contesta(e, "j0", idx(e, "Falsa de Caro"));
    e = contesta(e, "j1", idx(e, "Falsa de Caro"));
    e = juega(e, { tipo: "revelar" });
    expect(e.puntos.j0).toBe(1);
    expect(e.puntos.j1).toBe(1);
    expect(e.puntos.j2).toBe(2);
    expect(e.puntos.j3).toBe(2);
  });
});

describe("Puntos y revelación", () => {
  it("acertar da 2 y cada voto a tu falsa da 1", () => {
    let e = aVotar();
    const verdadera = idx(e, real(e));
    e = contesta(e, "j0", verdadera);
    e = contesta(e, "j1", idx(e, "Falsa de Caro"));
    e = contesta(e, "j2", idx(e, "Falsa de Dani"));
    e = contesta(e, "j3", idx(e, "Falsa de Caro"));
    expect(e.fase).toBe("contestando");
    e = juega(e, { tipo: "revelar" });
    expect(e.fase).toBe("revelada");
    expect(e.puntos).toEqual({ j0: 2, j1: 0, j2: 2, j3: 1 });
  });
  it("al revelar salen los autores y quién votó cada una", () => {
    let e = aVotar();
    e = contesta(e, "j0", idx(e, "Falsa de Beto"));
    e = contesta(e, "j1", idx(e, real(e)));
    e = contesta(e, "j2", idx(e, "Falsa de Beto"));
    e = contesta(e, "j3", idx(e, real(e)));
    e = juega(e, { tipo: "revelar" });
    const r = revelado(e);
    expect(r.texto).toBe(real(e));
    expect(r.correcta).toBe(idx(e, real(e)));
    expect(r.aciertos).toEqual(["j1", "j3"]);
    expect(r.opciones[idx(e, "Falsa de Beto")]).toEqual({ texto: "Falsa de Beto", autores: ["j1"], votos: ["j0", "j2"] });
    expect(r.opciones[r.correcta]!.autores).toEqual([]);
    expect(vistaPublica(e).revelado).toBeDefined();
  });
  it("quien no votó no suma, y revelar sin esperar lo deja fuera", () => {
    let e = aVotar();
    e = contesta(e, "j0", idx(e, real(e)));
    e = juega(e, { tipo: "seguir-sin" });
    expect(e.fase).toBe("revelada");
    expect(e.puntos).toEqual({ j0: 2, j1: 0, j2: 0, j3: 0 });
  });
  it("la ronda siguiente vuelve a empezar escribiendo", () => {
    let e = aVotar();
    for (const j of ["j0", "j1", "j2", "j3"]) e = contesta(e, j, idx(e, real(e)) === idx(e, `Falsa de ${["Ana", "Beto", "Caro", "Dani"][Number(j[1])]}`) ? 0 : idx(e, real(e)));
    e = juega(e, { tipo: "revelar" });
    e = juega(e, { tipo: "siguiente" });
    expect(e.fase).toBe("contestando");
    expect(e.ronda).toBe(2);
    expect(opciones(e)).toEqual([]);
    expect(e.respuestas).toEqual({});
    expect(e.carta!.texto).toContain("___");
  });
});
