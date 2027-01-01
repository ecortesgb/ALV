import { describe, expect, it } from "vitest";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";
import { ESTILOS, principalDe, RANGOS, selloDe, SELLOS, SIN_FIGURA, VERSION_DE } from "./estilos";
import { cartaDe } from "./formas";
import { protaDe } from "./minijuegos/arena-protagonistas";
import { PRINCIPALES } from "./principales";

describe("estilos y rangos", () => {
  it("cada principal tiene un solo sello; Daisy y Homero son de colección", () => {
    expect(PRINCIPALES.filter(id => !selloDe(id)).sort()).toEqual(["daisy", "homero-simpson"]);
    expect(Object.keys(SELLOS)).toHaveLength(56); // 50 principales, 6 que entran
    for (const s of Object.values(SELLOS)) { expect(ESTILOS[s.estilo]).toBeDefined(); expect(RANGOS[s.rango]).toBeDefined(); }
  });
  it("todo id existe, salvo los que aún no tienen figura", () => {
    const faltan = [...Object.keys(SELLOS), ...Object.keys(VERSION_DE)].filter(id => !(cartaDe(id) in FICHAS_PERSONAJES)); // los estilos comparten la ficha de su carta;
    expect(faltan.filter(id => !SIN_FIGURA.includes(id))).toEqual([]);
  });
  it("las otras versiones heredan el sello y el poder; las de colección, nada", () => {
    for (const [v, p] of Object.entries(VERSION_DE)) { expect(principalDe(p)).toBe(p); expect(selloDe(v)).toEqual(SELLOS[p]); expect(protaDe(v)).toBe(protaDe(p)); if (p !== "doctor-doom") expect(protaDe(v), v).not.toBeNull(); } // Doctor Doom pelea con su estilo, pero no es protagonista de la Arena
    for (const id of ["bugs-bunny", "daisy", "she-hulk", "constructor"]) { expect(selloDe(id)).toBeNull(); expect(protaDe(id)).toBeNull(); }
  });
});
