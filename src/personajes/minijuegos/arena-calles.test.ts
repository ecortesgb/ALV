import { afterAll, describe, expect, it } from "vitest";
import { CAJAS, calleCerca, CALLES, elegirMapa, MEDIO, sobreCalle } from "./arena-mapa";

describe("arena: calles", () => {
  afterAll(() => elegirMapa("puerto"));
  for (const mapa of ["puerto", "mexico", "valle"]) it(`${mapa}: continuas, de dos carriles, dentro del mapa y sin nada encima`, () => {
    elegirMapa(mapa);
    expect(CALLES.every(c => c.ancho >= 7 && c.pts.every(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < MEDIO - 5))).toBe(true);
    // Una sola red: desde la primera se llega a todas por sus cruces.
    const unidas = new Set([0]); for (let cambio = true; cambio;) { cambio = false; CALLES.forEach((c, i) => { if (unidas.has(i)) return; const toca = [...unidas].some(k => { const o = CALLES[k]!; return pasos(c).some(([x, z]) => pasos(o).some(([a, b]) => Math.hypot(x - a, z - b) < 1.5)); }); if (toca) { unidas.add(i); cambio = true; } }); }
    expect(unidas.size).toBe(CALLES.length);
    expect(CAJAS.filter(b => b.y < 2.5 && b.y + b.h > 0.55 && !(b.tipo === "bloque" && Math.abs(b.d - 0.4) < 0.01) /* barandal de puente */ && sobreCalle(CALLES, b)).map(b => `${b.tipo} ${b.x},${b.z} ${b.w}×${b.d}`)).toEqual([]);
  });
  it("calleCerca da el punto de la calle y hacia dónde corre", () => { elegirMapa("puerto"); const p = calleCerca(53, 100); expect([p.x, p.z, p.d, Math.abs(p.dz)]).toEqual([50, 100, 3, 1]); });
});
function pasos(c: { pts: readonly (readonly [number, number])[] }) { return c.pts.slice(1).flatMap(([bx, bz], i) => { const [ax, az] = c.pts[i]!, n = Math.ceil(Math.hypot(bx - ax, bz - az)); return Array.from({ length: n + 1 }, (_, k) => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n] as const); }); }
