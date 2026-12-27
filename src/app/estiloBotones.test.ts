import { describe, expect, it } from "vitest";
import { CARAS, conBotones, conBotonesDicho, estiloBotones, estiloDelControl } from "./estiloBotones";
import { ajustesDeFabrica, guardarMando, limpiarAjustes } from "./mandoAjustes";

describe("estilo de los botones", () => {
  it("viene como en Xbox y se cambia a PlayStation", () => {
    expect(estiloBotones()).toBe("xbox"); expect(conBotones("{x} {o} {c} {t}")).toBe("A B X Y"); expect(conBotones("{l1} {r2}")).toBe("LB RT");
    guardarMando({ botones: "play" }); expect(conBotones("{x} {o} {c} {t}")).toBe("✕ ○ □ △"); expect(conBotones("{l1} {r2}")).toBe("L1 R2"); expect(conBotonesDicho("{c}")).toBe("cuadro");
    guardarMando({ botones: "xbox" });
  });
  it("A verde, B rojo, X azul y Y amarillo", () => {
    const c = CARAS.xbox; expect(c.x.color).toBe(CARAS.play.t.color); expect(c.o.color).toBe(CARAS.play.o.color); expect(c.c.color).toBe(CARAS.play.x.color); expect(c.t.color).toBe("#ffc400");
  });
  it("lo guardado antes, o lo que no cuadra, queda en Xbox", () => {
    expect(limpiarAjustes({ ...ajustesDeFabrica(), botones: undefined }).botones).toBe("xbox"); expect(limpiarAjustes({ botones: "play" }).botones).toBe("play"); expect(limpiarAjustes({ botones: "<x>" }).botones).toBe("xbox");
  });
  it("el control conectado dice su estilo", () => {
    const p = (id: string, connected = true) => ({ id, connected });
    expect(estiloDelControl([null, p("Unknown Gamepad (Vendor: 045e Product: 0b13)")])).toBe("xbox"); expect(estiloDelControl([p("Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)")])).toBe("play");
    expect(estiloDelControl([p("Xbox", false), p("Otro")])).toBeNull();
  });
});
