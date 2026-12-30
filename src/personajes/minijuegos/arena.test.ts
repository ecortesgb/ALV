import { describe, expect, it } from "vitest";
import { leerReglas, REGLAS } from "../../content/arenaReglas";
import { agarre, ALTURAS, andar, BATARANG, PYM, ARMAS, aventar, CAJAS, camaraDe, crearArena, cuerpoEn, LUGARES, NAVE, naveEn, NOQUEO, tumbar, ESCALERAS, herir, leerEntrada, leerHola, MEDIO, mover, pasoArena, PASO, QUIETO, RADIO, RUEDA, SALIDAS, VEL, vistaDe, SOLO_PODERES, type Arena, type Cuerpo, type Entrada, type Jugador } from "./arena";
import { BAJADA, bajadaDe, TECHO_VUELO, VUELO, vueloDe, type Bajada, type ModoVuelo } from "./arena-caidas";
import { CADENA, CANSADO, FORMA, formaDe, FURIA, POR_DANO, type Forma } from "./arena-formas";
import { HEROE, MAZAZO, usosDe, type HeroeId } from "./arena-heroe";
import { cableDe, CUPO, llevaMochila, propioDe } from "./arena-propio";
import { LUGARES_COFRE } from "./arena-mapa";
import { APUNTA, LASER, PODER, poderDe, type Clase } from "./arena-poderes";

const gente = (n: number, cpu = false) => Array.from({ length: n }, (_, i) => ({ id: "j" + i, nombre: "J" + i, personaje: "iron-man", cpu }));
const enJuego = (n = 2): Arena => { const e = crearArena(gente(n), 7, 0.4, false, true, { ...REGLAS, recarga: "auto" }); while (e.fase === "cuenta") pasoArena(e); return e; };
const pon = (j: Jugador, x: number, z: number, yaw = 0, y = 0) => { Object.assign(j, { x, y, z, vx: 0, vz: 0, vy: 0, piso: true, rastro: [] }); j.e = { ...j.e, yaw, pitch: 0 }; };
/** Pone la mira de `a` en el pecho de `b`. */
const apunta = (a: Jugador, b: Jugador) => { a.pone = 1; for (let i = 0; i < 6; i++) { const c = camaraDe(a, a.e.yaw, a.e.pitch, 1).pos; a.e = { ...a.e, mira: true, yaw: Math.atan2(b.x - c.x, b.z - c.z), pitch: Math.atan2(b.y + 1.4 - c.y, Math.hypot(b.x - c.x, b.z - c.z)) }; } };
const pasos = (e: Arena, s: number) => { for (let i = 0; i < s / PASO; i++) pasoArena(e); };

describe("arena: moverse", () => {
  const cuerpo = cuerpoEn;
  it("no atraviesa cajas y sube los escalones caminando", () => {
    const c = cuerpo(9, 8); for (let i = 0; i < 180; i++) mover(c, { mx: 0, mz: 1, yaw: 0 }, 8, false, PASO);
    expect(c.z).toBeLessThanOrEqual(14 - 1.2 - RADIO + 0.01);
    const s = cuerpo(0, 14); for (let i = 0; i < 120; i++) mover(s, { mx: 0, mz: 1, yaw: Math.PI }, 5, false, PASO);
    expect(s.y).toBeCloseTo(2.5); expect(s.piso).toBe(true);
  });
  it("salta, sube a una caja y no se sale del patio", () => {
    const c = cuerpo(9, 11.5); mover(c, { mx: 0, mz: 1, yaw: 0 }, 5, true, PASO); for (let i = 0; i < 50; i++) mover(c, { mx: 0, mz: i < 40 ? 1 : 0, yaw: 0 }, 4, false, PASO);
    expect(c.y).toBeCloseTo(1.5);
    const f = cuerpo(40, 40); for (let i = 0; i < 400; i++) mover(f, { mx: 0, mz: 1, yaw: 0.6 }, 8, false, PASO);
    expect(Math.max(f.x, f.z)).toBeLessThanOrEqual(MEDIO - RADIO);
  });
  it("derecha es la derecha de la cámara", () => { const c = cuerpo(40, 38); mover(c, { mx: 1, mz: 0, yaw: 0 }, 5, false, PASO); expect(c.x).toBeLessThan(40); });
  it("nadie sale dentro de una caja", () => { for (const [x, z] of SALIDAS) expect(CAJAS.some(b => Math.abs(x - b.x) < b.w / 2 + RADIO && Math.abs(z - b.z) < b.d / 2 + RADIO)).toBe(false); });
});

describe("arena: correr, posturas, paredes y trepar", () => {
  const va = (c: Cuerpo, e: Partial<Entrada>, s: number, antes: Partial<Entrada> = e) => { let p = { ...QUIETO, ...antes }; const n = { ...QUIETO, ...e }; for (let i = 0; i < s / PASO; i++) { andar(c, n, p, false, PASO); p = n; } };
  const rapidez = (c: Cuerpo) => Math.hypot(c.vx, c.vz);
  it("de lado va igual que de frente; caminar y correr tienen su botón", () => {
    const de = (e: Partial<Entrada>) => { const c = cuerpoEn(-30, 42); va(c, { yaw: Math.PI / 2, ...e }, 0.6); return rapidez(c); };
    expect(de({ mz: 1 })).toBeCloseTo(VEL.trota, 0); expect(de({ mx: -1, yaw: 0 })).toBeCloseTo(VEL.trota, 0); expect(de({ mz: 1, camina: true })).toBeCloseTo(VEL.camina, 0); expect(de({ mz: 1, corre: true })).toBeCloseTo(VEL.corre, 0); expect(de({ mz: 1, postura: 2 })).toBeCloseTo(VEL.acostado, 0);
  });
  it("el aguante se acaba, obliga a descansar y vuelve", () => {
    const c = cuerpoEn(-44, 42); for (let i = 0; i < 7; i++) { va(c, { yaw: Math.PI / 2, mz: 1, corre: true }, 1); c.x = -44; }
    expect(c.cansado || c.aguante < 0.3).toBe(true); va(c, {}, 5.5); expect(c.aguante).toBe(1); expect(c.cansado).toBe(false);
  });
  it("trepa una caja, se cuelga de un contenedor saltando y no pasa un muro alto", () => {
    const c = cuerpoEn(9, 11.9); va(c, { mz: 1, salta: 1 }, 1, { mz: 1 }); expect(c.y).toBeGreaterThanOrEqual(1.5);
    const k = cuerpoEn(-6, 35); va(k, { mz: 1, salta: 1 }, 1.2, { mz: 1 }); expect(k.y).toBe(4);
    const m = cuerpoEn(-28, 32.7); va(m, { mz: 1, salta: 1 }, 1.8, { mz: 1 }); expect(m.y).toBe(0);
  });
  it("cada escalera de mano llega arriba y deja bajar", () => {
    for (const s of ESCALERAS) { const c = cuerpoEn(s.x + s.nx, s.z + s.nz), yaw = Math.atan2(-s.nx, -s.nz); va(c, { yaw, mz: 1 }, 0.6); expect(c.escala).toBeGreaterThanOrEqual(0); const y = c.y; va(c, { yaw, mz: -1 }, 0.4); expect(c.y).toBeLessThan(y); let n = 0; while (c.escala >= 0 && n++ < 400) va(c, { yaw, mz: 1 }, PASO); va(c, { yaw }, 0.8); expect(c.y).toBe(s.h); expect(c.piso).toBe(true); }
  });
  it("sube al segundo piso por dentro y bajo techo no se levanta ni lo atraviesa", () => {
    const c = cuerpoEn(-18.7, 1.1); va(c, { yaw: Math.PI, mz: 1 }, 2); expect(c.y).toBe(4);
    const t = cuerpoEn(-14, -2); va(t, { salta: 1 }, 1, {}); expect(t.y).toBe(0); expect(Math.hypot(t.x + 14, t.z + 2)).toBeLessThan(0.01);
  });
  it("se pega a un bloque, lo tapa, se asoma al apuntar y se despega", () => {
    const c = cuerpoEn(2, 22.6); va(c, { cubre: 1 }, 0.8, {}); expect(c.cubre).not.toBeNull(); expect(c.alto).toBeLessThan(2); va(c, { cubre: 1, mira: true }, 0.5); expect(c.alto).toBeCloseTo(ALTURAS[0]);
    va(c, { cubre: 1, mx: 1 }, 3); expect(Math.abs(c.x - 2)).toBeLessThan(2.5); va(c, { cubre: 1, mz: -1 }, 0.5); expect(c.cubre).toBeNull();
    const m = cuerpoEn(14, 22.8); va(m, { cubre: 1 }, 0.3, {}); va(m, { cubre: 1, mx: -1 }, 3); expect(m.x).toBeLessThan(19); va(m, { cubre: 1, mira: true }, 0.6); expect(m.x).toBeGreaterThan(19.4); va(m, { cubre: 1 }, 0.6); expect(m.x).toBeLessThan(19);
  });
});

