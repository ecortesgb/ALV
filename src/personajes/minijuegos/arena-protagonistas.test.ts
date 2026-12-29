import { describe, expect, it } from "vitest";
import { ARMAS, camaraDe, crearArena, herir, pasoArena, PASO, puedePoder, QUIETO, VEL, vistaDe, type Arena, type Jugador } from "./arena";
import { AREA, CAIDA, CAJA, CAMARA_LENTA, GARRAS, PORTAL, PROTA, protaDe, REGRESO_MS, SANA, TELA, ZARPA, type Prota } from "./arena-protagonistas";
import { FORMA } from "./arena-formas";
import { PODER } from "./arena-poderes";

const pon = (j: Jugador, x: number, z: number, yaw = 0, y = 0) => { Object.assign(j, { x, y, z, vx: 0, vz: 0, vy: 0, piso: true, rastro: [] }); j.e = { ...j.e, yaw, pitch: 0 }; };
const apunta = (a: Jugador, b: Jugador) => { a.pone = 1; for (let i = 0; i < 6; i++) { const c = camaraDe(a, a.e.yaw, a.e.pitch, 1).pos; a.e = { ...a.e, mira: true, yaw: Math.atan2(b.x - c.x, b.z - c.z), pitch: Math.atan2(b.y + 1.4 - c.y, Math.hypot(b.x - c.x, b.z - c.z)) }; } };
const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };
/** `a` es el protagonista, con su poder listo; `b` lo tiene enfrente en el pasillo del este y `c` está lejos. */
function duelo(prota: Prota, lejos = 8) {
  const e = crearArena([0, 1, 2].map(i => ({ id: "j" + i, nombre: "J" + i, personaje: "x", cpu: false, prota: i ? null : prota })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e);
  const [a, b, c] = e.jugadores as [Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, lejos); pon(c, -40, 30); a.carga = 1; apunta(a, b); e.eventos.length = 0; return { e, a, b, c };
}
const poder = (e: Arena, a: Jugador, s = PASO) => { a.e = { ...a.e, poder: a.e.poder + 1, v: e.t }; pasos(e, s); };
const definitiva = (e: Arena, a: Jugador, s = PASO) => { a.furia = 1; poder(e, a, s); };

describe("arena: protagonistas", () => {
  it("cada quien tiene su poder, su definitiva y su vida; sin el interruptor nadie es protagonista", () => {
    expect(["spider-man", "doctor-strange-pelicula", "flash", "joker", "wolverine", "thor", "constructor"].map(protaDe)).toEqual(["arana", "strange", "flash", "joker", "garras", null, null]);
    for (const k of Object.keys(PROTA) as Prota[]) { const { a } = duelo(k); expect([a.clase, a.forma, a.vida]).toEqual([PROTA[k].clase, PROTA[k].forma, PROTA[k].vida]); }
    const v = vistaDe(crearArena([{ id: "a", nombre: "A", personaje: "flash", cpu: true }], 3), []); expect("pr" in v).toBe(false); expect(["pt", "re", "av"].some(k => k in v.j[0]!)).toBe(false);
  });
  it("Flash corre cada vez más rápido y lo pierde al frenar", () => {
    const { e, a } = duelo("flash"); pon(a, 40, -40); const corre = { ...QUIETO, mz: 1, corre: true }; a.e = corre; pasos(e, 0.5); const v1 = a.vz; pasos(e, 4); expect(a.vz).toBeGreaterThan(v1 * 1.4); expect(a.vz).toBeGreaterThan(VEL.corre * 1.5); a.e = { ...QUIETO }; pasos(e, 0.6); expect(a.racha).toBe(0);
  });
  it("Flash regresa a donde estaba hace tres segundos y la pantalla avisa a dónde", () => {
    const { e, a } = duelo("flash"); pon(a, 40, -20); pasos(e, REGRESO_MS / 1000 + 0.2); a.e = { ...QUIETO, mz: 1 }; pasos(e, 2); const z = a.z; expect(z).toBeGreaterThan(-14); expect(vistaDe(e, []).j[0]!.re![2]).toBeCloseTo(-20, 0);
    poder(e, a); expect(a.z).toBeCloseTo(-20, 0); expect(a.carga).toBeLessThan(0.05); expect(e.eventos.some(x => x.k === "cruza" && x.como === "regreso")).toBe(true);
  });
  it("la cámara lenta avisa, frena y hace disparar lento solo a los de cerca; se acaba", () => {
    const mide = (lejos: number) => { const { e, a, b } = duelo("flash", lejos); b.vida = 1e6; a.vida = 1e6; definitiva(e, a, 0.3); expect(b.lento).toBe(0); pasos(e, AREA.lento.aviso); b.e = { ...QUIETO, mx: 1 }; const x = b.x; pasos(e, 1); return { e, b, va: Math.abs(b.x - x) }; };
    const cerca = mide(6), lejos = mide(30); expect(cerca.va).toBeLessThan(lejos.va * (CAMARA_LENTA + 0.15)); pasos(cerca.e, AREA.lento.efecto); expect(cerca.b.lento).toBeLessThanOrEqual(0); expect(cerca.e.areas).toHaveLength(0);
    const tiros = (lento: boolean) => { const { e, a, b } = duelo("flash", 6); a.vida = 1e6; if (lento) definitiva(e, a, 1); b.arma = "fusil"; b.armas.push("fusil"); b.balas.fusil = 30; b.e = { ...QUIETO, arma: 2, yaw: 2, tira: true }; pasos(e, 1.5); return 30 - b.balas.fusil; }; expect(tiros(true)).toBeLessThan(tiros(false) * 0.6);
  });
  it("Flash y Spider-Man traen poca vida, y el botiquín no los pasa de su tope", () => {
    const { e, a } = duelo("flash"); expect(PROTA.flash.vida).toBeLessThan(PROTA.arana.vida); a.vida = 30; a.botiquines = 1; a.e = { ...QUIETO, cura: 1 }; pasos(e, 2); expect(a.vida).toBe(PROTA.flash.vida);
  });
  it("la caja falsa espera, avisa y explota; se puede salir a tiempo, y al dueño no le hace nada", () => {
    const { e, a, b } = duelo("joker", 12); poder(e, a); expect(e.falsas).toHaveLength(1); pasos(e, 1); expect(e.falsas).toHaveLength(1); expect(a.vida).toBe(100);
    const c = e.falsas[0]!; pon(b, c.x, c.z + 1.5); a.carga = 0; pasoArena(e); expect(b.vida).toBe(100); expect(e.eventos.some(x => x.k === "caja" && x.h === "activa")).toBe(true); pasos(e, CAJA.mecha + 0.05); expect(b.vida).toBeLessThan(75); expect(e.falsas).toHaveLength(0); expect(a.carga).toBeGreaterThan(0.99); // su rasgo: recarga antes
    const d = duelo("joker", 12); poder(d.e, d.a); const f = d.e.falsas[0]!; pon(d.b, f.x, f.z + 1.5); d.a.carga = 0; pasoArena(d.e); pon(d.b, f.x, f.z + 9); pasos(d.e, 1); expect(d.b.vida).toBe(100); expect(d.a.carga).toBeLessThan(0.2);
  });
  it("un tiro truena la caja de lejos y solo caben tres", () => {
    const { e, a, b } = duelo("joker", 14); poder(e, a); const c = e.falsas[0]!; b.arma = "pistola"; b.pone = 1; b.e = { ...QUIETO, yaw: Math.PI, v: e.t }; for (let i = 0; i < 8; i++) { const k = camaraDe(b, b.e.yaw, b.e.pitch, 1).pos; b.e = { ...b.e, mira: true, yaw: Math.atan2(c.x - k.x, c.z - k.z), pitch: Math.atan2(c.y + 0.6 - k.y, Math.hypot(c.x - k.x, c.z - k.z)) }; } b.previa = { ...b.e }; b.e = { ...b.e, tiros: 1 }; pasos(e, 0.1); expect(e.falsas).toHaveLength(0); expect(b.vida).toBe(100);
    for (let i = 0; i < 5; i++) { a.carga = 1; pon(a, 40, -10 - i * 5); poder(e, a); } expect(e.falsas).toHaveLength(CAJA.tope);
  });
  it("el gas avisa y pone a bailar tres segundos: ni camina ni dispara; quien se sale no baila", () => {
    const { e, a, b, c } = duelo("joker", 10); definitiva(e, a, 0.5); expect(b.baila).toBe(0); pasos(e, AREA.gas.aviso - 0.4); expect(b.baila).toBeGreaterThan(2.7); b.e = { ...QUIETO, mz: 1, tiros: 3, tira: true, salta: 1 }; const z = b.z, n = b.balas.pistola; pasos(e, 2); expect(b.z).toBeCloseTo(z); expect(b.balas.pistola).toBe(n); pasos(e, 1.2); expect(b.baila).toBe(0); expect(b.z).toBeGreaterThan(z); expect(c.baila).toBe(0);
    const d = duelo("joker", 10); definitiva(d.e, d.a, 0.3); pon(d.b, 40, 30); pasos(d.e, 3); expect(d.b.baila).toBe(0);
  });
  it("el Joker recibe más daño de frente que por la espalda", () => {
    const { e, a, b } = duelo("joker"); herir(e, a, 20, b); expect(a.vida).toBeCloseTo(100 - 20 * CAJA.frente); a.vida = 100; herir(e, a, 40, b, false, true); expect(a.vida).toBe(60); a.vida = 100; a.e = { ...a.e, yaw: Math.PI }; herir(e, a, 20, b); expect(a.vida).toBe(80);
  });
  it("la telaraña viaja: pega dos segundos al piso y se puede esquivar", () => {
    const { e, a, b } = duelo("arana", 14); poder(e, a, 0.2); expect(b.pegado).toBe(0); expect(e.telas).toHaveLength(1); pasos(e, 0.5); expect(b.pegado).toBeGreaterThan(1.5); expect(b.vida).toBe(100 - TELA.dano); b.e = { ...QUIETO, mz: 1, salta: 1 }; const z = b.z; pasos(e, 1.2); expect(b.z).toBeCloseTo(z); expect(b.y).toBe(0); pasos(e, 1); expect(b.z).toBeGreaterThan(z + 0.5);
    const d = duelo("arana", 14); poder(d.e, d.a, 0.1); pon(d.b, 43, 14); pasos(d.e, 1.5); expect(d.b.pegado).toBe(0); expect(d.e.telas).toHaveLength(0);
  });
  it("el sentido arácnido avisa solo si le apuntan por la espalda", () => {
    const { e, a, b } = duelo("arana", 20); apunta(b, a); a.e = { ...QUIETO, yaw: 0 }; pasoArena(e); expect(a.aviso).toBeNull(); a.e = { ...QUIETO, yaw: Math.PI }; pasoArena(e); expect(a.aviso?.id).toBe("j1"); expect(vistaDe(e, []).j[0]!.av).toBeCloseTo(0, 1); b.e = { ...b.e, mira: false }; pasoArena(e); expect(a.aviso).toBeNull();
  });
  it("la red gigante avisa y atrapa a los cercanos", () => {
    const { e, a, b } = duelo("arana", 6); definitiva(e, a, AREA.redada.aviso - 0.1); expect(b.pegado).toBe(0); pasos(e, 0.2); expect(b.pegado).toBeGreaterThan(2.7); const d = duelo("arana", AREA.redada.r + 3); definitiva(d.e, d.a, 2); expect(d.b.pegado).toBe(0);
  });
  it("cualquiera cruza los portales, una vez a la vez, y se cierran", () => {
    const { e, a, b } = duelo("strange", 25); poder(e, a); const p = e.portales[0]!; expect(Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z)).toBeGreaterThan(12); pon(b, p.a.x, p.a.z); pasoArena(e); expect(Math.hypot(b.x - p.b.x, b.z - p.b.z)).toBeLessThan(0.5); pasos(e, 0.5); expect(Math.hypot(b.x - p.b.x, b.z - p.b.z)).toBeLessThan(0.5); pasos(e, PORTAL.espera); expect(Math.hypot(b.x - p.a.x, b.z - p.a.z)).toBeLessThan(0.5);
    pasos(e, PORTAL.dura); expect(e.portales).toHaveLength(0);
  });
  it("el piso se abre donde estaba el rival: lo suelta desde arriba, y si se quitó no cae", () => {
    const { e, a, b } = duelo("strange", 12); definitiva(e, a, AREA.abismo.aviso + 0.05); expect(b.y).toBeGreaterThan(CAIDA.alto - 3); expect(b.vida).toBe(100); pasos(e, 2.5); expect(b.y).toBe(0); expect(b.vida).toBe(100 - CAIDA.dano);
    const d = duelo("strange", 12); definitiva(d.e, d.a, 0.2); d.b.e = { ...QUIETO, mx: 1 }; pasos(d.e, 3); expect(d.b.vida).toBe(100);
  });
  it("Strange cae flotando y su poder es el que más tarda", () => {
    const { e, a, b } = duelo("strange"); a.e = { ...QUIETO }; pon(a, 40, 0, 0, 15); a.piso = false; pon(b, 40, 8, 0, 15); b.piso = false; pasos(e, 1.5); expect(b.y).toBe(0); expect(a.y).toBeGreaterThan(9); for (const k of ["pegajosa", "regreso", "caja", "zarpazo"] as const) expect(PODER.portal.recarga).toBeGreaterThan(PODER[k].recarga * 2);
  });
  it("Wolverine se cura tras un rato sin daño", () => {
    const { e, a } = duelo("garras"); herir(e, a, 50, null); pasos(e, SANA.espera - 0.2); expect(a.vida).toBe(50); pasos(e, 2.2); expect(a.vida).toBeGreaterThan(50 + SANA.porSeg); herir(e, a, 5, null); const v = a.vida; pasos(e, 1); expect(a.vida).toBe(v); pasos(e, 20); expect(a.vida).toBe(100);
  });
  it("su salto llega al rival; de lejos no le pega a nadie", () => {
    const { e, a, b } = duelo("garras", 9); poder(e, a, 0.1); expect(a.y).toBeGreaterThan(0.3); expect(b.vida).toBe(100); pasos(e, 0.8); expect(b.vida).toBe(100 - ZARPA.dano); expect(a.zarpa).toBe(0);
    const d = duelo("garras", 12); d.a.e = { ...d.a.e, tira: true, tiros: 5 }; pasos(d.e, 2); expect(d.b.vida).toBe(100); expect(d.a.balas.pistola).toBe(ARMAS.pistola.cargador); pon(d.b, 40, d.a.z + 2.5); pasos(d.e, GARRAS.cadaMs / 1000 + 0.1); expect(d.b.vida).toBeLessThan(100);
  });
  it("imparable: diez segundos sin que lo eliminen, y después sí", () => {
    const { e, a, b } = duelo("garras"); definitiva(e, a); herir(e, a, 500, b); expect(a.vivo).toBe(true); expect(a.vida).toBe(1); pasos(e, FORMA.inmortal.dura - 0.5); herir(e, a, 500, b); expect(a.vivo).toBe(true); pasos(e, 1); herir(e, a, 500, b); expect(a.vivo).toBe(false);
  });
  it("bailando no se usan poderes y las definitivas no dejan cansado", () => {
    const { e, a } = duelo("joker"); a.baila = 2; expect(puedePoder(a, a.e, false)).toBe(false); a.baila = 0; definitiva(e, a, 2); expect(a.agota).toBe(0); expect(a.puesta).toBe(0);
  });
});

