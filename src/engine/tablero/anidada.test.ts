// ALV Tablero con juegos completos al cerrar la ronda: la partida anidada.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../../content";
import { JUEGOS } from "../../content/catalogo";
import { simular, bytes } from "../../simulacion/celulares";
import { crearAzar } from "../azar";
import { filasBot } from "../bot";
import { aAccion, armarArranque, crearCinta, idAutoRevelar, paraPublicar, reconstruir, relojLogico, type FilaAccion } from "../nucleo";
import { crearPartida, resultados, segundosTurno, type EstadoPartida } from "../partida";
import type { OpcionesPartida } from "../types";
import { JUEGOS_TABLERO, sirveEnTablero } from "./juegos";
import { limpiarOpcionesTablero, MINIS_TABLERO, TODOS_TABLERO } from "./enPartida";
import { PAGO_SALTAR } from "./tablero";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `persona-${i}`, nombre: `Persona ${i}` }));
function mesa(juegos: string[] | undefined, n = 4, extra: OpcionesPartida["tablero"] = {}, semilla = 77) {
  const js = gente(n), yo = js[0]!.id;
  const arranque = armarArranque(js, "tablero", 3, 1, semilla, { tablero: { largo: "corta", social: false, juegos, ...extra } })!;
  const filas: FilaAccion[] = [];
  const fila = (jugador: string, tipo: FilaAccion["tipo"], datos: Record<string, unknown>): FilaAccion => ({ id: `fila-tablero-${filas.length}`, jugador, tipo, datos, creada: "2026-12-26T00:00:00.000Z" });
  filas.push(fila(yo, "control", { que: "arranque", ...arranque }));
  const cinta = crearCinta({ ...crearPartida(JUEGOS.find(j => j.id === "tablero")!, arranque.cfg, semilla, CONTENIDO, arranque.rondas), control: yo });
  const az = crearAzar(5);
  const m = {
    yo, filas, ids: js.map(j => j.id),
    get e(): EstadoPartida { return cinta.estado; },
    mandar(jugador: string, tipo: FilaAccion["tipo"], datos: Record<string, unknown>) { const f = fila(jugador, tipo, datos); filas.push(f); const a = aAccion(f, [yo]); if (a) cinta.dar(a); },
    control(que: string, datos: Record<string, unknown> = {}) { m.mandar(yo, "control", { que, ...datos }); },
    bots() { for (const f of filasBot(m.e, m.ids, az)) m.mandar(f.jugador, f.tipo, f.datos); },
    /** Juega el tablero hasta que se abre el minijuego de la ronda. */
    hastaJuego() {
      for (let i = 0; i < 200 && m.e.tablero!.etapa.e !== "minijuego"; i++) {
        const antes = m.e;
        m.bots();
        if (m.e === antes) m.control("tablero-tirar-por");
      }
    },
  };
  return m;
}

describe("tablero con juegos: opciones", () => {
  it("sin lista todo queda como antes", () => {
    expect(limpiarOpcionesTablero(undefined)).toEqual({ largo: "normal", social: true, minijuegos: MINIS_TABLERO });
    expect(limpiarOpcionesTablero({ juegos: ["juego:tablero", "cualquier cosa", 3] })).toEqual({ largo: "normal", social: true, minijuegos: MINIS_TABLERO });
  });
  it("limpia la lista y saca de ella los minijuegos", () => {
    const o = limpiarOpcionesTablero({ juegos: ["mini:bala", "juego:trivia", "juego:trivia", "juego:impostor"] });
    expect(o.juegos).toEqual(["juego:trivia", "mini:bala"]);
    expect(o.minijuegos).toEqual(["bala"]);
    expect(limpiarOpcionesTablero(o)).toEqual(o);
  });
  it("todo lo de la lista existe, nunca es el tablero y respeta cuántos son", () => {
    for (const id of Object.keys(JUEGOS_TABLERO)) expect(JUEGOS.find(j => j.id === id)?.motor).toBeTruthy();
    expect(TODOS_TABLERO).not.toContain("juego:tablero");
    expect(sirveEnTablero("juego:mas-probable", 2)).toBe(false);
    expect(sirveEnTablero("juego:mas-probable", 3)).toBe(true);
    expect(sirveEnTablero("mini:bala", 4, true)).toBe(false);
  });
  it("si nada de lo elegido sirve, sale «Para el reloj»", () => {
    const m = mesa(["mini:bala"], 4, { sinControles: true });
    m.hastaJuego();
    expect(m.e.tablero!.etapa).toMatchObject({ mini: "reloj" });
    expect(m.e.partida).toBeUndefined();
  });
  it("una partida vieja no trae juego anidado", () => {
    const m = mesa(undefined);
    m.hastaJuego();
    expect(MINIS_TABLERO).toContain((m.e.tablero!.etapa as { mini: string }).mini);
    expect(m.e.partida).toBeUndefined();
    expect(m.e.tablero!.juegosUsados).toBeUndefined();
    expect(paraPublicar(m.e, null).publico).not.toHaveProperty("anidada");
  });
});