describe("arena: disparar", () => {
  it("pega donde marca la mira y el escudo aguanta primero", () => {
    const e = enJuego(), [a, b] = e.jugadores as [Jugador, Jugador]; pon(a, 6, 40, Math.PI / 2); pon(b, 18, 40); b.escudo = 10; apunta(a, b); a.e.tiros++; pasoArena(e);
    expect(b.escudo).toBe(0); expect(b.vida).toBeCloseTo(100 - (ARMAS.pistola.dano - 10));
  });
  it("un muro detiene la bala", () => {
    const e = enJuego(), [a, b] = e.jugadores as [Jugador, Jugador]; pon(a, 14, 20); pon(b, 14, 34); apunta(a, b); a.e = { ...a.e, tiros: 1 }; pasos(e, 1);
    expect(b.vida).toBe(100); expect(a.balas.pistola).toBeLessThan(12);
  });
  it("el fusil tira seguido y recarga solo; la pistola, una por jalón", () => {
    const e = enJuego(), a = e.jugadores[0]!; a.e = { ...a.e, tira: true, tiros: 1 }; pasos(e, 1); expect(a.balas.pistola).toBe(11);
    for (let i = 0; i < 5; i++) { a.e = { ...a.e, tiros: a.e.tiros + 1 }; pasos(e, 0.22); } expect(a.balas.pistola).toBe(6);
    a.armas.push("fusil"); a.balas.fusil = 30; a.reserva.fusil = 60; a.e = { ...a.e, tira: false, arma: 2 }; pasos(e, 0.4); a.e = { ...a.e, tira: true, tiros: 9 }; pasos(e, 1); expect(30 - a.balas.fusil).toBeGreaterThanOrEqual(8);
    pasos(e, 2.7); expect(a.recargaHasta).toBeGreaterThan(0); a.e = { ...a.e, tira: false }; pasos(e, 1.8); expect(a.balas.fusil).toBe(30);
  });
  it("cubierto se asoma antes de tirar", () => {
    const e = enJuego(), [a, b] = e.jugadores as [Jugador, Jugador]; pon(a, 2, 22.6); pon(b, 2, 34, Math.PI); a.e = { ...a.e, cubre: 1 }; pasos(e, 0.5); expect(a.cubre).not.toBeNull(); a.e = { ...a.e, mira: true }; pasos(e, 0.5); apunta(a, b); a.e = { ...a.e, mira: false }; pasos(e, 1); expect(a.alto).toBeLessThan(2);
    a.e = { ...a.e, mira: true, tiros: 1 }; pasos(e, 0.4); expect(a.balas.pistola).toBe(11); expect(b.vida).toBeLessThan(100);
  });
  it("agachado se tapa tras un bloque; el telescopio apunta desde los ojos", () => {
    const e = enJuego(), [a, b] = e.jugadores as [Jugador, Jugador]; pon(a, 2, 14); pon(b, 2, 26); b.e = { ...b.e, postura: 1 }; pasos(e, 0.5); expect(b.alto).toBeCloseTo(ALTURAS[1]);
    a.e = { ...a.e, yaw: 0, pitch: 0 }; b.e = { ...b.e, postura: 2 }; pasos(e, 0.4); apunta(a, b); a.e = { ...a.e, tiros: 5 }; pasos(e, 0.3); expect(b.vida).toBe(100);
    a.arma = "precision"; a.armas.push("precision"); a.balas.precision = 5; pon(b, 8, 40, 0); pon(a, 8, 34); b.e = { ...b.e, postura: 0 }; a.e = { ...a.e, arma: 3, mira: true, yaw: 0, pitch: -0.05 }; pasos(e, 0.6); a.e = { ...a.e, tiros: 9 }; pasos(e, 0.1); expect(b.vida).toBeLessThan(60);
  });
  it("le pega donde el otro lo veía, con tope", () => {
    const e = enJuego(), [a, b] = e.jugadores as [Jugador, Jugador]; pon(a, 6, 40, Math.PI / 2); pon(b, 18, 40); apunta(a, b);
    pasos(e, 0.3); const veia = e.t; b.x = 18; b.z = 36; pasos(e, 0.15); a.e = { ...a.e, tiros: 1, v: veia }; pasoArena(e); expect(b.vida).toBeLessThan(100);
    const antes = b.vida; pasos(e, 0.5); a.e = { ...a.e, v: 0, tiros: 2 }; pasos(e, 0.4); expect(b.vida).toBe(antes);
  });
});

describe("arena: partida", () => {
  it("cofre, curación y zona", () => {
    const e = enJuego(3), a = e.jugadores[0]!, c = e.cofres[0]!; pon(a, c.x + 1, c.z, 0, c.y); a.e = { ...a.e, usa: 1 }; pasoArena(e);
    expect(c.abierto).toBe(true); expect(a.armas).toContain(c.arma);
    a.botiquines = 1; a.vida = 30; a.escudo = 0; a.e = { ...a.e, cura: 1 }; pasos(e, 2); expect(a.vida).toBe(80); expect(a.botiquines).toBe(0);
    e.zona.r = 1; e.zona.x = 40; const v = a.vida; pasoArena(e); expect(a.vida).toBeLessThan(v);
  });
  it("gana el último en pie", () => {
    const e = enJuego(3); herir(e, e.jugadores[1]!, 200, e.jugadores[0]!); pasoArena(e); expect(e.fase).toBe("juego");
    herir(e, e.jugadores[2]!, 200, e.jugadores[0]!); pasoArena(e); expect(e.ganador).toBe("j0"); expect(e.jugadores.map(j => j.lugar)).toEqual([1, 3, 2]); expect(e.jugadores[0]!.bajas).toBe(2);
  });
  it("cuatro del CPU siempre terminan la partida, abren cofres y no se quedan atorados", () => {
    let dur = 0, cofres = 0, bajas = 0;
    for (let s = 1; s <= 12; s++) {
      const e = crearArena(gente(4, true), s); let n = 0;
      while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); e.eventos.length = 0; }
      expect(e.fase).toBe("fin"); dur += e.t / 1000; cofres += e.cofres.filter(c => c.abierto).length; bajas += e.jugadores.reduce((x, j) => x + j.bajas, 0);
      for (const j of e.jugadores) expect([j.x, j.y, j.z].every(Number.isFinite) && Math.abs(j.x) <= MEDIO && Math.abs(j.z) <= MEDIO).toBe(true);
    }
    console.log(`arena CPU: ${(dur / 12).toFixed(0)} s, ${(cofres / 12).toFixed(1)} cofres y ${(bajas / 12).toFixed(1)} bajas por partida`);
    expect(cofres / 12).toBeGreaterThan(3); expect(bajas / 12).toBeGreaterThan(1.5);
  });
});

describe("arena: doble salto y rodar", () => {
  const corre = (c: Cuerpo, lista: Partial<Entrada>[]) => { let p: Entrada = { ...QUIETO }, alto = 0; for (const x of lista) { const n = { ...p, ...x }; andar(c, n, p, false, PASO); p = n; alto = Math.max(alto, c.y); } return alto; };
  const lleno = (n: number, x: Partial<Entrada>) => Array.from({ length: n }, () => x);
  it("el segundo salto llega más alto y más lejos, y solo hay uno", () => {
    const a = cuerpoEn(40, -20), b = cuerpoEn(40, -20), c = cuerpoEn(40, -20), mz = 1;
    const uno = corre(a, [{ mz, salta: 1 }, ...lleno(70, { mz })]), dos = corre(b, [{ mz, salta: 1 }, ...lleno(22, { mz }), { mz, salta: 2 }, ...lleno(70, { mz })]);
    expect(uno).toBeLessThan(2.1); expect(dos).toBeGreaterThan(3.3); expect(b.z - a.z).toBeGreaterThan(2);
    const tres = corre(c, [{ mz, salta: 1 }, ...lleno(22, { mz }), { mz, salta: 2 }, ...lleno(12, { mz }), { mz, salta: 3 }, ...lleno(60, { mz })]); expect(tres).toBeCloseTo(dos, 1); expect(c.doble).toBe(false);
  });
  it("rueda hacia el lado que empuja, más bajo y gastando aguante; sin aguante no", () => {
    const c = cuerpoEn(38, 0); corre(c, [{ mx: 1, rueda: 1 }, ...lleno(14, { mx: 1 })]); expect(c.alto).toBeLessThan(1.6); expect(c.aguante).toBeCloseTo(1 - RUEDA.gasta, 1);
    corre(c, lleno(16, {})); expect(38 - c.x).toBeGreaterThan(3.2); expect(38 - c.x).toBeLessThan(6); corre(c, lleno(60, {})); expect(c.alto).toBeCloseTo(ALTURAS[0]);
    const d = cuerpoEn(38, 0); d.aguante = 0.1; corre(d, [{ rueda: 1 }]); expect(d.rueda).toBe(0);
    const p = cuerpoEn(-40, 40); corre(p, [{ mz: -1, rueda: 1 }, ...lleno(40, {})]); expect(p.z).toBeGreaterThan(0); expect(Math.abs(p.x)).toBeLessThanOrEqual(MEDIO);
  });
  it("rodando no se dispara", () => { const e = enJuego(2), a = e.jugadores[0]!; a.e = { ...a.e, rueda: 1 }; pasoArena(e); a.e = { ...a.e, tiros: 1, tira: true }; pasos(e, 0.2); expect(e.eventos.some(x => x.k === "tiro")).toBe(false); });
});

