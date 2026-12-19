import { describe, expect, it } from "vitest";
import { crearAzar } from "../azar";
import { PAGO_MJ, PAGO_SALTAR, RELOJ_META_MS, aplicarJugada, controlTablero, crearTablero, elegirMinijuego, ordenFinal, premiosFinales, terminarTurno, type EstadoTablero, type IdMiniTablero, type OpcionesTablero } from "./tablero";

const OP: OpcionesTablero = { largo: "normal", social: true, minijuegos: ["bala", "desenfunda", "martillazo"] };
const ids = (n: number) => Array.from({ length: n }, (_, i) => `j${i + 1}`);
const nuevo = (n = 4, op = OP) => crearTablero(ids(n), op, crearAzar(3));
/** Todos terminan su turno sin moverse: la ronda llega al minijuego. */
function aMinijuego(t: EstadoTablero): EstadoTablero {
  let s = t;
  for (let k = 0; k < 20 && s.etapa.e !== "minijuego" && s.etapa.e !== "final"; k++) s = terminarTurno(s, crearAzar(k));
  return s;
}
const con = (t: EstadoTablero, f: (j: string, i: number) => Partial<EstadoTablero["jugadores"][string]>): EstadoTablero =>
  ({ ...t, jugadores: Object.fromEntries(t.orden.map((j, i) => [j, { ...t.jugadores[j]!, ...f(j, i) }])) });

describe("cierre de ronda", () => {
  it("cuando todos tiraron entra el minijuego, de los permitidos y sin repetir hasta agotarlos", () => {
    const t = aMinijuego(nuevo());
    expect(t.etapa.e).toBe("minijuego");
    const vistos: IdMiniTablero[] = [];
    let s = { ...t, miniUsados: [] as IdMiniTablero[] };
    for (let k = 0; k < 3; k++) {
      const m = elegirMinijuego(s, OP.minijuegos, crearAzar(k));
      expect(OP.minijuegos).toContain(m);
      expect(vistos).not.toContain(m);
      vistos.push(m);
      s = { ...s, miniUsados: [...s.miniUsados, m] };
    }
    expect(OP.minijuegos).toContain(elegirMinijuego(s, OP.minijuegos, crearAzar(9)));
  });

  it("sin controles (un solo aparato) toca «Para el reloj»", () => {
    expect(aMinijuego(nuevo(3, { ...OP, sinControles: true })).etapa).toMatchObject({ e: "minijuego", mini: "reloj" });
  });

  it("el podio paga 10/6/4 y 2 a los demás, suma lo ganado en minijuegos y pasa a la siguiente ronda", () => {
    const t = con(aMinijuego(nuevo(5)), () => ({ monedas: 0 }));
    const [a, b, c, d, e] = t.orden as [string, string, string, string, string];
    const s = controlTablero(t, "mj-podio", { ronda: 1, podio: [{ jugador: b, lugar: 1 }, { jugador: a, lugar: 2 }, { jugador: c, lugar: 3 }, { jugador: d, lugar: 4 }] }, crearAzar(1));
    expect([a, b, c, d, e].map(j => s.jugadores[j]!.monedas)).toEqual([PAGO_MJ[1], PAGO_MJ[0], PAGO_MJ[2], 2, 2]);
    expect(s.jugadores[b]!.ganadoMj).toBe(PAGO_MJ[0]);
    expect(s.ronda).toBe(2);
    expect(s.etapa).toEqual({ e: "tirar" });
    expect(s.tiraron).toEqual([]);
  });

  it("un podio de otra ronda, repetido o con gente ajena no paga de más", () => {
    const t = con(aMinijuego(nuevo(3)), () => ({ monedas: 0 }));
    const [a, b] = t.orden as [string, string];
    expect(controlTablero(t, "mj-podio", { ronda: 2, podio: [{ jugador: a, lugar: 1 }] }, crearAzar(1))).toBe(t);
    const s = controlTablero(t, "mj-podio", { ronda: 1, podio: [{ jugador: "intruso", lugar: 1 }, { jugador: a, lugar: 1 }, { jugador: a, lugar: 2 }, { jugador: b, lugar: 9 }] }, crearAzar(1));
    expect(s.jugadores[a]!.monedas).toBe(PAGO_MJ[0]);
    expect(s.jugadores[b]!.monedas).toBe(2);
    const otra = controlTablero(s, "mj-podio", { ronda: 1, podio: [{ jugador: a, lugar: 1 }] }, crearAzar(1));
    expect(otra).toBe(s);
  });

  it("un podio vacío o sin nadie de la partida no cierra la ronda (se puede poner a mano o saltar)", () => {
    const t = aMinijuego(nuevo(3));
    expect(controlTablero(t, "mj-podio", { ronda: 1, podio: [] }, crearAzar(1))).toBe(t);
    expect(controlTablero(t, "mj-podio", { ronda: 1, podio: [{ jugador: "intruso", lugar: 1 }, { jugador: "otro", lugar: 2 }] }, crearAzar(1))).toBe(t);
    expect(controlTablero(t, "mj-manual", { ronda: 1, podio: [] }, crearAzar(1))).toBe(t);
  });

  it("saltar el minijuego da 2 a todos; poner lugares a mano paga como el podio", () => {
    const t = con(aMinijuego(nuevo(3)), () => ({ monedas: 0 }));
    const s = controlTablero(t, "mj-saltar", { ronda: 1 }, crearAzar(1));
    for (const j of t.orden) expect(s.jugadores[j]!.monedas).toBe(PAGO_SALTAR);
    const [a] = t.orden as [string];
    const m = controlTablero(t, "mj-manual", { ronda: 1, podio: [{ jugador: a, lugar: 1 }] }, crearAzar(1));
    expect(m.jugadores[a]!.monedas).toBe(PAGO_MJ[0]);
  });

  it("«Para el reloj»: cada quien manda su tiempo y gana el más cercano a 5 s", () => {
    let t = con(aMinijuego(nuevo(3, { ...OP, sinControles: true })), () => ({ monedas: 0 }));
    const [a, b, c] = t.orden as [string, string, string];
    t = aplicarJugada(t, a, { que: "reloj", ms: RELOJ_META_MS + 900 }, crearAzar(1));
    t = aplicarJugada(t, b, { que: "reloj", ms: RELOJ_META_MS - 100 }, crearAzar(1));
    expect(aplicarJugada(t, b, { que: "reloj", ms: 1 }, crearAzar(1))).toBe(t); // solo una vez
    t = aplicarJugada(t, c, { que: "reloj", ms: RELOJ_META_MS + 400 }, crearAzar(1));
    expect([b, c, a].map(j => t.jugadores[j]!.monedas)).toEqual([PAGO_MJ[0], PAGO_MJ[1], PAGO_MJ[2]]);
    expect(t.ronda).toBe(2);
  });

  it("«Para el reloj»: si sale quien faltaba y los demás ya pararon, se paga la ronda", () => {
    let t = con(aMinijuego(nuevo(3, { ...OP, sinControles: true })), () => ({ monedas: 0 }));
    const [a, b, c] = t.orden as [string, string, string];
    t = aplicarJugada(t, a, { que: "reloj", ms: RELOJ_META_MS + 300 }, crearAzar(1));
    t = aplicarJugada(t, b, { que: "reloj", ms: RELOJ_META_MS - 100 }, crearAzar(1));
    t = controlTablero(t, "salio", { jugador: c }, crearAzar(1));
    expect(t.ronda).toBe(2);
    expect([b, a].map(j => t.jugadores[j]!.monedas)).toEqual([PAGO_MJ[0], PAGO_MJ[1]]);
  });
});

