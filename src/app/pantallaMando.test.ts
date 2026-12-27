import { describe, expect, it } from "vitest";
import { esMiMandoEnEspera } from "../servicios/mandoSala";
import { activarPantalla, seSolto, soltarPantalla } from "./pantallaMando";
import type { Publico } from "../juegos/general/texto";
import { necesitaCelular } from "./necesitaCelular";
import { alcanceDe, alcanceEn, leerAvisoPantalla, leerBoton, leerPestana } from "./pantallaMando";

const sala = { id: "s", codigo: "ABCDEF", anfitrion: "ana" };
describe("quién maneja la pantalla", () => {
  it("el celular del anfitrión, y los demás solo en su turno", () => {
    const e = { sala, celulares: ["ana", "beto", "caro"], equipo: ["beto"] };
    expect(["ana", "beto", "caro", ""].map(x => alcanceDe(x, e))).toEqual(["todo", "turno", "nada", "nada"]);
  });
  it("si el anfitrión no trae celular, cualquiera", () => {
    expect(alcanceDe("caro", { sala, celulares: ["caro"], equipo: [] })).toBe("todo");
    expect(alcanceDe("caro", { sala: null, celulares: ["caro"], equipo: [] })).toBe("nada");
  });
  it("el anfitrión presta el control sin perderlo", () => {
    const e = { sala, celulares: ["ana", "beto", "caro"], equipo: [], manda: "caro" }, a = { anfitrion: "ana", conAnfitrion: true, equipo: ["beto"], manda: "caro" };
    expect(["ana", "beto", "caro"].map(x => alcanceDe(x, e))).toEqual(["todo", "nada", "todo"]);
    expect(["ana", "beto", "caro", "dani"].map(x => alcanceEn(x, a))).toEqual(["todo", "turno", "todo", "nada"]);
    expect(alcanceEn("dani", { ...a, conAnfitrion: false })).toBe("todo");
  });
  it("la respuesta a un pedido y los equipos de siete se leen completos", () => {
    const l = leerAvisoPantalla({ ve: "menu", alcance: { equipo: [..."abcdefghij"] }, celulares: ["ana", 3], respuesta: { id: "ana", n: 7, motivo: "x".repeat(200) } })!;
    expect([l.alcance.equipo.length, l.celulares, l.respuesta?.motivo?.length]).toEqual([10, ["ana"], 120]);
    expect(leerAvisoPantalla({ ve: "menu", respuesta: { n: "7" } })?.respuesta).toBeNull();
  });
  it("la tira del celular: solo pestañas que existen, y nada fuera del menú", () => {
    expect(["ir:tienda", "ir:admin", "tienda", 3].map(leerPestana)).toEqual(["tienda", null, null, null]);
    expect(leerBoton("ir:tienda")).toBeNull();
    expect(["ranking", "", "admin", undefined].map(pestana => leerAvisoPantalla({ ve: "menu", pestana })!.pestana)).toEqual(["ranking", "", undefined, undefined]);
  });
  it("lo que llega por el canal se limpia", () => {
    expect(["x", "der", "F5", 3, null].map(leerBoton)).toEqual(["x", "der", null, null, null]);
    expect(leerAvisoPantalla({ ve: "otra" })).toBeNull();
    expect(leerAvisoPantalla({ ve: "tv", titulo: "a".repeat(99), alcance: { equipo: ["b", 4] } })).toMatchObject({ ve: "tv", titulo: "a".repeat(60), texto: null, alcance: { equipo: ["b"], conAnfitrion: false } });
  });
});
describe("una pantalla recién abierta y el celular que la espera", () => {
  it("solo cuenta el mando de la misma cuenta, y detenido", () => {
    const x = { id: "ana", espera: true };
    expect(esMiMandoEnEspera("aqui", x, "ana")).toBe(true);
    for (const [e, d, yo] of [["aqui", { id: "ana" }, "ana"], ["aqui", x, "beto"], ["boton", x, "ana"], ["aqui", { espera: true }, ""]] as const) expect(esMiMandoEnEspera(e, d, yo)).toBe(false);
  });
  it("si se soltó a propósito no se conecta sola, hasta volver a ser pantalla", () => {
    soltarPantalla(); expect(seSolto()).toBe(true); activarPantalla(true); expect(seSolto()).toBe(false); soltarPantalla();
  });
});
describe("cuándo el celular deja de ser mando", () => {
  const o = { explicando: false, soloPantalla: false, secreto: false };
  const v = (x: Partial<Publico>) => ({ jugadores: [{ id: "ana" }, { id: "beto" }], fase: "contestando", esperados: ["ana", "beto"], contestaron: [], juegoId: "trivia", ...x }) as unknown as Publico;
  it("al contestar, hasta que contesta", () => {
    expect(necesitaCelular(v({}), "ana", o)).toBe(true);
    expect(necesitaCelular(v({ contestaron: ["ana"] }), "ana", o)).toBe(false);
    expect(necesitaCelular(v({ fase: "revelada" }), "ana", o)).toBe(false);
    expect(necesitaCelular(v({}), "otro", o)).toBe(false);
  });
  it("en Trivia se queda con tu respuesta y tu resultado hasta la siguiente pregunta", () => {
    const t = (x: Partial<Publico>) => v({ motor: "trivia" as never, ...x });
    expect(necesitaCelular(t({ contestaron: ["ana"] }), "ana", o)).toBe(true);
    expect(necesitaCelular(t({ fase: "revelada" }), "ana", o)).toBe(true);
    expect(necesitaCelular(t({ fase: "terminada" }), "ana", o)).toBe(false);
    expect(necesitaCelular(t({}), "otro", o)).toBe(false);
  });
  it("en pausa o mientras se explica, no", () => {
    expect(necesitaCelular(v({ pausada: true }), "ana", o)).toBe(false);
    expect(necesitaCelular(v({}), "ana", { ...o, explicando: true })).toBe(false);
  });
  it("en los juegos de pantalla solo quien tiene la palabra secreta en su turno", () => {
    const d = v({ turnoDe: "beto" }), p = { ...o, soloPantalla: true };
    expect(necesitaCelular(d, "beto", { ...p, secreto: true })).toBe(true);
    expect(necesitaCelular(d, "beto", p)).toBe(false);
    expect(necesitaCelular(d, "ana", { ...p, secreto: true })).toBe(false);
  });
  it("al repartir papeles, todos ven el suyo", () => {
    expect(necesitaCelular(v({ fase: "revelada", aldeanos: { etapa: "papeles" } as never }), "ana", o)).toBe(true);
  });
  it("en regalos todos conservan el mando de la pantalla, también quien tira", () => {
    const regalos = v({ navidad: { juego: "regalos", activo: "beto", etapa: "tirar" } as never });
    expect(necesitaCelular(regalos, "beto", o)).toBe(false);
    expect(necesitaCelular(regalos, "ana", o)).toBe(false);
  });
});