describe("arena: mapa grande", () => {
  const dentro = (x: number, y: number, z: number, r: number) => CAJAS.filter(b => y + 1.6 > b.y && y + 0.1 < b.y + b.h && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);
  it("cada cofre está apoyado en algo, fuera de las cajas y dentro del mapa", () => {
    for (const [x, z, y] of LUGARES_COFRE) { const q = [x, z, y].join(); expect(dentro(x, y, z, 0.3), q).toEqual([]); expect(Math.max(Math.abs(x), Math.abs(z)), q).toBeLessThan(MEDIO - 2); if (y) expect(CAJAS.some(b => Math.abs(b.y + b.h - y) < 0.01 && Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4), q).toBe(true); }
  });
  it("ninguna caja se sale y todos los lugares tienen cofres cerca", () => {
    for (const b of CAJAS) expect(Math.max(Math.abs(b.x) + b.w / 2, Math.abs(b.z) + b.d / 2), JSON.stringify(b)).toBeLessThanOrEqual(MEDIO);
    for (const l of LUGARES) expect(LUGARES_COFRE.filter(([x, z]) => Math.hypot(x - l.x, z - l.z) < 35).length, l.n).toBeGreaterThanOrEqual(3);
  });
  it("la torre de la obra se sube por dentro", () => {
    const c = cuerpoEn(74 - 4.2, 76 + 4.4); let p = QUIETO; const n = { ...QUIETO, mz: 1, yaw: Math.PI }; for (let i = 0; i < 150 && c.y < 4; i++) { andar(c, n, p, false, PASO); p = n; } expect(c.y).toBe(4);
  });
});

describe("arena: nave, caídas y vuelo", () => {
  const cae = (bajada: Bajada, vuelo: ModoVuelo | null = null, mas: Partial<Entrada> = {}) => {
    const e = crearArena([{ id: "a", nombre: "A", personaje: "x", cpu: false, bajada, vuelo }, { id: "b", nombre: "B", personaje: "x", cpu: false }], 3); const a = e.jugadores[0]!, b = e.jugadores[1]!;
    while (naveEn(e.ruta!, e.t).k < 0.5) pasoArena(e); a.e = { ...a.e, salta: 1, ...mas }; const t = e.t; let n = 0; pasoArena(e); expect(a.cae).toBe(2); while ((a.cae || a.vuela) && n++ < 3000) pasoArena(e); return { e, a, b, seg: (e.t - t) / 1000 };
  };
  it("van en la nave, nadie los toca y al terminar la ruta salen solos", () => {
    const e = crearArena(gente(3), 5), a = e.jugadores[0]!; pasos(e, 5); expect(a.cae).toBe(1); expect(a.y).toBe(NAVE.alto); herir(e, a, 500, null); expect(a.vivo).toBe(true); pasos(e, NAVE.seg - 1); expect(a.cae).toBeGreaterThan(1); herir(e, a, 500, null); expect(a.vivo).toBe(true); pasos(e, 14); expect(a.cae).toBe(0); expect(a.piso).toBe(true); expect(a.vida).toBe(100);
  });
  it("cada caída llega entera y en su orden: directo, escudo, rayos, paracaídas y capa", () => {
    const s = (["directo", "escudo", "rayos", "paracaidas", "capa"] as Bajada[]).map(k => { const r = cae(k); expect(r.a.piso, k).toBe(true); expect(r.a.vida, k).toBe(100); return r.seg; });
    console.log("arena caídas (s):", s.map(x => x.toFixed(1)).join(" · ")); expect(s[0]).toBeLessThan(s[1]!); expect(s[1]).toBeLessThan(s[2]!); expect(s[2]).toBeLessThan(Math.min(s[3]!, s[4]!)); // paracaídas y capa se abren a la misma altura
  });
  it("Hulk al caer avienta a quien está cerca, no a quien está lejos, y a nadie le quita vida", () => {
    for (const [lejos, pega] of [[3, true], [12, false]] as const) {
      const e = crearArena([{ id: "a", nombre: "A", personaje: "hulk", cpu: false, bajada: "directo" }, { id: "b", nombre: "B", personaje: "x", cpu: false }], 3, 0.4, false, true), [a, b] = e.jugadores as [Jugador, Jugador]; while (e.fase === "cuenta") pasoArena(e); pon(a, 40, 0, 0, 30); Object.assign(a, { cae: 2, piso: false }); pon(b, 40, lejos); pasos(e, 1.6);
      expect(a.cae).toBe(0); expect(b.vida).toBe(100); expect(b.z > lejos + 0.5).toBe(pega); expect(e.eventos.some(x => x.k === "cayo" && x.b === "directo" && x.q.length === (pega ? 1 : 0))).toBe(true);
    }
  });
  it("Iron Man termina de bajar volando y aterriza solo", () => { const { a, seg } = cae("vuelo", "propulsores"); expect(a.piso).toBe(true); expect(seg).toBeLessThan(16); });
  it("vuela con el segundo salto, se le acaba el tanque y lo recupera en el piso", () => {
    const c = cuerpoEn(40, -30); c.vuelo = "propulsores"; let p: Entrada = QUIETO; const da = (n: Entrada, s: number) => { for (let i = 0; i < s / PASO; i++) { andar(c, n, p, false, PASO); p = n; } };
    da({ ...QUIETO, salta: 1 }, 0.2); da({ ...QUIETO, salta: 2, mz: 1, pitch: 0.6 }, 1); expect(c.vuela).toBe(true); expect(c.y).toBeGreaterThan(5); const z = c.z; da({ ...QUIETO, salta: 2, mz: 1 }, 2); expect(c.z - z).toBeGreaterThan(18);
    da({ ...QUIETO, salta: 2 }, VUELO.propulsores.seg * 1.8); expect(c.vuela).toBe(false); expect(c.piso).toBe(true); expect(c.gas).toBeLessThan(0.6); da({ ...QUIETO, salta: 2 }, VUELO.propulsores.recarga); expect(c.gas).toBe(1);
    da({ ...QUIETO, salta: 3 }, 0.2); da({ ...QUIETO, salta: 4 }, 0.5); expect(c.vuela).toBe(true); da({ ...QUIETO, salta: 5, sube: 1 }, 4); expect(c.vuela).toBe(true); expect(c.y).toBeGreaterThan(20); da({ ...QUIETO, salta: 5, sube: 1 }, 12); expect(c.y).toBeLessThan(TECHO_VUELO + 3); da({ ...QUIETO, salta: 5, sube: -1 }, 14); expect(c.vuela).toBe(false); expect(c.piso).toBe(true);
  });
  it("pegarle al que vuela le gasta el tanque; quien no vuela sigue con doble salto", () => {
    const e = enJuego(), a = e.jugadores[0]!; a.vuelo = "poder"; a.vuela = true; herir(e, a, 50, null); expect(a.gas).toBeCloseTo(0.6);
    const c = cuerpoEn(40, 0); c.y = 3; c.piso = false; andar(c, { ...QUIETO, salta: 1 }, QUIETO, false, PASO); expect(c.doble).toBe(true); expect(c.vuela).toBe(false);
  });
  it("cada quien baja y vuela según quién es", () => {
    const v = [{ id: "volar", efectos: [{ tipo: "volar" }] }]; expect(vueloDe("iron-man", v)).toBe("propulsores"); expect(vueloDe("antorcha-humana", v)).toBe("fuego"); expect(vueloDe("bestia", [{ id: "salto", efectos: [{ tipo: "volar" }] }])).toBeNull(); expect(vueloDe("batman", undefined)).toBeNull();
    expect([["ciclope", false], ["hulk", false], ["capitan-america", false], ["iron-man", true], ["batman", false], ["spider-man", false], ["sonic", false]].map(([i, f]) => bajadaDe(i as string, f as boolean))).toEqual(["rayos", "directo", "escudo", "vuelo", "capa", "red", "paracaidas"]); expect(Object.keys(BAJADA).length).toBe(7);
  });
  it("doce del CPU caen en varios lugares y terminan la partida", () => {
    let dur = 0, bajas = 0; const t0 = performance.now(), aires: Bajada[] = ["paracaidas", "vuelo", "directo", "rayos"];
    for (let s = 1; s <= 4; s++) {
      const e = crearArena(gente(12, true).map((g, i) => ({ ...g, bajada: aires[i % 4]!, vuelo: i % 4 === 1 ? "propulsores" as const : null })), s); let n = 0; while (e.jugadores.some(j => j.cae) && n++ < 40 / PASO) pasoArena(e);
      const donde = e.jugadores.map(j => [Math.round(j.x / 40), Math.round(j.z / 40)].join()); console.log(e.ruta!.map(Math.round).join(), donde.join(" ")); expect(new Set(donde).size).toBeGreaterThan(4); n = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); e.eventos.length = 0; }
      expect(e.fase).toBe("fin"); dur += e.t / 1000; bajas += e.jugadores.reduce((x, j) => x + j.bajas, 0);
    }
    console.log(`arena 12 CPU: ${(dur / 4).toFixed(0)} s, ${(bajas / 4).toFixed(1)} bajas; ${((performance.now() - t0) / dur).toFixed(2)} ms de cálculo por segundo de partida`); expect(bajas / 4).toBeGreaterThan(6);
  });
});

