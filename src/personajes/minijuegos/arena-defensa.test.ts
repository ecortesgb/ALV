import { afterEach, describe, expect, it } from "vitest";
import { REGLAS } from "../../content/arenaReglas";
import { crearArena, herir, pasoArena, rayoMapa, vistaDe, type Arena } from "./arena";
import { danaAmenaza, ESTADOS, GIGANTE_C as G, nucleoDe, ojosAmenaza, pegaAmenaza, rayoAmenaza } from "./arena-defensa";
import { elegirMapa, romper } from "./arena-mapa";

const gente = (n: number, cpu = false) => Array.from({ length: n }, (_, i) => ({ id: "j" + i, nombre: "J" + i, personaje: "x", cpu }));
/** Partida en juego con el gigante ya de pie en medio y la gente lejos. */
function defensa(n = 2) {
  const e = crearArena(gente(n), 7, 0.4, false, true, { ...REGLAS, modo: "defensa" });
  e.fase = "juego"; e.desde = 0; e.t = 4000; e.cofres = []; e.sueltas = [];
  const a = e.amenazas[0]!; Object.assign(a, { x: 0, y: 0, z: 50, yaw: Math.PI / 2, estado: "anda", ataca: Infinity, piensa: Infinity, meta: null });
  e.jugadores.forEach((j, i) => Object.assign(j, { x: 30 + i * 3, z: 50, y: 0, piso: true }));
  pasoArena(e); return { e, a, j: e.jugadores[0]!, o: e.jugadores[1]! };
}
const anda = (e: Arena, s: number) => { for (let i = 0; i < s * 60; i++) pasoArena(e); };
afterEach(() => { elegirMapa("puerto"); romper([]); });

