import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { andar, CAJAS, crearArena, cuerpoEn, ESCALERAS, ESCONDIDO, LUGARES, MEDIO, PASO, pasoArena, QUIETO, RADIO, SALIDAS } from "./arena";
import { elegirMapa, ESCONDITES, escondido, LUGARES_COFRE, MAPA } from "./arena-mapa";
import { distVia, PISO, TRAMOS, VIA } from "./arena-mapa-valle";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: "c" + i, nombre: "C" + i, personaje: "iron-man", cpu: true }));

describe("arena: el valle", () => {
  beforeAll(() => elegirMapa("valle")); afterAll(() => elegirMapa("puerto"));
  const dentro = (x: number, y: number, z: number, r: number) => CAJAS.filter(b => y + 1.6 > b.y && y + 0.1 < b.y + b.h && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);
  it("cada mapa trae su tamaño", () => { expect([MAPA, MEDIO]).toEqual(["valle", 350]); elegirMapa("mexico"); expect(MEDIO).toBe(200); elegirMapa("puerto"); expect(MEDIO).toBe(200); elegirMapa("valle"); });
  it("70 cofres o más, todos apoyados, libres y dentro", () => {
    expect(LUGARES_COFRE.length).toBeGreaterThanOrEqual(70);
    const mal: string[] = []; for (const [x, z, y] of LUGARES_COFRE) { if (dentro(x, y, z, 0.3).length) mal.push("tapado " + [x, z, y]); if (Math.max(Math.abs(x), Math.abs(z)) >= MEDIO - 2) mal.push("orilla " + [x, z]); if (y && !CAJAS.some(b => Math.abs(b.y + b.h - y) < 0.01 && Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4)) mal.push("en el aire " + [x, z, y]); } expect(mal).toEqual([]);
  });
  it("cada lugar tiene cofres cerca y nada se sale del mapa", () => {
    for (const b of CAJAS) expect(Math.max(Math.abs(b.x) + b.w / 2, Math.abs(b.z) + b.d / 2), JSON.stringify(b)).toBeLessThanOrEqual(MEDIO);
    for (const l of LUGARES) expect(LUGARES_COFRE.filter(([x, z]) => Math.hypot(x - l.x, z - l.z) < 45).length, l.n).toBeGreaterThanOrEqual(1);
  });
  it("la carretera da la vuelta completa y despejada", () => {
    const mal = CAJAS.filter(b => { if (b.y + b.h <= 0.55 || (b.tipo === "bloque" && Math.abs(b.d - 0.4) < 0.01)) return false; /* tablero y barandal de puente */ for (let x = b.x - b.w / 2; x <= b.x + b.w / 2 + 0.01; x += Math.max(0.1, b.w / Math.ceil(b.w))) for (let z = b.z - b.d / 2; z <= b.z + b.d / 2 + 0.01; z += Math.max(0.1, b.d / Math.ceil(b.d))) if (distVia(x, z) < VIA.ancho / 2) return true; return false; }); expect(mal.map(b => `${b.tipo} ${b.x},${b.z}`)).toEqual([]);
  });
  it("autos, árboles y cajas no se enciman con lo demás", () => {
    const suelto = (b: (typeof CAJAS)[number]) => ["arbol", "caja", "roca"].includes(b.tipo) || (b.tipo === "oculta" && b.h < 2), mal: string[] = [];
    CAJAS.forEach((a, i) => CAJAS.forEach((b, k) => { if (k <= i || !(suelto(a) || suelto(b)) || a.tipo === "loma" || b.tipo === "loma" /* se plantan en las lomas */ || (a.tipo === "roca" && b.tipo === "roca")) return; if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.05 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.05 && a.y < b.y + b.h - 0.05 && b.y < a.y + a.h - 0.05) mal.push(`${a.tipo} ${a.x},${a.z} con ${b.tipo} ${b.x},${b.z}`); })); expect(mal).toEqual([]);
  });
  it("14 salidas o más y nadie sale dentro de una caja", () => { expect(SALIDAS.length).toBeGreaterThanOrEqual(14); for (const [x, z] of SALIDAS) expect(dentro(x, 0, z, RADIO), `${x},${z}`).toEqual([]); });
  const camina = (x: number, z: number, y: number, yaw: number, s: number) => { const c = cuerpoEn(x, z); c.y = y; let p = QUIETO, top = y; const n = { ...QUIETO, mz: 1, yaw }; for (let i = 0; i < s / PASO; i++) { andar(c, n, p, false, PASO); p = n; top = Math.max(top, c.y); } return top; };
  it("torres y pagoda: cada piso se sube caminando hasta la azotea", () => {
    expect(TRAMOS.length).toBe(10 + 8 + 7 + 4 + 4 + 3 + 2);
    const mal = TRAMOS.filter(t => camina(t.x, t.z + 4.6, t.y, Math.PI, 2.2) < t.y + PISO - 0.01).map(t => `${t.x},${t.z} piso ${t.y / PISO}`); expect(mal).toEqual([]);
  });
  it("todas las escaleras de mano llegan arriba", () => {
    const mal: string[] = []; for (const s of ESCALERAS) { const top = camina(s.x + s.nx, s.z + s.nz, 0, Math.atan2(-s.nx, -s.nz), s.h / 3.4 + 4); if (top < s.h - 0.05) mal.push(`${s.x},${s.z} llega a ${top.toFixed(1)} de ${s.h}`); } expect(mal).toEqual([]);
  });
  it("se sube a pie a las lomas", () => { expect(camina(94, -58, 0, Math.PI, 11)).toBeGreaterThanOrEqual(4); expect(camina(0, -146, 0, Math.PI, 8)).toBeGreaterThanOrEqual(4); });
  it("escondido y agachado, el CPU no lo ve de lejos; si tira, sí", () => {
    const s = ESCONDITES.find(x => x.que === "trigo")!; expect(escondido({ x: s.x, y: 0, z: s.z })).toBe(true); expect(escondido({ x: s.x, y: 8, z: s.z })).toBe(false);
    const e = crearArena(gente(2), 3, 1, false, true), [a, b] = e.jugadores as [typeof e.jugadores[number], typeof e.jugadores[number]];
    const lo = (tira: boolean) => { Object.assign(e, { fase: "juego", t: 60000, desde: 0 }); Object.assign(a!, { x: s.x + 20, z: s.z, mente: null }); a!.e.yaw = -Math.PI / 2; Object.assign(b!, { cpu: false, x: s.x, z: s.z, alto: 1.9, vx: 0, vz: 0 }); b!.e = { ...QUIETO, postura: 1, tira }; b!.asoma = tira ? 0.5 : 0; b!.delatado = 0; for (let i = 0; i < 4; i++) { if (a!.mente) a!.mente.decide = 0; a!.e.yaw = -Math.PI / 2; pasoArena(e); } return a!.mente!.blanco; };
    expect(ESCONDIDO.ve).toBe(8); expect(lo(false)).toBeNull(); expect(lo(true)).toBe("c1");
  });
  it("una partida del CPU termina y nadie se sale", () => {
    const e = crearArena(gente(14), 11, 0.4); for (let i = 0; i < 720 / PASO && e.fase !== "fin"; i++) pasoArena(e);
    expect(e.fase).toBe("fin"); for (const j of e.jugadores) expect(Math.max(Math.abs(j.x), Math.abs(j.z))).toBeLessThanOrEqual(MEDIO); expect(e.jugadores.filter(j => j.bajas > 0).length).toBeGreaterThan(2);
  }, 240000);
});
