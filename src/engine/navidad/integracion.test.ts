// Navidad en familia dentro del motor de ALV: arranque, controles del anfitrión como filas `control` con
// `que: "navidad-…"`, vistas (la respuesta del Jeopardy solo para el anfitrión) y final.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../../content";
import { JUEGOS } from "../../content/catalogo";
import { aAccion, armarArranque, relojLogico, type FilaAccion } from "../nucleo";
import { aplicar, crearPartida, enCarga, puntosPorEquipo, resultados, type EstadoPartida } from "../partida";
import { vistaJugador, vistaPublica } from "../vistas";
import { marcador } from "../../juegos/general/texto";
import type { EstadoJeopardy } from "./jeopardy";
import type { EstadoRegalos } from "./regalos";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `Persona ${i}` }));
let k = 0;
const fila = (jugador: string, que: string, datos: Record<string, unknown> = {}): FilaAccion =>
  ({ id: `nv-${++k}`, tipo: "control", jugador, datos: { que, ...datos }, creada: new Date(0).toISOString() }) as FilaAccion;
function manda(e: EstadoPartida, f: FilaAccion): EstadoPartida {
  const a = aAccion(f, [e.control ?? "j0"]);
  return a ? aplicar(e, a, CONTENIDO) : e;
}
function nueva(juego: string, n: number, op: object = {}): EstadoPartida {
  const def = JUEGOS.find(j => j.id === juego)!;
  const a = armarArranque(gente(n), juego, 5, 1, 11, op as never);
  expect(a, `${juego} con ${n}: no arranca`).not.toBeNull();
  let e: EstadoPartida = { ...crearPartida(def, a!.cfg, a!.semilla, CONTENIDO, a!.rondas), control: "j0" };
  if (enCarga(e)) e = aplicar(e, { id: "c0", tipo: "comenzar" } as never, CONTENIDO);
  return e;
}

describe("Robo de regalos en el motor", () => {
  it("una partida de 4 termina y todos comparten el 1.er lugar", () => {
    let e = nueva("regalos", 4);
    const t0 = e.navidad as EstadoRegalos;
    expect(t0.juego).toBe("regalos");
    for (let i = 0; i < 4; i++) e = manda(e, fila("j0", "navidad-abrir", { desc: `Regalo ${i}` }));
    e = manda(e, fila("j0", "navidad-quedarse"));
    expect((e.navidad as EstadoRegalos).etapa).toBe("final");
    e = manda(e, fila("j0", "siguiente"));
    expect(e.fase).toBe("terminada");
    expect(resultados(e).every(r => r.lugar === 1)).toBe(true);
  });

  it("solo quien tiene el control mueve el juego; repetir la fila no cambia nada", () => {
    const e = nueva("regalos", 3);
    expect(manda(e, fila("j1", "navidad-abrir", { desc: "Taza" }))).toBe(e);
    const f = fila("j0", "navidad-abrir", { desc: "Taza" });
    const e1 = manda(e, f);
    expect((e1.navidad as EstadoRegalos).regalos).toHaveLength(1);
    expect(manda(e1, f)).toBe(e1);
  });

  it("la TV ve el mismo estado público", () => {
    const e = manda(nueva("regalos", 3), fila("j0", "navidad-abrir", { desc: "<b>Taza</b>" }));
    expect(vistaPublica(e).navidad).toEqual(e.navidad);
  });
});

describe("Jeopardy navideño en el motor", () => {
  it("la respuesta solo la ve el anfitrión mientras está la pregunta; al verla, todos", () => {
    let e = nueva("jeopardy", 3);
    e = manda(e, fila("j0", "navidad-elegir", { casilla: 0 }));
    const t = e.navidad as EstadoJeopardy;
    const resp = CONTENIDO.jeopardy!.find(p => p.id === t.casillas[0]!.id)!.respuesta;
    expect(JSON.stringify(vistaPublica(e))).not.toContain(resp);
    expect(JSON.stringify(vistaJugador(e, "j1"))).not.toContain(resp);
    expect((vistaJugador(e, "j0").mio as { respuesta?: string }).respuesta).toBe(resp);
    e = manda(e, fila("j0", "navidad-nadie"));
    expect((vistaPublica(e).navidad as EstadoJeopardy).etapa).toMatchObject({ e: "visto", respuesta: resp });
    expect(vistaJugador(e, "j0").mio).toBeUndefined();
  });

  it("por equipos: gana el equipo con más puntos y la partida termina", () => {
    let e = nueva("jeopardy", 4, { modalidad: "equipos", grupos: { j0: "a", j1: "b", j2: "a", j3: "b" } });
    const t = e.navidad as EstadoJeopardy;
    expect(t.participantes.length).toBeGreaterThanOrEqual(2);
    const gana = t.participantes[1]!.id;
    for (let i = 0; i < 25; i++) {
      e = manda(e, fila("j0", "navidad-elegir", { casilla: i }));
      e = manda(e, i < 3 ? fila("j0", "navidad-acerto", { quien: gana }) : fila("j0", "navidad-nadie"));
      e = manda(e, fila("j0", "navidad-seguir"));
    }
    expect((e.navidad as EstadoJeopardy).etapa.e).toBe("final");
    e = manda(e, fila("j0", "siguiente"));
    expect(e.fase).toBe("terminada");
    const r = resultados(e);
    // El total del equipo es lo que ganó el equipo (no la suma de lo que lleva cada integrante).
    const total = (e.navidad as EstadoJeopardy).puntos[gana]!;
    expect(puntosPorEquipo(e).find(g => g.equipo === gana)!.puntos).toBe(total);
    expect(vistaPublica(e).grupos?.[0]).toMatchObject({ id: gana, puntos: total });
    // En el marcador cada quien queda en el lugar de su equipo: 1.º y 2.º (no 1.º y 3.º por contar personas).
    expect([...new Set(marcador({ ...vistaPublica(e), reloj: null }).map(x => x.lugar))].sort()).toEqual([1, 2]);
    const delGanador = e.cfg.jugadores.filter(j => j.equipo === gana).map(j => j.id);
    for (const id of delGanador) expect(r.find(x => x.jugador === id)!.lugar).toBe(1);
  });

  it("«Terminar» a la mitad cierra con lo que hay", () => {
    let e = nueva("jeopardy", 2);
    e = manda(e, fila("j0", "navidad-elegir", { casilla: 4 }));
    e = manda(e, fila("j0", "navidad-acerto", { quien: "j1" }));
    e = manda(e, fila("j0", "terminar"));
    expect(e.fase).toBe("terminada");
    expect(resultados(e).find(x => x.jugador === "j1")!.lugar).toBe(1);
  });
});

describe("Navidad en familia: el reloj de la sala", () => {
  it("nunca manda «revelar» solo ni corre la espera: todo lo decide el anfitrión", () => {
    for (const juego of ["regalos", "jeopardy"]) {
      const r = relojLogico(nueva(juego, 3));
      expect(r.listos, juego).toBe(false);
      expect(r.hayEspera, juego).toBe(false);
    }
  });
});
