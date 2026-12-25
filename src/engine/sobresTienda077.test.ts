import { describe, expect, it } from "vitest";
import { tirarAlv } from "./sobresTienda";
import { sobreAlvPorId } from "../content/tienda";
import type { PersonajeEnVenta } from "../content/personajesTienda";

const catalogo: PersonajeEnVenta[] = [{ id: "loki", saga: "marvel", rareza: "epica", precio: 360 }];
const d = { comodines: {}, personajes: [] };

describe("sobres de colección simple", () => {
  it("básico: 40% personaje, resto comodín", () => {
    expect(tirarAlv("basico", d, catalogo, () => .399).cartas[0]?.tipo).toBe("personaje");
    expect(tirarAlv("basico", d, catalogo, () => .4).cartas[0]?.tipo).toBe("comodin");
  });
  it("mixto: personaje y dos comodines; nunca accesorio ni pieza", () => {
    expect(sobreAlvPorId("mixto")?.precio).toBe(200);
    expect(tirarAlv("mixto", d, catalogo, () => .1).cartas.map(c => c.tipo)).toEqual(["personaje", "comodin", "comodin"]);
    expect(tirarAlv("mixto", { ...d, personajes: ["loki"] }, catalogo, () => .1).cartas.map(c => c.tipo)).toEqual(["comodin", "comodin", "comodin"]);
    expect(sobreAlvPorId("accesorios")).toBeNull();
  });
});
