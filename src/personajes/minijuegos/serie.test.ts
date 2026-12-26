import { describe, expect, it } from "vitest";
import { crearSerie, leerSerie, metaDeParametro, registrarResultado, serializarSerie, textoMarcador } from "./serie";

describe("serie al mejor de", () => {
  it("lee una meta positiva y acotada desde gana", () => {
    expect(metaDeParametro("2")).toBe(2);
    expect(metaDeParametro(null)).toBeNull();
    expect(metaDeParametro("0")).toBeNull();
    expect(metaDeParametro("2.5")).toBeNull();
    expect(metaDeParametro("999")).toBeNull();
  });

  it("crea, serializa y restaura el marcador", () => {
    const serie = crearSerie(2, [{ id: "ana", nombre: "Ana" }, { id: "luis", nombre: "Luis" }]);
    expect(serie).not.toBeNull();
    expect(textoMarcador(serie!)).toBe("Ana 0 · Luis 0");
    const actualizada = registrarResultado(serie!, ["ana"]);
    expect(actualizada.estado.jugadores[0]?.ganadas).toBe(1);
    expect(leerSerie(serializarSerie(actualizada.estado))).toEqual(actualizada.estado);
  });

  it("continúa hasta la meta, termina una sola vez y conserva el resultado", () => {
    let serie = crearSerie(2, [{ id: "ana", nombre: "Ana" }, { id: "luis", nombre: "Luis" }])!;
    let paso = registrarResultado(serie, ["ana"]);
    expect(paso.decision).toBe("continuar");
    expect(textoMarcador(paso.estado)).toBe("Ana 1 · Luis 0");
    paso = registrarResultado(paso.estado, ["ana"]);
    expect(paso.decision).toBe("finalizar");
    expect(paso.ganadores).toEqual(["ana"]);
    serie = paso.estado;
    const repetido = registrarResultado(serie, ["luis"]);
    expect(repetido.decision).toBe("ya-finalizada");
    expect(repetido.estado).toEqual(serie);
    expect(repetido.ganadores).toEqual(["ana"]);
  });

  it("cuenta empate para cada jugador empatado; desconectados no reciben victoria", () => {
    let serie = crearSerie(2, [{ id: "ana", nombre: "Ana" }, { id: "luis", nombre: "Luis" }, { id: "sol", nombre: "Sol" }])!;
    const empate = registrarResultado(serie, ["ana", "luis", "desconectado"]);
    expect(empate.estado.jugadores.map(j => j.ganadas)).toEqual([1, 1, 0]);
    expect(empate.decision).toBe("continuar");
    const ronda = registrarResultado(empate.estado, ["sol"]);
    expect(ronda.decision).toBe("continuar");
    expect(textoMarcador(ronda.estado)).toBe("Ana 1 · Luis 1 · Sol 1");
  });

  it("ignora resultados sin ganador y rechaza datos persistidos inválidos", () => {
    const serie = crearSerie(2, [{ id: "ana", nombre: "Ana" }, { id: "luis", nombre: "Luis" }])!;
    expect(registrarResultado(serie, []).decision).toBe("continuar");
    expect(registrarResultado(serie, ["fuera"]).estado).toEqual(serie);
    expect(leerSerie("no-json")).toBeNull();
    expect(leerSerie(JSON.stringify({ meta: 2, jugadores: [], finalizada: false }))).toBeNull();
  });
});
