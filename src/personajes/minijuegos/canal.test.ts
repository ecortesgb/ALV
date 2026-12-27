import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PULSO_MS, SANO_MS } from "../../servicios/directo";
import { aire, crearPar, pares } from "../../servicios/directo.falso";
import { conDirecto, ESTADO_NUBE_MS, type Canal, type Mensaje, validarDeCelular } from "./canal";

const pasar = async (ms = 0) => { await vi.advanceTimersByTimeAsync(ms); };
beforeEach(() => { vi.useFakeTimers(); aire.vivo = true; pares.clear(); });
afterEach(() => { vi.useRealTimers(); });

describe("canal de los minijuegos con wifi directo", () => {
  it("valida patada y dirección opcional de agarre", () => {
    const mensaje = (b: string, d: Record<string, unknown> = {}) => ({ de: "ana", tipo: "boton", d: { n: 1, b, ...d } });
    expect(validarDeCelular(mensaje("patada"))).toEqual({ n: 1, b: "patada" });
    expect(validarDeCelular(mensaje("agarrar", { x: -1, z: 0.4 }))).toEqual({ n: 1, b: "agarrar", x: -1, z: 0.4 });
    expect(validarDeCelular(mensaje("agarrar", { x: 0.25 }))).toBeNull();
    expect(validarDeCelular(mensaje("agarrar", { x: 0, z: Infinity }))).toBeNull();
    expect(validarDeCelular(mensaje("agarrar", { x: 1.01, z: 0 }))).toBeNull();
    expect(validarDeCelular(mensaje("patada", { x: 0, z: 0 }))).toBeNull();
  });
  it("valida lo que el mando elige en la pantalla", () => {
    const menu = (b: unknown) => validarDeCelular({ de: "ana", tipo: "menu", d: { n: 1, b } });
    for (const b of ["arr", "aba", "izq", "der", "x", "o", "start"]) expect(menu(b)).toEqual({ n: 1, b });
    for (const b of ["cerrar", "", 3, undefined]) expect(menu(b)).toBeNull();
  });
  /** Internet de mentira: le llega a todos los demás, como en la difusión. */
  function sala() {
    const oyen = new Map<string, (m: Mensaje) => void>(), nube: Mensaje[] = [], red = { vivo: true };
    const abrir = (yo: string) => (f: (m: Mensaje) => void): Canal => { oyen.set(yo, f); return { yo: () => yo, tipo: "nube", cerrar: () => oyen.delete(yo),
      enviar: (tipo, d = {}) => { const m = { de: yo, tipo, d }; nube.push(m); setTimeout(() => { if (red.vivo) for (const [id, g] of [...oyen]) if (id !== yo) g(m); }, 40); } }; };
    const entra = (yo: string) => { const oido: Mensaje[] = [], c = conDirecto(abrir(yo), yo, m => oido.push(m), undefined, crearPar); return { c, oido, de: (t: string) => oido.filter(m => m.tipo === t) }; };
    return { nube, red, entra, cuantos: (t: string) => nube.filter(m => m.tipo === t).length };
  }
  it("la palanca va solo por wifi, el botón por los dos y cuenta una vez", async () => {
    const s = sala(), tv = s.entra("tv"), ana = s.entra("ana"), luis = s.entra("luis");
    ana.c.enviar("ping", { t0: 1 }); luis.c.enviar("ping", { t0: 1 }); await pasar(120);
    expect(tv.c.directos()).toEqual(["ana", "luis"]);
    ana.c.enviar("mando", { x: 1, z: 0 }); ana.c.enviar("boton", { b: "saltar" }); for (let i = 0; i < 3; i++) ana.c.enviar("mando", { x: 0, z: 0 }); await pasar(120);
    expect(tv.de("mando").map(m => [m.de, m.d.x])).toEqual([["ana", 1], ["ana", 0], ["ana", 0], ["ana", 0]]); expect(tv.de("boton")).toHaveLength(1);
    expect(s.cuantos("mando")).toBe(1); expect(s.cuantos("boton")).toBe(1); // la palanca suelta se asegura
    [tv, ana, luis].forEach(x => x.c.cerrar());
  });
  it("si se cae el wifi, la palanca vuelve por internet; si se cae internet, sigue el wifi", async () => {
    const s = sala(), tv = s.entra("tv"), ana = s.entra("ana"); ana.c.enviar("ping", { t0: 1 }); await pasar(120);
    s.red.vivo = false; ana.c.enviar("boton", { b: "golpe" }); await pasar(120); expect(tv.de("boton")).toHaveLength(1);
    s.red.vivo = true; aire.vivo = false; await pasar(SANO_MS + PULSO_MS);
    ana.c.enviar("mando", { x: .5, z: 0 }); await pasar(50); expect(tv.de("mando")).toHaveLength(1);
    [tv, ana].forEach(x => x.c.cerrar());
  });
  it("el estado baja de internet cuando todos van por wifi, y le llega a quien no", async () => {
    const s = sala(), tv = s.entra("tv"), ana = s.entra("ana"); ana.c.enviar("ping", { t0: 1 }); await pasar(120);
    for (let i = 0; i < 10; i++) { tv.c.enviar("estado", { i }); await pasar(100); }
    expect(ana.de("estado").map(m => m.d.i)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); expect(s.cuantos("estado")).toBe(1);
    await pasar(ESTADO_NUBE_MS); tv.c.enviar("estado", { i: 10 }); await pasar(50); expect(s.cuantos("estado")).toBe(2);
    aire.vivo = false; const luis = s.entra("luis"); luis.c.enviar("ping", { t0: 1 }); await pasar(120);
    tv.c.enviar("estado", { i: 11 }); await pasar(50); expect(luis.de("estado").map(m => m.d.i)).toEqual([11]);
    [tv, ana, luis].forEach(x => x.c.cerrar());
  });
  it("nadie se hace pasar por otro: el remitente lo pone el enlace", async () => {
    const s = sala(), tv = s.entra("tv"), ana = s.entra("ana"); ana.c.enviar("ping", { t0: 1 }); await pasar(120);
    ana.c.enviar("boton", { b: "golpe", de: "luis" }); await pasar(120);
    expect(tv.de("boton").every(m => m.de === "ana")).toBe(true); [tv, ana].forEach(x => x.c.cerrar());
  });
});
