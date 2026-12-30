import { describe, expect, it } from "vitest";
import { REGLAS, type ReglasArena } from "../../content/arenaReglas";
import { andar, ARMAS, AUTO_ABRE, crearArena, cuerpoEn, pasoArena, PASO, QUIETO, VEL, type Arena, type Cuerpo, type Entrada, type Jugador } from "./arena";
import { LASER } from "./arena-poderes";
import { SIN_VISOR } from "./arena-protagonistas";

const arena = (reglas: Partial<ReglasArena> = {}, armados = true, mas: object = {}): Arena => {
  const e = crearArena(["a", "b", "c"].map(id => ({ id, nombre: id, personaje: "x", cpu: false, ...(id === "a" ? mas : {}) })), 7, 0.4, false, armados, { ...REGLAS, ...reglas });
  while (e.fase === "cuenta") pasoArena(e);
  e.jugadores.forEach((j, i) => pon(j, 40, i * 30));
  return e;
};
const pon = (j: Jugador, x: number, z: number) => { Object.assign(j, { x, y: 0, z, vx: 0, vz: 0, vy: 0, piso: true, rastro: [] }); j.e = { ...j.e, yaw: 0, pitch: 0 }; };
const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
/** Corre un cuerpo solo, con lo que mande en cada paso. */
const corre = (c: Cuerpo, n: number, f: (i: number) => Partial<Entrada>, p: Entrada = QUIETO) => { for (let i = 0; i < n; i++) { const e = { ...QUIETO, ...f(i) }; andar(c, e, p, false, PASO); p = e; } return p; };