describe("arena: poderes", () => {
  /** Uno frente al otro en el pasillo del este, con el poder listo. */
  const duelo = (clase: Clase, lejos = 8) => {
    const e = crearArena(gente(3).map(g => ({ ...g, poder: { clase } })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e);
    const [a, b, c] = e.jugadores as [Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, lejos); pon(c, -40, 30); a.carga = 1; b.carga = b.activo = 0; apunta(a, b); e.eventos.length = 0; return { e, a, b };
  };
  const usa = (e: Arena, a: Jugador, s = PASO, mas: Partial<Entrada> = {}) => { a.e = { ...a.e, ...mas, poder: a.e.poder + 1, v: e.t }; pasos(e, s); };
  it("se gasta al usarlo y tarda en volver; sin carga no pasa nada", () => {
    const { e, a, b } = duelo("rayo", 14); usa(e, a); expect(b.vida).toBe(100 - PODER.rayo.dano); expect(a.carga).toBeLessThan(0.05); expect(e.eventos.some(x => x.k === "poder" && x.q[0] === "j1")).toBe(true);
    usa(e, a); expect(b.vida).toBe(60); pasos(e, PODER.rayo.cada); usa(e, a); expect(b.vida).toBe(20); // mientras dura, se repite cada pocos segundos
    b.vida = 100; pasos(e, PODER.rayo.dura - PODER.rayo.cada); expect(a.activo).toBe(0); usa(e, a); expect(b.vida).toBe(100); pasos(e, PODER.rayo.recarga + 0.1); expect(a.carga).toBe(1); usa(e, a); expect(b.vida).toBe(60);
  });
  it("una pared tapa el rayo, la bomba y la onda", () => {
    for (const k of ["rayo", "bomba", "onda", "fuerza"] as Clase[]) { const { e, a, b } = duelo(k); pon(a, 14, 22.5); pon(b, 14, 28 + 5); a.carga = 1; apunta(a, b); usa(e, a); expect(b.vida, k).toBe(100); }
  });
  it("bomba, onda y fuerza avientan; hielo hace lento", () => {
    for (const k of ["bomba", "onda", "fuerza"] as Clase[]) { const { e, a, b } = duelo(k, 5); usa(e, a, 0.5); expect(b.vida, k).toBeLessThan(90); expect(b.z, k).toBeGreaterThan(5.8); expect(a.vida, k).toBe(100); }
    const { e, a, b } = duelo("hielo", 12); usa(e, a); expect(b.frio).toBeGreaterThan(2); b.e = { ...b.e, mz: 1, yaw: 0 }; const z = b.z; pasos(e, 1); expect(b.z - z).toBeLessThan(VEL.trota * 0.5); pasos(e, 2); expect(b.frio).toBeLessThanOrEqual(0);
  });
  it("el gancho jala al rival, o lo lleva a donde apunta", () => {
    const d = duelo("gancho", 18); usa(d.e, d.a, 1.2, { jala: true }); expect(Math.hypot(d.b.x - d.a.x, d.b.z - d.a.z)).toBeLessThan(9); expect(d.b.vida).toBeLessThan(100);
    const { e, a } = duelo("gancho"); pon(a, 14, 16); a.carga = 1; a.e = { ...a.e, mira: false, pitch: 0.12 }; usa(e, a, 1.5, { mz: 1 }); expect(a.z).toBeGreaterThan(20);
    const s = duelo("gancho").a, c = cuerpoEn(s.x, s.z, 0, "gancho"); c.carga = 1; andar(c, { ...QUIETO, pitch: 1.1, poder: 1 }, QUIETO, false, PASO); expect(c.carga).toBe(1); // al cielo no se gasta
  });
  it("vuelo sube a una azotea y rápido corre más sin cansarse", () => {
    const v = cuerpoEn(40, 0, 0, "vuelo"); v.carga = 1; let p: Entrada = QUIETO, alto = 0; const n = { ...QUIETO, poder: 1 }; for (let i = 0; i < 120; i++) { andar(v, n, p, false, PASO); p = n; alto = Math.max(alto, v.y); } expect(alto).toBeGreaterThan(4.5);
    const mide = (activo: number) => { const c = cuerpoEn(40, -30, 0, "rapido"); c.activo = activo; const m = { ...QUIETO, mz: 1, corre: true }; for (let i = 0; i < 180; i++) andar(c, m, m, false, PASO); return c; };
    expect(mide(4).z - mide(0).z).toBeGreaterThan(8); expect(mide(4).aguante).toBe(1);
  });
  it("escudo y gigante aguantan más, chico cabe donde no se cabe parado y nadie crece dentro de un techo", () => {
    const { e, b } = duelo("escudo"); b.activo = 2; herir(e, b, 40, null); expect(b.vida).toBe(90); const g = duelo("gigante"); g.b.activo = 2; herir(g.e, g.b, 40, null); expect(g.b.vida).toBe(74);
    const c = cuerpoEn(40, 0, 0, "chico"); c.carga = 1; let p: Entrada = QUIETO; const n = { ...QUIETO, poder: 1 }; for (let i = 0; i < 60; i++) { andar(c, n, p, false, PASO); p = n; } expect(c.alto).toBeCloseTo(ALTURAS[0] / 2); expect(c.talla).toBe(0.5); for (let i = 0; i < (PODER.chico.dura + 1) / PASO; i++) andar(c, n, n, false, PASO); expect(c.talla).toBe(1); expect(c.alto).toBeCloseTo(ALTURAS[0]);
  });
  it("invisible se pierde al disparar y las llamas queman solo de cerca", () => {
    const { e, a } = duelo("invisible"); usa(e, a, 0.5); expect(a.activo).toBeGreaterThan(4); a.e = { ...a.e, tiros: a.e.tiros + 1 }; pasos(e, 0.1); expect(a.activo).toBe(0);
    const f = duelo("llamas", 3); usa(f.e, f.a, 2); expect(f.b.vida).toBeLessThan(86); const l = duelo("llamas", 7); usa(l.e, l.a, 2); expect(l.b.vida).toBe(100);
  });
  it("cubierto hay que asomarse y curándose no se puede", () => {
    const { a } = duelo("rayo"); expect(APUNTA.has(a.clase)).toBe(true); const c = cuerpoEn(a.x, a.z, 0, "rayo"); c.carga = 1; andar(c, { ...QUIETO, poder: 1 }, QUIETO, true, PASO); expect(c.usos).toBe(0);
  });
  it("cada quien usa el de su ficha", () => {
    expect(poderDe("thor", [{ id: "rayo", nombre: "Rayo", efectos: [{ tipo: "electrico", color: "#bfe3ff" }] }])).toEqual({ clase: "rayo", nombre: "Rayo", color: "#bfe3ff" });
    expect(poderDe("jake", [{ id: "estirar", nombre: "E", efectos: [{ tipo: "estirar" }] }, { id: "gigante", nombre: "Jake gigante", efectos: [{ tipo: "encoger", a: 1.6 }] }]).clase).toBe("gigante");
    expect(poderDe("x", [], true).clase).toBe("onda"); expect(poderDe("x", undefined).clase).toBe("rapido"); expect(poderDe("x", [{ id: "a", nombre: "A", efectos: [{ tipo: "rayo", color: "url(x)" }] }]).color).toBe(PODER.rayo.color);
  });
  it("la CPU los usa todos", () => {
    const usos: Record<string, number> = {}; const l = (Object.keys(PODER) as Clase[]).filter(k => k !== "laser");
    for (let s = 1; s <= 50; s++) { const e = crearArena(gente(8, true).map((g, i) => ({ ...g, poder: { clase: l[(s * 8 + i) % l.length]! } })), s); let n = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) if (x.k === "poder") usos[x.c] = (usos[x.c] ?? 0) + 1; e.eventos.length = 0; } expect(e.fase).toBe("fin"); }
    console.log("arena poderes CPU en 50 partidas de ocho:", JSON.stringify(usos)); for (const k of l) expect(usos[k], k).toBeGreaterThan(0);
  }, 60000);
});

