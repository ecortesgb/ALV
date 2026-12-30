import { afterAll, describe, expect, it } from "vitest";
import { acomodaNombres, enRadar, haciaDonde, leeMarcas, oyePaso, pideMarca, sinMarcas, type Visto } from "./arena-radar";
import { elegirMapa, ESCONDITES, LUGARES } from "./arena-mapa";

const yo = { x: 0, y: 0, z: 0 };
const rival = (d: Partial<Visto> = {}): Visto => ({ x: 10, y: 0, z: 0, vx: 4, vz: 0, al: 2.6, ta: 1, ca: 0, vivo: true, piso: true, invisible: false, ...d });
afterAll(() => elegirMapa("puerto"));

describe("quién sale en el mapa", () => {
  it("cerca y andando de pie", () => {
    expect(enRadar(yo, rival(), undefined, 0)).toMatchObject({ x: 10, fuerza: 1 });
    expect(enRadar(yo, rival({ x: 26 }), undefined, 0)).toBeNull();
    expect(enRadar(yo, rival({ vx: 0 }), undefined, 0)).toBeNull();
    expect(enRadar(yo, rival({ al: 1.6 }), undefined, 0)).toBeNull(); // agachado
  });
  it("si dispara, donde disparó, hasta 60 y por 2 segundos", () => {
    const tiro = { x: 50, z: 0, t: 1000 };
    expect(enRadar(yo, rival({ x: 52, vx: 0 }), tiro, 2000)).toMatchObject({ x: 50, fuerza: 0.5 });
    expect(enRadar(yo, rival({ x: 52 }), tiro, 3100)).toBeNull();
    expect(enRadar(yo, rival({ x: 61 }), { x: 61, z: 0, t: 1000 }, 1000)).toBeNull();
  });
  it("invisible o fuera de la pelea, nunca", () => {
    const tiro = { x: 10, z: 0, t: 0 };
    for (const d of [{ invisible: true }, { ca: 1 }, { vivo: false }]) expect(enRadar(yo, rival(d), tiro, 0)).toBeNull();
  });
  it("agachado en un escondite, ni disparando", () => {
    elegirMapa("valle");
    const s = ESCONDITES[0]!, j = rival({ x: s.x, z: s.z, al: 1.6 }), aqui = { x: s.x + 3, z: s.z };
    expect(enRadar(aqui, j, { x: s.x, z: s.z, t: 0 }, 0)).toBeNull();
    expect(enRadar(aqui, { ...j, al: 2.6 }, undefined, 0)).not.toBeNull(); // de pie se le ve
    elegirMapa("puerto");
  });
});

describe("pasos", () => {
  it("se oyen a menos de 18, agachado a menos de 6", () => {
    expect(oyePaso(yo, rival({ x: 9 }))).toBeCloseTo(0.5);
    expect(oyePaso(yo, rival({ x: 19 }))).toBe(0);
    expect(oyePaso(yo, rival({ x: 7, al: 1.6 }))).toBe(0);
    expect(oyePaso(yo, rival({ x: 3, al: 1.6 }))).toBeCloseTo(0.5);
    expect(oyePaso(yo, rival({ vx: 0 }))).toBe(0);
    expect(oyePaso(yo, rival({ piso: false }))).toBe(0);
    expect(oyePaso(yo, rival({ vo: 1 }))).toBe(0);
  });
  it("la huella apunta hacia donde suenan", () => {
    expect(haciaDonde(yo, 0, { x: 0, z: 5 })).toBeCloseTo(0);
    expect(haciaDonde(yo, 0, { x: -5, z: 0 })).toBeCloseTo(Math.PI / 2); // la derecha es -x
    expect(Math.abs(haciaDonde(yo, 0, { x: 0, z: -5 }))).toBeCloseTo(Math.PI);
  });
});

describe("marcas del equipo", () => {
  it("hasta tres, un punto de reunión, borrar y limpiar", () => {
    let m = sinMarcas();
    for (let i = 0; i < 4; i++) m = pideMarca(m, { op: "marca", x: i * 10, z: 0 }, 100);
    expect(m.m.map(p => p[0])).toEqual([10, 20, 30]);
    m = pideMarca(m, { op: "reunion", x: 5, z: 5 }, 100);
    m = pideMarca(m, { op: "borra", x: 21, z: 0, radio: 4 }, 100);
    expect(m).toEqual({ m: [[10, 0], [30, 0]], r: [5, 5] });
    expect(pideMarca(m, { op: "marca", x: 500, z: 0 }, 100)).toBe(m);
    expect(pideMarca(m, { op: "marca", x: NaN, z: 0 }, 100)).toBe(m);
    expect(pideMarca(m, { op: "limpia" }, 100)).toEqual(sinMarcas());
  });
  it("lo que llega se revisa", () => {
    expect(leeMarcas({ m: [[1, 2], "x", [999, 0]], r: [3, 4] }, 100)).toEqual({ m: [[1, 2]], r: [3, 4] });
    expect(leeMarcas({}, 100)).toEqual(sinMarcas());
  });
});

describe("nombres sin encimarse", () => {
  const choca = (l: { x: number; y: number; w: number; h: number }[]) => l.some((a, i) => l.slice(i + 1).some(b => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2));
  it("los lugares de cada mapa, a la escala del mapa entero", () => {
    for (const mapa of ["puerto", "mexico", "valle"] as const) {
      elegirMapa(mapa);
      const k = mapa === "valle" ? 520 / 400 : 520 / 200;
      const l = LUGARES.map(p => ({ x: -p.x * k, y: -p.z * k, w: p.n.length * 12, h: 30 }));
      expect(choca(acomodaNombres(l)), mapa).toBe(false);
    }
    elegirMapa("puerto");
  });
  it("evita lo que se le diga y no mueve lo que ya cabe", () => {
    const n = { x: 0, y: 0, w: 40, h: 10 };
    expect(acomodaNombres([n])[0]).toEqual(n);
    expect(acomodaNombres([n], [n])[0]!.y).not.toBe(0);
  });
});
