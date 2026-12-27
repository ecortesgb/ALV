import { describe, expect, it } from "vitest";
import { ALTO, ANCHO } from "./dibujos";
import { DIBUJO_PARTIDA, LUZ_PARTIDA, PISO_PARTIDA } from "./dibujosPartida";
import { PAREDES_PARTIDA, foroDePartida } from "./partida";

const v = (x: Record<string, unknown>) => ({ juegoId: "que-prefieres", motor: "votacion", escenario: undefined, ...x }) as never;

import { existsSync } from "node:fs";
import { FOTO_PARTIDA } from "./partida";

describe("pared del foro en la partida", () => {
  it("cada dibujo pinta toda la pared con colores válidos y sin sacar las piezas de más", () => {
    for (const s of PAREDES_PARTIDA) for (const t of [0, 3.7, 812]) for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
      const [c, sale] = DIBUJO_PARTIDA[s](x, y, t);
      expect(c.every(n => n >= 0 && n <= 1), `${s} ${x},${y} color ${c}`).toBe(true);
      expect(sale > -.3 && sale < .8, `${s} ${x},${y} sale ${sale}`).toBe(true);
    }
  });
  it("cada escenario tiene su foto en los dos tamaños", () => {
    for (const f of Object.values(FOTO_PARTIDA)) for (const w of [1100, 1920]) expect(existsSync(`public/arte/fondos/${f}-${w}.webp`), `${f}-${w}`).toBe(true);
  });
  it("todos tienen piso y luces", () => {
    for (const s of PAREDES_PARTIDA) { expect(PISO_PARTIDA[s]).toHaveLength(2); expect(LUZ_PARTIDA[s]).toHaveLength(2); }
  });
  it("cada juego trae su pared", () => {
    expect(foroDePartida(v({}))).toBe("duelo");
    expect(foroDePartida(v({ motor: "trivia" }))).toBe("pregunta");
    expect(foroDePartida(v({ motor: "fisico" }))).toBe("accion");
    expect(foroDePartida(v({ motor: "confesion" }))).toBe("fiesta");
  });
  it("el lugar elegido manda en los juegos generales, no en los que tienen su propio mundo", () => {
    expect(foroDePartida(v({ escenario: "alverca" }))).toBe("agua");
    expect(foroDePartida(v({ escenario: "fogata" }))).toBe("bosque");
    expect(foroDePartida(v({ escenario: "parque" }))).toBe("accion");
    expect(foroDePartida(v({ escenario: "bar" }))).toBe("duelo");
    expect(foroDePartida(v({ motor: "rol-secreto", escenario: "alverca" }))).toBe("nave");
    expect(foroDePartida(v({ motor: "regalos", escenario: "fogata" }))).toBe("navidad");
  });
  it("Aldeanos cambia de noche a día con su etapa", () => {
    expect(foroDePartida(v({ motor: "aldeanos", aldeanos: { etapa: "noche" } }))).toBe("noche");
    expect(foroDePartida(v({ motor: "aldeanos", aldeanos: { etapa: "papeles" } }))).toBe("noche");
    expect(foroDePartida(v({ motor: "aldeanos", aldeanos: { etapa: "discusion" } }))).toBe("dia");
  });
  it("los juegos navideños y las copas tienen la suya", () => {
    expect(foroDePartida(v({ juegoId: "tararea", motor: "fisico", navidad: undefined }))).toBe("navidad");
    expect(foroDePartida(v({ juegoId: "copas" }))).toBe("podio");
  });
});
