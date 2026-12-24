import { describe, expect, it } from "vitest";
import { azarCon } from "./bala";
import { validarDeCelular } from "./canal";
import { altura, avanzar, BOTONES_MARTILLO, CONFIG_MARTILLAZO, crearPartida, empezar, pasoEn, sortearPasos, tocar, type EstadoMartillazo, type Evento } from "./martillazo";
import { crearRival, respuestaMartillo, type NivelRival } from "./rivales";

const partida = (ids = ["a", "b"], semilla = 7) => { const e = crearPartida(ids.map(id => ({ id })), {}, semilla); empezar(e, 1000); return e; };
const juicio = (evs: Evento[], id = "a") => evs.find(v => v.tipo === "juicio" && v.id === id);
const otro = (b: string) => BOTONES_MARTILLO.find(x => x !== b)!;
/** Juega entera la partida; `hace` decide a qué hora y con qué botón toca cada quien (null = no toca). */
function jugar(e: EstadoMartillazo, hace: (id: string, p: EstadoMartillazo["pasos"][number]) => { t: number; b: string } | null) {
  const evs: Evento[] = [];
  for (let r = 0; r < e.cfg.rondas.length; r++) {
    const toques = e.pasos.flatMap(p => e.jugadores.map(j => ({ id: j.id, v: hace(j.id, p) }))).filter(x => x.v).sort((x, y) => x.v!.t - y.v!.t);
    toques.forEach(x => evs.push(...tocar(e, x.id, x.v!.b, x.v!.t)));
    evs.push(...avanzar(e, e.pasos.at(-1)!.hora + 2000)); if (e.fase === "pausa") evs.push(...avanzar(e, e.finFase));
  }
  return evs;
}

