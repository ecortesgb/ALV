import { describe, expect, it } from "vitest";
import { crearAzar } from "../azar";
import PREGUNTAS from "../../content/packs/jeopardy.json";
import { CATEGORIAS_NAVIDAD, VALORES, controlJeopardy, crearJeopardy, lugaresJeopardy, respuestaDe, type EstadoJeopardy, type PreguntaJeopardy } from "./jeopardy";

const P = PREGUNTAS as PreguntaJeopardy[];
const EQ = [{ id: "a", nombre: "Los Reyes" }, { id: "b", nombre: "Los Pastores" }, { id: "c", nombre: "Los Renos" }];
const nuevo = (): EstadoJeopardy => crearJeopardy(EQ, P, crearAzar(3));
const c = (t: EstadoJeopardy, que: Parameters<typeof controlJeopardy>[1], datos: Record<string, unknown> = {}) => controlJeopardy(t, que, datos);

describe("Jeopardy navideño: preguntas", () => {
  it("110 preguntas, ids sin repetir, 11 categorías con 2 por valor", () => {
    expect(P).toHaveLength(110);
    expect(new Set(P.map(p => p.id)).size).toBe(110);
    const cats = [...new Set(P.map(p => p.categoria))];
    expect(cats).toHaveLength(11);
    for (const cat of cats) for (const v of VALORES) expect(P.filter(p => p.categoria === cat && p.valor === v), `${cat} ${v}`).toHaveLength(2);
    for (const p of P) { expect(p.pregunta.trim().length).toBeGreaterThan(5); expect(p.respuesta.trim().length).toBeGreaterThan(0); }
  });
});

describe("Jeopardy navideño: tablero", () => {
  it("25 casillas, 5 por categoría con 100…500", () => {
    const t = nuevo();
    expect(t.casillas).toHaveLength(25);
    for (const cat of t.categorias) expect(t.casillas.filter(x => x.categoria === cat).map(x => x.valor)).toEqual([...VALORES]);
  });

  it("el estado no trae ninguna respuesta", () => {
    const s = JSON.stringify(nuevo());
    expect(s).not.toContain("respuesta");
    // Salvo las de opción en la propia pregunta («¿Australia o Canadá?»), ninguna respuesta sale en el estado.
    const enPreguntas = P.map(p => p.pregunta).join(" ");
    for (const p of P) if (p.respuesta.length > 6 && !enPreguntas.includes(p.respuesta)) expect(s).not.toContain(p.respuesta);
  });

  it("elegir abre la pregunta; una usada o inexistente no vale", () => {
    const t = nuevo();
    const t1 = c(t, "elegir", { casilla: 3 });
    expect(t1.etapa).toEqual({ e: "pregunta", casilla: 3 });
    expect(c(t, "elegir", { casilla: 99 })).toBe(t);
    expect(c(t, "elegir", { casilla: "3" })).toBe(t);
    const usada = c(c(t1, "nadie"), "seguir");
    expect(c(usada, "elegir", { casilla: 3 })).toBe(usada);
  });

  it("acertar suma el valor solo a quien acertó y le da el turno", () => {
    const t = c(nuevo(), "elegir", { casilla: 2 }); // 300
    const valor = t.casillas[2]!.valor;
    const t2 = c(t, "acerto", { quien: "c" });
    expect(t2.puntos).toEqual({ a: 0, b: 0, c: valor });
    expect(t2.turno).toBe(2);
    expect(t2.etapa).toMatchObject({ e: "visto", casilla: 2, acerto: "c" });
    expect(c(t, "acerto", { quien: "zzz" })).toBe(t);
  });

  it("quien falla ya no puede acertar, los demás roban, y si fallan todos nadie se lleva nada", () => {
    const t = c(c(nuevo(), "elegir", { casilla: 1 }), "fallo", { quien: "a" });
    expect(t.etapa).toMatchObject({ e: "pregunta", fallaron: ["a"] });
    expect(c(t, "acerto", { quien: "a" })).toBe(t);
    expect(c(t, "fallo", { quien: "a" })).toBe(t);
    expect(c(t, "fallo", { quien: "zzz" })).toBe(t);
    expect(c(t, "acerto", { quien: "b" }).puntos).toEqual({ a: 0, b: 200, c: 0 });
    const todos = c(c(t, "fallo", { quien: "b" }), "fallo", { quien: "c" });
    expect(todos.etapa).toMatchObject({ e: "visto", acerto: null });
    expect(todos.puntos).toEqual({ a: 0, b: 0, c: 0 });
  });

  it("nadie no suma y pasa el turno al siguiente", () => {
    const t = c(c(nuevo(), "elegir", { casilla: 0 }), "nadie");
    expect(t.puntos).toEqual({ a: 0, b: 0, c: 0 });
    expect(t.turno).toBe(1);
    expect(t.etapa).toMatchObject({ e: "visto", acerto: null });
  });

  it("al usar las 25 llega al final; lugares con empate comparten", () => {
    let t = nuevo();
    for (let i = 0; i < 25; i++) {
      t = c(t, "elegir", { casilla: i });
      t = i === 0 ? c(t, "acerto", { quien: "a" }) : i === 1 ? c(t, "acerto", { quien: "b" }) : c(t, "nadie");
      t = c(t, "seguir");
    }
    expect(t.etapa).toEqual({ e: "final" });
    // a y b ganaron 100 cada quien (casillas 0 y 1 son 100 y 200 de la misma categoría)
    const l = lugaresJeopardy(t);
    expect(l.find(x => x.id === "b")!.lugar).toBe(1);
    expect(l.find(x => x.id === "c")!.lugar).toBe(3);
  });

  it("empate en puntos comparte lugar", () => {
    let t = nuevo();
    t = c(c(c(t, "elegir", { casilla: 0 }), "acerto", { quien: "a" }), "seguir");
    t = c(c(c(t, "elegir", { casilla: 5 }), "acerto", { quien: "b" }), "seguir");
    const l = lugaresJeopardy(t);
    expect(l.filter(x => x.lugar === 1).map(x => x.id).sort()).toEqual(["a", "b"]);
  });

  it("la respuesta se busca por la casilla", () => {
    const t = nuevo();
    expect(respuestaDe(P, t.casillas[0]!.id)).toBe(P.find(p => p.id === t.casillas[0]!.id)!.respuesta);
  });
});

describe("Jeopardy: temas para toda la familia", () => {
  it("cada tablero trae dos temas navideños, tres generales y las 25 casillas; con el tiempo salen todos", () => {
    const todas = P, vistos = new Set<string>();
    for (let s = 1; s <= 200; s++) {
      const t = crearJeopardy([{ id: "a", nombre: "A" }, { id: "b", nombre: "B" }], todas, crearAzar(s * 977));
      expect(t.casillas).toHaveLength(25);
      expect(t.categorias.filter(c => CATEGORIAS_NAVIDAD.includes(c))).toHaveLength(2);
      t.categorias.forEach(c => vistos.add(c));
    }
    expect(vistos.size).toBe(11);
    expect(new Set(todas.map(p => p.id)).size).toBe(todas.length);
  });
});
