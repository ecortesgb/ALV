import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { andar, CAJAS, crearArena, cuerpoEn, ESCALERAS, LUGARES, MEDIO, PASO, pasoArena, QUIETO, RADIO, SALIDAS } from "./arena";
import { ADORNOS, elegirMapa, LUGARES_COFRE, MAPA, porRayo } from "./arena-mapa";

describe("arena: mapa de México", () => {
  beforeAll(() => elegirMapa("mexico")); afterAll(() => elegirMapa("puerto"));
  const dentro = (x: number, y: number, z: number, r: number) => CAJAS.filter(b => y + 1.6 > b.y && y + 0.1 < b.y + b.h && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);
  const camina = (x: number, z: number, yaw: number, s: number, y = 0) => { const c = cuerpoEn(x, z); c.y = y; let p = QUIETO; const n = { ...QUIETO, mz: 1, yaw }; for (let i = 0; i < s / PASO; i++) { andar(c, n, p, false, PASO); p = n; } return c; };
  it("un mapa desconocido regresa al puerto y México es otro", () => { const n = CAJAS.length; elegirMapa("luna"); expect(MAPA).toBe("puerto"); expect(CAJAS.length).not.toBe(n); elegirMapa("mexico"); expect(CAJAS.length).toBe(n); expect(ADORNOS.length).toBeGreaterThan(30); });
  it("cada cofre está apoyado en algo, libre y dentro del mapa", () => {
    const mal: string[] = []; for (const [x, z, y] of LUGARES_COFRE) { if (dentro(x, y, z, 0.3).length) mal.push("tapado " + [x, z, y]); if (Math.max(Math.abs(x), Math.abs(z)) >= MEDIO - 2) mal.push("orilla " + [x, z]); if (y && !CAJAS.some(b => Math.abs(b.y + b.h - y) < 0.01 && Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4)) mal.push("en el aire " + [x, z, y]); } expect(mal).toEqual([]);
  });
  it("ninguna pieza se sale, y cada ciudad tiene cofres", () => {
    for (const b of CAJAS) expect(Math.max(Math.abs(b.x) + b.w / 2, Math.abs(b.z) + b.d / 2), JSON.stringify(b)).toBeLessThanOrEqual(MEDIO);
    expect(LUGARES).toHaveLength(17); for (const l of LUGARES) expect(LUGARES_COFRE.filter(([x, z]) => Math.hypot(x - l.x, z - l.z) < 35).length, l.n).toBeGreaterThanOrEqual(5);
  });
  it("autos, árboles, cajas y puestos no se enciman con lo demás", () => {
    const suelto = (b: (typeof CAJAS)[number]) => ["arbol", "auto", "caja"].includes(b.tipo) || (b.tipo === "oculta" && b.y === 0 && b.h < 2), mal: string[] = [];
    CAJAS.forEach((a, i) => CAJAS.forEach((b, k) => { if (k <= i || !(suelto(a) || suelto(b)) || (a.tipo === "auto" && b.tipo === "auto" && a.x === b.x)) return; if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.05 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.05 && a.y < b.y + b.h - 0.05 && b.y < a.y + a.h - 0.05) mal.push(`${a.tipo} ${a.x},${a.z} con ${b.tipo} ${b.x},${b.z}`); })); expect(mal).toEqual([]);
  });
  it("nadie sale dentro de una caja", () => { for (const [x, z] of SALIDAS) expect(dentro(x, 0, z, RADIO), `${x},${z}`).toEqual([]); });
  it("la pirámide se sube caminando por sus cuatro lados", () => { for (const [x, z, yaw] of [[0, 18, Math.PI], [0, -18, 0], [18, 0, -Math.PI / 2], [-18, 0, Math.PI / 2]] as const) { let y = 0; for (let t = 2; t < 5; t += 0.25) y = Math.max(y, camina(-78 + x, -78 + z, yaw, t).y); expect(y, `${x},${z}`).toBe(9); }; });
  it("se sube a pie al Pípila y a la iglesia de Cholula", () => { let a = 0, b = 0; for (let t = 1.5; t < 6; t += 0.25) { a = Math.max(a, camina(66.2, 80, Math.PI / 2, t).y); b = Math.max(b, camina(0, -58, Math.PI, t).y); } expect(a).toBe(4); expect(b).toBeCloseTo(4.5); });
  it("se entra a las tiendas, a Bellas Artes y a la Catedral", () => { expect(camina(24 - 8, 20, Math.PI / 2, 1.4).x).toBeGreaterThan(20.5); expect(camina(-20, 0, -Math.PI / 2, 1.6).x).toBeLessThan(-24); expect(camina(66, 0, Math.PI / 2, 2.8).x).toBeGreaterThan(74); });
  it("todas las escaleras de mano llegan arriba", () => {
    const mal: string[] = []; for (const s of ESCALERAS) { const c = cuerpoEn(s.x + s.nx, s.z + s.nz); c.y = 0; const yaw = Math.atan2(-s.nx, -s.nz); let p = QUIETO; const n = { ...QUIETO, mz: 1, yaw }; let top = 0; for (let i = 0; i < 12 / PASO; i++) { andar(c, n, p, false, PASO); p = n; top = Math.max(top, c.y); } if (top < s.h - 0.05) mal.push(`${s.x},${s.z} llega a ${top.toFixed(1)} de ${s.h}`); } expect(mal).toEqual([]);
  });
  it("una partida del CPU termina y nadie se sale", () => {
    const e = crearArena(Array.from({ length: 14 }, (_, i) => ({ id: "c" + i, nombre: "C" + i, personaje: "iron-man", cpu: true })), 11, 0.4); for (let i = 0; i < 480 / PASO && e.fase !== "fin"; i++) pasoArena(e);
    expect(e.fase).toBe("fin"); for (const j of e.jugadores) expect(Math.max(Math.abs(j.x), Math.abs(j.z))).toBeLessThanOrEqual(MEDIO); expect(e.jugadores.filter(j => j.bajas > 0).length).toBeGreaterThan(2);
  }, 60000);
  it("el rayo recorre las piezas del mapa elegido", () => { let n = 0; porRayo(-14, 0, 1, 0, 30, (l, t) => { n += l.length; return t; }); expect(n).toBeGreaterThan(0); });
});