describe("arena: equipos", () => {
  /** Equipos de `tam` ya en tierra, separados; el 0 y el 1 (y así) son compañeros. */
  const equipos = (n: number, tam: number, cpu = false, nave = false, semilla = 7) => { const e = crearArena(gente(n, cpu).map((g, i) => ({ ...g, equipo: Math.floor(i / tam) })), semilla, 0.4, nave, !cpu); if (!cpu) while (e.fase === "cuenta") pasoArena(e); return e; };
  /** a y b compañeros juntos, en claro; los demás lejos. */
  const listos = (n = 4) => { const e = equipos(n, 2), [a, b, c, d] = e.jugadores as [Jugador, Jugador, Jugador, Jugador]; pon(a, 40, 38); pon(b, 41.5, 38); pon(c, 40, 46); pon(d, -40, 38); return { e, a, b, c, d }; };
  const pulsa = (j: Jugador, k: "usa" | "salta" | "tiros") => { j.e = { ...j.e, [k]: j.e[k] + 1 }; };

  it("los compañeros no se lastiman y la bala los pasa", () => {
    const { e, a, b, c } = listos(); herir(e, b, 50, a); expect(b.vida).toBe(100);
    pon(b, 40, 42); apunta(a, c); pulsa(a, "tiros"); pasoArena(e); expect(b.vida).toBe(100); expect(c.vida).toBeLessThan(100);
  });
  it("con un compañero en pie queda noqueado: se arrastra, no tira y se le acaba el tiempo", () => {
    const { e, a, c } = listos(); herir(e, a, 120, c); expect(a.vivo).toBe(true); expect(a.noq).toBe(true); expect(a.sangra).toBe(40); expect(c.bajas).toBe(0); expect(e.eventos.some(x => x.k === "noquea" && x.de === c.id)).toBe(true);
    const z = a.z, balas = a.balas.pistola; a.e = { ...a.e, mz: 1, corre: true, tira: true, salta: 1, tiros: 5, poder: 1 }; pasos(e, 2); expect(a.z - z).toBeGreaterThan(1.5); expect(a.z - z).toBeLessThan(3.2); expect(a.y).toBe(0); expect(a.balas.pistola).toBe(balas); expect(a.usos).toBe(0); expect(a.alto).toBeCloseTo(ALTURAS[2]); expect(a.sangra).toBeCloseTo(38, 0);
    herir(e, a, 25, c); expect(a.sangra).toBeCloseTo(28, 0); pasos(e, 29); expect(a.vivo).toBe(false); expect(c.bajas).toBe(1);
  });
  it("se levanta en 5 segundos con 30 de vida, y el tiempo no corre mientras", () => {
    const { e, a, b, c } = listos(); herir(e, a, 200, c); pulsa(b, "usa"); pasos(e, 4.8); expect(a.noq).toBe(true); expect(a.sangra).toBeCloseTo(40, 0); pasos(e, 0.4); expect(a.noq).toBe(false); expect(a.vida).toBe(30); expect(b.ayuda).toBeNull(); expect(c.bajas).toBe(0);
    pasos(e, 1); expect(a.alto).toBeCloseTo(ALTURAS[0]);
    herir(e, a, 200, c); expect(a.sangra).toBe(25); a.noq = false; a.vida = 30; herir(e, a, 200, c); expect(a.sangra).toBe(10); a.noq = false; a.vida = 30; herir(e, a, 200, c); expect(a.sangra).toBe(10);
  });
  it("moverse, tirar o alejarse corta el rescate y empieza de cero; un rival o alguien lejos no puede", () => {
    const { e, a, b, c } = listos(); herir(e, a, 200, c); pulsa(b, "usa"); pasos(e, 3); expect(a.levanta).toBeGreaterThan(2.9); b.e = { ...b.e, mx: 1 }; pasos(e, 0.1); expect(b.ayuda).toBeNull(); expect(a.levanta).toBe(0); b.e = { ...b.e, mx: 0 }; pasos(e, 0.3);
    pulsa(b, "usa"); pasoArena(e); expect(b.ayuda).toBe(a.id); pulsa(b, "tiros"); pasoArena(e); expect(b.ayuda).toBeNull();
    pon(c, 40, 39.5); pulsa(c, "usa"); pasoArena(e); expect(c.ayuda).toBeNull(); pon(b, 40, 44); pulsa(b, "usa"); pasoArena(e); expect(b.ayuda).toBeNull();
  });
  it("si cae el último en pie se va todo el equipo, y cada baja es de quien noqueó", () => {
    const { e, a, b, c, d } = listos(6), f = e.jugadores[4]!; pon(f, -40, -38); pon(e.jugadores[5]!, -42, -38); herir(e, a, 200, c); herir(e, b, 200, f); expect([a.vivo, b.vivo]).toEqual([false, false]); expect([a.lugar, b.lugar]).toEqual([3, 3]); expect([c.bajas, f.bajas]).toEqual([1, 1]);
    pasoArena(e); expect(e.fase).toBe("juego"); herir(e, d, 200, f); herir(e, c, 200, f); pasoArena(e); expect(e.fase).toBe("fin"); expect(e.ganador).toBe(f.id); expect([c.lugar, d.lugar, f.lugar, e.jugadores[5]!.lugar]).toEqual([2, 2, 1, 1]); expect(f.bajas).toBe(3);
  });
  it("lo mata la zona o un tercero: la baja sigue siendo de quien lo noqueó", () => { const { e, a, c } = listos(6), f = e.jugadores[4]!; herir(e, a, 200, c); herir(e, a, 300, f); expect(a.vivo).toBe(false); expect([c.bajas, f.bajas]).toEqual([1, 0]); });
  it("sin equipos nadie queda noqueado", () => { const e = enJuego(3), [a, b] = e.jugadores as [Jugador, Jugador]; herir(e, a, 200, b); expect(a.vivo).toBe(false); expect(a.lugar).toBe(3); expect(b.bajas).toBe(1); });
  it("noqueado en el aire cae al piso y suelta lo que hacía", () => { const c = cuerpoEn(40, 38, 12, "gigante"); Object.assign(c, { piso: false, vuelo: "propulsores", vuela: true, talla: 1.6, activo: 3 }); tumbar(c); for (let i = 0; i < 180; i++) andar(c, QUIETO, QUIETO, false, PASO); expect([c.y, c.piso, c.vuela, c.talla]).toEqual([0, true, false, 1]); });
  it("el CPU juega en equipo: noquea, levanta y termina", () => {
    let noq = 0, lev = 0, junta = 0, veces = 0; const segs: number[] = [];
    for (const [tam, s] of [[2, 3], [3, 4], [4, 5], [2, 6]] as const) {
      const e = equipos(12, tam, true, true, s); let n = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) { if (x.k === "noquea") noq++; if (x.k === "levanta") lev++; } e.eventos.length = 0; if (n % 60 === 0 && e.t > 30000) for (const j of e.jugadores) { const o = e.jugadores.find(x => x !== j && x.equipo === j.equipo && x.vivo); if (j.vivo && o) { veces++; if (Math.hypot(o.x - j.x, o.z - j.z) < 25) junta++; } } }
      expect(e.fase).toBe("fin"); segs.push(Math.round(e.t / 1000)); const g = e.jugadores.find(j => j.id === e.ganador); if (g) expect(e.jugadores.filter(j => j.lugar === 1).every(j => j.equipo === g.equipo)).toBe(true); expect(e.jugadores.every(j => j.lugar >= 1 && j.lugar <= 12 / tam)).toBe(true);
    }
    console.log(`arena equipos CPU: ${noq} noqueos, ${lev} levantados, juntos ${Math.round(junta / veces * 100)} %, duran ${segs}`); expect(noq).toBeGreaterThan(8); expect(lev).toBeGreaterThan(2); expect(junta / veces).toBeGreaterThan(0.5); expect(NOQUEO.levanta).toBe(5);
  }, 60000);
});

