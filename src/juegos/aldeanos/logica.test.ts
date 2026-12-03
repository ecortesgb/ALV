import { describe, expect, it } from "vitest";
import type { PrivadoAldeano } from "../../engine/aldeanos";
import type { Publico } from "../general/texto";
import { desenlaceAldeanos, fuegoDe, ganoYo, letreroAldea, luzDe, objetivos, puedeReanimar, salidoDe, valorNoche } from "./logica";

const vivos = ["a", "b", "c", "d", "e"];
const rol = (p: PrivadoAldeano) => p;

describe("objetivos de Aldeanos", () => {
  it("de noche nadie se elige a sí mismo, salvo el doctor", () => {
    expect(objetivos({ etapa: "noche", yo: "a", vivos, mio: rol({ rol: "aldeano" }) })).toEqual(["b", "c", "d", "e"]);
    expect(objetivos({ etapa: "noche", yo: "a", vivos, mio: rol({ rol: "doctor" }) })).toContain("a");
  });
  it("el asesino no puede elegir a sus cómplices y el doctor no repite", () => {
    expect(objetivos({ etapa: "noche", yo: "a", vivos, mio: rol({ rol: "asesino", companeros: ["b"] }) })).toEqual(["c", "d", "e"]);
    expect(objetivos({ etapa: "noche", yo: "a", vivos, mio: rol({ rol: "doctor", ultimo: "c" }) })).toEqual(["a", "b", "d", "e"]);
  });
  it("de día y en el disparo se elige a cualquier otro vivo; en papeles y discusión a nadie", () => {
    expect(objetivos({ etapa: "votar", yo: "a", vivos })).toEqual(["b", "c", "d", "e"]);
    expect(objetivos({ etapa: "disparo", yo: "a", vivos })).toEqual(["b", "c", "d", "e"]);
    expect(objetivos({ etapa: "discusion", yo: "a", vivos })).toEqual([]);
    expect(objetivos({ etapa: "papeles", yo: "a", vivos })).toEqual([]);
  });
});

describe("valor de la noche", () => {
  it("el paramédico manda si usa su salvada y solo si no la gastó", () => {
    expect(valorNoche(rol({ rol: "paramedico", usado: false }), "b", true)).toEqual({ objetivo: "b", reanimar: true });
    expect(valorNoche(rol({ rol: "paramedico", usado: false }), "b", false)).toEqual({ objetivo: "b", reanimar: false });
    expect(valorNoche(rol({ rol: "paramedico", usado: true }), "b", true)).toEqual({ objetivo: "b", reanimar: false });
    expect(puedeReanimar(rol({ rol: "paramedico", usado: true }))).toBe(false);
  });
  it("los demás mandan solo el objetivo", () => {
    expect(valorNoche(rol({ rol: "detective" }), "b", true)).toEqual({ objetivo: "b" });
  });
});

const vista = (fase: string, revelado: unknown, etapa: string) => ({ fase, revelado, aldeanos: { etapa } }) as unknown as Publico;

describe("luz, fuego y salidas", () => {
  it("noche en papeles y noche; día en discusión, votación y disparo", () => {
    expect(luzDe(vista("contestando", undefined, "papeles"))).toBe("noche");
    expect(luzDe(vista("contestando", undefined, "noche"))).toBe("noche");
    expect(luzDe(vista("contestando", undefined, "discusion"))).toBe("dia");
    expect(luzDe(vista("contestando", undefined, "disparo"))).toBe("dia");
    expect(fuegoDe(vista("contestando", undefined, "noche"))).toBe("bajo");
    expect(fuegoDe(vista("contestando", undefined, "votar"))).toBe("vivo");
  });
  it("los revelados siguen la luz de su ronda", () => {
    expect(luzDe(vista("revelada", { tipo: "noche" }, "noche"))).toBe("noche");
    expect(luzDe(vista("revelada", { tipo: "dia" }, "votar"))).toBe("dia");
  });
  it("de noche y en el disparo se cae; de día sale volando", () => {
    expect(salidoDe(vista("revelada", { tipo: "noche", muerto: "a" }, "noche"))).toEqual({ id: "a", como: "matar" });
    expect(salidoDe(vista("revelada", { tipo: "disparo", muerto: "b" }, "disparo"))).toEqual({ id: "b", como: "matar" });
    expect(salidoDe(vista("revelada", { tipo: "dia", eliminado: "c" }, "votar"))).toEqual({ id: "c", como: "expulsar" });
    expect(salidoDe(vista("revelada", { tipo: "noche", muerto: null }, "noche"))).toBeNull();
    expect(salidoDe(vista("contestando", undefined, "noche"))).toBeNull();
  });
});

describe("textos", () => {
  it("letrero de la ronda", () => {
    expect(letreroAldea({ etapa: "papeles", tipo: "noche", noche: 1 })).toBe("La aldea");
    expect(letreroAldea({ etapa: "noche", tipo: "noche", noche: 2 })).toBe("Noche 2");
    expect(letreroAldea({ etapa: "votar", tipo: "dia", noche: 2 })).toBe("Día 2");
  });
  it("dice quién murió, con su papel solo si viene", () => {
    const v = { jugadores: [{ id: "a", nombre: "Ana" }], fase: "revelada", revelado: { tipo: "noche", muerto: "a", papel: "doctor" } } as unknown as Publico;
    expect(desenlaceAldeanos(v)).toEqual({ titular: "Amaneció: murió Ana", detalle: "Su papel: Doctor" });
    expect(desenlaceAldeanos({ ...v, revelado: { tipo: "noche", muerto: null } } as unknown as Publico).titular).toBe("Nadie murió esta noche");
  });
  it("quién ganó", () => {
    expect(ganoYo({ fin: "pueblo", papeles: { a: "aldeano", b: "asesino" } }, "a")).toBe(true);
    expect(ganoYo({ fin: "pueblo", papeles: { a: "aldeano", b: "asesino" } }, "b")).toBe(false);
    expect(ganoYo({ fin: "asesinos", papeles: { a: "aldeano", b: "asesino" } }, "b")).toBe(true);
  });
});
