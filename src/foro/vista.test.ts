import { describe, expect, it } from "vitest";
import { ALTO, ANCHO, DIBUJO, LUZ, PISO, engrane } from "./dibujos";
import { ENCUADRE, PASO_LUGAR, foroDeRuta, lugarDe, lugarEn, lugarX } from "./vista";

describe("pared del menú", () => {
  it("cada pantalla del menú tiene su dibujo; las que traen fondo propio la duermen", () => {
    expect(foroDeRuta("ranking")).toEqual({ seccion: "ranking", vista: "seccion" });
    expect(foroDeRuta("inicio")).toEqual({ seccion: "jugar", vista: "inicio" });
    expect(foroDeRuta("admin")).toEqual(foroDeRuta("ajustes"));
    for (const r of ["modos", "sala", "tv"] as const) expect(foroDeRuta(r)).toBeNull();
    expect(foroDeRuta("elegir")?.vista).toBe("elegir"); // la figura va parada en la columna
    // El mismo objeto siempre: es lo que evita repetir la ola en cada dibujo de React.
    expect(foroDeRuta("logros")).toBe(foroDeRuta("logros"));
  });
  it("la columna solo se hunde donde no hay figura", () => {
    for (const v of ["ancho", "alto"] as const) {
      expect(ENCUADRE.seccion[v].columna).toBe(0); expect(ENCUADRE.inicio[v].columna).toBe(1); expect(ENCUADRE.perfil[v].columna).toBe(1); expect(ENCUADRE.taller[v].columna).toBe(1); expect(ENCUADRE.elegir[v].columna).toBe(1);
    }
  });
  it("los engranes de la configuración pintan toda la pared con colores válidos", () => {
    let conEngrane = 0;
    for (const t of [0, 3.7, 812]) for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
      const [c, sale] = DIBUJO.ajustes(x, y, t);
      expect(c.every(v => v >= 0 && v <= 1)).toBe(true); expect(sale > -.3 && sale < .8).toBe(true);
      if (sale > .2) conEngrane++;
    }
    expect(conEngrane).toBeGreaterThan(900);
    expect(PISO.ajustes).toHaveLength(2); expect(LUZ.ajustes).toHaveLength(2);
    expect([engrane(0, 0, 8, 8, 0), engrane(4, 0, 8, 8, 0), engrane(7.5, 0, 8, 8, 0), engrane(20, 0, 8, 8, 0)]).toEqual([0, 1, 2, 0]);
  });
});

describe("escenario largo", () => {
  it("las secciones van en fila, en el orden de las pestañas", () => {
    expect(lugarDe("jugar", "inicio", 2)).toBe(0); expect(lugarDe("personaje", "asoma-personaje", 0)).toBe(1); expect(lugarDe("tienda", "asoma-tienda", 0)).toBe(2);
    ["coleccion", "ranking", "logros"].forEach((s, i) => expect(lugarDe(s, "seccion", 0)).toBe(3 + i));
  });
  it("lo que se abre encima se queda donde estabas", () => {
    for (const l of [0, 1, 2, 3, 4, 5]) { expect(lugarDe("ajustes", "seccion", l)).toBe(l); expect(lugarDe("personaje", "perfil", l)).toBe(l); expect(lugarDe("personaje", "elegir", l)).toBe(l); }
  });
  it("cada columna de la pared pertenece al lugar que tiene enfrente y las cuadrículas casan", () => {
    for (const l of [0, 1, 2, 3, 4, 5]) { expect(lugarEn(lugarX(l) - 10.9)).toBe(l); expect(lugarEn(lugarX(l) + 10.9)).toBe(l); }
    expect(lugarEn(-40)).toBe(0); expect(lugarEn(400)).toBe(5); expect(PASO_LUGAR % 2).toBe(0);
  });
});