describe("arena: protagonistas con CPU", () => {
  it("usan su poder y su definitiva, las partidas acaban y nadie gana de más", () => {
    const l = Object.keys(PROTA) as Prota[], gana: Record<string, number> = {}, usos: Record<string, number> = {}, bajas: Record<string, number> = {}, N = 40; let largo = 0;
    for (let s = 1; s <= N; s++) {
      const e = crearArena(Array.from({ length: 10 }, (_, i) => { const p = i % 2 ? null : l[(i / 2 + s) % 5]!; return { id: p ?? "otro" + i, nombre: "", personaje: "x", cpu: true, prota: p, poder: { clase: (["rayo", "bomba", "onda", "escudo", "rapido"] as const)[(i >> 1)]! } }; }), s); let n = 0;
      while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) if (x.k === "poder" || (x.k === "forma" && x.si)) { const k = x.k === "poder" ? x.c : x.f; usos[k] = (usos[k] ?? 0) + 1; } e.eventos.length = 0; if (n % 60 === 0) largo = Math.max(largo, JSON.stringify(vistaDe(e, [])).length); }
      expect(e.fase).toBe("fin"); const g = e.ganador?.replace(/\d+$/, "") ?? "nadie"; gana[g] = (gana[g] ?? 0) + 1; for (const j of e.jugadores) { const k = j.prota ?? "otro"; bajas[k] = (bajas[k] ?? 0) + j.bajas; }
    }
    console.log(`protagonistas en ${N} partidas con CPU`, JSON.stringify({ gana, bajas, usos, largo }));
    for (const k of l) { expect(usos[PROTA[k].clase], k).toBeGreaterThan(5); expect(usos[PROTA[k].forma], k).toBeGreaterThan(0); expect(gana[k] ?? 0, k).toBeLessThan(N * 0.4); } expect(largo).toBeLessThan(9000);
  }, 120000);
});
