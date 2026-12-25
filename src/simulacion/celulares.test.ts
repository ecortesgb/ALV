import { describe, expect, it } from "vitest";
import { paraPublicar } from "../engine/nucleo";
import { vistaPublica } from "../engine/vistas";
import { bytes, escenarios, simular } from "./celulares";

describe("sala con celulares y red determinista", () => {
  it("la misma semilla reproduce filas y estado", () => {
    const caso = escenarios.find(c => c.juego === "trivia" && c.cantidad === 8)!;
    expect(simular(caso, () => undefined)).toEqual(simular(caso, () => undefined));
  });
  for (const caso of escenarios) it(`${caso.juego}: ${caso.cantidad} celulares, ${caso.modalidad}`, () => {
    const resultado = simular(caso, estado => {
      const publicado = paraPublicar(estado, null);
      expect(bytes(publicado.publico), "estado público excedido").toBeLessThanOrEqual(50000);
      for (const privado of Object.values(publicado.privados)) expect(bytes(privado), "dato privado excedido").toBeLessThanOrEqual(4000);
      if (estado.fase === "contestando") {
        const publico = JSON.stringify(vistaPublica(estado));
        for (const dato of Object.values(estado.privado)) {
          const privado = dato as { palabra?: string; secreto?: string };
          for (const secreto of [privado?.palabra, privado?.secreto]) if (secreto) expect(publico, "secreto publicado").not.toContain(JSON.stringify(secreto));
        }
        if (estado.motor === "jeopardy" && typeof estado.navidad!.etapa === "object" && estado.navidad!.etapa.e === "pregunta") expect(publico).not.toMatch(/"respuesta"|"buena"/);
        if (estado.motor === "aldeanos" || estado.motor === "rol-secreto") expect(publico).not.toMatch(/"rol"|"companeros"|"investigados"/);
      }
    });
    expect(resultado.estadisticas.duplicados).toBeGreaterThan(0);
    expect(resultado.estadisticas.pausas).toBe(1);
    expect(resultado.estadisticas.invalidos).toBeGreaterThan(0);
    expect(resultado.estadisticas.suplantaciones).toBeGreaterThan(0);
    expect(resultado.filas.filter(f => f.jugador === resultado.ausente && (f.tipo === "contestar" || f.tipo === "pista"))).toHaveLength(0);
    expect(resultado.estado.fase).toBe("terminada");
    expect(resultado.reconstruida).toEqual(resultado.estado);
    expect(resultado.pasos).toBeLessThanOrEqual(1600);
  });
});

