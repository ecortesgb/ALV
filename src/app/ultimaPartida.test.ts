import { describe, expect, it } from "vitest";
import { leerUltimaDe, serializarUltima } from "./ultimaPartida";
import type { PartidaConfigurada } from "../pantallas/ConfigurarPartida";

const cfg = { juego: "mejor-respuesta", rondas: 5, ejes: { temperatura: 2, voltaje: 1, drunk: false }, opciones: { modalidad: "individual" } } as unknown as PartidaConfigurada;

describe("última partida", () => {
  it("se recupera solo en la misma sala", () => {
    const txt = serializarUltima(cfg, "ABC123");
    expect(leerUltimaDe(txt, "ABC123")).toEqual(cfg);
    expect(leerUltimaDe(txt, "OTRA99")).toBeNull();
  });
  it("ignora texto roto o con forma inválida", () => {
    expect(leerUltimaDe(null, "ABC123")).toBeNull();
    expect(leerUltimaDe("no es json", "ABC123")).toBeNull();
    expect(leerUltimaDe(JSON.stringify({ sala: "ABC123", cfg: { juego: 5 } }), "ABC123")).toBeNull();
    expect(leerUltimaDe(JSON.stringify({ sala: "ABC123", cfg: { juego: "x", rondas: "7", ejes: {}, opciones: {} } }), "ABC123")).toBeNull();
  });
});
