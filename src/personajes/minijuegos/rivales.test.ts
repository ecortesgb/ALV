import { describe, expect, it } from "vitest";
import { avanzar, azarCon, CONFIG_BALA, crearPartida, empezar, llegada, saltar } from "./bala";
import { colocar, crearCuarto, entrar, mandar, pasoCuarto } from "./cuarto";
import { alCaer, anotarGolpe, avanzarPlataforma, crearPlataforma, radioEn } from "./plataforma";
import { crearRival, elegirRivales, errorSalto, golpeMartillo, NIVELES_RIVAL, nivelValido, margenParacaidas, muerdeAmago, pensarVacio, reaccionDisparo, reaccionLuz, SOLO_VACIO, type NivelRival } from "./rivales";

const media = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const muestra = (nivel: NivelRival, f: (r: ReturnType<typeof crearRival>, azar: () => number) => number, n = 2000) => {
  const azar = azarCon(7);
  return Array.from({ length: n }, () => f(crearRival(nivel, azar), azar));
};

describe("rivales del juego", () => {
  it("solo hay tres niveles y lo demás se rechaza", () => {
    expect(NIVELES_RIVAL.map(n => n.id)).toEqual(["facil", "normal", "dificil"]);
    expect(nivelValido("dificil")).toBe(true);
    for (const x of ["", "imposible", null, 3, "constructor"]) expect(nivelValido(x)).toBe(false);
  });
  it("elige personajes distintos y nunca el del jugador", () => {
    const lista = ["hulk", "thor", "loki", "groot", "ant-man"];
    for (let s = 1; s < 60; s++) {
      const r = elegirRivales(lista, "thor", 3, azarCon(s));
      expect(new Set(r).size).toBe(3); expect(r).not.toContain("thor");
    }
    expect(elegirRivales(["hulk"], "hulk", 3)).toEqual([]);
  });
  it("a mayor nivel, reaccionan más rápido y nunca antes de lo que puede una persona", () => {
    const [f, n, d] = (["facil", "normal", "dificil"] as const).map(x => muestra(x, reaccionDisparo));
    expect(media(f!)).toBeGreaterThan(media(n!) + 50); expect(media(n!)).toBeGreaterThan(media(d!) + 50);
    expect(Math.min(...d!)).toBeGreaterThanOrEqual(180);
  });
  it("a veces caen en el amago, más en fácil", () => {
    const cae = (x: NivelRival) => media(muestra(x, (r, a) => (muerdeAmago(r, a) ? 1 : 0), 6000));
    expect(cae("facil")).toBeGreaterThan(cae("dificil")); expect(cae("dificil")).toBeGreaterThan(0); expect(cae("facil")).toBeLessThan(0.25);
  });
  it("Martillazo: apuntan al centro y el difícil atina más", () => {
    const pos = (t: number) => { const v = (t / 1300) % 1; return v <= 0.5 ? v * 200 : (1 - v) * 200; };
    const lejos = (x: NivelRival) => media(muestra(x, (r, a) => Math.abs(pos(golpeMartillo(r, pos, 10_000, a)) - 50), 800));
    expect(lejos("dificil")).toBeLessThan(lejos("normal")); expect(lejos("normal")).toBeLessThan(lejos("facil")); expect(lejos("facil")).toBeLessThan(25);
    for (const t of muestra("facil", (r, a) => golpeMartillo(r, pos, 10_000, a), 500)) { expect(t).toBeGreaterThan(10_000); expect(t).toBeLessThan(15_800); }
  });
  it("Paracaídas: el difícil abre más abajo y alguno se estrella", () => {
    const m = (x: NivelRival) => muestra(x, margenParacaidas);
    expect(media(m("dificil"))).toBeLessThan(media(m("facil")));
    const choca = m("normal").filter(x => x < 0).length / 2000;
    expect(choca).toBeGreaterThan(0.005); expect(choca).toBeLessThan(0.15);
  });
  it("Alto total: sueltan casi siempre a tiempo (370 ms), y en fácil fallan más", () => {
    const tarde = (x: NivelRival) => muestra(x, (r, a) => reaccionLuz(r, "rojo", a)).filter(t => t > 370).length / 2000;
    expect(tarde("dificil")).toBeLessThan(0.06); expect(tarde("facil")).toBeGreaterThan(tarde("normal")); expect(tarde("facil")).toBeLessThan(0.35);
  });
});

