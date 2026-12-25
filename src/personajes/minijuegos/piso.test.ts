import { describe, expect, it } from "vitest";
import { colocar, crearCuarto, entrar, mandar, pasoCuarto } from "./cuarto";
import {
  alCaerPiso, avanzarPiso, casillaEn, centroCasilla, COLORES_PISO, crearPiso, buenasEn, hayPisoEn, LISA, rankingPiso, salioDePiso, tiempoCorre,
  type PartidaPiso,
} from "./piso";
import { crearRival, pensarPiso } from "./rivales";

/** Azar repetible. */
const azarDe = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const partida = (n = 4, cfg = {}) => crearPiso(["a", "b", "c", "d", "e", "f", "g", "h"].slice(0, n), 0, cfg, azarDe(9))!;
/** Avanza hasta que empiece esa fase; devuelve la hora. */
function hasta(p: PartidaPiso, fase: PartidaPiso["fase"], t: number, tope = 200000): number {
  for (; t < tope; t += 10) { avanzarPiso(p, t); if (p.fase === fase) return t; }
  throw new Error("no llegó a " + fase);
}

describe("Piso falso: reglas", () => {
  it("pide de 2 a 14 jugadores", () => {
    expect(crearPiso(["a"], 0)).toBeNull();
    expect(crearPiso(["a", "a"], 0)).toBeNull();
    expect(crearPiso(Array.from({ length: 16 }, (_, i) => "j" + i), 0)!.ids).toHaveLength(14);
  });
  it("cada ronda: se ve el piso, sale el color, se cae lo demás y vuelve", () => {
    const p = partida(); let t = 0; const dichos: string[] = [];
    while (p.ronda < 2) { avanzarPiso(p, t).forEach(e => dichos.push(e.tipo)); t += 10; }
    expect(dichos).toEqual(["ronda", "color", "cae", "vuelve", "ronda"]);
  });
  it("el color no se sabe antes de que salga: cada color tiene las mismas losas", () => {
    const p = partida();
    for (let r = 1, t = 0; r <= 9; r++) {
      t = hasta(p, "mira", t);
      const cuantas = COLORES_PISO.map((_, i) => p.losas.filter(x => x === i).length);
      expect(new Set(cuantas).size).toBe(1);
      expect(cuantas[0]).toBe(buenasEn(p.cfg, p.ronda));
      expect(p.losas.filter(x => x === LISA)).toHaveLength(36 - cuantas[0]! * COLORES_PISO.length);
      expect(p.buena).toBeNull();
      t = hasta(p, "vuelve", t);
    }
  });
  it("cada ronda hay menos tiempo y menos losas buenas, con un mínimo", () => {
    const { cfg } = partida();
    const tiempos = Array.from({ length: 20 }, (_, i) => tiempoCorre(cfg, i + 1)), losas = Array.from({ length: 20 }, (_, i) => buenasEn(cfg, i + 1));
    for (let i = 1; i < 20; i++) { expect(tiempos[i]!).toBeLessThanOrEqual(tiempos[i - 1]!); expect(losas[i]!).toBeLessThanOrEqual(losas[i - 1]!); }
    expect(tiempos[0]!).toBeGreaterThan(tiempos[5]!);
    expect(tiempos[19]).toBe(cfg.correMin);
    expect(losas[19]).toBe(1);
  });
  it("mientras cae solo aguantan las losas del color que salió; fuera del piso nunca hay nada", () => {
    const p = partida(), t = hasta(p, "corre", 0);
    p.losas.forEach((_, i) => { const c = centroCasilla(p.cfg, i); expect(hayPisoEn(p, c.x, c.z)).toBe(true); expect(casillaEn(p.cfg, c.x, c.z)).toBe(i); });
    hasta(p, "cae", t);
    p.losas.forEach((x, i) => { const c = centroCasilla(p.cfg, i); expect(hayPisoEn(p, c.x, c.z)).toBe(x === p.buena); });
    const orilla = (p.cfg.lado * p.cfg.casilla) / 2;
    expect(hayPisoEn(p, orilla + 0.01, 0)).toBe(false);
    expect(hayPisoEn(p, 0, -orilla - 0.01)).toBe(false);
  });
  it("gana el último en pie", () => {
    const p = partida(3); let t = hasta(p, "cae", 0);
    expect(alCaerPiso(p, "b", t + 50)).toEqual([{ tipo: "fuera", id: "b" }]);
    t = hasta(p, "vuelve", t); t = hasta(p, "cae", t);
    alCaerPiso(p, "c", t + 50);
    const fin = avanzarPiso(p, t + 50 + p.cfg.cierreMs).find(e => e.tipo === "fin");
    expect(fin).toEqual({ tipo: "fin", ranking: [{ id: "a", lugar: 1, rondas: 2 }, { id: "c", lugar: 2, rondas: 2 }, { id: "b", lugar: 3, rondas: 1 }] });
    expect(p.fase).toBe("fin");
    expect(avanzarPiso(p, t + 99999)).toEqual([]);
  });
  it("los que se van con el mismo derrumbe empatan, aunque uno sea el último en tocar el aire", () => {
    const p = partida(3), t = hasta(p, "cae", 0);
    alCaerPiso(p, "a", t + 20); alCaerPiso(p, "b", t + 60); alCaerPiso(p, "c", t + 300);
    expect(p.fase).toBe("cae"); // se espera un momento por si caen juntos
    avanzarPiso(p, t + 300 + p.cfg.cierreMs);
    expect(rankingPiso(p).map(l => l.lugar)).toEqual([1, 1, 1]);
  });
  it("a quien tiran de la losa buena después del derrumbe le va mejor que a quien no llegó", () => {
    const p = partida(3), t = hasta(p, "cae", 0);
    alCaerPiso(p, "a", t + 50); alCaerPiso(p, "b", t + 1500);
    avanzarPiso(p, t + 1500 + p.cfg.cierreMs);
    expect(rankingPiso(p).map(l => [l.id, l.lugar])).toEqual([["c", 1], ["b", 2], ["a", 3]]);
  });
  it("quien se desconecta cuenta como caído, y una caída no se cuenta dos veces", () => {
    const p = partida(2), t = hasta(p, "corre", 0);
    expect(salioDePiso(p, "b", t)).toHaveLength(1);
    expect(alCaerPiso(p, "b", t + 5)).toEqual([]);
    expect(alCaerPiso(p, "nadie", t + 5)).toEqual([]);
    expect(avanzarPiso(p, t + p.cfg.cierreMs).some(e => e.tipo === "fin")).toBe(true);
  });
  it("nunca se queda sin terminar: en la última ronda empatan los que sigan", () => {
    const p = partida(4, { rondas: 3 }); hasta(p, "fin", 0);
    expect(rankingPiso(p).every(l => l.lugar === 1 && l.rondas === 3)).toBe(true);
  });
});