describe("tablero con juegos: la partida anidada", () => {
  it("premia al ganador, refleja lo suyo y la reconstrucción da lo mismo", () => {
    const m = mesa(["juego:trivia"]);
    m.hastaJuego();
    expect(m.e.tablero!.etapa).toEqual({ e: "minijuego", mini: "partida", juego: "trivia" });
    expect(m.e.partida!.totalRondas).toBe(3);
    expect(segundosTurno(m.e)).toBeGreaterThan(0);
    expect(relojLogico(m.e).claveTurno).toMatch(/^t1-/);
    const antes = m.e.tablero!;
    let gano = "";
    for (let r = 0; r < 3; r++) {
      const p = m.e.partida!, buena = (p.seleccion!.opciones as string[]).indexOf(CONTENIDO.cartas.find(c => c.id === p.carta!.id)!.opciones![0]!);
      m.ids.forEach((j, i) => m.mandar(j, "contestar", { valor: i === 1 ? buena : (buena + 1) % 4 }));
      gano = m.ids[1]!;
      expect(relojLogico(m.e).listos).toBe(true);
      expect(idAutoRevelar("partida", m.e)).toContain(`-1p${r + 1}-`);
      m.control("revelar");
      expect(m.e.fase).toBe("revelada");
      m.control("siguiente");
    }
    expect(m.e.partida).toBeUndefined();
    expect(m.e.respuestas).toEqual({});
    expect(m.e.tablero!.ronda).toBe(2);
    expect(m.e.tablero!.etapa.e).toBe("tirar");
    expect(m.e.tablero!.jugadores[gano]!.monedas).toBe(antes.jugadores[gano]!.monedas + 10);
    for (const j of m.ids.filter(x => x !== gano)) expect(m.e.tablero!.jugadores[j]!.monedas).toBe(antes.jugadores[j]!.monedas + 2);
    expect(reconstruir(m.filas, m.yo)).toEqual(m.e);
  });
  it("la respuesta y la palabra secreta no salen en la vista pública", () => {
    const m = mesa(["juego:mimica"]);
    m.hastaJuego();
    const actor = m.e.partida!.turnoDe!;
    const { publico, privados } = paraPublicar(m.e, null);
    const palabras = (m.e.partida!.privado[actor] as { palabras: { palabra: string }[] }).palabras;
    for (const x of palabras) expect(JSON.stringify(publico)).not.toContain(JSON.stringify(x.palabra));
    expect((privados[actor] as { mio: unknown }).mio).toEqual({ palabras });
    expect(publico.anidada!.motor).toBe("conteo");
    expect(publico.esperados).toEqual([actor]);
    expect(publico.turnoDe).toBe(actor);
    expect(publico.segundos).toBe(60);
    expect(publico.anidada).not.toHaveProperty("privado");
    expect(publico.anidada).not.toHaveProperty("respuestas");
  });
  it("saltar, pausa, poner lugares a mano y saltar el juego entero", () => {
    const m = mesa(["juego:trivia"]);
    m.hastaJuego();
    m.control("pausar");
    m.mandar(m.ids[1]!, "contestar", { valor: 0 });
    expect(m.e.respuestas).toEqual({});
    expect(m.e.partida!.pausada).toBe(true);
    m.control("reanudar");
    m.control("saltar");
    expect(m.e.fase).toBe("revelada");
    const monedas = m.e.tablero!.jugadores[m.ids[2]!]!.monedas;
    m.control("tablero-mj-saltar", { ronda: 1 });
    expect(m.e.partida).toBeUndefined();
    expect(m.e.fase).toBe("contestando");
    expect(m.e.tablero!.jugadores[m.ids[2]!]!.monedas).toBe(monedas + PAGO_SALTAR);
    m.hastaJuego();
    m.control("tablero-mj-manual", { ronda: 2, podio: [{ jugador: m.ids[3], lugar: 1 }] });
    expect(m.e.partida).toBeUndefined();
    expect(m.e.tablero!.ronda).toBe(3);
    expect(reconstruir(m.filas, m.yo)).toEqual(m.e);
  });
  it("sacar a quien tiene el turno: el juego sigue sin esa persona", () => {
    const m = mesa(["juego:mimica"]);
    m.hastaJuego();
    const actor = m.e.partida!.turnoDe!;
    m.control("tablero-salio", { jugador: actor });
    expect(m.e.partida!.cfg.jugadores.map(j => j.id)).not.toContain(actor);
    expect(m.e.partida!.turnoDe).not.toBe(actor);
    expect(m.e.turnoDe).toBe(m.e.partida!.turnoDe);
    expect(paraPublicar(m.e, null).publico.esperados).not.toContain(actor);
  });
  it("terminar el tablero a media partida anidada", () => {
    const m = mesa(["juego:trivia"]);
    m.hastaJuego();
    m.control("terminar");
    expect(m.e.fase).toBe("terminada");
    expect(m.e.partida).toBeUndefined();
    expect(resultados(m.e)).toHaveLength(4);
  });
  it("en los juegos por turnos cada ronda empiezan otras personas y los colores no cambian", () => {
    const m = mesa(["juego:lista"], 8);
    m.hastaJuego();
    const primero = m.e.partida!.turnoDe!;
    expect(paraPublicar(m.e, null).publico.anidada!.jugadores.map(j => j.id)).toEqual(m.ids);
    m.control("tablero-mj-saltar", { ronda: 1 });
    m.hastaJuego();
    expect(m.e.partida!.turnoDe).not.toBe(primero);
  });
});

