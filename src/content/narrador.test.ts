import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { MINIJUEGOS } from "./party";
import { JUEGOS } from "./catalogo";
import { RETOS_FIESTA } from "./fiestaVivo";
import { rutaVoz } from "../app/vozNarrador";
import { JUEGOS_NAVIDAD } from "./configurar";
import { explicaTexto, EXPLICACIONES, EXPLICACIONES_POR_GRABAR, GRABADAS } from "./narradorVoz";
import { deTu, FRASES, hechoMesa, puntosNuevos, rellenoMesa, type PulsoMesa, hechoNavidad, rellenoNavidad, type PulsoNavidad, leerUsadas, momentoDeRonda, momentosDelFin, momentoVivo, sacarFrase, type Momento, type Usadas } from "./narrador";

const momentos = Object.keys(FRASES) as Momento[];
describe("frases de Don ALVur", () => {
  it("todas caben en el globo, sin repetidas y sin huecos raros", () => {
    const todas = momentos.flatMap(m => FRASES[m].map(x => x.t));
    expect(new Set(todas).size).toBe(todas.length);
    for (const t of todas) { expect(t.length, t).toBeLessThanOrEqual(100); expect(t.replace(/\{(nombre|otro)\}/g, "")).not.toMatch(/[{}]/); }
  });
  it("no habla de tomar ni del cuerpo", () => {
    for (const m of momentos) for (const x of FRASES[m]) expect(x.t).not.toMatch(/\b(tom(a|en|ar)|trago|chupa|shot|cerveza|tequila|borrach|gord|flac|nalga|panza)/i);
  });
  it("las de entre rondas se leen de un vistazo", () => {
    for (const m of ["remontada", "punta", "parejos", "trampa", "adelantado", "nadieDispara", "todosCaen", "estrella", "remontada-tu", "punta-tu", "trampa-tu", "adelantado-tu", "estrella-tu"] as Momento[]) for (const x of FRASES[m]) expect(x.t.length, x.t).toBeLessThanOrEqual(x.v ? 76 : 56);
  });
  it("no repite hasta que salen todas, y al reiniciar no repite la última", () => {
    let u: Usadas = {}; const dichas: string[] = [], n = FRASES.gana.filter(x => !x.p && !x.n).length;
    for (let i = 0; i < n + 1; i++) { const r = sacarFrase("gana", "familiar", { nombre: "Ana" }, u)!; dichas.push(r.texto); u = r.usadas; }
    expect(new Set(dichas.slice(0, n)).size).toBe(n);
    expect(dichas[n]).not.toBe(dichas[n - 1]);
  });
  it("el tono familiar nunca saca una pícara; el pícaro saca de las dos", () => {
    const picaras = new Set(FRASES.empate.filter(x => x.p).map(x => x.t));
    const salen = (tono: "familiar" | "picaro") => { let u: Usadas = {}; return Array.from({ length: FRASES.empate.filter(x => !x.n).length }, () => { const r = sacarFrase("empate", tono, {}, u)!; u = r.usadas; return r.texto; }); };
    expect(salen("familiar").some(t => picaras.has(t))).toBe(false);
    expect(salen("picaro").filter(t => picaras.has(t)).length).toBe(picaras.size);
  });
  it("pone los nombres tal cual, y sin nombre no dice frases con hueco", () => {
    expect(sacarFrase("ultimo", "familiar", { nombre: "$& {otro}" }, {}, () => 0)!.texto).toContain("$& {otro}");
    for (let i = 0; i < 20; i++) expect(sacarFrase("ultimo", "picaro", {}, {}, () => i / 20)!.texto).not.toMatch(/[{}]/);
    expect(sacarFrase("remontada", "familiar", { nombre: "Ana" }, {}, () => 0.1)!.texto).not.toContain("{otro}");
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
  it("grabadas: cada una tiene su audio, y no sobra ninguno", () => {
    // Se conservan las grabaciones anteriores de regalos y de Alto total (hoy Centinelas), retiradas porque describen otras reglas.
    const hay = readdirSync(new URL("../../public/audio/don-alvur/", import.meta.url)).filter(x => x !== "explica-regalos.mp3" && x !== "explica-alto.mp3").sort();
    expect([...GRABADAS.map(x => `${x.v}.mp3`), ...Object.keys(EXPLICACIONES).map(k => `explica-${k}.mp3`)].sort()).toEqual(hay);
    for (const x of GRABADAS) { expect(momentos).toContain(x.m); expect(x.t).not.toMatch(/[{}]/); expect(x.d).toBeLessThan(8); }
  });
  it("con voz saca grabadas que quepan, y pone el nombre aparte", () => {
    for (let i = 0; i < 20; i++) {
      const r = sacarFrase("punta", "picaro", { nombre: "Ana" }, {}, () => i / 20, true, 3400)!, g = GRABADAS.find(x => x.v === r.v)!;
      expect(g.d).toBeLessThanOrEqual(3.4); expect(r.texto).toBe(`Ana: ${g.t}`);
    }
    // Si ninguna cabe, queda el texto sin voz.
    expect(sacarFrase("punta", "familiar", { nombre: "Ana" }, {}, () => 0, false, 1000)!.v).toBeUndefined();
    // De tú no hay grabadas: usa las del momento base. Sin voz, sigue la de tú.
    expect(sacarFrase("gana-tu", "familiar", {}, {}, () => 0, false, 9000)!.v).toMatch(/^gana-/);
    expect(sacarFrase("gana-tu", "familiar", {}, {}, () => 0)!.v).toBeUndefined();
  });
  it("todo lo que dice en familiar tiene al menos dos grabadas para no aburrir", () => {
    for (const m of momentos.filter(x => !x.endsWith("-tu") && x !== "saludo" && !x.startsWith("nav-") && !x.startsWith("mesa-"))) expect(GRABADAS.filter(x => x.m === m && !x.p && !x.n).length, m).toBeGreaterThanOrEqual(2);
  });
  it("hay explicación de cada juego y de la Copa", () => {
    expect(Object.keys(EXPLICACIONES).sort()).toEqual([...MINIJUEGOS.map(m => (m.id === "plataforma" ? "cuarto" : m.id)).filter(id => !(id in EXPLICACIONES_POR_GRABAR)), "copa", ...JUEGOS_NAVIDAD.filter(id => !(id in EXPLICACIONES_POR_GRABAR))].sort());
    for (const e of Object.values(EXPLICACIONES)) expect(e.d).toBeLessThan(18);
  });
  it("explica cada juego, minijuego y reto; lo pendiente tiene 15 a 30 palabras", () => {
    for (const id of [...JUEGOS.map(j => j.id), ...MINIJUEGOS.map(m => m.id), ...RETOS_FIESTA.map(r => r.id)]) {
      expect(explicaTexto(id), id).not.toBeNull();
    }
    for (const [id, texto] of Object.entries(EXPLICACIONES_POR_GRABAR)) {
      const palabras = texto.trim().split(/\s+/).length;
      expect(palabras, id).toBeGreaterThanOrEqual(15);
      expect(palabras, id).toBeLessThanOrEqual(30);
    }
    expect(explicaTexto("plataforma")).toBe(EXPLICACIONES.cuarto.t);
    expect(explicaTexto("cuarto")).toBe(EXPLICACIONES.cuarto.t);
    expect(explicaTexto("no-existe")).toBeNull();
  });
  it("la ruta del audio sirve en la app y en las páginas de los minijuegos", () => {
    expect(rutaVoz("gana-1", "/ALV/", "./")).toBe("./audio/don-alvur/gana-1.mp3");
    expect(rutaVoz("gana-1", "/ALV/tools/personajes/minijuegos/tv-bala.html", "./")).toBe("/ALV/audio/don-alvur/gana-1.mp3");
  });
  it("lo guardado se limpia", () => {
    expect(leerUsadas('{"gana":[1,"x",-2,3],"otra":[1]}')).toEqual({ gana: [1, 3] });
    expect(leerUsadas("no es json")).toEqual({});
  });
});
describe("durante la partida", () => {
  it("juegos navideños: comenta cada hecho una vez", () => {
    const p = (x: Partial<PulsoNavidad>): PulsoNavidad => ({ ronda: 1, crono: 1, queda: null, puntos: "a", ...x });
    expect(hechoNavidad(p({}), p({ queda: 60 }))).toBe("nav-arranca");
    expect(hechoNavidad(p({ queda: 30 }), p({ queda: 29 }))).toBeNull();
    expect(hechoNavidad(p({ queda: 11 }), p({ queda: 10 }))).toBe("nav-ultimos");
    expect(hechoNavidad(p({ queda: 10 }), p({ queda: 9 }))).toBeNull();
    expect(hechoNavidad(p({ queda: 1 }), p({ queda: 0 }))).toBe("nav-tiempo");
    expect(hechoNavidad(p({ queda: 0 }), p({ queda: 0 }))).toBeNull();
    expect(hechoNavidad(p({ queda: 0 }), p({ queda: 60, crono: 2 }))).toBe("nav-arranca");
    expect(hechoNavidad(p({}), p({ puntos: "b" }))).toBe("nav-punto");
    expect(hechoNavidad(p({}), p({ ronda: 2 }))).toBe("nav-ronda");
  });
  it("juegos navideños: con el reloj corriendo sigue hablando, con frases del juego", () => {
    expect(rellenoNavidad("tararea", false, 9000, () => 0)).toBeNull();
    expect(rellenoNavidad("tararea", true, 9000, () => 0)).toBe("nav-tararea");
    expect(rellenoNavidad("jeopardy", true, 9000, () => 0)).toBe("vivo-dato");
    for (const id of JUEGOS_NAVIDAD.filter(x => x !== "jeopardy")) expect(FRASES[`nav-${id}` as Momento].length).toBeGreaterThanOrEqual(4);
  });
  it("descansa entre frases, comenta golpes y caídas a veces, y rellena si nadie se pega", () => {
    expect(momentoVivo("cae", 3000, () => 0)).toBeNull();
    expect(momentoVivo("cae", 8000, () => 0.5)).toBe("vivo-cae");
    expect(momentoVivo("golpe", 8000, () => 0.5)).toBeNull();
    expect(momentoVivo("golpe", 8000, () => 0.1)).toBe("vivo-golpe");
    expect(momentoVivo(null, 8000, () => 0)).toBeNull();
    expect([0.1, 0.5, 0.9].map(r => momentoVivo(null, 14000, () => r))).toEqual(["vivo-dato", "vivo-canto", "vivo-charla"]);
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

describe("Don ALVur en los demás juegos", () => {
  const p = (x: Partial<PulsoMesa> = {}): PulsoMesa => ({ ronda: 1, crono: 0, queda: null, puntos: "{}", revelada: false, faltan: 3, esperados: 3, ...x });
  it("comenta ronda, respuestas completas, revelación y reloj", () => {
    expect(hechoMesa(p(), p())).toBeNull();
    expect(hechoMesa(p(), p({ ronda: 2 }))).toBe("mesa-ronda");
    expect(hechoMesa(p({ faltan: 1 }), p({ faltan: 0 }))).toBe("mesa-todos");
    expect(hechoMesa(p(), p({ revelada: true }))).toBe("mesa-revela");
    expect(hechoMesa(p({ queda: 11 }), p({ queda: 10 }))).toBe("mesa-ultimos");
  });
  it("da los puntos con nombre y cantidad; las restas no se cantan", () => {
    expect(puntosNuevos({ a: 1 }, { a: 2, b: 0 })).toEqual({ momento: "mesa-punto", id: "a", cuantos: 1 });
    expect(puntosNuevos({}, { a: 3 })).toEqual({ momento: "mesa-puntos", id: "a", cuantos: 3 });
    expect(puntosNuevos({}, { a: 1, b: 1 })).toEqual({ momento: "mesa-varios" });
    expect(puntosNuevos({ a: 3 }, { a: 1 })).toBeNull();
    expect(sacarFrase("mesa-puntos", "familiar", { nombre: "Ana", otro: "3" }, {}, () => 0)!.texto).toMatch(/3.*Ana/);
  });
  it("de relleno usa lo propio de la mecánica y no interrumpe seguido", () => {
    expect(rellenoMesa("trivia", false, 5000)).toBeNull();
    expect(rellenoMesa("trivia", false, 30000, () => 0)).toBe("mesa-trivia");
    expect(rellenoMesa("otro", false, 30000, () => 0)).toBe("mesa-relleno");
  });
});
