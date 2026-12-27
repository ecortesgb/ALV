import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { leer, LUGARES, resolver } from "./ambiente";

const AZAR = leer(null);
describe("lugar, hora y clima de fondo", () => {
  it("cada lugar tiene su foto en los dos tamaños", () => {
    for (const l of LUGARES) for (const w of [1100, 1920]) expect(existsSync(`public/arte/fondos/${l.id}-${w}.webp`), `${l.id}-${w}`).toBe(true);
  });
  it("lo guardado que no se conoce vuelve al azar", () => {
    expect(leer("{mal")).toEqual(AZAR);
    expect(leer('{"lugar":"luna","hora":"noche"}')).toEqual({ lugar: "azar", hora: "noche", clima: "azar" });
    expect(leer("null")).toEqual(AZAR);
  });
  it("al azar salen todos los lugares y bajo techo no llueve", () => {
    const vistos = new Set<string>();
    for (let n = 0; n < 5000; n++) { const r = resolver(AZAR, n * 7919 % 1e6, "duelo")!; vistos.add(r.lugar); if (LUGARES.find(l => l.id === r.lugar)!.techo) expect(r.clima).toBeUndefined(); else expect(r.clima).toBeTruthy(); }
    expect(vistos.size).toBe(LUGARES.length);
  });
  it("respeta los mundos propios, el lugar del configurador y lo que se fije", () => {
    for (const s of ["navidad", "noche", "dia", "podio"] as const) expect(resolver(AZAR, 5, s)).toBeNull();
    expect(resolver(AZAR, 5, "agua")!.lugar).toBe("alberca");
    expect([0, 1].map(n => !!resolver(AZAR, n, "nave"))).toEqual([false, true]);
    expect(resolver({ ...AZAR, lugar: "barco", clima: "lluvia" }, 0, "nave")).toMatchObject({ lugar: "barco", clima: "lluvia" });
  });
});
