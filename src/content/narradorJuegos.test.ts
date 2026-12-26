import { describe, expect, it } from "vitest";
import { JUEGOS_NARRADOR, frasesJuego } from "./narradorJuegos";

const IDS = [
  ..."bienvenida verdad-reto conoces mimica prohibida trivia verdadera mejor-respuesta impostor aldeanos tablero regalos jeopardy mimica-navidad dibujalo globos-vasos tararea congelados momia-navidena galleta-frente reto-lugar fisico pinzas sin-decirla ni-si-ni-no para-el-reloj dame-tres al-reves termina-frase al-contrario chisme rima-o-paga retrato-hablado el-taxi sombras sopla-y-tira pasala el-mantel palabra-prohibida no-te-rias lista reloj yo-nunca mas-probable que-prefieres ruleta dados-hot".split(" ").map(id => `catalogo:${id}`),
  ..."desenfunda bala martillazo paracaidas alto plataforma piso".split(" ").map(id => `party:${id}`),
  ..."derriba recoge piramide infiltrado gravedad acuatica pong boliche plinko sacude rollo rescata arbol monos misterio reflejos gato colores equipo carta".split(" ").map(id => `fiesta:${id}`)
];

describe("frases propias de Don ALVur por juego", () => {
  it("cubre todos los juegos con un arranque, dos comentarios y un cierre", () => {
    expect(Object.keys(JUEGOS_NARRADOR).sort()).toEqual([...IDS].sort());
    for (const id of IDS) {
      const g = JUEGOS_NARRADOR[id]!;
      expect([g.arranque.length, g.relleno.length, g.cierre.length], id).toEqual([1, 2, 1]);
      for (const f of frasesJuego(id)) expect(f.texto.length, f.texto).toBeLessThan(100);
      // Lo pícaro va solo en los comentarios: el arranque y el cierre salen en cualquier tono.
      expect([...g.arranque, ...g.cierre].some(f => f.p), id).toBe(false);
    }
  });
  it("ninguna frase se repite entre juegos, ni empieza igual que otra", () => {
    const todas = IDS.flatMap(id => frasesJuego(id).map(f => f.texto.toLowerCase()));
    expect(new Set(todas).size).toBe(todas.length);
    expect(new Set(todas.map(t => t.split(/\s+/).slice(0, 5).join(" "))).size).toBe(todas.length);
  });
  it("permite consultar un momento o un grupo inexistente", () => {
    expect(frasesJuego("party:alto", "arranque")).toHaveLength(1);
    expect(frasesJuego("no-existe")).toEqual([]);
  });
});
