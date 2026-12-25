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
  for (const cantidad of [2, 8]) it(`partida de ${cantidad}: tres tiradas y todos en primero`, () => {
    let e = nueva("regalos", cantidad);
    expect(e.totalRondas).toBe(cantidad * 3);
    while ((e.navidad as EstadoRegalos).etapa !== "final") {
      const t = e.navidad as EstadoRegalos;
      e = manda(e, t.etapa === "tirar" ? fila("j0", "navidad-tirar") : fila("j0", "navidad-tomar", { regalo: t.regalos.find(r => r.de !== t.activo)!.id }));
    }
    e = manda(e, fila("j0", "siguiente"));
    expect(e.fase).toBe("terminada");
    expect(resultados(e).every(r => r.lugar === 1 && r.rondas === cantidad * 3 && r.rondas <= 24)).toBe(true);
  });
  it("solo quien tiene control manda; repetir una fila no cambia nada", () => {
    const e = nueva("regalos", 3);
    expect(manda(e, fila("j1", "navidad-tirar"))).toBe(e);
    const f = fila("j0", "navidad-tirar"), e1 = manda(e, f);
    expect((e1.navidad as EstadoRegalos).tiradas).toBe(1);
    expect(manda(e1, f)).toBe(e1);
  });
  it("la TV recibe el mismo estado", () => {
    const e = manda(nueva("regalos", 3), fila("j0", "navidad-tirar"));
    expect(vistaPublica(e).navidad).toEqual(e.navidad);
  });
  it("terminar antes conserva solo las tiradas hechas para XP", () => {
    let e = nueva("regalos", 8);
    e = manda(e, fila("j0", "navidad-tirar"));
    e = manda(e, fila("j0", "terminar"));
    expect(e.fase).toBe("terminada");
    expect(resultados(e).every(r => r.rondas === 1 && r.lugar === 1)).toBe(true);
  });
  it("con 14 son tres vueltas completas: 42 tiradas", () => {
    expect(nueva("regalos", 14).totalRondas).toBe(42);
  });
  it("lee opciones viejas sin conservarlas y limita a 2..14", () => {
    expect(armarArranque(gente(1), "regalos", 5, 1, 11)).toBeNull();
    expect(armarArranque(gente(15), "regalos", 5, 1, 11)).toBeNull();
    const e = nueva("regalos", 2, { navidad: { primeroCambia: false } });
    expect(e.cfg).not.toHaveProperty("navidad");
    expect((e.navidad as EstadoRegalos).etapa).toBe("tirar");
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

  it("las opciones las arma el motor: nadie ve cuál es la buena hasta revelar", () => {
    let e = manda(nueva("jeopardy", 3), fila("j0", "navidad-elegir", { casilla: 0 }));
    e = manda(e, fila("j0", "navidad-opciones", { lista: ["x", "x", "x", "x"] }));
    const et = (e.navidad as EstadoJeopardy).etapa as { opciones: string[] };
    expect(new Set(et.opciones).size).toBe(4);
    expect(JSON.stringify(vistaPublica(e).navidad)).not.toMatch(/"buena"|"respuesta"/);
    for (const j of ["j0", "j1", "j2"]) e = manda(e, fila("j0", "navidad-marcar", { quien: j, opcion: 0 }));
    e = manda(e, fila("j0", "navidad-revelar", { buena: 0, respuesta: "trampa" }));
    const t = e.navidad as EstadoJeopardy, fin = t.etapa as { buena: number; respuesta: string };
    expect(fin.respuesta).toBe(CONTENIDO.jeopardy!.find(p => p.id === t.casillas[0]!.id)!.respuesta);
    expect(t.puntos.j1).toBe(fin.buena === 0 ? 50 : 0);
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
