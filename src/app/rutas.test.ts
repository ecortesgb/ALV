// Rutas de ALV 2.0: el papel del aparato lo da la ruta; los códigos mal escritos no pasan.
import { describe, expect, it } from "vitest";
import { destinoJornada, href, leerRuta } from "./rutas";

describe("rutas", () => {
  it("lo vacío y lo desconocido van al inicio", () => {
    expect(leerRuta("")).toEqual({ ruta: "inicio" });
    expect(leerRuta("#/")).toEqual({ ruta: "inicio" });
    expect(leerRuta("#/loquesea/x")).toEqual({ ruta: "inicio" });
  });
  it("el QR (#/s/código) y #/sala/código abren la sala en el celular", () => {
    expect(leerRuta("#/s/k7pq2m")).toEqual({ ruta: "sala", arg: "K7PQ2M" });
    expect(leerRuta("#/sala/K7PQ2M")).toEqual({ ruta: "sala", arg: "K7PQ2M" });
    expect(leerRuta("#/unirse/K7PQ2M")).toEqual({ ruta: "sala", arg: "K7PQ2M" });
  });
  it("#/coleccion abre la mesa, el álbum, una saga o un personaje; lo raro va a la mesa", () => {
    for (const arg of ["album", "biblioteca", "artes", "comodines", "s.marvel", "s.marvel.mundo-aracnido", "p.spider-man", "e.iron-man"]) expect(leerRuta("#/coleccion/" + arg)).toEqual({ ruta: "coleccion", arg });
    for (const malo of ["", "/x", "/p.", "/s.%3Cb%3E"]) expect(leerRuta("#/coleccion" + malo)).toEqual({ ruta: "coleccion" });
  });
  it("#/tv/código es la Pantalla", () => {
    expect(leerRuta("#/tv/K7PQ2M")).toEqual({ ruta: "tv", arg: "K7PQ2M" });
  });
  it("un código mal escrito no entra a ninguna sala: va a Jugar", () => {
    for (const malo of ["#/sala", "#/sala/abc", "#/tv/K7PQ2M9", "#/s/%3Cscript%3E", "#/tv/<b>x</b>", "#/sala/%E0%A4%A"]) expect(leerRuta(malo)).toEqual({ ruta: "jugar" });
  });
  it("el catálogo y la ficha viejos llevan al lobby", () => {
    for (const r of ["#/catalogo", "#/juegos", "#/juego", "#/juego/impostor"]) expect(leerRuta(r)).toEqual({ ruta: "jugar" });
  });
  it("las secciones y los nombres viejos llegan a su pantalla", () => {
    for (const r of ["jugar", "personalizar", "editor", "ranking", "logros", "perfil", "ajustes", "admin", "ds"] as const) expect(leerRuta(`#/${r}`)).toEqual({ ruta: r });
    expect(leerRuta("#/ajustes/mando")).toEqual({ ruta: "ajustes", arg: "mando" });
    expect(leerRuta("#/hub")).toEqual({ ruta: "inicio" });
    expect(leerRuta("#/lobby")).toEqual({ ruta: "jugar" });
    expect(leerRuta("#/proyectar")).toEqual({ ruta: "jugar" });
    expect(leerRuta("#/figura/x")).toEqual({ ruta: "editor" });
  });
  it("href arma direcciones que leerRuta entiende", () => {
    expect(leerRuta(href("tv", "K7PQ2M"))).toEqual({ ruta: "tv", arg: "K7PQ2M" });
    expect(href("inicio")).toBe("#/inicio");
  });
  it("modos con código elige el modo de esa sala; sin código entra al lobby; party pide código (v1.69)", () => {
    expect(leerRuta("#/modos/k7pq2m")).toEqual({ ruta: "modos", arg: "K7PQ2M" }); expect(leerRuta("#/arena/k7pq2m")).toEqual({ ruta: "arena", arg: "K7PQ2M" }); expect(leerRuta("#/arena")).toEqual({ ruta: "arena" });
    expect(leerRuta("#/modos")).toEqual({ ruta: "modos" });
    expect(leerRuta("#/modos/../x")).toEqual({ ruta: "modos" });
    expect(leerRuta("#/party/K7PQ2M")).toEqual({ ruta: "party", arg: "K7PQ2M" });
    expect(leerRuta("#/party")).toEqual({ ruta: "jugar" });
    expect(leerRuta("#/solo")).toEqual({ ruta: "solo" });
  });
});

describe("ligas directas por modo", () => {
  it("abren su modo; una mal escrita pregunta", () => {
    for (const m of ["mando", "solo", "rapido"]) { expect(leerRuta("#/modo/" + m)).toEqual({ ruta: "modo", arg: m }); expect(destinoJornada("#/modo/" + m)).toBe("#/modo/" + m); }
    for (const x of ["#/modo", "#/modo/otra"]) expect(leerRuta(x)).toEqual({ ruta: "inicio" });
  });
});

describe("la tele y su QR", () => {
  const c = "ABCDEFGHJKLMNPQRSTUVWX23";
  it("abre la tele y el control, y vuelve al control tras entrar", () => {
    expect(leerRuta("#/tele")).toEqual({ ruta: "tele" });
    expect(leerRuta("#/control/" + c)).toEqual({ ruta: "control", arg: c });
    expect(leerRuta("#/control/abc")).toEqual({ ruta: "inicio" });
    expect(destinoJornada("#/control/" + c)).toBe("#/control/" + c);
  });
});

describe("destinoJornada (a qué sala volver tras elegir personaje)", () => {
  it("reconoce el QR corto #/s/CÓDIGO y lo deja en su forma larga", () => {
    expect(destinoJornada("#/s/abc123")).toBe("#/sala/ABC123");
    expect(destinoJornada("#/sala/ABC123")).toBe("#/sala/ABC123");
    expect(destinoJornada("#/configurar/ABC123")).toBe("#/configurar/ABC123");
    expect(destinoJornada("#/party/ABC123")).toBe("#/party/ABC123");
  });
  it("lo demás no es una sala", () => {
    expect(destinoJornada("#/inicio")).toBeNull();
    expect(destinoJornada("#/s/xx")).toBeNull();
    expect(destinoJornada("#/tv/ABC123")).toBeNull();
  });
});
