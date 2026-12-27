import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LUGARES } from "../content/lugares";
import { leer, lugar3D, resolver, trajeDon } from "./ambiente";

const AZAR = leer(null);
describe("lugar, hora y clima de fondo", () => {
  it("cada lugar tiene su foto en los dos tamaños", () => {
    for (const l of LUGARES) for (const w of [1100, 1920]) expect(existsSync(`public/arte/fondos/${l.id}-${w}.webp`), `${l.id}-${w}`).toBe(true);
  });
  it("lo guardado que no se conoce vuelve al azar", () => {
    expect(leer("{mal")).toEqual(AZAR);
    expect(leer('{"lugar":"luna","hora":"noche"}')).toEqual({ lugar: "azar", hora: "noche", clima: "azar", camara: "auto" });
    expect(leer("null")).toEqual(AZAR);
  });
  it("al azar salen todos los lugares y bajo techo no llueve", () => {
    const vistos = new Set<string>();
    for (let n = 0; n < 5000; n++) { const r = resolver(AZAR, n * 7919 % 1e6, "duelo")!; vistos.add(r.lugar); if (LUGARES.find(l => l.id === r.lugar)!.techo) expect(r.clima).toBeUndefined(); else expect(r.clima).toBeTruthy(); }
    expect(vistos.size).toBe(LUGARES.length);
  });
  it("respeta los mundos propios, el lugar del configurador y lo que se fije", () => {
    for (const s of ["navidad", "noche", "dia", "podio"] as const) expect(resolver(AZAR, 5, s)).toBeNull();
    for (const s of ["navidad", "noche", "dia"] as const) expect(resolver({ ...AZAR, lugar: "playa" }, 5, s)!.lugar).toBe("playa");
    expect(resolver({ ...AZAR, lugar: "playa", hora: "amanecer" }, 5, "dia")!.hora).toBe("dia");
    expect(resolver(AZAR, 5, "agua")!.lugar).toBe("alberca");
    expect([0, 1].map(n => !!resolver(AZAR, n, "nave"))).toEqual([false, true]);
    expect(resolver({ ...AZAR, lugar: "barco", clima: "lluvia" }, 0, "nave")).toMatchObject({ lugar: "barco", clima: "lluvia" });
  });
  it("el escenario 3D existe para cada lugar y los mundos propios traen el suyo", () => {
    const js = readFileSync("tools/minifig/escenario.js", "utf8");
    for (const { id } of LUGARES) expect(js, id).toMatch(new RegExp(`^ {6}"?${id}"?: \\{ suelo|LUGARES\\.${id} = \\{ suelo`, "m"));
    expect(lugar3D(AZAR, 0, "nave", 1)).toEqual({ lugar: "nave", camara: "auto", vez: 1 });
    expect(lugar3D(AZAR, 1, "navidad", 2).lugar).toBe("cabana");
    expect(lugar3D(AZAR, 1, "dia", 2, { lugar: "aldea", hora: "dia" })).toMatchObject({ lugar: "aldea", hora: "dia", clima: expect.any(String) });
    expect(lugar3D({ ...AZAR, lugar: "playa" }, 1, "dia", 2, { lugar: "aldea", hora: "dia" })).toMatchObject({ lugar: "playa", hora: "dia" });
  });
  it("Don ALVur se viste del lugar que se ve o del mundo propio del juego", () => {
    expect(trajeDon({ ...AZAR, lugar: "barco" }, 0, "fiesta", "yo-nunca")).toBe("barco");
    expect(trajeDon({ ...AZAR, lugar: "barco" }, 0, "noche", "tablero")).toBe("barco");
    expect(["aldeanos", "tablero"].map(m => trajeDon(AZAR, 0, "noche", m))).toEqual(["aldea", "ciudad"]);
    expect([trajeDon(AZAR, 0, "nave", "impostor"), trajeDon(AZAR, 0, "navidad", "regalos")]).toEqual(["nave", "cabana"]);
    const js = readFileSync("tools/minifig/escena.js", "utf8"), piezas = readFileSync("tools/minifig/sombreros.js", "utf8"), usados = [...new Set([...js.match(/const TRAJES = \{(.*)\};/)![1]!.matchAll(/\["(\w+)"/g)].map(m => m[1]))];
    expect(usados).toHaveLength(8); for (const u of usados) expect(piezas).toContain(`"${u}":{`);
  });
});
