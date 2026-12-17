// Arreglos de la auditoría de jugabilidad (Elías, 17 dic: «Sí, arregla»): trabas, repeticiones, parejas de dos y equipos desiguales.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { tarjetasCarga, tarjetasInicio } from "../content/comoJugar";
import { RISA } from "../content/risa";
import { armarArranque, relojLogico } from "./nucleo";
import { aplicar, crearPartida, puntosPorEquipo, quienesContestan, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import type { OpcionesPartida } from "./types";

let n = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `aj${++n}` } as Accion, CONTENIDO);
const gente = (k: number) => Array.from({ length: k }, (_, i) => ({ id: `j${i}`, nombre: `J${i}` }));
// Con Temperatura y Voltaje, como las manda siempre el configurador.
function nueva(juego: string, k: number, rondas: number, op: OpcionesPartida = {}, semilla = 7): EstadoPartida {
  const a = armarArranque(gente(k), juego, rondas, 2, semilla, { ejes: { temperatura: 1, voltaje: 1, drunk: false }, ...op })!;
  return crearPartida(JUEGOS.find(j => j.id === a.juego)!, a.cfg, a.semilla, CONTENIDO, a.rondas);
}
const siguiente = (e: EstadoPartida) => juega(juega(e, { tipo: "saltar" }), { tipo: "siguiente" });

describe("La mejor respuesta no se traba", () => {
  it("si todos escriben lo mismo, la ronda se cierra sola", () => {
    let e = nueva("mejor-respuesta", 3, 3);
    for (const j of ["j0", "j1", "j2"]) e = juega(e, { tipo: "contestar", jugador: j, valor: "Pizza" });
    expect(e.fase).toBe("revelada");
    expect(juega(e, { tipo: "siguiente" }).ronda).toBe(2);
  });
  it("si solo llegó una respuesta, no se espera el voto de quien la escribió", () => {
    let e = juega(nueva("mejor-respuesta", 3, 3), { tipo: "contestar", jugador: "j0", valor: "Pizza" });
    e = juega(e, { tipo: "seguir-sin" });
    expect(quienesContestan(e)).toEqual(["j1", "j2"]);
    for (const j of ["j1", "j2"]) e = juega(e, { tipo: "contestar", jugador: j, valor: 0 });
    expect(relojLogico(e).listos).toBe(true);
    expect(juega(e, { tipo: "revelar" }).puntos).toEqual({ j0: 3, j1: 0, j2: 0 });
  });
});

describe("Sin repetir en la misma partida", () => {
  it("mímica: 8 turnos con 8 palabras, todas distintas", () => {
    let e = nueva("mimica", 4, 8);
    const palabras: string[] = [];
    for (let r = 1; r <= 8; r++) {
      palabras.push(...(e.privado[e.turnoDe!] as { palabras: { palabra: string }[] }).palabras.map(p => p.palabra));
      if (r < 8) e = siguiente(e);
    }
    expect(palabras).toHaveLength(64);
    expect(new Set(palabras).size).toBe(64);
  });
  it.each(["reto-lugar", "lista", "fisico"])("%s: 8 rondas con 8 cartas distintas, sin escenario", juego => {
    let e = nueva(juego, 4, 8);
    const ids = new Set<string>();
    for (let r = 1; r <= 8; r++) { ids.add(e.carta!.id); if (r < 8) e = siguiente(e); }
    expect(ids.size).toBe(8);
  });
});

describe("Una sola pareja puede jugar los juegos de pareja", () => {
  it.each(["conoces", "dados-hot"])("%s arranca con dos personas", juego => {
    const e = nueva(juego, 2, 3, { modalidad: "parejas" });
    expect(e.cfg.jugadores.map(j => j.parejaDe)).toEqual(["j1", "j0"]);
    expect(quienesContestan(e).length).toBeGreaterThan(0);
  });
  it("los demás juegos por parejas siguen pidiendo cuatro", () => {
    expect(armarArranque(gente(2), "lista", 3, 2, 7, { modalidad: "parejas" })).toBeNull();
  });
});

describe("Equipos de distinto tamaño", () => {
  it.each(["trivia", "verdadera", "mejor-respuesta"])("%s cuenta el promedio, porque todos contestan", juego => {
    const e = nueva(juego, 5, 3, { modalidad: "equipos", grupos: { j0: "a", j1: "a", j2: "a", j3: "b", j4: "b" } });
    const g = puntosPorEquipo({ ...e, puntos: { j0: 2, j1: 2, j2: 2, j3: 3, j4: 3 } });
    expect(g.map(x => [x.equipo, x.puntos])).toEqual([["b", 3], ["a", 2]]);
  });
});

describe("Las reglas dicen lo que pasa", () => {
  it("la nave avisa de la segunda vuelta en un empate", () => {
    const textos = tarjetasCarga({ juegoId: "impostor", nave: { votos: "visibles", revelar: true, castigo: false } }).map(t => t.texto).join(" ");
    expect(textos).toContain("se vota otra vez");
    expect(textos).not.toContain("si hay empate, nadie sale");
  });
  it("Rima o paga: «Siguiente» cambia la palabra, no el turno", () => {
    expect(RISA["rima-o-paga"]!.pasos.join(" ")).toContain("«Siguiente» para otra palabra");
  });
  it("el temporizador se explica según el juego", () => {
    const texto = (juegoId: string) => tarjetasInicio({ juegoId, temporizador: 30 }).find(t => t.titulo === "Temporizador")!.texto;
    expect(texto("aldeanos")).toContain("discusión");
    expect(texto("trivia")).toContain("pregunta");
    expect(texto("verdad-reto")).toContain("turno");
  });
});
