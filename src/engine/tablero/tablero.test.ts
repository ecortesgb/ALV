import { describe, expect, it } from "vitest";
import { crearAzar } from "../azar";
import { MAPA_CIUDAD } from "./mapa";
import { MONEDAS_INICIALES, PRECIOS, PRECIO_CORONA, aplicarJugada, crearTablero, minutosTablero, rondasTablero, validaJugada, type EstadoTablero, type OpcionesTablero } from "./tablero";

const OP: OpcionesTablero = { largo: "normal", social: true, minijuegos: ["bala", "desenfunda"] };
const nuevo = (n = 3, semilla = 7) => crearTablero(Array.from({ length: n }, (_, i) => `j${i + 1}`), OP, crearAzar(semilla));
const enTurno = (t: EstadoTablero) => t.orden[t.turno]!;
const tipo = (id: number) => MAPA_CIUDAD.find(c => c.id === id)!.tipo;
/** Pone al jugador en turno en `casilla` con `monedas`, listo para tirar y con el dado forzado a `dado`. */
function preparar(t: EstadoTablero, casilla: number, monedas: number, extra: Partial<EstadoTablero["jugadores"][string]> = {}): EstadoTablero {
  const j = enTurno(t);
  return { ...t, corona: 30, jugadores: { ...t.jugadores, [j]: { ...t.jugadores[j]!, casilla, monedas, ...extra } } };
}
/** Azar que siempre da el mismo dado (1–6). */
const dadoFijo = (v: number) => ({ siguiente: () => (v - 1) / 6 + 0.01, entero: (m: number) => Math.min(m - 1, Math.floor(((v - 1) / 6 + 0.01) * m)), elegir: <T,>(l: readonly T[]) => l[0]!, mezclar: <T,>(l: readonly T[]) => [...l] });

describe("tablero: arranque y rondas", () => {
  it("rondas según jugadores y largo", () => {
    expect([2, 4, 5, 6, 7, 8].map(n => rondasTablero(n, "normal"))).toEqual([12, 12, 10, 10, 8, 8]);
    expect(rondasTablero(4, "corta")).toBe(8);
    expect(rondasTablero(4, "larga")).toBe(16);
    expect(rondasTablero(8, "corta")).toBe(5);
  });

  it("todos empiezan en la salida con las monedas iniciales y sin coronas", () => {
    const t = nuevo(4);
    expect(t.orden).toHaveLength(4);
    for (const j of t.orden) expect(t.jugadores[j]).toMatchObject({ casilla: 0, monedas: MONEDAS_INICIALES, coronas: 0, objetos: [] });
    expect(t.etapa).toEqual({ e: "tirar" });
    expect(t.totalRondas).toBe(12);
    expect(tipo(t.corona)).not.toBe("desvio");
  });
});

describe("tablero: turno y dado", () => {
  it("solo el jugador en turno puede tirar", () => {
    const t = nuevo();
    const otro = t.orden.find(j => j !== enTurno(t))!;
    expect(validaJugada(t, otro, { que: "tirar" })).toBe(false);
    expect(validaJugada(t, enTurno(t), { que: "tirar" })).toBe(true);
    expect(aplicarJugada(t, otro, { que: "tirar" }, crearAzar(1))).toBe(t);
  });

  it("el dado va de 1 a 6 y con la misma semilla sale igual", () => {
    const t = nuevo();
    for (let s = 0; s < 40; s++) {
      const a = aplicarJugada(t, enTurno(t), { que: "tirar" }, crearAzar(s));
      const b = aplicarJugada(t, enTurno(t), { que: "tirar" }, crearAzar(s));
      expect(a.dado).toEqual(b.dado);
      expect(a.dado![0]).toBeGreaterThanOrEqual(1);
      expect(a.dado![0]).toBeLessThanOrEqual(6);
    }
  });

  it("caer en azul da +3 y en roja quita 3 sin bajar de 0; luego tira el siguiente", () => {
    // 0 → +2 = casilla 2 (social): mejor buscar casillas azules/rojas concretas del mapa.
    let t = preparar(nuevo(), 19, 5); // 19 azul: +1 = 20 social; +3 = 22 azul
    const j = enTurno(t);
    t = aplicarJugada(t, j, { que: "tirar" }, dadoFijo(3));
    expect(t.jugadores[j]!.casilla).toBe(22);
    expect(tipo(22)).toBe("azul");
    expect(t.jugadores[j]!.monedas).toBe(8);
    expect(enTurno(t)).not.toBe(j);

    let r = preparar(nuevo(), 19, 1);
    const k = enTurno(r);
    r = aplicarJugada(r, k, { que: "tirar" }, dadoFijo(2)); // 21 roja
    expect(tipo(21)).toBe("roja");
    expect(r.jugadores[k]!.monedas).toBe(0);
  });
});