const completas = (modo: "cuentas" | "cpu" | "inv", cantidad: number, juegos: string[], extra: OpcionesPartida["tablero"] = {}) => {
  const vistos = new Set<string>();
  let pagadas = 0, revelados = 0;
  const r = simular({ juego: "tablero", cantidad, modalidad: "individual" }, e => {
    if (e.partida) vistos.add(e.partida.juegoId);
    if (e.partida && e.fase === "revelada") revelados++;
    pagadas = Math.max(pagadas, e.tablero?.pagadas.length ?? 0);
    const p = paraPublicar(e, null);
    expect(bytes(p.publico)).toBeLessThanOrEqual(50000);
    for (const x of Object.values(p.privados)) expect(bytes(x)).toBeLessThanOrEqual(4000);
    if (e.partida && e.fase === "contestando") for (const d of Object.values(e.partida.privado)) {
      const palabra = (d as { palabra?: string; secreto?: string }).secreto;
      if (palabra) expect(JSON.stringify(p.publico)).not.toContain(JSON.stringify(palabra));
    }
  }, 251226, modo, { juegos, ...extra });
  expect(r.estado.fase).toBe("terminada");
  expect(r.reconstruida).toEqual(r.estado);
  expect(pagadas).toBeGreaterThan(0);
  if (vistos.size) expect(revelados).toBeGreaterThan(0);
  return vistos;
};

describe("tablero con juegos: partidas completas", () => {
  for (const id of Object.keys(JUEGOS_TABLERO)) it(`solo ${id}, 14 jugadores y el mínimo`, () => {
    for (const n of [14, Math.max(2, JUEGOS_TABLERO[id]!.min)]) expect([...completas("cuentas", n, [`juego:${id}`])]).toEqual([id]);
  });
  for (const modo of ["cuentas", "cpu", "inv"] as const) it(`con todo mezclado (${modo})`, () => {
    expect(completas(modo, 14, TODOS_TABLERO).size).toBeGreaterThan(0);
  });
  it("en un solo celular salen juegos y no minijuegos", () => {
    expect(completas("cuentas", 4, TODOS_TABLERO, { sinControles: true }).size).toBeGreaterThan(0);
  });
});