describe("Defensa", () => {
  it("todos son del mismo equipo, no hay zona y el gigante llega a los 20 s", () => {
    const e = crearArena(gente(4), 3, 0.4, false, true, { ...REGLAS, modo: "defensa" });
    expect(new Set(e.jugadores.map(j => j.equipo)).size).toBe(1); expect(e.amenazas).toHaveLength(1);
    anda(e, 15); expect(e.amenazas[0]!.estado).toBe("llega"); expect(e.fase).toBe("juego"); expect(e.zona.fase).toBe(0);
    anda(e, 12); expect(e.amenazas[0]!.estado).not.toBe("llega");
  });
  it("en la clásica no hay gigante", () => { const e = crearArena(gente(2), 3); expect(e.amenazas).toHaveLength(0); expect(vistaDe(e, []).am).toBeUndefined(); });
  it("el rayo distingue piernas, cuerpo y cabeza, y el núcleo solo hincado", () => {
    const { a } = defensa(), tira = (y: number, z: number) => rayoAmenaza({ x: 20, y, z }, { x: -1, y: 0, z: 0 }, a).p;
    expect([tira(3, 50 - G.lado), tira(3, 50 + G.lado)].sort()).toEqual([0, 1]); expect(tira(10, 50)).toBe(2); expect(tira(14.5, 50)).toBe(4);
    expect(rayoAmenaza({ x: 20, y: 3, z: 50 }, { x: -1, y: 0, z: 0 }, a).t).toBe(Infinity); // entre las piernas
    a.estado = "rodillas"; a.hasta = Infinity; a.k = 1; expect(tira(nucleoDe(a).y, 50)).toBe(3);
  });
  it("romperle una pierna lo hinca, el núcleo le duele más y luego se levanta", () => {
    const { e, a, j } = defensa(), v = a.vida; danaAmenaza(e, a, 2, 100, j.id); expect(v - a.vida).toBeCloseTo(100 * G.blindaje);
    danaAmenaza(e, a, 0, a.pieMax, j.id); expect(a.estado).toBe("rodillas"); anda(e, 1);
    const w = a.vida; danaAmenaza(e, a, 3, 100, j.id); expect(w - a.vida).toBeCloseTo(100 * G.nucleo);
    anda(e, G.caido + G.sube); expect(a.estado).toBe("anda"); expect(a.pies).toEqual([a.pieMax, a.pieMax]); expect(a.k).toBe(0);
  });
  it("el pisotón avisa, lastima en el piso y se salta", () => {
    const { e, a, j, o } = defensa(); Object.assign(j, { x: 5 }); Object.assign(o, { x: 5, z: 53 }); a.ataca = 0; anda(e, 0.1); expect(a.estado).toBe("pisa");
    const antes = j.vida + j.escudo; anda(e, 0.9); o.y = 1.5; o.vy = 2; o.piso = false; const vo = o.vida + o.escudo; anda(e, 0.2);
    expect(j.vida + j.escudo).toBeLessThan(antes); expect(o.vida + o.escudo).toBe(vo);
  });
  it("la mirada quema a quien alcanza y una pared cubre", () => {
    const { e, a, j } = defensa(1); a.meta = j.id; a.ataca = 0; const antes = j.vida + j.escudo;
    const o = ojosAmenaza(a), l = Math.hypot(j.x - o.x, 1.5 - o.y, j.z - o.z); expect(rayoMapa(o, { x: (j.x - o.x) / l, y: (1.5 - o.y) / l, z: (j.z - o.z) / l }, l)).toBeGreaterThan(l - 0.5);
    anda(e, 0.1); expect(a.estado).toBe("apunta"); anda(e, G.ojos.aviso + 1); expect(a.estado).toBe("ojos"); expect(j.vida + j.escudo).toBeLessThan(antes);
  });
  it("los golpes y los poderes le pegan", () => {
    const { e, a, j } = defensa(1); Object.assign(j, { x: 2.6, z: 50 + G.lado }); j.e = { ...j.e, yaw: -Math.PI / 2, pitch: 0 };
    const pies = () => a.pies[0] + a.pies[1]; let v = pies(); pegaAmenaza(e, j, 3, 30); expect(pies()).toBeLessThan(v);
    e.t = 200000; Object.assign(j, { x: 7 }); for (const c of ["rayo", "bomba", "onda", "hielo", "soplo", "barrido"] as const) { a.pies = [a.pieMax, a.pieMax]; a.estado = "anda"; v = pies(); j.clase = c; Object.assign(j, { carga: 1, activo: 0, pausa: 0, listo: true, e: { ...j.e, poder: j.e.poder + 1 } }); pasoArena(e); expect(pies(), c).toBeLessThan(v); }
  });
  it("gana el equipo si cae; pierde si no queda nadie en pie", () => {
    const g = defensa(); danaAmenaza(g.e, g.a, 2, 1e6, "j0"); pasoArena(g.e); expect(g.e.fase).toBe("fin"); expect(g.e.ganador).toBe("j0"); expect(g.e.jugadores.every(j => j.lugar === 1)).toBe(true); expect(vistaDe(g.e, []).ap![0]).toBe(100);
    const p = defensa(); herir(p.e, p.j, 999, null); expect(p.j.noq).toBe(true); pasoArena(p.e); expect(p.e.fase).toBe("juego"); herir(p.e, p.o, 999, null); pasoArena(p.e); expect(p.e.fase).toBe("fin"); expect(p.e.ganador).toBeNull();
  });
  it("la vista del gigante sale en números", () => { const { e, a } = defensa(), v = vistaDe(e, []).am![0]!; expect(v).toHaveLength(17); expect(v[9]).toBe(ESTADOS.indexOf(a.estado)); expect(v.every(Number.isFinite)).toBe(true); });
  it("la CPU sale a buscarlo y le hace daño", () => {
    const e = crearArena(gente(6, true), 5, 0.6, false, true, { ...REGLAS, modo: "defensa" }); anda(e, 75);
    expect(e.amenazas[0]!.vida).toBeLessThan(e.amenazas[0]!.vidaMax * 0.95);
  }, 30000);
});