describe("tablero: corona, tienda y desvíos", () => {
  it("pasar por el puesto con 20 o más pregunta; con menos no", () => {
    let t = preparar(nuevo(), 19, PRECIO_CORONA);
    t = { ...t, corona: 20 };
    const j = enTurno(t);
    const a = aplicarJugada(t, j, { que: "tirar" }, dadoFijo(3));
    expect(a.etapa).toMatchObject({ e: "moviendo", pregunta: "corona" });
    const pobre = aplicarJugada({ ...t, jugadores: { ...t.jugadores, [j]: { ...t.jugadores[j]!, monedas: PRECIO_CORONA - 1 } } }, j, { que: "tirar" }, dadoFijo(3));
    expect(pobre.etapa).not.toMatchObject({ pregunta: "corona" });
  });

  it("comprar la corona resta 20, suma 1 y mueve el puesto a una casilla válida; luego termina de mover", () => {
    let t = { ...preparar(nuevo(), 19, 25), corona: 20 };
    const j = enTurno(t);
    t = aplicarJugada(t, j, { que: "tirar" }, dadoFijo(3));
    t = aplicarJugada(t, j, { que: "corona", si: true }, crearAzar(3));
    expect(t.jugadores[j]!.coronas).toBe(1);
    expect(t.jugadores[j]!.casilla).toBe(22);
    expect(t.jugadores[j]!.monedas).toBe(25 - PRECIO_CORONA + 3);
    expect(t.corona).not.toBe(20);
    expect(tipo(t.corona)).not.toBe("desvio");
    expect(Object.values(t.jugadores).map(x => x.casilla)).not.toContain(t.corona);
  });

  it("decir que no a la corona no cobra nada", () => {
    let t = { ...preparar(nuevo(), 19, 25), corona: 20 };
    const j = enTurno(t);
    t = aplicarJugada(aplicarJugada(t, j, { que: "tirar" }, dadoFijo(3)), j, { que: "corona", si: false }, crearAzar(3));
    expect(t.jugadores[j]).toMatchObject({ coronas: 0, monedas: 28, casilla: 22 });
  });

  it("si el puesto de corona está en una tienda, después de la corona también pregunta la tienda", () => {
    expect(tipo(23)).toBe("tienda");
    let t = { ...preparar(nuevo(), 22, 30), corona: 23 };
    const j = enTurno(t);
    t = aplicarJugada(t, j, { que: "tirar" }, dadoFijo(1));
    expect(t.etapa).toMatchObject({ e: "moviendo", pregunta: "corona" });
    t = aplicarJugada(t, j, { que: "corona", si: false }, crearAzar(3));
    expect(t.etapa).toMatchObject({ e: "moviendo", pregunta: "tienda", quedan: 0 });
    t = aplicarJugada(t, j, { que: "tienda" }, crearAzar(3));
    expect(enTurno(t)).not.toBe(j);
  });

  it("en la tienda se compra un objeto, pero no con la mano llena ni sin monedas", () => {
    let t = preparar(nuevo(), 22, 20); // +1 = 23 tienda
    const j = enTurno(t);
    t = aplicarJugada(t, j, { que: "tirar" }, dadoFijo(1));
    expect(t.etapa).toMatchObject({ e: "moviendo", pregunta: "tienda" });
    const compro = aplicarJugada(t, j, { que: "tienda", objeto: "dado-doble" }, crearAzar(1));
    expect(compro.jugadores[j]!.objetos).toEqual(["dado-doble"]);
    expect(compro.jugadores[j]!.monedas).toBe(20 - PRECIOS["dado-doble"]);

    const llena = preparar(nuevo(), 22, 50, { objetos: ["comodin", "comodin", "comodin"] });
    const k = enTurno(llena);
    const l = aplicarJugada(llena, k, { que: "tirar" }, dadoFijo(1));
    expect(l.etapa).not.toMatchObject({ pregunta: "tienda" });
    expect(l.jugadores[k]!.objetos).toHaveLength(3);

    const pobre = preparar(nuevo(), 22, 2);
    const p = enTurno(pobre);
    expect(aplicarJugada(pobre, p, { que: "tirar" }, dadoFijo(1)).etapa).not.toMatchObject({ pregunta: "tienda" });
  });

  it("en un desvío pregunta y sigue con los pasos que quedaban", () => {
    let t = preparar(nuevo(), 3, 2); // 3 → 4 → 5 (desvío) y quedan 2 (sin monedas para la tienda de la rama larga)
    const j = enTurno(t);
    t = aplicarJugada(t, j, { que: "tirar" }, dadoFijo(4));
    expect(t.etapa).toMatchObject({ e: "moviendo", pregunta: "desvio", quedan: 2 });
    const larga = aplicarJugada(t, j, { que: "desvio", i: 1 }, crearAzar(1));
    expect(larga.jugadores[j]!.casilla).toBe(25);
    const corta = aplicarJugada(t, j, { que: "desvio", i: 0 }, crearAzar(1));
    expect(corta.jugadores[j]!.casilla).toBe(7);
  });

  it("recuerda por qué casillas pasó quien tiró (para animar la caminata), también a través de un desvío", () => {
    let t = preparar(nuevo(), 3, 2);
    const j = enTurno(t);
    t = aplicarJugada(t, j, { que: "tirar" }, dadoFijo(4));
    expect(t.camino).toEqual({ jugador: j, casillas: [4, 5], n: 1 });
    t = aplicarJugada(t, j, { que: "desvio", i: 1 }, crearAzar(1));
    expect(t.camino).toEqual({ jugador: j, casillas: [4, 5, 24, 25], n: 1 });
    const otro = enTurno(t);
    t = aplicarJugada(t, otro, { que: "tirar" }, dadoFijo(1));
    expect(t.camino?.jugador).toBe(otro);
    expect(t.camino?.casillas).toHaveLength(1);
    expect(t.camino?.n).toBe(2);
  });

  it("corona y desvío en la misma tirada se preguntan en orden", () => {
    let t = { ...preparar(nuevo(), 2, 30), corona: 4 }; // 2 → 3 → 4 (corona) → 5 (desvío) → …
    const j = enTurno(t);
    t = aplicarJugada(t, j, { que: "tirar" }, dadoFijo(5));
    expect(t.etapa).toMatchObject({ pregunta: "corona", quedan: 3 });
    t = aplicarJugada(t, j, { que: "corona", si: true }, crearAzar(2));
    expect(t.etapa).toMatchObject({ pregunta: "desvio", quedan: 2 });
    t = aplicarJugada(t, j, { que: "desvio", i: 0 }, crearAzar(2));
    expect(t.jugadores[j]).toMatchObject({ casilla: 7, coronas: 1 });
  });
});