describe("Piso falso: el cuerpo de cada quien", () => {
  it("cae cuando se va la losa que pisa y aguanta en la buena", () => {
    const p = partida(2), e = crearCuarto({ forma: "plataforma", reaparecer: false, hayPiso: (x, z) => hayPisoEn(p, x, z) });
    entrar(e, "a", 1); entrar(e, "b", 1); colocar(e, ["a", "b"], 2);
    let t = hasta(p, "corre", 0); pasoCuarto(e, 1000 / 60);
    const pon = (id: string, i: number) => Object.assign(e.cuerpos.get(id)!, centroCasilla(p.cfg, i));
    hasta(p, "cae", t); // ya se sabe cuál es la buena
    pon("a", p.losas.indexOf(p.buena!)); pon("b", p.losas.findIndex(x => x !== p.buena));
    const cae: string[] = [];
    for (let i = 0; i < 60; i++) for (const ev of pasoCuarto(e, 1000 / 60)) if (ev.tipo === "cae") cae.push(ev.id);
    expect(cae).toEqual(["b"]);
    expect(e.cuerpos.get("a")!.enPiso).toBe(true);
  });
});

describe("Piso falso: rivales", () => {
  /** Juega una partida entera de puros rivales de ese nivel y dice en cuántas rondas cayó cada uno. */
  function jugar(nivel: "facil" | "normal" | "dificil", semilla: number) {
    const azar = azarDe(semilla), ids = ["a", "b", "c", "d"], p = crearPiso(ids, 0, {}, azar)!;
    const e = crearCuarto({ forma: "plataforma", reaparecer: false, sinVuelo: true, golpesKo: 99, hayPiso: (x, z) => hayPisoEn(p, x, z) });
    ids.forEach(id => entrar(e, id, 1)); colocar(e, ids, 3);
    const rivales = new Map(ids.map(id => [id, { r: crearRival(nivel, azar), espera: 0 }]));
    let t = 0;
    for (; t < 200000 && p.fase !== "fin"; t += 1000 / 60) {
      rivales.forEach((x, id) => {
        if (t < x.espera || !p.vivos.has(id)) return;
        const d = pensarPiso(x.r, id, e, p, t, azar);
        expect(d.esperaMs).toBeLessThan(500); expect(d.esperaMs).toBeGreaterThan(0);
        mandar(e, id, d.mando); x.espera = t + d.esperaMs;
      });
      avanzarPiso(p, t);
      for (const ev of pasoCuarto(e, 1000 / 60)) if (ev.tipo === "cae") alCaerPiso(p, ev.id, t);
    }
    expect(p.fase).toBe("fin");
    return { rondas: rankingPiso(p).map(l => l.rondas), seg: t / 1000 };
  }
  const prom = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  it("entre mejor el nivel, más aguantan, y la partida no se hace eterna", () => {
    const de = (n: "facil" | "normal" | "dificil") => Array.from({ length: 16 }, (_, i) => jugar(n, 101 + i * 37));
    const f = de("facil"), n = de("normal"), d = de("dificil");
    const aguanta = (xs: typeof f) => prom(xs.flatMap(x => x.rondas));
    expect(aguanta(f)).toBeLessThan(aguanta(n)); expect(aguanta(n)).toBeLessThan(aguanta(d));
    expect(aguanta(f)).toBeGreaterThan(1.5); // tampoco se tiran en la primera
    for (const x of [...f, ...n, ...d]) expect(x.seg).toBeLessThan(110);
  });
  it("no corre a la losa antes de que salga el color", () => {
    const azar = azarDe(5), p = partida(2), e = crearCuarto({ forma: "plataforma", hayPiso: () => true });
    entrar(e, "a", 1); entrar(e, "b", 1); colocar(e, ["a", "b"], 1);
    const r = crearRival("dificil", azar), t = hasta(p, "mira", 0);
    for (let i = 0; i < 30; i++) { const m = pensarPiso(r, "a", e, p, t, azar).mando; expect(Math.hypot(m.x, m.z)).toBeLessThan(0.8); }
  });
});