/** Rondas que aguanta un rival en Esquiva la bala. */
function rondasEnPie(nivel: NivelRival, semilla: number) {
  const azar = azarCon(semilla), p = crearPartida([{ id: "a", x: 0 }, { id: "b", x: 2 }], {}, semilla), r = crearRival(nivel, azar);
  const saltos: number[] = [], b: number[] = [];
  let t = 0;
  const ver = (evs: ReturnType<typeof avanzar>) => evs.forEach(ev => {
    if (ev.tipo === "ronda") ev.balas.forEach(x => { saltos.push(llegada(x, 0) - CONFIG_BALA.despegueMs - ev.aire / 2 + errorSalto(r, ev.ronda, azar)); b.push(llegada(x, 2) - CONFIG_BALA.despegueMs - ev.aire / 2); });
  });
  ver(empezar(p, 0));
  for (; t < 70_000 && p.fase !== "fin" && p.vivos.has("a"); t += 20) {
    while (saltos.length && saltos[0]! <= t) saltar(p, "a", saltos.shift()!);
    while (b.length && b[0]! <= t) saltar(p, "b", b.shift()!);
    ver(avanzar(p, t));
  }
  return p.ronda;
}
describe("rivales en partida", () => {
  it("Esquiva la bala: el fácil cae antes que el difícil, y ninguno en seguida", () => {
    const r = (n: NivelRival) => media(Array.from({ length: 60 }, (_, i) => rondasEnPie(n, i + 1)));
    const f = r("facil"), d = r("dificil");
    expect(d).toBeGreaterThan(f + 2); expect(f).toBeGreaterThan(2);
  });

  /** Una partida de ALVacío entre rivales. Devuelve quién gana, golpes, caídas sin empujón y cuánto duró cada ronda. */
  function vacio(niveles: NivelRival[], semilla: number) {
    const azar = azarCon(semilla), ids = niveles.map((_, i) => "r" + i), rivales = new Map(ids.map((id, i) => [id, crearRival(niveles[i]!, azar)]));
    const c = crearCuarto({ forma: "plataforma", reaparecer: false, sinVuelo: true, empuje: 8, golpesKo: 99 });
    ids.forEach(id => entrar(c, id));
    const p = crearPlataforma(ids, "solos", 0, SOLO_VACIO)!;
    let golpes = 0, solos = 0, caidas = 0; const dura: number[] = [], proximo = new Map<string, number>();
    const ver = (evs: ReturnType<typeof alCaer>, t: number) => evs.forEach(ev => {
      if (ev.tipo === "ronda") colocar(c, ids, 4.2);
      if (ev.tipo === "fuera") { caidas++; if (!ev.por) solos++; }
      if (ev.tipo === "ganaRonda") dura.push(t - p.desde + 0);
    });
    let inicio = 0;
    for (let t = 0; t < 400_000 && p.fase !== "fin"; t += 1000 / 60) {
      const antes = p.fase;
      ver(avanzarPlataforma(p, t), t);
      if (antes !== "ronda" && p.fase === "ronda") inicio = t;
      c.cfg.radio = radioEn(p, t);
      if (p.fase === "ronda") for (const id of ids) if (p.vivos.has(id) && (proximo.get(id) ?? 0) <= t) {
        const x = pensarVacio(rivales.get(id)!, id, c, p.vivos, () => false, azar);
        mandar(c, id, x.mando); proximo.set(id, t + x.esperaMs);
      }
      for (const ev of pasoCuarto(c, 1000 / 60)) {
        if (ev.tipo === "golpe") { golpes++; anotarGolpe(p, ev.de, ev.a, t); }
        if (ev.tipo === "cae") { const f = p.fase; ver(alCaer(p, ev.id, t), t); if (f === "ronda" && p.fase !== "ronda") dura[dura.length - 1] = t - inicio; }
      }
    }
    return { p, golpes, solos, caidas, dura };
  }
  it("ALVacío: se pelean, casi nadie se cae solo y la ronda siempre termina", () => {
    const partidas = Array.from({ length: 12 }, (_, i) => vacio(["normal", "normal", "normal", "normal"], i + 1));
    for (const x of partidas) { expect(x.p.fase).toBe("fin"); expect(x.golpes).toBeGreaterThan(5); expect(Math.max(...x.dura)).toBeLessThan(70_000); }
    const total = partidas.reduce((n, x) => n + x.caidas, 0), solos = partidas.reduce((n, x) => n + x.solos, 0);
    expect(solos / total).toBeLessThan(0.25);
  });
  it("ALVacío: el difícil le gana casi siempre al fácil", () => {
    let gana = 0;
    for (let s = 1; s <= 30; s++) { const { p } = vacio(["dificil", "facil"], s); if (p.puntos.r0! > p.puntos.r1!) gana++; }
    expect(gana).toBeGreaterThan(20);
  });
});