describe("final", () => {
  it("tras la última ronda vienen los 2 premios sorpresa (+1 corona, empates ambos) y el final", () => {
    let t = { ...nuevo(3), totalRondas: 1 };
    t = con(aMinijuego(t), (_j, i) => ({ ganadoMj: i === 0 ? 0 : 10, sociales: i === 2 ? 3 : 0, coronas: 1, monedas: 0 }));
    const [a, b, c] = t.orden as [string, string, string];
    expect(premiosFinales(t)).toEqual({ masMj: [b, c], masSociales: [c] });
    t = controlTablero(t, "mj-saltar", { ronda: 1 }, crearAzar(1));
    expect(t.etapa).toEqual({ e: "final" });
    expect([a, b, c].map(j => t.jugadores[j]!.coronas)).toEqual([1, 2, 3]);
  });

  it("si nadie cumplió sociales o ganó minijuegos, ese premio no se da", () => {
    const t = con(nuevo(3), () => ({ ganadoMj: 0, sociales: 0 }));
    expect(premiosFinales(t)).toEqual({ masMj: [], masSociales: [] });
  });

  it("sin lo social, el segundo premio es para quien más monedas juntó en total", () => {
    const t = con(nuevo(3, { ...OP, social: false }), (_j, i) => ({ ganadoTotal: [5, 20, 7][i] }));
    expect(premiosFinales(t).masSociales).toEqual([t.orden[1]]);
  });

  it("el orden final va por coronas, luego monedas, y los empates comparten lugar", () => {
    const t = con(nuevo(4), (_j, i) => [{ coronas: 2, monedas: 5 }, { coronas: 3, monedas: 0 }, { coronas: 2, monedas: 5 }, { coronas: 2, monedas: 9 }][i]!);
    const [a, b, c, d] = t.orden as [string, string, string, string];
    expect(ordenFinal(t)).toEqual([{ jugador: b, lugar: 1 }, { jugador: d, lugar: 2 }, { jugador: a, lugar: 3 }, { jugador: c, lugar: 3 }]);
  });
});