describe("arena: transformaciones", () => {
  /** `a` con su forma lista y `b` enfrente. */
  const duelo = (forma: Forma, lejos = 10, clase: Clase = "rapido") => {
    const e = crearArena(gente(4).map((g, i) => ({ ...g, poder: { clase }, forma: i ? null : forma })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e);
    const [a, b, c, d] = e.jugadores as [Jugador, Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, lejos); pon(c, -40, 30); pon(d, -40, -30); a.furia = 1; e.eventos.length = 0; return { e, a, b, c, d };
  };
  const poder = (e: Arena, a: Jugador, s = PASO) => { a.e = { ...a.e, poder: a.e.poder + 1, v: e.t }; pasos(e, s); };
  const fuera = (e: Arena, j: Jugador, z: number) => { pasos(e, 0.4); pon(j, 40, z); }; // deja pasar la entrada
  it("el medidor se llena jugando; sin llenarse, el botón usa el poder normal", () => {
    const { e, a, b } = duelo("odin"); a.furia = 0; herir(e, b, 40, a); const hizo = a.furia; expect(hizo).toBeGreaterThan(0.2); herir(e, a, 40, b); expect(a.furia).toBeGreaterThan(hizo); expect(b.furia).toBe(0);
    a.furia = 0.5; a.carga = 1; poder(e, a); expect(a.puesta).toBe(0); expect(a.usos).toBe(1); a.furia = 0; pasos(e, 10); expect(a.furia).toBeCloseTo(10 * FURIA.seg, 2);
  });
  it("dura lo suyo, avisa al empezar y al acabar, y deja cansado", () => {
    const { e, a } = duelo("hulk"); poder(e, a); expect(a.puesta).toBeCloseTo(FORMA.hulk.dura, 1); expect(a.furia).toBe(0); expect(a.usos).toBe(0); pasos(e, FORMA.hulk.dura + 0.05); expect(a.puesta).toBe(0); expect(a.agota).toBeGreaterThan(CANSADO - 0.2);
    expect(e.eventos.filter(x => x.k === "forma").map(x => x.k === "forma" && x.si)).toEqual([true, false]);
    a.e = { ...a.e, mz: 1, corre: true, salta: a.e.salta + 1 }; pasos(e, 0.8); expect(a.piso).toBe(true); expect(Math.hypot(a.vx, a.vz)).toBeLessThan(VEL.camina + 0.2); pasos(e, 1.8); expect(Math.hypot(a.vx, a.vz)).toBeGreaterThan(VEL.trota);
  });
  it("pegarle le quita tiempo", () => { const { e, a, b } = duelo("odin"); poder(e, a); const t = a.puesta; herir(e, a, 50, b); expect(t - a.puesta).toBeCloseTo(50 * POR_DANO); expect(a.furia).toBe(0); });
  it("Hulk golpea de cerca y de frente, no dispara, salta más y las balas le hacen la mitad", () => {
    const { e, a, b, c } = duelo("hulk", 3); poder(e, a); fuera(e, b, 3); pon(a, 40, 0); const balas = a.balas.pistola; a.e = { ...a.e, tira: true }; pasoArena(e); expect(b.vida).toBe(100 - FORMA.hulk.ataque!.dano); expect(a.balas.pistola).toBe(balas); expect(a.talla).toBeGreaterThan(1.1);
    pasos(e, 0.5); expect(b.vida).toBe(78); pon(b, 40, -3); pon(c, 40, 6); pasos(e, 1); expect([b.vida, c.vida]).toEqual([78, 100]); // detrás y lejos, no
    a.e = { ...a.e, tira: false, salta: a.e.salta + 1 }; let alto = 0; for (let i = 0; i < 90; i++) { pasoArena(e); alto = Math.max(alto, a.y); } expect(alto).toBeGreaterThan(5);
    const v = a.vida; pon(c, -40, 30); pon(a, 40, 0); pon(b, 40, 12); apunta(b, a); b.e = { ...b.e, tiros: b.e.tiros + 1 }; pasoArena(e); expect(v - a.vida).toBeGreaterThan(8); expect(v - a.vida).toBeLessThanOrEqual(ARMAS.pistola.dano * 0.75);
  });
  it("una pared tapa el golpe y el fuego", () => { for (const f of ["hulk", "fuego"] as Forma[]) { const { e, a, b } = duelo(f); poder(e, a); pasos(e, 0.4); a.vuela = false; pon(a, 14, 22.5); pon(b, 14, 33); a.e = { ...a.e, tira: true }; pasos(e, 0.1); expect(b.vida, f).toBe(100); } });
  it("el rayo de Odín salta a dos más, vuela sin gastar tanque y no se cura", () => {
    const { e, a, b, c, d } = duelo("odin", 14, "rayo"); a.vuelo = "martillo"; poder(e, a); pon(c, 44, 18); pon(d, 40, 22); apunta(a, b); poder(e, a); expect([b.vida, c.vida, d.vida]).toEqual([100 - PODER.rayo.dano, 100 - CADENA.dano, 100 - CADENA.dano]);
    a.vida = 50; a.botiquines = 1; a.e = { ...a.e, cura: a.e.cura + 1, salta: a.e.salta + 1 }; pasos(e, 0.1); a.e = { ...a.e, salta: a.e.salta + 1 }; pasos(e, 1.5); expect(a.curaHasta).toBe(0); expect(a.vuela).toBe(true); expect(a.gas).toBe(1);
  });
  it("la Antorcha solo vuela en llamas, lanza fuego, quema de cerca y el hielo la apaga", () => {
    const { e, a, b, c } = duelo("fuego", 14, "hielo"); a.e = { ...a.e, salta: 1 }; pasos(e, 0.2); a.e = { ...a.e, salta: 2 }; pasos(e, 0.1); expect(a.vuela).toBe(false); pasos(e, 1.5);
    poder(e, a, 0.5); expect(a.vuela).toBe(true); expect(a.y).toBeGreaterThan(1); a.vuela = false; pon(a, 40, 0); apunta(a, b); a.e = { ...a.e, tira: true, v: e.t }; pasoArena(e); expect(b.vida).toBe(100 - FORMA.fuego.ataque!.dano); a.e = { ...a.e, tira: false }; pon(c, 42, 0); pasos(e, 1.1); expect(c.vida).toBeLessThan(93);
    pon(b, 40, 14); b.carga = 1; apunta(b, a); poder(e, b); pasos(e, 0.05); expect(a.puesta).toBe(0); expect(a.agota).toBeGreaterThan(0); expect(a.vuelo).toBeNull();
  });
  it("noqueado se le quita, y no se puede desde la escalera ni curándose", () => { const c = cuerpoEn(40, 38, 0, "rapido"); Object.assign(c, { forma: "hulk", furia: 1 }); andar(c, { ...QUIETO, poder: 1 }, QUIETO, true, PASO); expect(c.puesta).toBe(0); andar(c, { ...QUIETO, poder: 1 }, QUIETO, false, PASO); expect(c.puesta).toBeGreaterThan(0); tumbar(c); expect([c.puesta, c.talla]).toEqual([0, 1]); });
  it("cada quien en lo suyo", () => { expect(["hulk", "bruce-banner", "thor", "antorcha-humana", "hulkbuster", "iron-man", "constructor"].map(formaDe)).toEqual(["hulk", "hulk", "odin", "fuego", null, null, null]); });
  it("la CPU se transforma y ninguna forma gana de más", () => {
    const veces: Record<string, number> = {}, gana: Record<string, number> = { hulk: 0, odin: 0, fuego: 0, nada: 0 }, N = 40; let segs = 0;
    for (let s = 1; s <= N; s++) {
      const F: (Forma | null)[] = ["hulk", "odin", "fuego", null, null, null, null, null], e = crearArena(gente(8, true).map((g, i) => { const f = F[(i + s) % 8]!; return { ...g, forma: f, poder: { clase: "rayo" as Clase } }; }), s); let n = 0;
      while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) if (x.k === "forma" && x.si) veces[x.f] = (veces[x.f] ?? 0) + 1; e.eventos.length = 0; } expect(e.fase).toBe("fin"); segs += e.t / 1000; const g = e.jugadores.find(j => j.id === e.ganador); if (g) gana[g.forma ?? "nada"]!++;
    }
    console.log(`arena formas CPU en ${N} partidas: ${JSON.stringify(veces)} · ganan ${JSON.stringify(gana)} (parejo sería ${N / 8} cada forma) · ${Math.round(segs / N)} s`); for (const f of ["hulk", "odin", "fuego"]) { expect(veces[f], f).toBeGreaterThan(3); expect(gana[f], f).toBeLessThan(N / 3); }
  }, 60000);
});

describe("arena: armas de héroe", () => {
  /** `a` trae el arma y ve a `b`; `c` y `d` esperan lejos. */
  const duelo = (arma: HeroeId, lejos = 12, personaje = "iron-man") => {
    const e = crearArena(gente(4).map((g, i) => ({ ...g, personaje: i ? "iron-man" : personaje, equipo: i === 3 ? 0 : i })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e);
    const [a, b, c, d] = e.jugadores as [Jugador, Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, lejos); pon(c, -40, 30); pon(d, -40, -30); e.sueltas = [{ id: 99, x: 41, y: 0, z: 0, arma, usos: 0, caja: true }];
    a.balas.pistola = 0; a.e = { ...a.e, usa: 1 }; pasos(e, 0.4); a.balas.pistola = 12; apunta(a, b); a.e.mira = false; a.pone = 0; e.eventos.length = 0; return { e, a, b, c, d };
  };
  const tira = (e: Arena, a: Jugador, s = PASO, mas: Partial<Entrada> = {}) => { a.e = { ...a.e, ...mas, tiros: a.e.tiros + 1, v: e.t }; pasos(e, s); };
  it("sale una caja por fase, a cielo abierto y dentro del círculo que sigue", () => {
    for (let s = 1; s <= 12; s++) { const e = crearArena(gente(2), s); expect(e.sueltas).toHaveLength(1); for (const j of e.jugadores) j.cae = 1; const armas = new Set<string>(); while (e.zona.r1 > 0) { e.t = Math.max(e.t, e.zona.hasta); const z = e.zona; e.fase = "juego"; for (const j of e.jugadores) Object.assign(j, { vida: 1e9, cae: 0, vuela: false }); pasoArena(e); if (e.sueltas.length > z.fase + 1) break; }
      expect(e.sueltas).toHaveLength(6); for (const c of e.sueltas) { armas.add(c.arma); expect(CAJAS.some(b => Math.abs(c.x - b.x) < b.w / 2 && Math.abs(c.z - b.z) < b.d / 2)).toBe(false); } expect(armas.size).toBe(6); }
  });
  it("el Mjolnir golpea de cerca; apuntando se lanza, pega al llegar y mientras regresa no hay arma", () => {
    const { e, a, b } = duelo("martillo", 2.5); expect(a.arma).toBe("martillo"); expect(e.sueltas).toHaveLength(0); tira(e, a); expect(b.vida).toBe(100 - MAZAZO.dano); expect(a.balas.martillo).toBe(40);
    pasos(e, 1); pon(b, 40, 20); b.vida = 100; apunta(a, b); pasos(e, 0.2); tira(e, a); expect(b.vida).toBe(100); expect(a.balas.martillo).toBe(39); pasos(e, 0.6); expect(b.vida).toBe(100 - HEROE.martillo.dano);
    a.e = { ...a.e, arma: 1 }; a.e = { ...a.e, arma: 0 }; tira(e, a, 0.1); expect(a.balas.martillo).toBe(39); expect(a.fuera).toBeGreaterThan(0); pasos(e, 1); expect(a.fuera).toBe(0); tira(e, a); expect(a.balas.martillo).toBe(38);
  });
  it("con el arma en el aire, el cambio espera a que regrese; al último lanzamiento se acaba", () => {
    const { e, a, b } = duelo("martillo", 20); a.balas.martillo = 1; a.e.arma = 4; pasos(e, 0.1); apunta(a, b); pasos(e, 0.2); tira(e, a); a.e = { ...a.e, arma: 0 }; pasos(e, 0.1); expect(a.arma).toBe("martillo"); pasos(e, 1.2); expect(a.arma).toBe("pistola"); expect(a.armas).toEqual(["pistola"]);
  });
  it("el Rompetormentas avisa un segundo, quieto, y cae en 4 m; si lo avientan no gasta", () => {
    const { e, a, b, c } = duelo("hacha", 15); pon(c, 42.5, 15); a.pone = 1; apunta(a, b); pasos(e, 0.2); const x = a.x; tira(e, a, 0.9, { mx: 1 }); expect(b.vida).toBe(100); expect(Math.abs(a.x - x)).toBeLessThan(0.3); pasos(e, 0.15); expect([b.vida, c.vida]).toEqual([40, 40]); expect(a.balas.hacha).toBe(39);
    a.e.mx = 0; pasos(e, 1.2); apunta(a, b); tira(e, a, 0.3); aventar(e, a, 3, 3, 0); pasos(e, 1.2); expect(b.vida).toBe(40); expect(a.balas.hacha).toBe(39);
  });
  it("el escudo frena de frente y no por la espalda, no deja tirar y se rompe", () => {
    const { e, a, b } = duelo("broquel", 10); a.e.mira = true; pasos(e, 0.4); herir(e, a, 50, b); expect(a.vida).toBe(100); expect(a.balas.broquel).toBe(50); a.e.yaw += Math.PI; herir(e, a, 10, b); expect(a.vida).toBe(90); a.e.yaw -= Math.PI;
    a.e.mira = false; pasos(e, 0.4); herir(e, a, 10, b); expect(a.vida).toBe(80); a.e.mira = true; pasos(e, 0.4); herir(e, a, 60, b); expect(a.vida).toBe(70); expect(a.armas).toEqual(["pistola"]); expect(e.eventos.some(x => x.k === "frena" && x.roto)).toBe(true);
  });
  it("lanzado rebota en dos rivales y nunca en su equipo", () => {
    const { e, a, b, c, d } = duelo("broquel", 14); pon(c, 45, 18); pon(d, 40, 17); apunta(a, b); pasos(e, 0.3); tira(e, a, 1); expect([b.vida, c.vida, d.vida]).toEqual([75, 75, 100]); expect(a.balas.broquel).toBe(100);
  });
  it("la de su dueño no se gasta ni se cae", () => {
    expect([usosDe("martillo"), usosDe("broquel")]).toEqual([40, 100]);
    const { e, a, b } = duelo("martillo", 12, "thor"); a.balas.martillo = 3; pasos(e, 0.1); expect(a.balas.martillo).toBe(40); a.equipo = 9; herir(e, a, 500, b); expect(a.vivo).toBe(false); expect(e.sueltas.some(s => s.arma === "martillo")).toBe(false);
  });
  it("un poder grande a la vez: transformado no la usa", () => {
    const { e, a } = duelo("martillo"); Object.assign(a, { forma: "odin", furia: 1 }); a.e = { ...a.e, poder: 1 }; pasos(e, 0.2); expect(a.puesta).toBeGreaterThan(0); expect(a.arma).toBe("pistola"); a.e = { ...a.e, arma: 4 }; pasos(e, 0.2); expect(a.arma).toBe("pistola"); expect(a.armas).toContain("martillo");
  });
  it("la CPU las busca y las usa, y tenerlas no decide sola la partida", () => {
    const usa: Record<string, number> = {}, N = 30; let toma = 0, gana = 0, segs = 0, dano = 0;
    for (let s = 1; s <= N; s++) { const e = crearArena(gente(8, true), s), tuvo = new Set<string>(); let n = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) { if (x.k === "toma") { toma++; tuvo.add(x.j); } if (x.k === "heroe") usa[x.arma + " " + x.h] = (usa[x.arma + " " + x.h] ?? 0) + 1; if (x.k === "frena") dano += x.n; } e.eventos.length = 0; } expect(e.fase).toBe("fin"); segs += e.t / 1000; if (e.ganador && tuvo.has(e.ganador)) gana++; }
    console.log(`arena armas de héroe, CPU en ${N} partidas: ${toma} recogidas · ${JSON.stringify(usa)} · frenó ${dano} · gana quien tuvo una ${gana} · ${Math.round(segs / N)} s`); expect(toma).toBeGreaterThan(N); for (const k of ["martillo lanza", "hacha rayo", "broquel lanza"]) expect(usa[k], k).toBeGreaterThan(3);
  }, 60000);
});

