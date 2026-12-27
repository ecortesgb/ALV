import { describe, expect, it } from "vitest";
import { arrollar, colocar, crearCuarto, enFoso, entrar, mandar, pasoCuarto } from "./cuarto";
import { crearRival, pensarVacio } from "./rivales";
import { ESCENARIOS, hayPisoEn, lePegaElTren, losasDe, salidas, trenEn, VIAS, vientoEn } from "./escenarios";

describe("escenarios de ALVacio", () => {
  it("conserva el centro con piso al inicio y al final", () => {
    for (const escenario of ESCENARIOS) {
      if (escenario.id === "azotea") continue;
      const losas = losasDe(escenario.id);
      expect(hayPisoEn(losas, 0, 0, 0), escenario.id).toBe(true);
      expect(hayPisoEn(losas, 0, 0, 1), escenario.id).toBe(true);
    }
  });

  it("pone de 2 a 14 jugadores sobre piso al empezar", () => {
    for (const escenario of ESCENARIOS) {
      if (escenario.id === "azotea") continue;
      for (let n = 2; n <= 14; n++) {
        for (const salida of salidas(escenario.id, n)) expect(hayPisoEn(losasDe(escenario.id), salida.x, salida.z, 0), `${escenario.id}/${n}`).toBe(true);
      }
    }
  });

  it("barco y tren generan viento; los demas no agregan viento propio", () => {
    expect(Math.hypot(vientoEn("barco", 5).x, vientoEn("barco", 5).z)).toBeGreaterThan(0);
    expect(vientoEn("tren", 8).z).toBeLessThan(0); // jala hacia las vías solo mientras pasa el tren
    expect(vientoEn("tren", 2)).toEqual({ x: 0, z: 0, llega: false });
    expect(vientoEn("alberca", 5)).toEqual({ x: 0, z: 0, llega: false });
  });
});

describe("la estación", () => {
  const armar = () => {
    const e = crearCuarto({ forma: "plataforma", saltos: 2, agil: true, reaparecer: false, golpesKo: 99, hayPiso: (x, z) => hayPisoEn(losasDe("tren"), x, z, 0),
      foso: { borde: VIAS.borde, hondo: VIAS.hondo }, muros: { x: VIAS.lado, atras: VIAS.fondo, frente: VIAS.frente } });
    entrar(e, "a"); colocar(e, ["a"], 0); return { e, c: e.cuerpos.get("a")! };
  };
  const correr = (e: ReturnType<typeof crearCuarto>, ms: number, x: number, z: number) => { const ev = []; for (let t = 0; t < ms; t += 16) { mandar(e, "a", { x, z }); ev.push(...pasoCuarto(e, 16)); } return ev; };

  it("quien pasa el borde cae a las vías de pie y no pierde todavía", () => {
    const { e, c } = armar(), ev = correr(e, 1600, 0, -1);
    expect(ev.map(x => x.tipo)).toContain("foso"); expect(ev.map(x => x.tipo)).not.toContain("cae");
    expect(c.y).toBeCloseTo(-VIAS.hondo); expect(enFoso(e, c)).toBe(true);
  });
  it("caminando no sube; saltando sí", () => {
    const { e, c } = armar(); correr(e, 1600, 0, -1);
    correr(e, 1500, 0, 1); expect(c.y).toBeCloseTo(-VIAS.hondo); expect(c.z).toBeLessThan(VIAS.borde);
    mandar(e, "a", { x: 0, z: 1, saltar: true }); correr(e, 1200, 0, 1);
    expect(c.y).toBe(0); expect(c.z).toBeGreaterThan(VIAS.borde);
  });
  it("por los lados y el frente hay pared", () => {
    const { e, c } = armar(); correr(e, 4000, 1, 0); expect(c.x).toBeLessThanOrEqual(VIAS.lado); correr(e, 3000, 0, 1); expect(c.z).toBeLessThanOrEqual(VIAS.frente); expect(c.cayendo).toBe(false);
  });
  it("el tren avisa, pasa de lado a lado y se lleva a quien esté abajo", () => {
    expect(trenEn(1).fase).toBe("nada"); expect(trenEn(6).fase).toBe("avisa"); expect(trenEn(7.2).fase).toBe("pasa");
    const golpea = (s: number, z: number) => lePegaElTren(trenEn(s), 0, z, 0.6);
    expect(golpea(7.1, VIAS.eje)).toBe(false); expect(golpea(8, VIAS.eje)).toBe(true); expect(golpea(8, 0)).toBe(false);
    const { e, c } = armar(); expect(arrollar(e, "a")).toEqual([{ tipo: "cae", id: "a" }]); expect(c.cayendo).toBe(true); expect(arrollar(e, "a")).toEqual([]);
  });
  it("pasan cada vez más seguido", () => {
    const cuantos = (de: number, a: number) => trenEn(a).n - trenEn(de).n;
    expect(cuantos(50, 90)).toBeGreaterThan(cuantos(5, 45));
  });
  it("los rivales se tiran a las vías, algunos alcanzan a subir y la ronda termina sola", () => {
    let azar = 11; const rnd = () => ((azar = (azar * 16807) % 2147483647) / 2147483647);
    let cayeron = 0, subieron = 0; const duran: number[] = [];
    for (let k = 0; k < 8; k++) {
      const ids = ["a", "b", "c", "d"], e = crearCuarto({ forma: "plataforma", saltos: 2, agil: true, agarre: true, reaparecer: false, sinVuelo: true, golpesKo: 99, combate: true, empuje: 5.5, hayPiso: (x, z) => hayPisoEn(losasDe("tren"), x, z, -1),
        foso: { borde: VIAS.borde, hondo: VIAS.hondo }, muros: { x: VIAS.lado, atras: VIAS.fondo, frente: VIAS.frente } });
      const vivos = new Set(ids), riv = new Map(ids.map(i => [i, crearRival("normal", rnd)])), piensa: Record<string, number> = {}, abajo = new Set<string>();
      ids.forEach(i => entrar(e, i)); colocar(e, ids, 3); salidas("tren", 4).forEach((p, i) => Object.assign(e.cuerpos.get(ids[i]!)!, p));
      let t = 0;
      for (; t < 150000 && vivos.size > 1; t += 1000 / 60) {
        const tren = trenEn(t / 1000); e.cfg.viento = vientoEn("tren", t / 1000);
        for (const i of vivos) if (t >= (piensa[i] ?? 0)) { const d = pensarVacio(riv.get(i)!, i, e, vivos, () => false, rnd); mandar(e, i, d.mando); piensa[i] = t + d.esperaMs; }
        for (const v of pasoCuarto(e, 1000 / 60)) { if (v.tipo === "foso") { cayeron++; abajo.add(v.id); } expect(v.tipo).not.toBe("cae"); }
        for (const i of vivos) { const c = e.cuerpos.get(i)!; if (enFoso(e, c)) { if (lePegaElTren(tren, c.x, c.z, c.radio)) { arrollar(e, i); vivos.delete(i); } } else if (abajo.has(i) && c.enPiso) { abajo.delete(i); subieron++; } }
      }
      duran.push(t / 1000);
    }
    expect(cayeron).toBeGreaterThan(20); expect(subieron).toBeGreaterThan(3); expect(Math.max(...duran), duran.map(Math.round).join()).toBeLessThan(110);
  });
});
