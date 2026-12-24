import { describe, expect, it } from "vitest";
import { deTu, duraVoz, elegirVoz, FRASES, leerUsadas, momentoDeRonda, momentosDelFin, sacarFrase, type Momento, type Usadas } from "./narrador";

const momentos = Object.keys(FRASES) as Momento[];
describe("frases de Don ALVur", () => {
  it("todas caben en el globo, sin repetidas y sin huecos raros", () => {
    const todas = momentos.flatMap(m => FRASES[m].map(x => x.t));
    expect(new Set(todas).size).toBe(todas.length);
    for (const t of todas) { expect(t.length, t).toBeLessThanOrEqual(92); expect(t.replace(/\{(nombre|otro)\}/g, "")).not.toMatch(/[{}]/); }
  });
  it("no habla de tomar ni del cuerpo", () => {
    for (const m of momentos) for (const x of FRASES[m]) expect(x.t).not.toMatch(/\b(tom(a|en|ar)|trago|chupa|shot|cerveza|tequila|borrach|gord|flac|fe[oa]\b|nalga|panza)/i);
  });
  it("las de entre rondas se leen de un vistazo", () => {
    for (const m of ["remontada", "punta", "parejos", "trampa", "adelantado", "nadieDispara", "todosCaen", "estrella", "remontada-tu", "punta-tu", "trampa-tu", "adelantado-tu", "estrella-tu"] as Momento[]) for (const x of FRASES[m]) expect(x.t.length, x.t).toBeLessThanOrEqual(56);
  });
  it("no repite hasta que salen todas, y al reiniciar no repite la última", () => {
    let u: Usadas = {}; const dichas: string[] = [], n = FRASES.gana.filter(x => !x.p && !x.n).length;
    for (let i = 0; i < n + 1; i++) { const r = sacarFrase("gana", "familiar", { nombre: "Ana" }, u)!; dichas.push(r.texto); u = r.usadas; }
    expect(new Set(dichas.slice(0, n)).size).toBe(n);
    expect(dichas[n]).not.toBe(dichas[n - 1]);
  });
  it("el tono familiar nunca saca una pícara; el pícaro saca de las dos", () => {
    const picaras = new Set(FRASES.empate.filter(x => x.p).map(x => x.t));
    const salen = (tono: "familiar" | "picaro") => { let u: Usadas = {}; return Array.from({ length: FRASES.empate.length }, () => { const r = sacarFrase("empate", tono, {}, u)!; u = r.usadas; return r.texto; }); };
    expect(salen("familiar").some(t => picaras.has(t))).toBe(false);
    expect(salen("picaro").filter(t => picaras.has(t)).length).toBe(picaras.size);
  });
  it("pone los nombres tal cual, y sin nombre no dice frases con hueco", () => {
    expect(sacarFrase("ultimo", "familiar", { nombre: "$& {otro}" }, {}, () => 0)!.texto).toContain("$& {otro}");
    expect(sacarFrase("ultimo", "familiar", {}, {})).toBeNull();
  });
  it("de tú: no llevan nombre y solo existen donde se habla de alguien", () => {
    for (const m of momentos.filter(x => x.endsWith("-tu"))) for (const x of FRASES[m]) expect(x.t).not.toContain("{");
    expect(deTu("gana")).toBe("gana-tu");
    expect(deTu("empate")).toBe("empate");
  });
  it("las navideñas solo salen en temporada", () => {
    const n = FRASES.gana.find(x => x.n)!.t, dice = (navidad: boolean) => { let u: Usadas = {}; return Array.from({ length: 40 }, () => { const r = sacarFrase("gana", "familiar", { nombre: "{nombre}" }, u, Math.random, navidad)!; u = r.usadas; return r.texto; }); };
    expect(dice(false)).not.toContain(n);
    expect(dice(true)).toContain(n);
  });
  it("voz: México y hombre primero; sin español, ninguna", () => {
    const v = (name: string, lang: string) => ({ name, lang });
    expect(elegirVoz([v("Microsoft Pablo", "es-ES"), v("Dalia Online (Natural)", "es-MX"), v("Jorge Online (Natural)", "es-MX"), v("Zira", "en-US")])?.name).toContain("Jorge");
    expect(elegirVoz([v("Helena", "es-ES"), v("Google español de Estados Unidos", "es_US")])?.name).toContain("Google");
    expect(elegirVoz([v("Zira", "en-US")])).toBeNull();
    expect(duraVoz("hola")).toBeLessThan(duraVoz("hola a todos"));
  });
  it("lo guardado se limpia", () => {
    expect(leerUsadas('{"gana":[1,"x",-2,3],"otra":[1]}')).toEqual({ gana: [1, 3] });
    expect(leerUsadas("no es json")).toEqual({});
  });
});
describe("qué cuenta", () => {
  const m = (...l: [string, number][]) => l.map(([id, puntos]) => ({ id, puntos }));
  it("entre rondas: remontada, punta, parejos o nada", () => {
    expect(momentoDeRonda(m(["a", 9], ["b", 5], ["c", 2]), m(["c", 12], ["a", 10], ["b", 6]))).toEqual({ momento: "remontada", id: "c", otro: "a" });
    expect(momentoDeRonda(m(["a", 9], ["b", 5]), m(["a", 12], ["b", 6]))).toEqual({ momento: "punta", id: "a" });
    expect(momentoDeRonda([], m(["a", 3], ["b", 0]))).toEqual({ momento: "punta", id: "a" });
    expect(momentoDeRonda([], m(["a", 3], ["b", 3]))).toEqual({ momento: "parejos" });
    expect(momentoDeRonda([], m(["a", 0], ["b", 0]))).toBeNull();
    expect(momentoDeRonda([], m(["a", 4]))).toBeNull();
    // Iban empatados arriba: pasar al frente no es remontada.
    expect(momentoDeRonda(m(["a", 5], ["b", 5]), m(["b", 9], ["a", 5]))).toEqual({ momento: "punta", id: "b" });
  });
  it("al final: gana o empate, y quién quedó hasta atrás solo si fue uno", () => {
    const r = (...l: [string, number][]) => l.map(([id, lugar]) => ({ id, lugar }));
    expect(momentosDelFin(r(["a", 1], ["b", 2], ["c", 3]))).toEqual([{ momento: "gana", id: "a" }, { momento: "ultimo", id: "c" }]);
    expect(momentosDelFin(r(["a", 1], ["b", 2]))).toEqual([{ momento: "gana", id: "a" }]);
    expect(momentosDelFin(r(["a", 1], ["b", 1], ["c", 1]))).toEqual([{ momento: "empate" }]);
    expect(momentosDelFin(r(["a", 1], ["b", 2], ["c", 2]))).toEqual([{ momento: "gana", id: "a" }]);
    expect(momentosDelFin([])).toEqual([]);
  });
});
