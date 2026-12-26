import { describe, expect, it } from "vitest";
import { caminoAlMando, miPantalla, pedirRegreso, recienConectada, recordarPantalla, deRegreso, esperaPantalla } from "./pantallaMia";

const C = "ABCDEFGHJKLMNPQRSTUVWXYZ";
describe("la pantalla que ya conectó este celular", () => {
  it("«Mando» nunca pide escanear otra vez si ya conectó una (Elías, 26 dic)", () => {
    expect(caminoAlMando({ viva: "K7PQ2M", sala: "K7PQ2M", recien: false, clave: C })).toEqual({ a: "sala", codigo: "K7PQ2M" });
    expect(caminoAlMando({ viva: null, sala: "K7PQ2M", recien: true, clave: C })).toEqual({ a: "sala", codigo: "K7PQ2M" });
    // La sala se cerró: se conecta sola a la misma pantalla.
    expect(caminoAlMando({ viva: null, sala: null, recien: false, clave: C })).toEqual({ a: "conectar", clave: C });
    expect(caminoAlMando({ viva: null, sala: "K7PQ2M", recien: false, clave: null })).toEqual({ a: "guia" });
  });
  it("recuerda la clave y deja de ser reciente", () => {
    recordarPantalla(C, 1000);
    expect([miPantalla(), recienConectada(5000), recienConectada(60_000)]).toEqual([C, true, false]);
  });
  it("el regreso aguanta que la pantalla se arme dos veces y se apaga al conectar o con el tiempo", () => {
    pedirRegreso(1000); expect([deRegreso(1100), deRegreso(1200), deRegreso(9000)]).toEqual([true, true, false]);
    recordarPantalla(C, 1300); expect(deRegreso(1400)).toBe(false);
  });
  it("mientras la pantalla vuelve, el celular sigue siendo mando (Elías, 26 dic)", () => {
    const o = { eraMando: true, forma: "mando", conecta: false, verAqui: false, partida: false, toca: false, tarda: false };
    expect(esperaPantalla(o)).toBe(true);
    expect(esperaPantalla({ ...o, forma: null, tarda: true })).toBe(true); // invitado que entró por el QR de la sala
    expect(esperaPantalla({ ...o, partida: true })).toBe(true);
    // A media partida nadie se queda sin contestar, y si la pantalla no vuelve se sigue en los celulares.
    expect(esperaPantalla({ ...o, partida: true, toca: true })).toBe(false);
    expect(esperaPantalla({ ...o, partida: true, tarda: true })).toBe(false);
    for (const x of [{ eraMando: false }, { conecta: true }, { verAqui: true }, { forma: "solo" }]) expect(esperaPantalla({ ...o, ...x })).toBe(false);
  });
});
