// Control del anfitrión: puntos, turno, equipos, gente, preguntas y deshacer, con las filas tal como llegan de la base.
import { describe, expect, it } from "vitest";
import { armarArranque, idAutoRevelar, reconstruir, relojLogico, type FilaAccion } from "./nucleo";
import { resultados, type EstadoPartida } from "./partida";
import type { OpcionesPartida } from "./types";
import type { EstadoJeopardy } from "./navidad/jeopardy";
import type { EstadoRegalos } from "./navidad/regalos";
import { JUEGOS } from "../content/catalogo";

const GENTE = Array.from({ length: 6 }, (_, i) => ({ id: `j${i}`, nombre: `Persona ${i}` }));
function mesa(juego: string, op: OpcionesPartida = {}, gente = GENTE) {
  const a = armarArranque(gente, juego, 6, 1, 4321, op)!;
  let n = 0;
  const filas: FilaAccion[] = [{ id: "arranque-1", jugador: "j0", tipo: "control", datos: { que: "arranque", ...a }, creada: "" }];
  const m = {
    filas, get e() { return reconstruir(filas, "j0")!; },
    manda(jugador: string, tipo: FilaAccion["tipo"], datos: Record<string, unknown>) { filas.push({ id: `fila-${++n}`, jugador, tipo, datos, creada: "" }); return m; },
    admin(que: string, datos: Record<string, unknown> = {}) { return m.manda("j0", "control", { que: `admin-${que}`, ...datos }); },
  };
  return m;
}
const jeo = (e: EstadoPartida) => e.navidad as EstadoJeopardy;
const EQUIPOS: OpcionesPartida = { modalidad: "equipos", grupos: { j0: "a", j1: "a", j2: "a", j3: "b", j4: "b", j5: "b" } };

