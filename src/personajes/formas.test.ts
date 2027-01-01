import { describe, expect, it } from "vitest";
import type { PiezaCons, Piezas } from "./constructorDatos";
import { deCatalogo } from "./figura";
import { auraEn, cartaDe, caretaEn, conEspecialAlSalir, cuantasFormas, figuraEnForma, formaEnJuego, modoEn, trajesDe } from "./formas";
import type { Catalogo } from "./plano";
import type { Ficha, FiguraV3 } from "./tipos";

const ficha = (id: string, familia = "minifig") => ({ id, nombre: id, familia, glb: id + ".glb", fotos: { tarjeta: "", busto: "" } }) as unknown as Ficha;
const IDS = ["spider-man-holland", "spider-man-holland-rojo-azul-rostro", "spider-man-holland-clasico", "spider-man-holland-clasico-rostro", "spider-man-holland-golpeado-mascara", "spider-man-holland-golpeado-lentes", "spider-man-holland-arana", "spider-man-holland-arana-rostro", "spider-man-holland-rojo-negro", "spider-man-holland-rojo-negro-lentes", "spider-man-holland-golpeado", "spider-man-cientifico", "spider-man-cientifico-mascara", "spider-man-cientifico-traje", "spider-man-maguire", "spider-man-maguire-rota", "spider-man-maguire-sin-mascara", "ciclope", "ciclope-chamarra", "ciclope-ojos-rojos", "star-lord-pelicula", "star-lord-pelicula-casco", "star-lord-pelicula-abierto", "bruce-banner", "hulk", "tony-stark", "iron-man", "peter-parker", "spider-man", "batman", "hulkbuster", "mistica", "gwen-stacy", "pepper-potts", "antorcha-humana", "mujer-invisible", "mr-fantastico", "ghost-rider"];
const catalogo: Catalogo = new Map(IDS.map(id => [id, { ficha: ficha(id, id === "hulk" ? "bigfig" : "minifig"), base: "https://x/" + id + "/" }]));
const pieza = (id: string, parte: string, donante: string | null): PiezaCons =>
  ({ id, nombre: id, parte, glb: donante ? donante + ".glb" : "", ranuras: [parte], foto: null, donante, familia: donante ? "minifig" : null, origen: donante ? "original" : "ninguna", grupo: "" }) as PiezaCons;
const piezas: Piezas = new Map([
  ["sin-sombrero", pieza("sin-sombrero", "sombrero", null)],
  ["tony-stark--cara", pieza("tony-stark--cara", "cara", "tony-stark")],
  ["tony-stark--cabeza", pieza("tony-stark--cabeza", "cabeza", "tony-stark")],
  ["tony-stark--cabello", pieza("tony-stark--cabello", "cabello", "tony-stark")],
].map(([k, v]) => [k as string, v as PiezaCons]));
const de = (id: string): FiguraV3 => ({ ...deCatalogo(catalogo.get(id)!.ficha), extensiones: { alv: { apodo: "Yo" } } });
const quien = (f: FiguraV3) => (f.origen.tipo === "catalogo" ? f.origen.personaje : "creado");

