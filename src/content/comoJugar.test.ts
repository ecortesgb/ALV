import { describe, expect, it } from "vitest";
import { laminas, tarjetasCarga, tarjetasInicio } from "./comoJugar";

describe("pantalla de carga", () => {
  it("una sola tarjeta del juego con su imagen y cómo se gana, luego herramienta, temporizador y escenario", () => {
    const m = tarjetasCarga({ juegoId: "mas-probable", escenario: "alverca" });
    expect(m.map(x => x.grupo)).toEqual(["juego", "escenario"]);
    expect(m[0]).toMatchObject({ titulo: "¿Quién es más probable?", imagen: "juegos/mas-probable.webp" });
    expect(m[0]!.consejo).toBeTruthy();
  });
  it("Verdad o reto muestra sus 5 láminas y la última dice cómo se gana", () => {
    const t = tarjetasCarga({ juegoId: "verdad-reto", herramienta: "dados", temporizador: 30, escenario: "alverca" });
    expect(t.map(x => x.grupo)).toEqual(["juego", "juego", "juego", "juego", "juego", "herramienta", "herramienta", "escenario"]);
    expect(t[0]).toMatchObject({ titulo: "Quién pregunta", imagen: "juegos/verdad-reto.webp" });
    expect(t[4]!.consejo).toBeTruthy();
  });
  it("los juegos de risa muestran sus propias reglas, no el texto genérico del juego físico", () => {
    for (const id of ["no-te-rias", "palabra-prohibida", "pinzas"]) {
      const t = tarjetasCarga({ juegoId: id });
      expect(t[0]!.titulo, id).not.toBe("Cómo se juega");
      expect(t.map(x => x.texto).join(" "), id).not.toMatch(/Retos en persona/);
      expect(t.some(x => x.titulo === "Castigo"), id).toBe(true);
      expect(t[t.length - 1]!.consejo, id).toBeTruthy();
    }
    expect(tarjetasCarga({ juegoId: "no-te-rias" })[1]!.texto).toMatch(/remate/);
  });
  it("ALV Tablero tiene su pantalla de carga propia: dado, casillas, minijuego y coronas", () => {
    const t = tarjetasCarga({ juegoId: "tablero" });
    const texto = t.map(x => x.texto).join(" ");
    expect(t[0]!.titulo).not.toBe("Cómo se juega");
    expect(texto).toMatch(/dado/);
    expect(texto).toMatch(/minijuego/);
    expect(texto).toMatch(/corona/);
    expect(texto).toMatch(/lo que (tú )?elijas/);
    expect(t[t.length - 1]!.consejo).toMatch(/corona/);
  });

  it("por equipos, el consejo dice cómo se suma", () => {
    expect(tarjetasCarga({ juegoId: "mas-probable", modalidad: "equipos" })[0]!.consejo).toMatch(/equipo/);
  });
  it("juego sin herramienta ni escenario: solo su tarjeta", () => {
    expect(tarjetasCarga({ juegoId: "mimica" })).toHaveLength(1);
    expect(tarjetasCarga({ juegoId: "no-existe" })).toEqual([]);
  });
});

describe("tarjetas al iniciar", () => {
  it("primero cómo se juega, luego herramienta, temporizador y escenario", () => {
    const t = tarjetasInicio({ juegoId: "verdad-reto", explicar: true, herramienta: "dados", temporizador: 30, escenario: "alverca" });
    const reglas = laminas("verdad-reto").length;
    expect(t.slice(0, reglas).every(x => x.grupo === "juego")).toBe(true);
    expect(t.slice(reglas).map(x => x.grupo)).toEqual(["herramienta", "herramienta", "escenario"]);
    expect(t[reglas]!.imagen).toBe("ui/configurar/herr-dados.webp");
    expect(t[reglas + 1]!.texto).toMatch(/30 segundos/);
    expect(t.at(-1)!.texto).toMatch(/agua/);
  });
  it("sin explicar solo salen herramienta y escenario", () => {
    expect(tarjetasInicio({ juegoId: "mimica", escenario: "fogata" }).map(x => x.grupo)).toEqual(["escenario"]);
    expect(tarjetasInicio({ juegoId: "mimica" })).toEqual([]);
  });
  it("herramienta desconocida no agrega tarjeta", () => {
    expect(tarjetasInicio({ juegoId: "mimica", herramienta: "nada" })).toEqual([]);
  });
});

describe("Navidad en familia: cómo jugar", () => {
  it("Robo de regalos y el Jeopardy traen sus láminas propias, no el texto genérico", () => {
    const r = tarjetasCarga({ juegoId: "regalos" });
    expect(r.map(t => t.titulo)).toEqual(expect.arrayContaining(["Tira el dado", "Par: toma un regalo", "Impar: te quedas igual", "Tres vueltas"]));
    const j = tarjetasCarga({ juegoId: "jeopardy", modalidad: "equipos" });
    expect(j.map(t => t.titulo)).toEqual(expect.arrayContaining(["El tablero", "¿Quién acertó?"]));
    expect(j.find(t => t.consejo)?.consejo).toMatch(/equipo/);
  });
});