describe("arena 2: cuerpo", () => {
  it("cayendo, saltar abre y vuelve a cerrar; sola se abre hasta abajo", () => {
    const c = cuerpoEn(40, 0, 60); Object.assign(c, { cae: 2, piso: false, bajada: "paracaidas" });
    let p = corre(c, 1, () => ({ salta: 1 })); expect(c.cae).toBe(3);
    p = corre(c, 1, () => ({ salta: 2 }), p); expect(c.cae).toBe(2);
    let abrio = 0; for (let i = 0; i < 600 && c.cae; i++) { p = corre(c, 1, () => ({ salta: 2 }), p); if (!abrio && c.cae === 3) abrio = c.y; }
    expect(abrio).toBeLessThan(AUTO_ABRE); expect(c.cae).toBe(0);
  });
  it("quien vuela apaga el vuelo con el mismo botón y sigue cayendo", () => {
    const c = cuerpoEn(40, 0, 60); Object.assign(c, { cae: 2, piso: false, vuelo: "propulsores" });
    const p = corre(c, 1, () => ({ salta: 1 })); expect(c.vuela).toBe(true); corre(c, 1, () => ({ salta: 2 }), p); expect(c.vuela).toBe(false); expect(c.cae).toBe(2);
  });
  it("Cíclope frena con el rayo al piso y gasta impulso, no carga", () => {
    const c = cuerpoEn(40, 0, 40, "laser"); c.piso = false; corre(c, 60, () => ({ sube: 1 }));
    expect(c.frenando).toBe(true); expect(-c.vy).toBeLessThan(LASER.baja + 1); expect(c.impulso).toBeLessThan(0.75); expect(c.carga).toBe(0.5);
    corre(c, 120, () => ({ sube: 1 })); expect(c.impulso).toBeLessThan(0.02); expect(c.frenando).toBe(false);
  });
  it("el rayo se recarga con el botón, o solo si la regla es automática", () => {
    for (const recarga of ["manual", "auto"] as const) {
      const e = arena({ recarga }, true, { poder: { clase: "laser" } }), a = e.jugadores[0]!; a.carga = 0; pasos(e, 4);
      expect(a.carga).toBe(recarga === "auto" ? 1 : 0);
      if (recarga === "manual") { a.e = { ...a.e, recarga: 1 }; pasos(e, 1); expect(a.recargaRayo).toBeGreaterThan(0); pasos(e, LASER.recarga); expect(a.carga).toBe(1); }
    }
  });
  it("los poderes esperan su tiempo desde que sale la nave; con solo armas no llegan", () => {
    const e = arena({ espera: "30" }, false), a = e.jugadores[0]!; pasos(e, 29); expect([a.listo, a.conPoder]).toEqual([false, false]); pasos(e, 1.5); expect([a.listo, a.conPoder]).toEqual([true, true]);
    const s = arena({ espera: "0", pelea: "armas" }, false); pasos(s, 1); expect([s.jugadores[0]!.listo, s.jugadores[0]!.conPoder]).toEqual([true, false]);
  });
  it("con solo poderes las cajas no dan armas de fuego", () => {
    const e = arena({ pelea: "poderes" }), a = e.jugadores[0]!; e.cofres = [{ x: a.x, y: 0, z: a.z + 1, arma: "fusil", extra: "batarang", abierto: false }]; a.e = { ...a.e, usa: 1 }; pasoArena(e);
    expect(a.armas).toEqual(["pistola"]); expect(a.botiquines).toBe(1);
  });
  it("con recarga manual el arma vacía no se recarga sola y avisa", () => {
    const e = arena(), a = e.jugadores[0]!; a.balas.pistola = 0; a.e = { ...a.e, tiros: 1 }; pasoArena(e); expect(a.recargaHasta).toBe(0); expect(e.eventos.some(x => x.k === "vacia")).toBe(true);
    a.e = { ...a.e, recarga: 1 }; pasoArena(e); expect(a.recargaHasta).toBeGreaterThan(0);
  });
  it("tomar algo no cambia lo que traes en la mano, salvo la pistola sola y vacía", () => {
    for (const [balas, propio, queda] of [[12, false, "pistola"], [0, false, "fusil"], [0, true, "pistola"]] as const) {
      const e = arena({}, true, { propio: propio || undefined }), a = e.jugadores[0]!; a.balas.pistola = balas; e.cofres = [{ x: a.x, y: 0, z: a.z + 1, arma: "fusil", extra: "escudo", abierto: false }]; a.e = { ...a.e, usa: 1 }; pasoArena(e);
      expect(a.arma).toBe(queda); expect(a.armas).toContain("fusil"); expect(a.balas.fusil).toBe(ARMAS.fusil.cargador);
    }
  });
  it("apuntando, saltar de lado esquiva sin perder la mira y gasta aguante", () => {
    const c = cuerpoEn(40, 0); corre(c, 10, i => ({ mira: true, mx: 1, salta: i ? 1 : 0 }));
    expect(c.esquiva).toBeGreaterThan(0); expect(c.x).toBeLessThan(39); expect(c.rueda).toBe(0); expect(c.aguante).toBeCloseTo(0.88, 1);
  });
  it("se corre hacia todos lados, más lento de lado y hacia atrás", () => {
    const rapidez = (mx: number, mz: number) => { const c = cuerpoEn(40, 0); corre(c, 30, () => ({ mx, mz, corre: true })); expect(c.corriendo).toBe(true); return Math.hypot(c.vx, c.vz); };
    expect(rapidez(0, 1)).toBeCloseTo(VEL.corre, 0); expect(rapidez(1, 0)).toBeCloseTo(VEL.correLado, 0); expect(rapidez(0, -1)).toBeCloseTo(VEL.correAtras, 0);
  });
  it("el mega rayo se detiene en la pared y salpica a quien está cerca", () => {
    const e = arena({}, true, { prota: "optico" }), [a, b, c] = e.jugadores as [Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, 10); pon(c, 42.6, 10);
    Object.assign(a, { furia: 1 }); a.e = { ...a.e, poder: 1, v: e.t }; pasos(e, 1);
    expect(b.vida).toBeLessThan(100); expect(SIN_VISOR.salpica).toBe(3.5);
  });
  it("sin límite, un poder que dura se repite cada 0.6 segundos", () => {
    const e = arena({ poder: "infinito" }), a = e.jugadores[0]!; Object.assign(a, { clase: "onda", carga: 1 }); a.e = { ...a.e, poder: 1 }; pasos(e, 0.7); a.e = { ...a.e, poder: 2 }; pasos(e, 0.1); expect(a.usos).toBe(2);
  });
});
