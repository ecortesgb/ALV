import { describe, expect, it } from "vitest";
import type { CartaAlbum } from "../coleccionDatos";
import { arriba, caras, correFila, hojasQueGiran, leePalanca, leerColocadas, madreDe, paginas, personajesDe, pliegoDeCara, porColocar, primeraCara, primeraVez, puntos, separadores, sigueSola, subsecciones, totalHojas, ultimoPliego, vecinoDe } from "./libroDatos";
import type { Mazo } from "./mesaDatos";

const carta = (clave: string, mia = true) => ({ clave, mia, cuantas: mia ? 2 : 0, tipo: "personaje" }) as unknown as CartaAlbum;
const mazo = (clave: string, cartas: CartaAlbum[], hijos: Mazo[] = []): Mazo => ({ clave, nombre: clave, color: "#000", color2: "#fff", lugar: "x", cartas, hijos });
const persona = (id: string, ids: string[]) => mazo("p." + id, ids.map(i => carta("personaje:" + i)));
const marvel = () => {
  const armaduras = persona("iron-man", ["iron-man", "tony-stark", "iron-man-mk1", "otra-armadura"]), av = [persona("hulk", ["hulk"]), persona("capitan-america", ["capitan-america"]), armaduras, persona("thor", ["thor", "thor-capa-roja"]), persona("hawkeye", ["hawkeye"])], x = [persona("wolverine", ["wolverine"])];
  const seccion = (id: string, h: Mazo[]) => mazo("s.marvel." + id, h.flatMap(m => [...m.cartas]), h);
  const h = [seccion("avengers", av), seccion("x-men", x)];
  return [mazo("s.marvel", h.flatMap(m => [...m.cartas]), h), mazo("s.dc", [carta("personaje:batman")])];
};

describe("las páginas del libro", () => {
  it("van por secciones: Marvel, Avengers, sus personajes, X-Men y luego las demás sagas", () => {
    const l = paginas(marvel(), false);
    expect([...new Set(l.map(c => c.seccion))]).toEqual(["marvel", "avengers", "iron-man", "capitan-america", "thor", "hulk", "x-men", "s.dc"]);
    expect(l.filter(c => c.seccion === "s.dc").map(c => c.tipo)).toEqual(["portada"]);
  });
  it("con dos páginas a la vista, cada sección empieza en su propia vista", () => {
    const l = paginas(marvel(), true), vista = (i: number) => caras(pliegoDeCara(i, true), l.length, true);
    for (const s of new Set(l.map(c => c.seccion))) { const { izq, der } = vista(primeraCara(l, s)); for (const i of [izq, der]) if (i >= 0) expect(l[i]!.seccion).toBe(s); }
  });
  it("las armaduras siguen el orden de la serie y lo demás va con las especiales, sin repetir", () => {
    const l = paginas(marvel(), false), hojas = l.flatMap(c => c.seccion === "iron-man" && c.tipo === "bolsas" ? [c] : []);
    expect(hojas[0]!.huecos.map(h => h.carta!.clave)).toEqual(["personaje:tony-stark", "personaje:iron-man-mk1", "personaje:iron-man"]);
    expect(hojas[1]!.titulo).toBe("Especiales");
    expect(hojas[1]!.huecos.map(h => h.carta?.clave ?? h.pronto![1])).toEqual(["personaje:otra-armadura", "Portada de cine", "Cómic clásico"]);
    expect(l.flatMap(c => c.seccion === "avengers" && c.tipo === "bolsas" ? c.huecos : []).some(h => h.carta!.clave.includes("iron"))).toBe(false);
  });
  it("cada carta de Avengers está una sola vez: en Equipo o en su personaje", () => {
    const l = paginas(marvel(), false), en = (s: string) => l.flatMap(c => c.seccion === s && c.tipo === "bolsas" ? c.huecos.flatMap(h => h.carta ? [h.carta.clave] : []) : []);
    const todas = ["avengers", "iron-man", "capitan-america", "thor", "hulk"].flatMap(en);
    expect(en("avengers")).toEqual(["personaje:hawkeye"]);
    expect(new Set(todas).size).toBe(todas.length);
    expect(new Set(todas)).toEqual(new Set(marvel()[0]!.hijos[0]!.cartas.map(c => c.clave)));
  });
  it("un personaje con pocas cartas completa su renglón con «próximamente»", () => {
    const l = paginas(marvel(), false), hojas = l.flatMap(c => c.seccion === "thor" && c.tipo === "bolsas" ? [c] : []);
    expect(hojas.map(h => [h.titulo, h.huecos.length])).toEqual([["Hijo del trueno", 3], ["Especiales", 3]]);
    for (const h of hojas[1]!.huecos) expect(h.pronto).toBeDefined();
  });
  it("el mapa de Avengers lleva a los cuatro", () => {
    const m = paginas(marvel(), false).find(c => c.seccion === "avengers" && c.tipo === "mapa")!;
    expect(m.tipo === "mapa" && m.personajes.map(a => a.seccion)).toEqual(["iron-man", "capitan-america", "thor", "hulk"]);
  });
  it("el mapa lleva a la página donde está cada quien y a cada hoja de la sección", () => {
    for (const dos of [true, false]) {
      const l = paginas(marvel(), dos);
      for (const m of l) if (m.tipo === "mapa") {
        for (const r of [...m.gente, ...[...m.apartados, ...m.personajes].flatMap(a => a.gente).filter(g => !g.seccion)]) { const c = l[r.cara]!; expect(c.tipo === "bolsas" && c.huecos.some(h => h.carta?.clave === r.carta.clave)).toBe(true); }
        for (const x of m.minis) expect(l[x.cara]!.seccion).toBe(m.seccion);
      }
    }
  });
});

