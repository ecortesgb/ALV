import { describe, expect, it } from "vitest";
import { esperaParaIrse, yaAbre } from "./arranque";
const A = "ana", B = "beto";
describe("abrir el minijuego en la pantalla", () => {
  it("en cuanto el anfitrión toca «¡Iniciar!»", () => { expect(yaAbre({ anfitrion: A, habia: [A, B], listos: [A], quedan: [A, B] })).toBe(true); });
  it("un invitado con prisa no les corta la explicación a los demás", () => {
    expect(yaAbre({ anfitrion: A, habia: [A, B], listos: [B], quedan: [A] })).toBe(false);
    expect(yaAbre({ anfitrion: A, habia: [B], listos: [B], quedan: [B] })).toBe(true);
  });
  it("si el aviso se pierde, basta con que ya no quede ningún celular", () => {
    expect(yaAbre({ anfitrion: A, habia: [A], listos: [], quedan: [] })).toBe(true);
    expect(yaAbre({ anfitrion: A, habia: [A], listos: [], quedan: [A] })).toBe(false);
  });
  it("una pantalla que no sabe quién hay espera al primer aviso", () => {
    expect(yaAbre({ habia: [], listos: [], quedan: [] })).toBe(false);
    expect(yaAbre({ habia: [], listos: [B], quedan: [] })).toBe(true);
  });
});
describe("el mando espera a que la pantalla abra el minijuego", () => {
  it("mientras la pantalla contesta, se queda como mando", () => { expect(esperaParaIrse({ hayPantalla: true, vista: true })).toBeNull(); });
  it("si la pantalla se fue al juego y el aviso se perdió, se va solo", () => { expect(esperaParaIrse({ hayPantalla: false, vista: true })).toBe(0); });
  it("recién llegado a la sala le da tiempo de encontrarla", () => { expect(esperaParaIrse({ hayPantalla: false, vista: false })).toBe(8000); });
});
