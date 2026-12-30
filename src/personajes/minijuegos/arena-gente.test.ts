import { describe, expect, it } from "vitest";
import { CUANTOS, dondeAnda, libre, rutasDe } from "./arena-gente";
import { elegirMapa } from "./arena-mapa";

describe("transeúntes", () => {
  it("en los tres mapas hay rutas despejadas, iguales para todos, y nadie brinca", () => {
    for (const m of ["puerto", "mexico", "valle"]) {
      elegirMapa(m); const r = rutasDe(5); expect(r.length, m).toBe(CUANTOS); expect(rutasDe(5)).toEqual(r);
      for (let n = 0; n < CUANTOS; n++) for (let t = 0, a = dondeAnda(r, n, 0); t < 60; t += 0.5) {
        const b = dondeAnda(r, n, t); expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(1); if (n % 10 !== 1) expect(libre(b.x, b.z), `${m} ${n}`).toBe(true); a = b;
      }
    }
  });
});
