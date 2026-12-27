import { describe, expect, it } from "vitest";
import { quienContesta, respuestasDe } from "./contestaMando";
import type { Publico } from "./texto";

const base = (x: object) => ({ fase: "contestando", motor: "turnos-cartas", esperados: ["b"], contestaron: [], jugadores: [{ id: "a" }, { id: "b" }, { id: "c" }], ...x }) as unknown as Publico;
const vr = (x: object, esperado: string) => base({ esperados: [esperado], verdadReto: { pregunta: "a", responde: "b", verdadUsada: [], ...x } });
const teclas = (v: Publico, yo: string) => respuestasDe(v, yo).map(o => o.b).join("");

describe("contestar con el mando", () => {
  it("Verdad o reto: elige quien responde; idea y calificación, quien pregunta", () => {
    expect(teclas(vr({ etapa: "elegir" }, "b"), "b")).toBe("xo");
    expect(teclas(vr({ etapa: "elegir" }, "b"), "a")).toBe("");
    expect(teclas(vr({ etapa: "elegir", verdadUsada: ["b"] }, "b"), "b")).toBe("o");
    expect(respuestasDe(vr({ etapa: "fuente", eleccion: "reto" }, "a"), "a").map(o => o.datos.valor)).toEqual([{ fuente: "app" }, { fuente: "voz" }]);
    expect(respuestasDe(vr({ etapa: "calificar", eleccion: "verdad" }, "a"), "a").map(o => o.datos.valor)).toEqual(["cumplio", "no", "tomo"]);
  });
  it("¿Qué prefieres? de dos: primero eliges y luego adivinas", () => {
    const v = base({ motor: "votacion", carta: { texto: "A", opcionB: "B" }, jugadores: [{ id: "a" }, { id: "b" }] });
    expect(respuestasDe(v, "b")[0]!.datos.valor).toEqual({ eleccion: "a" });
    expect(respuestasDe(v, "b", "a")[1]!.datos.valor).toEqual({ eleccion: "a", prediccion: "b" });
  });
  it("en pausa, ya contestado o con Dos caminos ajeno no manda nada", () => {
    expect(teclas(base({ pausada: true }), "b")).toBe("");
    expect(teclas(base({ contestaron: ["b"] }), "b")).toBe("");
    expect(teclas(base({ turnoDe: "b", efectos: { caminos: [{ texto: "1" }, { texto: "2" }] } }), "a")).toBe("");
    expect(quienContesta(base({ esperados: ["a", "b"] }))).toBeUndefined();
  });
});
