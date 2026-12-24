import { describe, expect, it } from "vitest";
import * as cam from "./camara";

const base: cam.Pose = { pos: [0, 4, 20], mira: [0, 1, 0] };
const largo = (a: cam.V3, b: cam.V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Avanza en pasos de 1/60 y devuelve la última pose. */
function correr(d: cam.Director, s: number, cada?: (p: cam.PoseFinal) => void) {
  let p = cam.pose(d, base, 0);
  for (let i = 0; i < Math.round(s * 60); i++) { p = cam.pose(d, base, 1 / 60); cada?.(p); }
  return p;
}

describe("Cámara de los minijuegos", () => {
  it("sin nada en marcha casi no se mueve de su encuadre", () => {
    const p = correr(cam.crearDirector(), 5);
    expect(largo(p.pos, base.pos)).toBeLessThan(0.6);
    expect(largo(p.mira, base.mira)).toBeLessThan(0.05);
    expect(p.giro).toBe(0);
  });
  it("con «menos movimiento» nada la mueve", () => {
    const d = cam.crearDirector(true);
    cam.entrar(d); cam.golpear(d, 1); cam.acercar(d, [3, 1, 0], { cerca: 0.3 });
    correr(d, 2, p => expect(p).toEqual({ ...base, giro: 0, k: 0 }));
  });
  it("la entrada empieza lejos y de lado, y termina en el encuadre", () => {
    const d = cam.crearDirector(); cam.entrar(d, 2);
    const p0 = cam.pose(d, base, 0);
    expect(largo(p0.pos, p0.mira)).toBeGreaterThan(largo(base.pos, base.mira) * 1.2);
    expect(Math.abs(p0.pos[0])).toBeGreaterThan(3);
    expect(largo(correr(d, 2.1).pos, base.pos)).toBeLessThan(0.6);
  });
  it("el acercamiento llega a la distancia pedida, mira al jugador y regresa", () => {
    const d = cam.crearDirector(), foco: cam.V3 = [6, 2, 0];
    cam.acercar(d, foco, { cerca: 0.4, entra: 0.2, dura: 0.5, sale: 0.3 });
    const p = correr(d, 0.4);
    expect(largo(p.mira, foco)).toBeLessThan(0.05);
    expect(largo(p.pos, p.mira) / largo(base.pos, base.mira)).toBeCloseTo(0.4, 1);
    const fin = correr(d, 0.8);
    expect(largo(fin.pos, base.pos)).toBeLessThan(0.6);
    expect(fin.k).toBe(0);
  });
  it("sostenido se queda hasta que se suelta", () => {
    const d = cam.crearDirector();
    cam.acercar(d, [6, 2, 0], { cerca: 0.5, dura: Infinity });
    expect(correr(d, 8).k).toBe(1);
    cam.soltar(d);
    expect(correr(d, 1).k).toBe(0);
  });
  it("cambiar de jugador a media toma no da brincos", () => {
    const d = cam.crearDirector();
    cam.acercar(d, [-6, 2, 0], { cerca: 0.4, entra: 0.3, dura: 1 });
    let antes = correr(d, 0.4);
    cam.acercar(d, [6, 2, 0], { cerca: 0.4, entra: 0.3, dura: 1 });
    correr(d, 1, p => { expect(largo(p.pos, antes.pos)).toBeLessThan(1.8); antes = p; });
  });
  it("la sacudida tiene tope y se acaba sola en menos de un segundo", () => {
    const d = cam.crearDirector();
    for (let i = 0; i < 20; i++) cam.golpear(d, 0.8);
    correr(d, 0.3, p => { expect(largo(p.pos, base.pos)).toBeLessThan(1.6); expect(Math.abs(p.giro)).toBeLessThan(0.05); });
    expect(correr(d, 0.8).giro).toBe(0);
  });
  it("cuánto acercarse depende de la talla y de la forma de la pantalla", () => {
    const chico = cam.cercaPara(2.7, 32, 16 / 9, 20), alto = cam.cercaPara(5.5, 32, 16 / 9, 20);
    expect(chico).toBeLessThan(alto);
    expect(cam.cercaPara(2.7, 32, 0.46, 20)).toBeGreaterThan(chico);
    expect(cam.cercaPara(20, 32, 1, 5)).toBe(1); // nunca aleja
  });
  it("las placas encimadas se apilan sin moverse de lado", () => {
    const cajas = [{ x: 100, y: 200, w: 80, h: 24 }, { x: 110, y: 205, w: 80, h: 24 }, { x: 120, y: 198, w: 80, h: 24 }, { x: 400, y: 200, w: 80, h: 24 }];
    const y = cam.separarPlacas(cajas);
    const orden = [y[0]!, y[1]!, y[2]!].sort((a, b) => a - b);
    expect(orden[1]! - orden[0]!).toBeGreaterThanOrEqual(24); expect(orden[2]! - orden[1]!).toBeGreaterThanOrEqual(24);
    expect(y[3]).toBe(200);
    expect(Math.max(...orden)).toBe(205); // la de más abajo no se mueve
  });
});
