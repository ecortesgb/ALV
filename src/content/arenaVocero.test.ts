import { describe, expect, it } from "vitest";
import { crearVocero, DURA_MS, ENTRE_MS, FRASES, ponNombres, textoVoz } from "./arenaVocero";

describe("nombres de Arena", () => {
  it("el CPU se llama como su personaje y no repite", () => {
    const g = [{ nombre: "Hulk", personaje: "thor" }, { nombre: "", personaje: "hulk" }, { nombre: "Jugador", personaje: "hulk" }, { nombre: "Ana", personaje: "hulk" }];
    ponNombres(g, id => (id === "hulk" ? "Hulk" : "Thor"));
    expect(g.map(x => x.nombre)).toEqual(["Hulk", "Hulk2", "Hulk3", "Ana"]);
    g[1]!.personaje = "thor"; ponNombres(g, id => (id === "hulk" ? "Hulk" : "Thor"));
    expect(g[1]!.nombre).toBe("Thor"); // el puesto solo se vuelve a calcular
  });
});

describe("Don ALVur en Arena", () => {
  const j = (id: string, vivo = true, equipo = +id) => ({ id, vivo, equipo, cae: 0 });
  const partida = () => ({ t: 0, fase: "juego", ganador: null as string | null, zona: { fase: -1, cierra: false, hasta: Infinity }, jugadores: ["1", "2", "3", "4", "5"].map(i => j(i)) });
  const nombre = (id: string) => "N" + id;

  it("habla de uno en uno, deja 6 s entre rellenos y pone nombres", () => {
    const paso = crearVocero(() => 0), e = partida();
    expect(paso(e, [], nombre)?.m).toBe("empieza");
    e.t = DURA_MS; // ya terminó, pero el relleno todavía no puede
    expect(paso(e, [{ k: "baja", j: "2", de: "1" }], nombre)).toBeNull();
    e.t = ENTRE_MS;
    const v = paso(e, [{ k: "baja", j: "2", de: "1" }], nombre)!;
    expect(textoVoz(v)).toBe("N1 desarmó a N2. Venían todas las piezas, se las juro.");
  });
  it("en Defensa presenta al gigante y al final habla de todos, no de uno", () => {
    for (const [ganador, m] of [["1", "salvados"], [null, "perdidos"]] as const) {
      const paso = crearVocero(() => 0), e = { ...partida(), amenazas: [{ vida: 100 }] };
      expect(paso(e, [], nombre)?.m).toBe("centinela");
      e.fase = "fin"; e.ganador = ganador; e.t = 10;
      expect(paso(e, [], nombre)?.m).toBe(m);
      e.t = 60000; expect(paso(e, [], nombre)).toBeNull();
    }
  });

  it("el ganador interrumpe y no repite las últimas", () => {
    const paso = crearVocero(() => 0), e = partida(), salidas: number[] = [];
    paso(e, [], nombre);
    e.fase = "fin"; e.ganador = "1"; e.t = 10;
    expect(paso(e, [], nombre)?.m).toBe("ganador");
    for (let k = 1; k <= 8; k++) { e.t = k * 20000; e.fase = "juego"; const v = paso(e, [{ k: "aviso", que: "suministros" }], nombre); if (v?.m === "suministros") salidas.push(v.i); }
    salidas.forEach((i, k) => expect(salidas.slice(Math.max(0, k - 3), k)).not.toContain(i));
  });
  it("trae al menos seis frases por momento y no truena con basura de la red", () => {
    for (const l of Object.values(FRASES)) expect(l.length).toBeGreaterThanOrEqual(6);
    expect(textoVoz({ m: "toString", i: 0 })).toBe("");
    expect(textoVoz({ m: "nave", i: 99 })).toBe("");
  });
});