describe("transformaciones", () => {
  it("solo los personajes con pareja se transforman", () => {
    expect(cuantasFormas(de("bruce-banner"))).toBe(2);
    expect(cuantasFormas(de("hulk"))).toBe(2);
    expect(cuantasFormas(de("iron-man"))).toBe(3);
    expect(cuantasFormas(de("batman"))).toBe(2);
    expect(cuantasFormas(null)).toBe(0);
  });
  it("Banner se vuelve Hulk y regresa; la especial va solo al salir de Banner", () => {
    const b = de("bruce-banner");
    expect(quien(figuraEnForma(b, 1, catalogo, piezas))).toBe("hulk");
    expect(figuraEnForma(b, 2, catalogo, piezas)).toBe(b);
    expect(conEspecialAlSalir(b, 0)).toBe(true);
    expect(conEspecialAlSalir(b, 1)).toBe(false);
  });
  it("conserva apodo y momentos del jugador en la otra forma", () => {
    const h = figuraEnForma(de("peter-parker"), 1, catalogo, piezas);
    expect(quien(h)).toBe("spider-man");
    expect(h.extensiones.alv?.apodo).toBe("Yo");
  });
  it("los 4 Fantásticos se transforman en su poder (misma figura, poder puesto)", () => {
    for (const [id, aura] of [["antorcha-humana", "llamas"], ["mujer-invisible", "invisible"], ["mr-fantastico", "elastico"], ["ghost-rider", "craneo"]] as const) {
      const f = de(id);
      expect(cuantasFormas(f)).toBe(2);
      expect(figuraEnForma(f, 1, catalogo, piezas)).toBe(f);
      expect(auraEn(f, 1)).toBe(aura);
      expect(auraEn(f, 0)).toBeNull();
    }
  });
  it("Iron Man: careta arriba (misma figura), luego Tony, luego Iron Man otra vez", () => {
    const im = de("iron-man");
    expect(figuraEnForma(im, 1, catalogo, piezas)).toBe(im);
    expect(caretaEn(im, 1)?.mallas.length).toBe(4);
    expect(caretaEn(im, 0)).toBeNull();
    expect(quien(figuraEnForma(im, 2, catalogo, piezas))).toBe("tony-stark");
    expect(figuraEnForma(im, 3, catalogo, piezas)).toBe(im);
    const tony = de("tony-stark");
    expect(quien(figuraEnForma(tony, 1, catalogo, piezas))).toBe("iron-man");
    expect(quien(figuraEnForma(tony, 2, catalogo, piezas))).toBe("iron-man");
    expect(caretaEn(tony, 2)).not.toBeNull();
  });
  it("segunda tanda: salir del Hulkbuster y Mística disfrazada", () => {
    expect(quien(figuraEnForma(de("hulkbuster"), 1, catalogo, piezas))).toBe("iron-man");
    expect(cuantasFormas(de("iron-man"))).toBe(3); // Iron Man sigue en el ciclo de Tony
    const m = de("mistica");
    expect([1, 2, 3].map(k => quien(figuraEnForma(m, k, catalogo, piezas)))).toEqual(["gwen-stacy", "pepper-potts", "mistica"]);
    expect(cuantasFormas(de("gwen-stacy"))).toBe(2);
    expect(cuantasFormas(de("peter-parker"))).toBe(2);
  });
  it("la transformación elegida en el personalizador manda (cualquiera en cualquiera)", () => {
    const con = (id: string, t: string): FiguraV3 => { const f = de(id); return { ...f, extensiones: { alv: { ...f.extensiones.alv, transformacion: t } } }; };
    const b = con("batman", "hulk");
    expect(cuantasFormas(b)).toBe(2);
    expect(quien(figuraEnForma(b, 1, catalogo, piezas))).toBe("hulk");
    expect(figuraEnForma(b, 2, catalogo, piezas)).toBe(b);
    expect(quien(figuraEnForma(con("bruce-banner", "spider-man"), 1, catalogo, piezas))).toBe("spider-man");
    expect(cuantasFormas(con("batman", "batman"))).toBe(2);
    expect(cuantasFormas(con("batman", "../x"))).toBe(2);
  });
  it("si falta el personaje, se queda la misma figura", () => {
    const sinHulk: Catalogo = new Map([...catalogo].filter(([k]) => k !== "hulk"));
    const b = de("bruce-banner");
    expect(figuraEnForma(b, 1, sinHulk, piezas)).toBe(b);
  });
});

describe("trajes de un personaje", () => {
  it("la base y su transformación salen juntas, se entre por la que se entre", () => {
    expect(trajesDe("bruce-banner").map(([id]) => id)).toEqual(["bruce-banner", "hulk"]);
    expect(trajesDe("hulk")).toBe(trajesDe("bruce-banner"));
    expect(trajesDe("iron-man-mk1")).toBe(trajesDe("tony-stark"));
    expect(trajesDe("tony-stark").map(([id]) => id)).toEqual(expect.arrayContaining(["iron-man-mk1", "iron-man-mk6", "iron-man-mk7", "iron-man", "iron-man-mk42", "hulkbuster"]));
    // Otro universo es otro personaje, no un traje.
    for (const id of ["ant-man", "ant-man-pelicula", "batman-returns", "joker-caballero-oscuro", "iron-man-clasico"]) expect(trajesDe(id), id).toEqual([]);
    expect(trajesDe("yoda")).toEqual([]);
  });
});

