import { describe, expect, it, vi } from "vitest";
import { ajustesDeFabrica, ajustesMando, BOTONES_MANDO, botonDe, DE_FABRICA, ESCENAS_MANDO, FUNCIONES, guardarMando, limpiarAjustes, LOGOS_MANDO, mandoDeFabrica, ponerFuncion, recibirMando, rotulos } from "./mandoAjustes";
import { srcLogoMando } from "./estiloBotones";
import { alPedirGiro, pedirGiro } from "./giro";

describe("mando configurable", () => {
  it("de fábrica trae el logo del mando y cada función una sola vez", () => {
    const a = ajustesDeFabrica();
    expect(a.logo).toBe("control");
    for (const g of ["menus", "juego"] as const) expect([...BOTONES_MANDO.map(b => a[g][b])].sort()).toEqual(Object.keys(FUNCIONES[g]).sort());
  });
  it("cambiar un botón intercambia los dos y nunca pierde una función", () => {
    const r = ponerFuncion(DE_FABRICA.juego, "c", "saltar");
    expect(r.c).toBe("saltar"); expect(r.x).toBe("patada"); expect(botonDe(r, "saltar")).toBe("c");
    expect(new Set(Object.values(r)).size).toBe(8);
    expect(ponerFuncion(r, "c", "saltar")).toBe(r);
    expect(ponerFuncion(r, "c", "volar")).toBe(r);
  });
  it("lo guardado que no cuadra vuelve a lo de fábrica", () => {
    expect(limpiarAjustes(null)).toEqual(ajustesDeFabrica());
    expect(limpiarAjustes({ logo: "<script>", menus: { ...DE_FABRICA.menus, x: "o" }, juego: "hola", zurdo: 1, v: -3 })).toEqual(ajustesDeFabrica());
    const mio = { ...ajustesDeFabrica(4), logo: "corto" as const, zurdo: true, menus: ponerFuncion(DE_FABRICA.menus, "x", "o") };
    expect(limpiarAjustes(JSON.parse(JSON.stringify(mio)))).toEqual(mio);
  });
  it("lo guardado antes de Apuntar y Cubrirse conserva sus cambios", () => {
    const viejo = { ...DE_FABRICA.juego, l1: "saltar", x: "poder2", r1: "festejo" };
    expect(limpiarAjustes({ juego: viejo }).juego).toEqual({ ...DE_FABRICA.juego, l1: "saltar", x: "fijar", r1: "cubrir" });
  });
  it("entre el celular y la pantalla gana el cambio más nuevo", () => {
    mandoDeFabrica(); guardarMando({ logo: "bloques" });
    const v = ajustesMando().v;
    recibirMando({ ...ajustesDeFabrica(v - 1), logo: "corto" }); expect(ajustesMando().logo).toBe("bloques");
    recibirMando(undefined); expect(ajustesMando().logo).toBe("bloques");
    recibirMando({ ...ajustesDeFabrica(v + 1), logo: "corto" }); expect(ajustesMando().logo).toBe("corto");
  });
  it("los letreros siguen los cambios, menos donde el símbolo es la respuesta", () => {
    const a = { ...ajustesDeFabrica(), zurdo: true, menus: ponerFuncion(DE_FABRICA.menus, "x", "o") }, ve = (id: string) => rotulos(ESCENAS_MANDO.find(e => e.id === id)!, a);
    expect(ve("menus").x).toBe("Atrás"); expect(ve("menus").o).toBe("Aceptar");
    expect(ve("fisicos").pal).toBe("Agarrar, o elegir a quién apuntas"); expect(ve("fisicos").der).toBe("Moverte");
    expect(ve("preguntas").x).toBe("Respuesta {x}"); expect(ve("preguntas").start).toBe("");
  });
  it("cada logo es una imagen distinta", () => expect(new Set(LOGOS_MANDO.map(srcLogoMando)).size).toBe(LOGOS_MANDO.length));
});

describe("girar al personaje", () => {
  it("primero el suyo; si no se ve, el de la pantalla; y repartido en pasos", () => {
    vi.useFakeTimers();
    let ana = 0, otro = 0;
    const f1 = alPedirGiro((j, n) => { if (j !== "ana" && j !== null) return false; ana += n; return true; });
    expect(pedirGiro("ana", .6)).toBe(true); vi.runAllTimers(); expect(ana).toBeCloseTo(.6);
    expect(pedirGiro("beto", .6, false)).toBe(false); vi.runAllTimers(); expect(ana).toBeCloseTo(.6);
    const f2 = alPedirGiro((j, n) => { if (j !== "beto") return false; otro += n; return true; });
    expect(pedirGiro("beto", .3)).toBe(true); vi.runAllTimers(); expect(otro).toBeCloseTo(.3); expect(ana).toBeCloseTo(.6);
    f1(); f2(); expect(pedirGiro("ana", .3)).toBe(false);
    vi.useRealTimers();
  });
});
