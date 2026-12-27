import { beforeEach, describe, expect, it } from "vitest";
import { aplicarFormaRemota, alFormaPropia, conForma, estadoForma, pasoDe, reiniciarFormas, transformar } from "./formas";
import { revisarForma } from "../servicios/gestosSala";
import { leerV3, type CatalogoV3 } from "../personajes/integracion";

// Figura v2 con su v3 en el puente (lo que viaja en la app).
const fig = (personaje: string) => ({ version: 2, extensiones: { alv: { v3: {
  version: 3, familia: personaje === "hulk" ? "bigfig" : "minifig", origen: { tipo: "catalogo", personaje, version: "base", revision: 1 },
  piezas: {}, momentos: { paquete: null, espera: "respirar", victoria: "festejo", derrota: "tristeza", punto: "saltito" }, extensiones: {} } } } });

describe("forma de cada jugador", () => {
  beforeEach(() => reiniciarFormas());
  it("Transformar avanza el ciclo y se queda; avisa a la sala con la especial de Banner", () => {
    const avisos: unknown[] = [];
    const fuera = alFormaPropia(e => avisos.push(e));
    expect(transformar("ana", fig("bruce-banner"), 1_000_000)).toBe(true);
    expect(pasoDe("ana", fig("bruce-banner"))).toBe(1);
    expect(avisos).toMatchObject([{ jugador: "ana", paso: 1, conEspecial: true }]);
    expect(transformar("ana", fig("bruce-banner"), 1_000_100)).toBe(true);
    expect(pasoDe("ana", fig("bruce-banner"))).toBe(0);
    expect(avisos[1]).toMatchObject({ paso: 0, conEspecial: false });
    fuera();
  });
  it("al cambiar de personaje la forma vuelve a la base y no regresa al volver", async () => {
    const avisos: { paso: number }[] = [];
    const fuera = alFormaPropia(e => avisos.push(e));
    transformar("ana", fig("bruce-banner"), 1_000_000);
    expect(pasoDe("ana", fig("peter-parker"))).toBe(0);
    expect(conForma({ id: "ana", figura: fig("peter-parker") }, null)).not.toHaveProperty("transforma");
    await Promise.resolve();
    expect(avisos.at(-1)).toMatchObject({ jugador: "ana", paso: 0 });
    expect(pasoDe("ana", fig("bruce-banner"))).toBe(0);
    fuera();
  });
  it("conForma dice cuál es la forma siguiente, para bajarla antes", () => {
    const catalogo = new Map(["bruce-banner", "hulk", "batman"].map(id => [id,
      { ficha: { id, nombre: id, familia: "minifig", glb: id + ".glb", fotos: { tarjeta: "", busto: "" } }, base: "https://x/" }]));
    const cat = { catalogo, piezas: new Map() } as unknown as CatalogoV3;
    const banner = fig("bruce-banner");
    const antes = conForma({ id: "ana", figura: banner }, cat);
    expect(leerV3(antes.siguiente)?.origen).toMatchObject({ personaje: "hulk" });
    expect(antes).not.toHaveProperty("transforma");
    transformar("ana", banner, 1_000_000);
    expect(leerV3(conForma({ id: "ana", figura: banner }, cat).siguiente)?.origen).toMatchObject({ personaje: "bruce-banner" });
    const bati = { id: "beto", figura: fig("batman") };
    expect(conForma(bati, cat)).toBe(bati);
    expect(conForma({ id: "zoe", figura: banner }, null)).not.toHaveProperty("siguiente");
  });
  it("un personaje sin pareja no se transforma", () => {
    expect(transformar("ana", fig("deadpool"))).toBe(false);
    expect(estadoForma("ana").n).toBe(0);
  });
  it("la forma remota se descarta si es vieja o repetida", () => {
    expect(aplicarFormaRemota("beto", 1, 50, true)).toBe(true);
    expect(aplicarFormaRemota("beto", 0, 50, false)).toBe(false);
    expect(aplicarFormaRemota("beto", 0, 49, false)).toBe(false);
    expect(estadoForma("beto")).toMatchObject({ paso: 1, n: 50, conEspecial: true });
  });
  it("revisa lo que llega por la red", () => {
    const m = new Set(["ana", "beto"]);
    expect(revisarForma({ j: "beto", k: 1, n: 5, e: true }, m, "ana")).toEqual({ j: "beto", k: 1, n: 5, e: true, d: "" });
    expect(revisarForma({ j: "ana", k: 1, n: 5 }, m, "ana")).toBeNull();
    expect(revisarForma({ j: "zoe", k: 1, n: 5 }, m, "ana")).toBeNull();
    expect(revisarForma({ j: "beto", k: 12, n: 5 }, m, "ana")).toBeNull();
    expect(revisarForma({ j: "beto", k: 1, n: 1.5 }, m, "ana")).toBeNull();
  });
});

import { aplicarPoderRemoto, alPedirPoder, alPoderPropio, alPrepararPoderes, pedirPoder, prepararPoderes, reiniciarPoderes } from "./poderes";
import { revisarPoder } from "../servicios/gestosSala";
describe("poderes de cada jugador", () => {
  beforeEach(() => reiniciarPoderes());
  it("pide sin espera y descarta los viejos de la red", () => {
    const vistos: string[] = [];
    const fuera = alPedirPoder(e => vistos.push(`${e.jugador}:${e.poder}`));
    expect(pedirPoder("ana", "rayo", 1_000_000)).toBe(true);
    expect(pedirPoder("ana", "rayo", 1_000_010)).toBe(true);
    expect(pedirPoder("ana", "<x>", 1_005_000)).toBe(false);
    expect(aplicarPoderRemoto("beto", "escudo", 7)).toBe(true);
    expect(aplicarPoderRemoto("beto", "escudo", 7)).toBe(false);
    expect(vistos).toEqual(["ana:rayo", "ana:rayo", "beto:escudo"]);
    fuera();
  });
  it("preparar avisa a las escenas y no va por la red", () => {
    const vistos: string[] = [], red: unknown[] = [];
    const a = alPrepararPoderes(j => vistos.push(j)), b = alPoderPropio(e => red.push(e));
    prepararPoderes("ana");
    expect(vistos).toEqual(["ana"]);
    expect(red).toEqual([]);
    a(); b();
    prepararPoderes("ana");
    expect(vistos).toEqual(["ana"]);
  });
  it("revisa lo que llega por la red", () => {
    const m = new Set(["ana", "beto"]);
    expect(revisarPoder({ j: "beto", k: "rayo", n: 3 }, m, "ana")).toEqual({ j: "beto", k: "rayo", n: 3 });
    expect(revisarPoder({ j: "ana", k: "rayo", n: 3 }, m, "ana")).toBeNull();
    expect(revisarPoder({ j: "beto", k: "Rayo!", n: 3 }, m, "ana")).toBeNull();
    expect(revisarPoder({ j: "beto", k: "rayo", n: 0 }, m, "ana")).toBeNull();
  });
});