describe("los separadores", () => {
  it("arriba van las sagas en el orden de la mesa; a la derecha, las subsecciones de la abierta", () => {
    const l = paginas(marvel(), true);
    expect(separadores(l).map(x => x.clave)).toEqual(["s.marvel", "s.dc"]);
    expect(subsecciones(l, "s.marvel").map(x => x.nombre)).toEqual(["Portada", "s.marvel.avengers", "s.marvel.x-men"]);
    expect(personajesDe(l, "avengers").map(x => x.nombre)).toEqual(["Equipo", "Iron Man", "Capitán América", "Thor", "Hulk"]);
    expect(personajesDe(l, "thor").map(x => x.clave)).toEqual(personajesDe(l, "avengers").map(x => x.clave));
    for (const s of ["marvel", "x-men", "s.dc"]) expect(personajesDe(l, s)).toEqual([]);
    expect(["thor", "avengers", "x-men"].map(madreDe)).toEqual(["avengers", "avengers", "x-men"]);
    expect(subsecciones(l, "s.dc")).toEqual([]);
    expect(vecinoDe(separadores(l), "s.marvel", 1)!.clave).toBe("s.dc");
    expect(vecinoDe(separadores(l), "s.dc", 1)).toBeUndefined();
    expect(vecinoDe(separadores(l), "s.marvel", -1)).toBeUndefined();
  });
  it("la fila centra la abierta sin dejar huecos en las orillas", () => {
    expect(correFila(3, 0, 1, 5)).toBe(-1);
    expect(correFila(10, 0, 1, 4)).toBe(-1.5);
    expect(correFila(10, 5, 1, 4)).toBe(-5);
    expect(correFila(10, 9, 1, 4)).toBe(-7.5);
  });
  it("los puntos del pie son las vistas de la sección", () => {
    const l = paginas(marvel(), false), p = puntos(l, "iron-man", false);
    expect(p.map(x => x.titulo)[0]).toBe("Mapa");
    expect(p).toHaveLength(3);
    for (const x of p) expect(l[x.pliego]!.seccion).toBe("iron-man");
  });
});

describe("la palanca derecha", () => {
  const nada = { eje: null, dado: false } as const;
  it("de lado jala la hoja, aunque luego se desvíe", () => {
    const a = leePalanca(nada, .6, .2); expect(a).toMatchObject({ hoja: .6, paso: 0 });
    expect(leePalanca(a.eje, .3, .9)).toMatchObject({ hoja: .3, paso: 0 });
  });
  it("hacia arriba o abajo da un solo paso hasta volver al centro", () => {
    const a = leePalanca(nada, .1, .8); expect(a.paso).toBe(1);
    const b = leePalanca(a.eje, .9, .9); expect(b).toMatchObject({ paso: 0, hoja: 0 });
    const c = leePalanca(b.eje, 0, .05); expect(c.eje).toEqual(nada);
    expect(leePalanca(c.eje, 0, -.9).paso).toBe(-1);
  });
});

describe("las hojas", () => {
  it("con dos páginas a la vista cada hoja lleva dos caras", () => {
    expect(totalHojas(9, true)).toBe(5);
    expect(caras(0, 9, true)).toEqual({ izq: -1, der: 0 });
    expect(caras(2, 9, true)).toEqual({ izq: 3, der: 4 });
    expect(ultimoPliego(9, true)).toBe(4);
    expect(caras(ultimoPliego(8, true), 8, true)).toEqual({ izq: 7, der: -1 });
    for (let i = 0; i < 9; i++) expect(Object.values(caras(pliegoDeCara(i, true), 9, true))).toContain(i);
  });
  it("parado se ve una cara por pliego", () => {
    expect(totalHojas(9, false)).toBe(9);
    expect(caras(3, 9, false)).toEqual({ izq: -1, der: 3 });
    expect(ultimoPliego(9, false)).toBe(8);
  });
  it("pasar mueve una; saltar de sección, de 4 a 8", () => {
    expect(hojasQueGiran(2, 3, false)).toBe(1);
    expect(hojasQueGiran(1, 2, true)).toBe(4);
    expect(hojasQueGiran(8, 2, true)).toBe(6);
    expect(hojasQueGiran(0, 30, true)).toBe(8);
    expect(hojasQueGiran(3, 3, true)).toBe(0);
  });
  it("soltada a la mitad decide sola", () => {
    expect(sigueSola(.49)).toBe(false);
    expect(sigueSola(.5)).toBe(true);
    expect(sigueSola(.3, 2)).toBe(true);
  });
  it("«Mapa» estando en el mapa sube al de arriba", () => {
    expect(["iron-man", "thor", "avengers", "x-men", "marvel", "s.dc"].map(arriba)).toEqual(["avengers", "avengers", "marvel", "marvel", null, null]);
  });
});

describe("colocadas", () => {
  const cartas = [carta("a"), carta("b"), carta("c", false)];
  it("la primera vez esperan solo las nuevas", () => {
    const p = primeraVez(cartas, new Set(["b"]));
    expect([...p]).toEqual(["a"]);
    expect(porColocar(cartas, p).map(c => c.clave)).toEqual(["b"]);
  });
  it("se guardan solo claves", () => {
    expect([...leerColocadas(JSON.stringify(["a", 3, "b"]))!]).toEqual(["a", "b"]);
    expect(leerColocadas(null)).toBeNull();
    expect(leerColocadas("{mal")).toBeNull();
  });
});
