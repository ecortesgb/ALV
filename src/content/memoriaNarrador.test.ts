import { describe, expect, it } from "vitest";
import { elegirIdNarrador, FRASES, leerMemoriaNarrador, sacarFrasePersistente } from "./narrador";

describe("memoria compartida de Don ALVur", () => {
  it("amplía los tres rellenos con frases cortas y no casi iguales", () => {
    for (const grupo of ["vivo-dato", "vivo-canto", "vivo-charla"] as const) {
      const texto = FRASES[grupo].filter(f => !f.v);
      expect(texto.length, grupo).toBeGreaterThanOrEqual(12);
      expect(texto.every(f => f.t.length <= 100), grupo).toBe(true);
      const inicios = texto.map(f => f.t.toLocaleLowerCase("es-MX").replace(/[¡!¿?,.:;]+/g, " ").trim().split(/\s+/).slice(0, 4).join(" "));
      expect(new Set(inicios).size, grupo).toBe(inicios.length);
    }
  });
  it("valida la memoria persistida y descarta frases fuera de ventana", () => {
    const memoria = leerMemoriaNarrador(JSON.stringify({ version: 1, grupos: { a: ["x", "x", 3] }, recientes: [{ id: "x", at: -2_000_000 }, { id: "y", at: 99000 }] }), 100000);
    expect(memoria.grupos.a).toEqual(["x"]);
    expect(memoria.recientes.map(x => x.id)).toEqual(["y"]);
    expect(leerMemoriaNarrador("roto")).toEqual({ version: 1, grupos: {}, recientes: [] });
  });

  it("agota el grupo antes de repetir y evita lo dicho en veinte minutos", () => {
    const base = leerMemoriaNarrador(null, 100000);
    const primero = elegirIdNarrador("juego", ["a", "b"], base, 100000, () => 0)!;
    const segundo = elegirIdNarrador("juego", ["a", "b"], primero.memoria, 101000, () => 0)!;
    expect([primero.id, segundo.id]).toEqual(["a", "b"]);
    const otroGrupo = elegirIdNarrador("otro", ["a", "c"], segundo.memoria, 102000, () => 0)!;
    expect(otroGrupo.id).toBe("c");
  });

  it("vuelve a permitir frases después de veinte minutos", () => {
    const previo = elegirIdNarrador("juego", ["a"], leerMemoriaNarrador(null), 1, () => 0)!;
    const siguiente = elegirIdNarrador("otro", ["a"], previo.memoria, 1 + 20 * 60 * 1000, () => 0)!;
    expect(siguiente.id).toBe("a");
  });

  it("comparte el historial de frases generales con la misma memoria", () => {
    const una = sacarFrasePersistente("vivo-charla", "familiar", {}, leerMemoriaNarrador(null), false, 9000, 1000, () => 0)!;
    const dos = sacarFrasePersistente("vivo-charla", "familiar", {}, una.memoria, false, 9000, 2000, () => 0)!;
    expect(dos.fraseId).not.toBe(una.fraseId);
  });
});