describe("estilos de un personaje (Star-Lord)", () => {
  const A = "star-lord-pelicula-casco", B = "star-lord-pelicula-abierto", C = "star-lord-pelicula";
  it("los tres son la misma carta y salen A, B y C", () => {
    expect([A, B, C].map(cartaDe)).toEqual([C, C, C]);
    expect(cartaDe("hulk")).toBe("hulk");
    expect(trajesDe(B).map(([id, t]) => id + t[0])).toEqual([A + "A", B + "B", C + "C"]);
  });
  it("Transformar pone la parte que falta y regresa al estilo elegido", () => {
    const pasa = (id: string) => [0, 1, 2].map(k => { const o = figuraEnForma(de(id), k, catalogo, piezas).origen; return o.tipo === "catalogo" ? o.personaje : ""; });
    expect(pasa(C)).toEqual([C, A, C]);
    expect(pasa(B)).toEqual([B, A, B]);
    expect(pasa(A)).toEqual([A, B, A]);
    expect([modoEn(de(C), 1), modoEn(de(C), 2), modoEn(de(B), 1), modoEn(de(A), 1), modoEn(de(A), 2)]).toEqual(["casco", "quitar-casco", "casco", "quitar-casco", "casco"]);
    expect([A, B, C].map(formaEnJuego)).toEqual([null, A, A]);
  });
});

describe("Cíclope y el Spider-Man de Tobey Maguire (31 dic 2026)", () => {
  const pasa = (id: string, n: number) => Array.from({ length: n }, (_, k) => quien(figuraEnForma(de(id), k, catalogo, piezas)));
  it("tres trajes, una sola carta", () => {
    for (const c of ["ciclope", "ciclope-doomsday", "spider-man-maguire"]) expect(trajesDe(c).map(([id]) => cartaDe(id))).toEqual([c, c, c]);
  });
  it("Cíclope se quita la chaqueta y luego el visor", () => {
    expect(pasa("ciclope-chamarra", 4)).toEqual(["ciclope-chamarra", "ciclope", "ciclope-ojos-rojos", "ciclope-chamarra"]);
    expect(formaEnJuego("ciclope-doomsday-chaqueta")).toBe("ciclope-doomsday");
  });
  it("Tobey se quita y se pone la máscara con la mano", () => {
    const M = "spider-man-maguire", S = "spider-man-maguire-sin-mascara";
    expect(pasa(M, 3)).toEqual([M, S, M]); expect(pasa(S, 2)).toEqual([S, M]);
    expect([modoEn(de(M), 1), modoEn(de(M), 2), modoEn(de(S), 1)]).toEqual(["gesto", "gesto", "gesto"]);
    expect(cuantasFormas(de("spider-man-maguire-rota"))).toBe(0);
  });
  it("Tom Holland: cuatro trajes con su gesto, y el golpeado usa la misma máscara dañada", () => {
    const H = "spider-man-holland";
    for (const [con, sin] of [[H, H + "-rojo-azul-rostro"], [H + "-clasico", H + "-clasico-rostro"], [H + "-golpeado-mascara", H + "-golpeado-lentes"], [H + "-arana", H + "-arana-rostro"]] as const) {
      expect(pasa(con, 3)).toEqual([con, sin, con]); expect(pasa(sin, 2)).toEqual([sin, con]);
      expect([modoEn(de(con), 1), modoEn(de(con), 2), modoEn(de(sin), 1)]).toEqual(["gesto", "gesto", "gesto"]);
    }
    expect(pasa(H + "-golpeado", 3)).toEqual([H + "-golpeado", H + "-golpeado-mascara", H + "-golpeado"]);
    expect(modoEn(de(H + "-golpeado"), 1)).toBe("gesto");
    for (const id of [H + "-rojo-negro", H + "-rojo-negro-lentes", "spider-man-cientifico", "spider-man-cientifico-mascara", "spider-man-cientifico-traje"]) expect(cuantasFormas(de(id)), id).toBe(0);
    expect(trajesDe(H).map(([id]) => cartaDe(id))).toEqual(Array(11).fill(H));
  });
});