describe("Digno (martillazo): solo el digno lo levanta", () => {
  it("la dificultad sube: más pasos, más rápido, más botones y al final trampas", () => {
    const [r1, r2, r3] = CONFIG_MARTILLAZO.rondas;
    expect(r1!.cadaMs).toBeGreaterThan(r2!.cadaMs); expect(r2!.cadaMs).toBeGreaterThan(r3!.cadaMs);
    expect([r1!.botones, r2!.botones, r3!.botones]).toEqual([2, 4, 4]); expect([r1!.trampas, r2!.trampas, r3!.trampas]).toEqual([0, 0, 2]);
    // Incluso en la más rápida se alcanza a leer el botón y contestar.
    expect(r3!.cadaMs * CONFIG_MARTILLAZO.antes).toBeGreaterThan(700);
    expect(CONFIG_MARTILLAZO.antes + CONFIG_MARTILLAZO.despues).toBeCloseTo(1);
  });
  it("sortea sin tres iguales seguidos, y las trampas no abren ni van juntas", () => {
    for (let s = 1; s < 300; s++) for (const r of CONFIG_MARTILLAZO.rondas) {
      const p = sortearPasos(r, azarCon(s));
      expect(p).toHaveLength(r.pasos); expect(p.filter(x => x.trampa)).toHaveLength(r.trampas); expect(p[0]!.trampa).toBe(false);
      expect(new Set(p.map(x => x.boton)).size).toBeLessThanOrEqual(r.botones);
      p.forEach((x, i) => { if (i > 1) expect(x.boton === p[i - 1]!.boton && x.boton === p[i - 2]!.boton).toBe(false); if (i) expect(x.trampa && p[i - 1]!.trampa).toBe(false); });
    }
  });
  it("el botón correcto en su momento da 10, y baja mientras más lejos", () => {
    for (const [d, calidad, gana] of [[0, "perfecto", 10], [80, "perfecto", 10], [-80, "perfecto", 10], [-150, "bien", 7], [200, "bien", 6], [260, "justo", 4], [320, "justo", 2], [-321, "pronto", 0]] as const) {
      const e = partida(), p = e.pasos[0]!;
      const v = juicio(tocar(e, "a", p.boton, p.hora + d))!;
      expect([d, v.tipo === "juicio" && v.gana]).toEqual([d, gana]); expect(v).toMatchObject({ calidad });
    }
  });
  it("el botón equivocado no levanta nada y ya no se corrige en ese paso", () => {
    const e = partida(), p = e.pasos[0]!;
    expect(juicio(tocar(e, "a", otro(p.boton), p.hora))).toMatchObject({ calidad: "mal", gana: 0, puntos: 0 });
    expect(juicio(tocar(e, "a", p.boton, p.hora + 10))).toBeUndefined();
  });
  it("la trampa se gana aguantándose y se pierde tocando", () => {
    const e = partida(); e.pasos[0]!.trampa = true; const p = e.pasos[0]!;
    expect(juicio(tocar(e, "a", p.boton, p.hora))).toMatchObject({ calidad: "trampa", gana: 0 });
    expect(juicio(avanzar(e, p.hora + 510 + 250), "b")).toMatchObject({ calidad: "aguanta", gana: 10 });
  });
  it("un toque atrasado del paso anterior no arruina el que apenas sale", () => {
    const e = partida(), p = e.pasos[1]!, sale = p.hora - 1700 * 0.7;
    expect(juicio(tocar(e, "a", p.boton, sale + 100))).toBeUndefined();
    expect(tocar(e, "a", p.boton, p.hora).at(-1)).toMatchObject({ paso: 1, calidad: "perfecto" });
  });
  it("cuenta la hora del toque aunque el mensaje llegue tarde, y después de cerrar ya no", () => {
    const e = partida(), p = e.pasos[0]!, fin = p.hora + 510 + 250;
    expect(juicio(tocar(e, "a", p.boton, p.hora, fin - 1))).toMatchObject({ calidad: "perfecto" });
    expect(tocar(e, "b", p.boton, p.hora, fin)).toEqual([expect.objectContaining({ id: "b", calidad: "nada" })]);
  });
  it("perfecto en todo llega a 100 y es digno; sin tocar nadie lo es", () => {
    const e = partida(), evs = jugar(e, (id, p) => (id === "a" && !p.trampa ? { t: p.hora, b: p.boton } : null));
    expect(altura(e, "a")).toBe(100); expect(e.fase).toBe("fin");
    expect(evs.at(-1)).toEqual({ tipo: "fin", dignos: ["a"], ranking: [{ id: "a", puntos: 100, lugar: 1 }, { id: "b", puntos: altura(e, "b"), lugar: 2 }] });
    const flojos = jugar(partida(), () => null).at(-1)!;
    expect(flojos.tipo === "fin" && [flojos.dignos, flojos.ranking.map(l => l.lugar)]).toEqual([[], [1, 1]]);
  });
  it("quien gana lo levanta aunque no llegue a la altura de la piedra", () => {
    const fin = jugar(partida(), (id, p) => (id === "a" && !p.trampa ? { t: p.hora + 200, b: p.boton } : null)).at(-1)!;
    expect(fin).toMatchObject({ tipo: "fin", dignos: ["a"] });
  });
  it("ignora a quien no juega, botones raros y horas inválidas", () => {
    const e = partida(), p = e.pasos[0]!;
    expect(tocar(e, "x", p.boton, p.hora)).toEqual([]); expect(tocar(e, "a", "rt", p.hora)).toEqual([]); expect(tocar(e, "a", p.boton, NaN)).toEqual([]);
    expect(pasoEn(e, 1000)).toBeNull(); expect(pasoEn(e, p.hora)).toMatchObject({ i: 0, k: 1 });
  });
  it("el celular solo puede mandar uno de los cuatro botones", () => {
    const m = (d: object) => validarDeCelular({ de: "c1", tipo: "salto", d: { n: 1, pid: "1-1-a", s: 5, inc: 3, ...d } } as never);
    expect(m({ b: "y" })).toEqual({ n: 1, pid: "1-1-a", s: 5, inc: 3, b: "y" }); expect(m({})).toEqual({ n: 1, pid: "1-1-a", s: 5, inc: 3 });
    for (const b of ["rt", "", "z", 4, null]) expect(m({ b })).toBeNull();
  });
  it("los rivales dan pelea sin ser perfectos, y empatan poco", () => {
    const alturas = (nivel: NivelRival) => {
      const r: number[] = []; let empates = 0;
      for (let s = 1; s <= 150; s++) {
        const azar = azarCon(s * 31), e = partida(["a", "b", "c"], s), rs = new Map(e.jugadores.map(j => [j.id, crearRival(nivel, azar)]));
        jugar(e, (id, p) => { const v = respuestaMartillo(rs.get(id)!, p.trampa, azar); return v && { t: p.hora + v.error, b: v.bien ? p.boton : otro(p.boton) }; });
        const l = ["a", "b", "c"].map(id => altura(e, id)).sort((x, y) => y - x); r.push(...l); if (l[0] === l[1]) empates++;
      }
      return { media: r.reduce((x, y) => x + y, 0) / r.length, empates: empates / 150 };
    };
    const [f, n, d] = (["facil", "normal", "dificil"] as const).map(alturas);
    expect(f!.media).toBeGreaterThan(30); expect(f!.media).toBeLessThan(n!.media); expect(n!.media).toBeLessThan(d!.media); expect(d!.media).toBeLessThan(97);
    for (const x of [f!, n!, d!]) expect(x.empates).toBeLessThan(0.15);
  });
});
