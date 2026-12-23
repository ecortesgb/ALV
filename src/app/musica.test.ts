import { describe, expect, it } from "vitest";
import { escenaDeRuta, escenaQueSuena, sinMusica } from "./musica";

describe("música por pantalla", () => {
  it("partida en el juego de un solo aparato; la TV calla mientras no hay partida; lo demás es HUB y menús", () => {
    expect(escenaDeRuta("#/juego/impostor")).toBe("partida");
    expect(escenaDeRuta("#/tv/ABC123")).toBe("silencio");
    expect(escenaDeRuta("#/sala/ABC123")).toBe("hub");
    expect(escenaDeRuta("#/inicio")).toBe("hub");
    expect(escenaDeRuta("#/ajustes/experiencia")).toBe("hub");
    expect(escenaDeRuta("")).toBe("hub");
  });
  it("con partida, la pone un solo aparato: ni la del menú en los celulares ni dos a la vez", () => {
    expect(escenaQueSuena("hub", false, "suena")).toBe("partida");
    expect(escenaQueSuena("silencio", false, "suena")).toBe("partida");
    expect(escenaQueSuena("hub", false, "calla")).toBe("silencio");
    expect(escenaQueSuena("hub", false, null)).toBe("hub");
    expect(escenaQueSuena("hub", true, "calla")).toBe("carga");
  });
  it("los juegos en persona van sin música (ahí se canta y se escucha)", () => {
    expect(sinMusica("fisico")).toBe(true);
    expect(sinMusica("votacion")).toBe(false);
  });
});
