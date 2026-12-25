import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CORTE_MS, crearDirecto, crearFiltro, leerSenal, PULSO_MS, SANO_MS, type Directo, type Senal } from "./directo";
import { aire, crearPar, pares } from "./directo.falso";

const pasar = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); };
beforeEach(() => { vi.useFakeTimers(); aire.vivo = true; pares.clear(); });
afterEach(() => { vi.useRealTimers(); });

describe("enlace directo", () => {
  function dos() {
    const oido: string[] = [], senales: Senal[] = []; let tv!: Directo, cel!: Directo;
    tv = crearDirecto({ lado: "pantalla", yo: "tv", crearPar, mandar: s => { senales.push(s); cel.senal(s); }, alMensaje: (de, t) => oido.push(`${de}:${t}`) });
    cel = crearDirecto({ lado: "celular", yo: "ana", crearPar, mandar: s => { senales.push(s); tv.senal(s); }, alMensaje: (de, t) => oido.push(`${de}>${t}`) });
    return { tv, cel, oido, senales };
  }
  it("la pantalla saluda al celular que oye y se hablan por los dos lados", async () => {
    const { tv, cel, oido, senales } = dos();
    tv.oir("ana"); await pasar();
    expect(senales.map(s => s.t)).toEqual(["oferta", "respuesta"]);
    expect(tv.sanos()).toEqual(["ana"]); expect(cel.sanos()).toEqual(["tv"]);
    expect(cel.enviar("x")).toEqual(["tv"]); expect(tv.enviar("y", "ana", true)).toEqual(["ana"]); expect(tv.enviar("z", "luis")).toEqual([]);
    await pasar(); expect(oido).toEqual(["ana:x", "tv>y"]);
    tv.cerrar(); cel.cerrar();
  });
  it("si el wifi se calla deja de contar, se corta y se vuelve a intentar", async () => {
    const { tv, cel } = dos(); tv.oir("ana"); await pasar();
    aire.vivo = false; await pasar(SANO_MS + PULSO_MS);
    expect(cel.enviar("x")).toEqual([]); expect(tv.sanos()).toEqual([]);
    await pasar(CORTE_MS); aire.vivo = true; tv.oir("ana"); await pasar();
    expect(tv.sanos()).toEqual(["ana"]);
    tv.cerrar(); cel.cerrar();
  });
  it("si no puede conectar, insiste cada vez menos", async () => {
    let ofertas = 0;
    const tv = crearDirecto({ lado: "pantalla", yo: "tv", crearPar, mandar: () => { ofertas++; }, alMensaje: () => {} });
    for (let i = 0; i < 120; i++) { tv.oir("ana"); await pasar(1000); }
    expect(ofertas).toBeGreaterThan(1); expect(ofertas).toBeLessThan(7); tv.cerrar();
  });
  it("no acepta saludos mal hechos ni de otro intento", async () => {
    const bien: Senal = { p: "tv", c: "ana", k: "1", t: "oferta", sdp: "v=0 x" };
    expect(leerSenal(bien)).toEqual(bien);
    for (const x of [null, "a", { ...bien, sdp: "hola" }, { ...bien, sdp: "v=0" + "x".repeat(9000) }, { ...bien, t: "otra" }, { ...bien, c: "" }]) expect(leerSenal(x)).toBeNull();
    const { tv, cel } = dos(); tv.senal({ ...bien, t: "respuesta" }); expect(tv.sanos()).toEqual([]); tv.cerrar(); cel.cerrar();
  });
  it("sin WebRTC no hace nada", () => {
    const d = crearDirecto({ lado: "pantalla", yo: "tv", mandar: () => { throw new Error("no"); }, alMensaje: () => {} });
    d.oir("ana"); expect(d.enviar("x")).toEqual([]); d.cerrar();
  });
});

it("filtro: lo repetido se tira, lo viejo de la palanca también, y recargar empieza de nuevo", () => {
  const f = crearFiltro(new Set(["mando"]));
  expect(f("a", 1, "boton")).toBe(true); expect(f("a", 1, "boton")).toBe(false);
  expect(f("a", 4, "mando")).toBe(true); expect(f("a", 3, "mando")).toBe(false); expect(f("a", 2, "boton")).toBe(true);
  expect(f("b", 1, "boton")).toBe(true); expect(f(undefined, 1, "boton")).toBe(true); expect(f(undefined, 1, "boton")).toBe(true);
});