describe("arena: disparo propio, mochila y accesorios", () => {
  const duelo = (lejos = 12, mas: object = {}) => { const e = crearArena(gente(3).map((g, i) => ({ ...g, ...(i ? {} : mas) })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e); const [a, b, c] = e.jugadores as [Jugador, Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, lejos); pon(c, -40, 30); e.sueltas = []; e.cofres = []; return { e, a, b, c }; };
  const tira = (e: Arena, a: Jugador, s = PASO, mas: Partial<Entrada> = {}) => { a.e = { ...a.e, ...mas, tiros: a.e.tiros + 1, v: e.t }; pasos(e, s); };
  const abre = (e: Arena, a: Jugador, arma: "fusil" | "escopeta" | "precision", extra: "botiquin" | "escudo" | "batarang" | "pym") => { e.cofres = [{ x: a.x, y: a.y, z: a.z + 1, arma, extra, abierto: false }]; a.e = { ...a.e, usa: a.e.usa + 1 }; pasos(e, PASO); };
  const saca = (e: Arena, a: Jugador, i: number) => { a.e = { ...a.e, arma: i }; pasos(e, 0.4); };
  it("cada quien dispara con lo suyo y quien no tiene con qué lleva pistola y mochila", () => {
    const f = (tipo: string, desde?: string, id = "x") => [{ id, nombre: "Suyo", efectos: [{ tipo, desde, color: "#ff0000" }] }];
    expect(propioDe("iron-man", f("rayo", "mano_der"))).toEqual({ tipo: "rayo", de: "mano", nombre: "Suyo", color: "#ff0000" }); expect(propioDe("ciclope", f("rayo", "cabeza"))?.de).toBe("ojos"); expect(propioDe("ciclope-visor", undefined)?.de).toBe("ojos"); expect(propioDe("thor", undefined)?.de).toBe("martillo"); expect(propioDe("batman", undefined)?.tipo).toBe("bate");
    expect(propioDe("punisher", f("disparo"))).toBeNull(); expect(propioDe("darth-vader", f("hechizo"))).toBeNull(); expect([propioDe("iron-man", undefined), propioDe("han-solo", undefined), null].map(llevaMochila)).toEqual([false, true, true]);
    expect([cableDe("spider-man"), cableDe("batman"), cableDe("hulk")]).toEqual(["red", "cable", null]);
  });
  it("sin mochila carga dos; con mochila, cinco", () => {
    const { e, a } = duelo(12, { mochila: false }); expect(a.cupo).toBe(CUPO.sin); abre(e, a, "fusil", "botiquin"); abre(e, a, "escopeta", "batarang"); expect(a.armas).toEqual(["pistola", "fusil", "escopeta"]); expect(a.escudo).toBe(50); // no le cabe el batarang: escudo
    abre(e, a, "precision", "botiquin"); expect(a.armas).toEqual(["pistola", "escopeta", "precision"]); expect(a.arma).toBe("pistola"); // deja la más vieja que no trae en la mano
    a.arma = "pistola"; e.sueltas = [{ id: 9, x: 40, y: 0, z: 1, arma: "martillo", usos: 0, caja: true }]; e.cofres = []; a.e = { ...a.e, usa: a.e.usa + 1 }; pasos(e, PASO); expect(a.armas).toEqual(["pistola", "precision", "martillo"]);
    const m = duelo(12, { mochila: true }); abre(m.e, m.a, "fusil", "batarang"); abre(m.e, m.a, "escopeta", "pym"); abre(m.e, m.a, "precision", "pym"); expect(m.a.armas).toHaveLength(6); expect([m.a.balas.batarang, m.a.balas.pym]).toEqual([BATARANG.trae, PYM.tope]);
  });
  it("el batarang corrige hacia el rival, le corta la curación y se acaba", () => {
    const { e, a, b } = duelo(20); a.armas.push("batarang"); a.balas.batarang = 2; saca(e, a, 7); apunta(a, b); pasos(e, 0.3); a.e.yaw += 0.09; Object.assign(b, { vida: 90, botiquines: 1 }); b.e = { ...b.e, cura: 1 }; pasos(e, 0.1); expect(b.curaHasta).toBeGreaterThan(0);
    tira(e, a); expect(b.vida).toBe(60); expect(b.curaHasta).toBe(0); a.e.yaw += 0.4; pasos(e, 0.8); tira(e, a); expect(b.vida).toBe(60); pasos(e, 1); expect(a.armas).toEqual(["pistola"]); expect(a.arma).toBe("pistola");
  });
  it("Pym encoge o agranda, se pasa y no se junta con transformarse", () => {
    const { e, a, b } = duelo(); a.armas.push("pym"); a.balas.pym = 3; saca(e, a, 8); tira(e, a, 0.6); expect(a.talla).toBe(0.5); a.e.mira = true; tira(e, a, 1); expect(a.talla).toBe(1.35); const v = a.vida; herir(e, a, 20, b); expect(a.vida).toBeCloseTo(v - 13); expect(vistaDe(e, []).j[0]!.py).toBeGreaterThan(6);
    pasos(e, PYM.dura + 0.5); expect(a.talla).toBe(1); expect(a.pym === 0).toBe(true); tira(e, a, 0.2); Object.assign(a, { forma: "odin", furia: 1 }); a.e = { ...a.e, poder: a.e.poder + 1 }; pasos(e, 0.1); expect(a.pym).toBe(0);
  });
  it("se columpia: avanza más que corriendo, no toca el piso ni atraviesa cajas, y sin nada alto le queda el segundo salto", () => {
    let hechos = 0, sin = 0; const largos: number[] = [];
    for (const [x, z] of LUGARES.map(l => [l.x, l.z] as const)) for (let k = 0; k < 12; k++) {
      const c = cuerpoEn(x + Math.cos(k * 2) * 12, z + Math.sin(k * 2) * 12); c.cable = true; const dentro = () => CAJAS.some(b => Math.abs(c.x - b.x) < b.w / 2 + 0.3 && Math.abs(c.z - b.z) < b.d / 2 + 0.3 && c.y < b.y + b.h - 0.6 && c.y + c.alto > b.y + 0.05); if (dentro()) continue;
      let p: Entrada = { ...QUIETO, yaw: k * 0.52, mz: 1 }, n = { ...p, salta: 1 }; const anda = (s: number) => { for (let i = 0; i < s / PASO; i++) { andar(c, n, p, false, PASO); p = n; } }; anda(0.35); if (c.piso || c.trepa || !agarre(c, n)) { sin++; continue; }
      n = { ...n, salta: 2 }; anda(PASO); expect(c.cuelga).not.toBeNull(); expect(c.doble).toBe(false); const x0 = c.x, z0 = c.z; let t = 0; while (c.cuelga && t < 4) { anda(PASO); t += PASO; expect(dentro()).toBe(false); expect(Number.isFinite(c.x + c.y + c.z)).toBe(true); } expect(t).toBeLessThan(2.8); hechos++; largos.push(Math.hypot(c.x - x0, c.z - z0) / t);
    }
    largos.sort((a, b) => a - b); console.log(`arena columpio: ${hechos} de ${hechos + sin} lugares, ${largos[largos.length >> 1]!.toFixed(1)} m/s a la mitad, de ${largos[0]!.toFixed(1)} a ${largos[largos.length - 1]!.toFixed(1)}`); expect(hechos).toBeGreaterThan(20); expect(largos[largos.length >> 1]).toBeGreaterThan(VEL.corre);
    const c = cuerpoEn(40, 38); c.cable = true; andar(c, { ...QUIETO, salta: 1 }, QUIETO, false, PASO); for (let i = 0; i < 15; i++) andar(c, { ...QUIETO, salta: 1 }, { ...QUIETO, salta: 1 }, false, PASO); if (!agarre(c, QUIETO)) { andar(c, { ...QUIETO, salta: 2 }, { ...QUIETO, salta: 1 }, false, PASO); expect(c.doble).toBe(true); }
  });
  it("la CPU usa todo y la mochila no decide la partida", () => {
    let pym = 0, bat = 0, cuelga = 0, con = 0; const N = 40; for (let s = 1; s <= N; s++) { const e = crearArena(gente(8, true).map((g, i) => ({ ...g, mochila: i % 2 === 0, cable: i % 4 === 1 })), s); let n = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) { if (x.k === "pym") pym++; if (x.k === "tiro" && x.arma === "batarang") bat++; } e.eventos.length = 0; cuelga += e.jugadores.filter(j => j.cuelga).length * PASO; for (const j of e.jugadores) if (j.armas.length - 1 > j.cupo) throw new Error("de más"); } expect(e.fase).toBe("fin"); if (Number(e.ganador?.slice(1)) % 2 === 0) con++; }
    console.log(`arena accesorios, CPU en ${N} partidas: ${pym} Pym · ${bat} batarangs · ${Math.round(cuelga)} s colgados · gana quien trae mochila ${con}`); expect(pym).toBeGreaterThan(5); expect(bat).toBeGreaterThan(10); expect(cuelga).toBeGreaterThan(5); expect(con).toBeGreaterThan(8); expect(con).toBeLessThan(32);
  }, 60000);
});

