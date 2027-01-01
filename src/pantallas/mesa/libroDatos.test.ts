import { describe, expect, it } from "vitest";
import type { CartaAlbum } from "../coleccionDatos";
import { arriba, caras, hojasQueGiran, leerColocadas, lenguetas, paginas, pliegoDeCara, porColocar, primeraCara, primeraVez, sigueSola, totalHojas, ultimoPliego } from "./libroDatos";
import type { Mazo } from "./mesaDatos";

const carta = (clave: string, mia = true) => ({ clave, mia, cuantas: mia ? 2 : 0, tipo: "personaje" }) as unknown as CartaAlbum;
const mazo = (clave: string, cartas: CartaAlbum[], hijos: Mazo[] = []): Mazo => ({ clave, nombre: clave, color: "#000", color2: "#fff", lugar: "x", cartas, hijos });
const persona = (id: string, ids: string[]) => mazo("p." + id, ids.map(i => carta("personaje:" + i)));
const marvel = () => {
  const armaduras = persona("iron-man", ["iron-man", "tony-stark", "iron-man-mk1", "otra-armadura"]), av = [persona("capitan-america", ["capitan-america"]), armaduras], x = [persona("wolverine", ["wolverine"])];
  const seccion = (id: string, h: Mazo[]) => mazo("s.marvel." + id, h.flatMap(m => [...m.cartas]), h);
  const h = [seccion("avengers", av), seccion("x-men", x)];
  return [mazo("s.marvel", h.flatMap(m => [...m.cartas]), h), mazo("s.dc", [carta("personaje:batman")])];
};

describe("las páginas del libro", () => {
  it("van índice, Marvel, Avengers, Iron Man y X-Men aparte", () => {
    const l = paginas(marvel(), false);
    expect([...new Set(l.map(c => c.seccion))]).toEqual(["indice", "marvel", "avengers", "iron-man", "x-men"]);
    expect(lenguetas(l).map(x => x.seccion)).toEqual(["indice", "avengers", "iron-man", "x-men"]);
  });
  it("la doble página de Iron Man empieza a la izquierda", () => {
    const l = paginas(marvel(), true), i = l.findIndex(c => c.tipo === "armaduras");
    expect(i % 2).toBe(1);
    expect(l[i + 1]!.tipo).toBe("especiales");
    expect(pliegoDeCara(i, true)).toBe(pliegoDeCara(i + 1, true));
  });
  it("las armaduras siguen el orden de la serie y lo demás va con las especiales, sin repetir", () => {
    const l = paginas(marvel(), false), de = (t: string) => l.flatMap(c => c.tipo === t && "huecos" in c ? c.huecos : []);
    expect(de("armaduras").map(h => h.carta!.clave)).toEqual(["personaje:tony-stark", "personaje:iron-man-mk1", "personaje:iron-man"]);
    expect(de("especiales").map(h => h.carta?.clave ?? h.pronto![1])).toEqual(["personaje:otra-armadura", "Portada de cine", "Cómic clásico"]);
    expect(de("bolsas").some(h => h.carta!.clave.includes("iron"))).toBe(false);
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
  it("«Atrás» sube un nivel", () => {
    expect(["iron-man", "avengers", "marvel", "indice"].map(s => arriba(s as "indice"))).toEqual(["avengers", "marvel", "indice", null]);
    expect(primeraCara(paginas(marvel(), true), "avengers")).toBeGreaterThan(0);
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
