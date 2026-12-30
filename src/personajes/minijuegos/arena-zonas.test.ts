import { afterAll, describe, expect, it } from "vitest";
import { andar, CAJAS, cuerpoEn, ESCALERAS, LUGARES, MEDIO, PASO, QUIETO, RADIO, SALIDAS } from "./arena";
import { elegirMapa, LUGARES_COFRE } from "./arena-mapa";

describe("arena: zonas nuevas", () => {
  afterAll(() => elegirMapa("puerto"));
  const dentro = (x: number, y: number, z: number, r: number) => CAJAS.filter(b => y + 1.6 > b.y && y + 0.1 < b.y + b.h && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);
  for (const mapa of ["puerto", "mexico", "valle"]) {
    it(`${mapa}: cofres apoyados y libres, nada fuera y salidas despejadas`, () => {
      elegirMapa(mapa); const mal: string[] = [];
      for (const b of CAJAS) if (Math.max(Math.abs(b.x) + b.w / 2, Math.abs(b.z) + b.d / 2) > MEDIO) mal.push(`fuera ${b.x},${b.z}`);
      for (const [x, z, y] of LUGARES_COFRE) { if (dentro(x, y, z, 0.29).length) mal.push(`cofre tapado ${x},${z},${y}`); if (y && !CAJAS.some(b => Math.abs(b.y + b.h - y) < 0.01 && Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4)) mal.push(`cofre en el aire ${x},${z},${y}`); }
      for (const [x, z] of SALIDAS) if (dentro(x, 0, z, RADIO).length) mal.push(`salida tapada ${x},${z}`);
      for (const l of LUGARES) if (!LUGARES_COFRE.some(([x, z]) => Math.hypot(x - l.x, z - l.z) < 45)) mal.push(`sin cofres ${l.n}`);
      expect(mal).toEqual([]); expect(SALIDAS.length).toBeGreaterThanOrEqual(14);
    });
    it(`${mapa}: las escaleras de mano llegan arriba`, () => {
      elegirMapa(mapa); const mal: string[] = [];
      for (const s of ESCALERAS) { const c = cuerpoEn(s.x + s.nx, s.z + s.nz); c.y = 0; const n = { ...QUIETO, mz: 1, yaw: Math.atan2(-s.nx, -s.nz) }; let p = QUIETO, top = 0; for (let i = 0; i < (s.h / 3.4 + 4) / PASO; i++) { andar(c, n, p, false, PASO); p = n; top = Math.max(top, c.y); } if (top < s.h - 0.05) mal.push(`${s.x},${s.z} llega a ${top.toFixed(1)} de ${s.h}`); }
      expect(mal).toEqual([]);
    });
  }
});
