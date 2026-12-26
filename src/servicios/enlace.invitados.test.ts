import { describe, expect, it } from "vitest";
import { copasParaNube, datosPublicarNube, datosTerminarNube } from "./enlace";

const real = "00000000-0000-4000-8000-000000000001";
const invitado = "inv-abcdefgh12";
const cpu = "cpu-abcdefgh12";

describe("payload de nube sin invitados", () => {
  it("publica privados solo de cuentas reales", () => {
    const payload = datosPublicarNube(7, { fase: "contestando" }, { [real]: { mio: "sí" }, [invitado]: { mio: "secreto" }, [cpu]: { mio: "cpu" } });
    expect(payload).toEqual({ p_version: 7, p_estado: { fase: "contestando" }, p_privados: { [real]: { mio: "sí" } } });
  });

  it("terminar conserva los lugares y quita resultados de invitados", () => {
    const payload = datosTerminarNube("bienvenida", 3, [
      { jugador: real, rondas: 3, retos: 1, lugar: 2 },
      { jugador: invitado, rondas: 3, retos: 1, lugar: 1 },
      { jugador: cpu, rondas: 3, retos: 0, lugar: 3 },
    ]);
    expect(payload).toEqual({ p_juego: "bienvenida", p_jugadores: 3, p_resultados: [{ jugador: real, rondas: 3, retos: 1, lugar: 2 }] });
  });

  it("guardarCopas quita invitados y grupos que se quedaron vacíos", () => {
    expect(copasParaNube({
      individual: [{ id: real, lugar: 2, puntos: 10 }, { id: invitado, lugar: 1, puntos: 20 }],
      parejas: [{ nombre: "Mixto", jugadores: [real, invitado], puntos: 5 }, { nombre: "Solo invitado", jugadores: [cpu], puntos: 9 }],
      equipos: [{ nombre: "Equipo", jugadores: [invitado, cpu], puntos: 3 }],
      alversus: [{ nombre: "Dupla", jugadores: [real], puntos: 4 }],
    })).toEqual({
      individual: [{ id: real, lugar: 2, puntos: 10 }],
      parejas: [{ nombre: "Mixto", jugadores: [real], puntos: 5 }],
      alversus: [{ nombre: "Dupla", jugadores: [real], puntos: 4 }],
    });
  });
});