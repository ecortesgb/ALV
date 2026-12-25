import { describe, expect, it } from "vitest";
import { crearAzar } from "../azar";
import PREGUNTAS from "../../content/packs/jeopardy.json";
import { CATEGORIAS_NAVIDAD, VALORES, controlJeopardy, crearJeopardy, lugaresJeopardy, respuestaDe, type EstadoJeopardy, type PreguntaJeopardy, claveJeopardy, esCorrecta, jugadaJeopardy, opcionesDe, publicoJeopardy } from "./jeopardy";

const P = PREGUNTAS as PreguntaJeopardy[];
const EQ = [{ id: "a", nombre: "Los Reyes" }, { id: "b", nombre: "Los Pastores" }, { id: "c", nombre: "Los Renos" }];
const nuevo = (): EstadoJeopardy => crearJeopardy(EQ, P, crearAzar(3));
const c = (t: EstadoJeopardy, que: Parameters<typeof controlJeopardy>[1], datos: Record<string, unknown> = {}) => controlJeopardy(t, que, datos);

describe("Jeopardy navideño: preguntas", () => {
  it("220 preguntas, ids sin repetir, 11 categorías con 4 por valor", () => {
    expect(P).toHaveLength(220);
    expect(new Set(P.map(p => p.id)).size).toBe(220);
    const cats = [...new Set(P.map(p => p.categoria))];
    expect(cats).toHaveLength(11);
    for (const cat of cats) for (const v of VALORES) expect(P.filter(p => p.categoria === cat && p.valor === v), `${cat} ${v}`).toHaveLength(4);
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
    expect(t1.etapa).toEqual({ e: "pregunta", casilla: 3, responde: "a" });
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

  it("contesta quien escogió; al fallar, la palabra es de quien la pida, y si solo queda uno le toca directo", () => {
    let t = c(c(nuevo(), "elegir", { casilla: 1 }), "fallo");
    expect(t.etapa).toMatchObject({ fallaron: ["a"], responde: null });
    expect(jugadaJeopardy(t, "a", { pido: true })).toBe(t);
    t = jugadaJeopardy(t, "c", { pido: true });
    expect(t.etapa).toMatchObject({ responde: "c" });
    expect(jugadaJeopardy(t, "b", { pido: true })).toBe(t);
    t = c(t, "fallo");
    expect(t.etapa).toMatchObject({ fallaron: ["a", "c"], responde: "b" });
    expect(c(t, "acerto").puntos).toEqual({ a: 0, b: 200, c: 0 });
  });

  it("desde el celular solo escoge quien tiene el turno, y las opciones elegidas no se publican", () => {
    const t = nuevo();
    expect(jugadaJeopardy(t, "b", { casilla: 0 })).toBe(t);
    expect(jugadaJeopardy(t, "zzz", { casilla: 0 })).toBe(t);
    for (const malo of [null, "x", {}, { casilla: "0" }, { opcion: 1 }]) expect(jugadaJeopardy(t, "a", malo)).toBe(t);
    const o = c(jugadaJeopardy(t, "a", { casilla: 0 }), "opciones", { lista: ["1", "2", "3", "4"] }), m = jugadaJeopardy(o, "b", { opcion: 2 });
    expect(m.etapa).toMatchObject({ marcas: { b: 2 } });
    expect(publicoJeopardy(m).etapa).toMatchObject({ marcas: { b: -1 } });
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

  it("con opciones: cuatro con la buena adentro, valen la mitad y pueden atinarle varios", () => {
    const t = c(nuevo(), "elegir", { casilla: 2 }), id = t.casillas[2]!.id, lista = opcionesDe(P, id), buena = lista.findIndex(o => esCorrecta(P, id, o)), mala = (buena + 1) % 4;
    let o = c(t, "opciones", { lista });
    expect(o.etapa).toMatchObject({ opciones: lista });
    expect(c(o, "opciones", { lista })).toBe(o);
    expect(c(o, "marcar", { quien: "a", opcion: 9 })).toBe(o);
    expect(c(t, "marcar", { quien: "a", opcion: 0 })).toBe(t);
    o = c(c(c(o, "marcar", { quien: "a", opcion: mala }), "marcar", { quien: "b", opcion: buena }), "marcar", { quien: "c", opcion: buena });
    expect(o.puntos).toEqual({ a: 0, b: 0, c: 0 });
    const v = c(o, "revelar", { respuesta: respuestaDe(P, id), buena });
    expect(v.puntos).toEqual({ a: 0, b: 150, c: 150 });
    expect(v.etapa).toMatchObject({ e: "visto", acerto: "b", varios: ["b", "c"], gano: 150, buena });
    expect(c(c(t, "opciones", { lista }), "revelar", { respuesta: "x", buena }).etapa).toMatchObject({ e: "visto", acerto: null });
  });

  it("sin opciones, revelar enseña la respuesta y luego se dice quién acertó, con el valor completo", () => {
    const t = c(c(nuevo(), "elegir", { casilla: 1 }), "revelar", { respuesta: "x" });
    expect(t.etapa).toMatchObject({ e: "pregunta", revelada: "x" });
    expect(c(t, "opciones", { lista: ["1", "2", "3", "4"] })).toBe(t);
    expect(c(t, "acerto", { quien: "b" }).puntos.b).toBe(200);
  });

  it("las 220 traen tres falsas distintas, y las que ya salieron esperan", () => {
    expect(P).toHaveLength(220);
    for (const p of P) { const o = opcionesDe(P, p.id); expect(new Set(o).size, p.id).toBe(4); expect(o.filter(x => esCorrecta(P, p.id, x)), p.id).toHaveLength(1); expect(claveJeopardy(p.id), p.id).toMatch(/^jp-[a-z]+-0\d\d$/); }
    expect(new Set(P.map(p => claveJeopardy(p.id))).size).toBe(220);
    const gente = [{ id: "a", nombre: "A" }], uno = crearJeopardy(gente, P, crearAzar(5)), ya = new Set(uno.casillas.map(x => x.id));
    const dos = crearJeopardy(gente, P, crearAzar(5), id => ya.has(id));
    expect(dos.casillas.some(x => ya.has(x.id))).toBe(false);
    expect(crearJeopardy(gente, P, crearAzar(5), () => true).casillas).toHaveLength(25);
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