describe("arena: lo que llega de la red", () => {
  const bien = { ...QUIETO, tira: 1, mira: 0, corre: 0 } as unknown as Record<string, unknown>;
  it("solo pasa lo válido", () => {
    expect(leerEntrada(bien)?.tira).toBe(true);
    for (const mal of [{ mx: 5 }, { yaw: NaN }, { pitch: "1" }, { arma: 12 }, { obj: 300 }, { bolsa: -1 }, { arma: 1.5 }, { postura: 3 }, { tiros: 1.5 }, { poder: -2 }, { rueda: 0.5 }, { salta: -1 }, { sube: 2 }, { v: Infinity }]) expect(leerEntrada({ ...bien, ...mal })).toBeNull();
    expect(leerHola({ nombre: "<b>Ana\n", personaje: "thor" })).toEqual({ nombre: "bAna", personaje: "thor" }); expect(leerHola({ nombre: "Ana", personaje: "../x" })).toBeNull();
  });
  it("el estado cabe de sobra en un mensaje", () => { expect(JSON.stringify(vistaDe(enJuego(12), [])).length).toBeLessThan(9000); });
});

describe("arena: ritmo de la partida", () => {
  it("nadie dispara ni usa su poder hasta abrir una caja, tampoco al caer", () => {
    const e = crearArena(gente(2).map(g => ({ ...g, poder: { clase: "rayo" as Clase } })), 7, 0.4, false); while (e.fase === "cuenta") pasoArena(e);
    const [a, b] = e.jugadores as [Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, 12); a.carga = 1; apunta(a, b); a.e = { ...a.e, tiros: 1, tira: true, poder: 1, v: e.t }; pasos(e, 1);
    expect(b.vida).toBe(100); expect(a.usos).toBe(0); expect(a.balas.pistola).toBe(12); expect(vistaDe(e, []).j[0]!.li).toBe(false);
    const c = e.cofres[0]!; pon(a, c.x + 1.6, c.z, 0, c.y); a.e = { ...a.e, tira: false, usa: 1 }; pasoArena(e); expect(a.listo).toBe(true); pon(a, 40, 0); a.arma = "pistola"; pasos(e, 0.5); apunta(a, b); a.e = { ...a.e, tiros: 2, v: e.t }; pasoArena(e); expect(b.vida).toBeLessThan(100);
  });
  it("solo poderes: pegan menos y empiezan con medio escudo; la caída y la clásica no cambian", () => {
    const con = (reglas: string, piso = false) => { const e = crearArena(gente(2), 7, 0.4, false, false, leerReglas(reglas)), [a, b] = e.jugadores as [Jugador, Jugador], total = () => b.vida + b.escudo, antes = total(); b.salvo = 0; herir(e, b, 20, piso ? null : a, false, piso); return [antes - b.vidaMax, antes - total()]; };
    const s = con("dia.poderes"); expect(s[0]).toBe(SOLO_PODERES.escudo); expect(s[1]).toBeCloseTo(20 * SOLO_PODERES.dano); expect(con("dia.poderes", true)[1]).toBeCloseTo(20); expect(con("dia.todo")).toEqual([0, 20]);
  });
  it("doce del CPU sin armas buscan caja antes de pelear", () => {
    let primera = 0, dur = 0; const N = 6; for (let s = 1; s <= N; s++) { const e = crearArena(gente(12, true), s); let n = 0, t = 0; while (e.fase !== "fin" && n++ < 620 / PASO) { pasoArena(e); for (const x of e.eventos) if (x.k === "dano" && x.de) { t ||= e.t; expect(e.jugadores.find(j => j.id === x.de)!.listo).toBe(true); } e.eventos.length = 0; } expect(e.fase).toBe("fin"); primera += t / 1000; dur += e.t / 1000; }
    console.log(`arena 12 CPU: primer daño a los ${(primera / N).toFixed(0)} s, partida de ${(dur / N).toFixed(0)} s`); expect(primera / N).toBeGreaterThan(10);
  });
  const ciclope = () => { const e = crearArena(gente(2).map(g => ({ ...g, poder: { clase: "laser" as Clase } })), 7, 0.4, false, true); while (e.fase === "cuenta") pasoArena(e); const [a, b] = e.jugadores as [Jugador, Jugador]; pon(a, 40, 0); pon(b, 40, 14); a.carga = 1; apunta(a, b); return { e, a, b }; };
  it("el rayo de Cíclope se prende y se apaga, pega mientras dura y se recarga", () => {
    const { e, a, b } = ciclope(); a.e = { ...a.e, poder: 1, v: e.t }; pasos(e, 1); expect(b.vida).toBeLessThan(65); expect(b.vida).toBeGreaterThan(35); a.e = { ...a.e, poder: 2 }; pasoArena(e); expect(a.activo).toBe(0); const v = b.vida, q = a.carga; expect(q).toBeGreaterThan(0.97); pasos(e, 0.5); expect(b.vida).toBe(v);
    b.vida = 1e6; a.e = { ...a.e, poder: 3 }; pasos(e, PODER.laser.dura + 0.5); expect(a.activo).toBe(0); expect(a.carga).toBeLessThan(0.05); pasos(e, 5); expect(a.carga).toBeLessThan(0.05); a.e = { ...a.e, recarga: a.e.recarga + 1 }; pasos(e, LASER.recarga + 0.1); expect(a.carga).toBe(1);
  });
  it("su segundo salto lo lanza al cielo y gasta impulso, no rayo; sin impulso, salta normal", () => {
    const alto = (impulso: number) => { const c = cuerpoEn(40, 0, 0, "laser"); c.impulso = impulso; let p: Entrada = QUIETO, y = 0; for (let i = 0; i < 200; i++) { const n = { ...QUIETO, salta: i < 12 ? 1 : 2 }; andar(c, n, p, false, PASO); p = n; y = Math.max(y, c.y); } return { y, c }; };
    const m = alto(1); expect(m.y).toBeGreaterThan(14); expect(m.c.impulso).toBeLessThan(0.95); expect(m.c.carga).toBe(0.5); expect(alto(0).y).toBeLessThan(5);
  });
});