describe("tablero: objetos al tirar", () => {
  it("el dado doble tira dos dados y se gasta", () => {
    let t = preparar(nuevo(), 19, 5, { objetos: ["dado-doble"] });
    const j = enTurno(t);
    t = aplicarJugada(t, j, { que: "tirar", objeto: "dado-doble" }, dadoFijo(1));
    expect(t.dado).toEqual([1, 1]);
    expect(t.jugadores[j]!.casilla).toBe(21);
    expect(t.jugadores[j]!.objetos).toEqual([]);
  });

  it("sin el objeto en la mano no se puede usar", () => {
    const t = preparar(nuevo(), 19, 5);
    expect(validaJugada(t, enTurno(t), { que: "tirar", objeto: "dado-doble" })).toBe(false);
  });

  it("el intercambio cambia de casilla con el elegido antes de tirar y se gasta", () => {
    let t = preparar(nuevo(), 3, 5, { objetos: ["intercambio"] });
    const j = enTurno(t), otro = t.orden.find(x => x !== j)!;
    t = { ...t, jugadores: { ...t.jugadores, [otro]: { ...t.jugadores[otro]!, casilla: 19 } } };
    t = aplicarJugada(t, j, { que: "tirar", objeto: "intercambio", a: otro }, dadoFijo(3));
    expect(t.jugadores[otro]!.casilla).toBe(3);
    expect(t.jugadores[j]!.casilla).toBe(22);
    expect(t.jugadores[j]!.objetos).toEqual([]);
  });
});

describe("tablero: turnos", () => {
  it("el turno salta a quien está fuera", () => {
    let t = preparar(nuevo(3), 19, 5);
    const [a, b, c] = t.orden as [string, string, string];
    t = { ...t, jugadores: { ...t.jugadores, [b]: { ...t.jugadores[b]!, fuera: true } } };
    t = aplicarJugada(t, a, { que: "tirar" }, dadoFijo(3));
    expect(enTurno(t)).toBe(c);
  });
});

describe("tablero: tiempo estimado", () => {
  it("Normal dura entre 45 y 60 minutos con 4, 6 y 8 jugadores", () => {
    for (const n of [4, 6, 8]) {
      const m = minutosTablero(n, "normal");
      expect(m, `${n} jugadores`).toBeGreaterThanOrEqual(45);
      expect(m, `${n} jugadores`).toBeLessThanOrEqual(60);
    }
  });
  it("Corta dura menos que Normal y Larga más", () => {
    for (const n of [2, 5, 8]) expect(minutosTablero(n, "corta")).toBeLessThan(minutosTablero(n, "normal"));
    for (const n of [2, 5, 8]) expect(minutosTablero(n, "larga")).toBeGreaterThan(minutosTablero(n, "normal"));
  });
});