describe("control del anfitrión", () => {
  it("solo vale si lo manda quien lleva la partida", () => {
    const m = mesa("jeopardy");
    for (const que of ["puntos", "quitar", "turno", "carta", "deshacer"]) m.manda("j1", "control", { que: `admin-${que}`, quien: "j1", jugador: "j2", puntos: 500 });
    expect(m.e).toEqual(mesa("jeopardy").e);
  });

  it("Jeopardy: suma y resta puntos sin bajar de cero, y rechaza lo que no es un número entero", () => {
    const m = mesa("jeopardy").admin("puntos", { quien: "j2", puntos: 300 });
    expect(jeo(m.e).puntos.j2).toBe(300);
    expect(m.e.puntos.j2).toBe(300);
    m.admin("puntos", { quien: "j2", puntos: -900 });
    expect(jeo(m.e).puntos.j2).toBe(0);
    const v = m.e.version;
    for (const puntos of ["5", 1.5, NaN, 1e9, null, 0]) m.admin("puntos", { quien: "j2", puntos });
    m.admin("puntos", { quien: "nadie", puntos: 5 });
    expect(m.e.version).toBe(v);
  });

  it("Jeopardy: turno, cambiar la pregunta y reabrir una casilla", () => {
    const m = mesa("jeopardy").admin("turno", { quien: "j3" });
    expect(jeo(m.e).turno).toBe(3);
    m.manda("j3", "contestar", { valor: { casilla: 4 } });
    const antes = jeo(m.e).casillas[4]!;
    m.admin("carta");
    const otra = jeo(m.e).casillas[4]!;
    expect(otra.id).not.toBe(antes.id);
    expect([otra.categoria, otra.valor]).toEqual([antes.categoria, antes.valor]);
    expect(jeo(m.e).etapa).toMatchObject({ e: "pregunta", casilla: 4, responde: "j3" });
    m.manda("j0", "control", { que: "navidad-nadie" }).manda("j0", "control", { que: "navidad-seguir" });
    expect(jeo(m.e).casillas[4]!.usada).toBe(true);
    m.admin("casilla", { casilla: 4 });
    expect(jeo(m.e).casillas[4]!.usada).toBe(false);
  });

  it("Jeopardy: sacar y meter gente sin perder el turno de los demás", () => {
    const m = mesa("jeopardy").admin("turno", { quien: "j3" }).admin("puntos", { quien: "j4", puntos: 200 }).admin("quitar", { jugador: "j1" });
    expect(jeo(m.e).participantes.map(p => p.id)).toEqual(["j0", "j2", "j3", "j4", "j5"]);
    expect(jeo(m.e).participantes[jeo(m.e).turno]!.id).toBe("j3");
    m.admin("agregar", { jugador: "j9", nombre: "Tía Chela" });
    expect(jeo(m.e).puntos).toMatchObject({ j4: 200, j9: 0 });
    expect(resultados(m.e).map(r => r.jugador).sort()).toEqual(["j0", "j2", "j3", "j4", "j5", "j9"]);
    // Quien lleva la partida no se puede sacar.
    const v = m.e.version;
    expect(m.admin("quitar", { jugador: "j0" }).e.version).toBe(v);
  });

  it("equipos: cambiar a alguien de equipo, sin dejar uno vacío", () => {
    const m = mesa("jeopardy", EQUIPOS), eq = (j: string) => m.e.cfg.jugadores.find(x => x.id === j)!.equipo, de = eq("j1")!, a = eq("j3")!;
    expect(de).not.toBe(a);
    m.admin("equipo", { jugador: "j1", equipo: a });
    expect(eq("j1")).toBe(a);
    m.admin("equipo", { jugador: "j2", equipo: a }).admin("equipo", { jugador: "j0", equipo: a });
    expect(m.e.cfg.jugadores.filter(x => x.equipo === de)).toHaveLength(1);
    m.admin("equipo", { jugador: "j4", equipo: "inventado" });
    expect(eq("j4")).toBe(a);
  });

  it("deshacer regresa la última jugada, varias veces, y la partida sigue publicando", () => {
    const m = mesa("jeopardy").manda("j0", "contestar", { valor: { casilla: 0 } });
    const abierta = m.e;
    m.manda("j0", "control", { que: "navidad-acerto" });
    const ganada = m.e;
    expect(jeo(ganada).puntos.j0).toBe(100);
    m.admin("deshacer");
    expect(jeo(m.e)).toEqual(jeo(abierta));
    expect(m.e.version).toBeGreaterThan(ganada.version);
    m.admin("deshacer");
    expect(jeo(m.e).etapa.e).toBe("elegir");
    const v = m.e.version;
    expect(m.admin("deshacer").e.version).toBe(v);
    m.manda("j0", "contestar", { valor: { casilla: 1 } });
    expect(jeo(m.e).etapa.e).toBe("pregunta");
  });

  it("deshacer una revelación deja contestar otra vez y la siguiente se revela con otro aviso", () => {
    const m = mesa("mas-probable");
    const primero = m.e, id = idAutoRevelar("p", primero);
    for (const j of GENTE) m.manda(j.id, "contestar", { valor: j.id === "j1" ? "j2" : "j1" });
    m.filas.push({ id, jugador: "j0", tipo: "control", datos: { que: "revelar" }, creada: "" });
    expect(m.e.fase).toBe("revelada");
    m.admin("deshacer");
    expect(m.e.fase).toBe("contestando");
    expect(relojLogico(m.e).listos).toBe(false);
    expect(idAutoRevelar("p", m.e)).not.toBe(id);
  });

  it("Robo de regalos: sacar a quien tiene el turno pasa al siguiente y su regalo vuelve al centro", () => {
    const m = mesa("regalos"), r = () => m.e.navidad as EstadoRegalos;
    const alguien = r().orden.find(j => j !== "j0")!;
    m.admin("turno", { quien: alguien });
    expect(r().activo).toBe(alguien);
    m.admin("quitar", { jugador: alguien });
    expect(r().orden).not.toContain(alguien);
    expect(r().activo).not.toBe(alguien);
    m.admin("agregar", { jugador: "j9", nombre: "Tía Chela" });
    expect(r().orden.at(-1)).toBe("j9");
    expect(r().regalos).toHaveLength(7);
    expect(new Set(r().regalos.map(x => x.id)).size).toBe(7);
  });

  it("en cualquier juego: puntos, gente, carta y turno dejan una partida que sigue jugándose", () => {
    for (const j of JUEGOS.filter(x => x.motor && x.minJugadores <= 6)) {
      const m = mesa(j.id, { explicar: false });
      const base = m.e;
      m.admin("puntos", { quien: "j1", puntos: 3 }).admin("agregar", { jugador: "j9", nombre: "Nueva" }).admin("quitar", { jugador: "j2" }).admin("carta").admin("turno", { quien: "j9" });
      const e = m.e, ids = e.cfg.jugadores.map(x => x.id);
      expect(e.fase, j.id).toBe(base.fase);
      if (e.turnoDe) expect(ids, j.id).toContain(e.turnoDe);
      expect(Object.keys(e.puntos).sort(), j.id).toEqual([...ids].sort());
      expect(() => relojLogico(e), j.id).not.toThrow();
      m.admin("deshacer").admin("deshacer").admin("deshacer").admin("deshacer").admin("deshacer");
      expect(m.e.cfg.jugadores.map(x => x.id), j.id).toEqual(GENTE.map(x => x.id));
    }
  });
});

describe("cambiar de herramienta a media partida", () => {
  it("vuelve a sortear la ronda si nadie contestó, y rechaza lo que no existe", () => {
    const m = mesa("verdad-reto", { herramienta: "orden" } as OpcionesPartida).manda("j0", "control", { que: "comenzar" });
    const v = m.e.version;
    m.admin("herramienta", { herramienta: "bazuca" }).manda("j1", "control", { que: "admin-herramienta", herramienta: "dados" });
    expect(m.e.version).toBe(v);
    m.admin("herramienta", { herramienta: "dados" });
    expect((m.e.seleccion as { herramienta: string }).herramienta).toBe("dados");
  });
  it("en los demás juegos de turnos la botella elige a quién le toca, y sigue en la ronda que viene", () => {
    const m = mesa("mimica").manda("j0", "control", { que: "comenzar" }).admin("herramienta", { herramienta: "ruleta" });
    expect(m.e.sorteo?.responde).toBe(m.e.turnoDe);
    expect(Object.keys(m.e.privado)).toEqual([m.e.turnoDe]);
    m.manda("j0", "control", { que: "saltar" }).manda("j0", "control", { que: "siguiente" });
    expect(m.e.ronda).toBe(2);
    expect(m.e.sorteo?.responde).toBe(m.e.turnoDe);
  });
  it("no se puede en trivia ni por equipos", () => {
    for (const m of [mesa("trivia"), mesa("mimica", EQUIPOS)]) {
      const v = m.e.version;
      expect(m.admin("herramienta", { herramienta: "ruleta" }).e.version).toBe(v);
    }
  });
});
