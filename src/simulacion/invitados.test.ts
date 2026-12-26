import { describe, expect, it } from "vitest";
import { JUEGOS } from "../content/catalogo";
import { resultados } from "../engine/partida";
import { privadosParaNube, resultadosParaNube } from "../servicios/enlace";
import { esInvitado } from "../servicios/invitados";
import { escenarios, simular, type Escenario } from "./celulares";

const casos = JUEGOS.filter(j => j.motor)
  .map(j => escenarios.find(c => c.juego === j.id))
  .filter((c): c is Escenario => c !== undefined);

describe("invitados en partidas en línea", () => {
  for (const caso of casos) for (const control of ["cpu", "inv"] as const) it(`${caso.juego}: termina con una cuenta y ${control}`, () => {
    const resultado = simular(caso, () => undefined, 251225, control);
    const cuenta = resultado.estado.cfg.jugadores[0]!.id;
    expect(resultado.estado.fase).toBe("terminada");
    expect(resultado.reconstruida).toEqual(resultado.estado);
    expect(resultado.estado.cfg.jugadores.some(j => esInvitado(j.id))).toBe(true);
    expect(Object.keys(privadosParaNube(resultado.publicado.privados)).some(esInvitado)).toBe(false);
    expect(Object.keys(privadosParaNube(resultado.publicado.privados))).toContain(cuenta);
    const enviadosATerminar = resultadosParaNube(resultados(resultado.estado));
    expect(enviadosATerminar.some(r => esInvitado(r.jugador))).toBe(false);
    expect(enviadosATerminar.some(r => r.jugador === cuenta)).toBe(true);

  });
});