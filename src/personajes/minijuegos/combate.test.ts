// Controles nuevos de ALVacío (Elías, 24 dic 2026): salto suave y encadenado, golpe rápido, agarre, poderes, equipos y escenarios.
import { describe, expect, it } from "vitest";
import { colocar, crearCuarto, duraSalto, entrar, mandar, pasoCuarto, type ConfigCuarto, type EventoCuarto, type Mando } from "./cuarto";
import { avisa, climaEnPista, ESCENARIOS, escenarioDeRonda, hayPisoEn, losasDe, puesta, salidas, vientoEn, type IdEscenario } from "./escenarios";
import { bandos, crearPlataforma, repartir } from "./plataforma";
import { crearRival, pensarVacio } from "./rivales";
import { rasgosDe } from "./rasgos";
import { validarDeCelular } from "./canal";

const PELEA: Partial<ConfigCuarto> = { forma: "plataforma", radio: 7.5, reaparecer: false, sinVuelo: true, empuje: 5.5, golpesKo: 99, saltos: 2, agil: true, agarre: true, combate: true };
const PASO = 1000 / 60;
function dos(cfg: Partial<ConfigCuarto> = {}) {
  const e = crearCuarto({ ...PELEA, ...cfg }), a = entrar(e, "a"), b = entrar(e, "b");
  Object.assign(a, { x: 0, z: 0, rot: 0 }); Object.assign(b, { x: 0, z: 1.4, rot: Math.PI });
  const corre = (ms: number, ma: Partial<Mando> = {}, mb: Partial<Mando> = {}) => {
    const ev: EventoCuarto[] = [];
    for (let t = 0; t < ms; t += PASO) {
      const boton = t === 0;
      mandar(e, "a", { x: ma.x ?? 0, z: ma.z ?? 0, ...(boton ? ma : {}) }); mandar(e, "b", { x: mb.x ?? 0, z: mb.z ?? 0, ...(boton ? mb : {}) });
      ev.push(...pasoCuarto(e, PASO));
    }
    return ev;
  };
  return { e, a, b, corre };
}

describe("salto", () => {
  it("cae más despacio de lo que sube y dura cerca de un segundo", () => {
    const { a, corre } = dos();
    corre(PASO, { saltar: true });
    let sube = 0, baja = 0;
    while (!a.enPiso && sube + baja < 200) { const y = a.y; corre(PASO); if (a.y > y) sube++; else baja++; }
    expect(baja).toBeGreaterThan(sube);
    expect((sube + baja) / 60).toBeCloseTo(duraSalto(crearCuarto(PELEA).cfg), 1);
    expect((sube + baja) / 60).toBeGreaterThan(0.75); expect((sube + baja) / 60).toBeLessThan(1.1);
  });
  it("se encadena: segundo salto en el aire, y un botón apretado justo antes de caer también cuenta", () => {
    const { a, corre } = dos();
    corre(300, { saltar: true });
    expect(corre(50, { saltar: true })).toContainEqual({ tipo: "salto", id: "a", n: 2 });
    expect(corre(100, { saltar: true }).some(v => v.tipo === "salto")).toBe(false); // no hay tercero
    while (!(a.vy < 0 && a.y < 0.5)) corre(PASO);
    expect(corre(150, { saltar: true })).toContainEqual({ tipo: "salto", id: "a" }); // guardado: sale al tocar piso
  });
  it("al aterrizar no se queda clavado", () => {
    const { a, corre } = dos();
    corre(100, { saltar: true });
    while (!a.enPiso) corre(PASO);
    const x = a.x; corre(PASO * 3, { x: 1 }); expect(a.x).toBeGreaterThan(x);
  });
});

describe("golpe", () => {
  it("pega en menos de 0.15 s y se puede volver a golpear en menos de medio segundo", () => {
    const { b, corre } = dos();
    expect(corre(150, { golpe: true }).some(v => v.tipo === "golpe")).toBe(true);
    expect(b.anim).toBe("herido");
    Object.assign(b, { x: 0, z: 1.4, empujeZ: 0 }); corre(200, {});
    Object.assign(b, { x: 0, z: 1.4, empujeZ: 0 });
    expect(corre(300, { golpe: true }).some(v => v.tipo === "golpe")).toBe(true); // guardado mientras terminaba el primero
  });
  it("los gestos se cortan al moverse", () => {
    const { a, corre } = dos(); corre(100, { gesto: "festejo" }); expect(a.anim).toBe("festejo");
    corre(50, { x: 1 }); expect(a.anim).toBe("correr");
  });
});

describe("agarrar", () => {
  it("lo lleva enfrente unos segundos y luego lo suelta", () => {
    const { a, b, corre } = dos();
    expect(corre(PASO, { agarrar: true })).toContainEqual({ tipo: "agarra", de: "a", a: "b" });
    corre(500, { x: 1 }, { x: -1 });
    expect(b.anim).toBe("agarrado"); expect(a.x).toBeGreaterThan(0.5); expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(1.6);
    expect(corre(2600)).toContainEqual({ tipo: "suelta", de: "a", a: "b", modo: "tiempo" });
    expect(b.de).toBeNull(); expect(corre(200, { agarrar: true }).some(v => v.tipo === "agarra")).toBe(false); // un respiro
  });
  it("se zafa apretando rápido", () => {
    const { a, corre } = dos(); corre(PASO, { agarrar: true });
    let ev: EventoCuarto[] = []; for (let i = 0; i < 7; i++) ev = ev.concat(corre(100, {}, { saltar: true }));
    expect(ev).toContainEqual({ tipo: "suelta", de: "a", a: "b", modo: "zafa" }); expect(a.agarra).toBeNull();
  });
  it("otro lo libera de un golpe, y quien carga lo puede lanzar", () => {
    const { e, a, corre } = dos(); const c = entrar(e, "c"); Object.assign(c, { x: 0, z: -1.4, rot: 0 });
    corre(PASO, { agarrar: true }); mandar(e, "c", { x: 0, z: 0, golpe: true });
    expect(corre(200)).toContainEqual({ tipo: "suelta", de: "a", a: "b", modo: "golpe" }); expect(a.anim).toBe("herido");
    const d = dos(); d.corre(PASO, { agarrar: true });
    const ev = d.corre(PASO, { golpe: true }); expect(ev).toContainEqual({ tipo: "suelta", de: "a", a: "b", modo: "lanza" }); expect(d.b.empujeZ).toBeGreaterThan(5);
  });
  it("si lo arrastran fuera del piso, se cae solo el agarrado", () => {
    const { a, b, corre } = dos(); corre(PASO, { agarrar: true });
    const ev: EventoCuarto[] = []; for (let i = 0; i < 30 && !b.cayendo; i++) ev.push(...corre(80, { z: 1 }));
    expect(ev).toContainEqual({ tipo: "cae", id: "b" }); expect(a.cayendo).toBe(false);
  });
});

describe("poderes", () => {
  it("rayo: empuja de lejos a quien tiene enfrente, y luego recarga", () => {
    const { a, b, corre } = dos(); a.rasgos = ["rayo"]; b.z = 5;
    expect(corre(400, { poder: true })).toContainEqual({ tipo: "golpe", de: "a", a: "b" });
    b.z = 5; expect(corre(1000, { poder: true }).some(v => v.tipo === "poder")).toBe(false);
  });
  it("onda: alrededor; supersalto: más alto que un salto; velocidad: corre más", () => {
    const o = dos(); o.b.z = -2.5; expect(o.corre(400, { poder: true }).some(v => v.tipo === "golpe")).toBe(true);
    const s = dos(); s.a.rasgos = ["salto"]; s.b.z = 7; s.corre(PASO, { poder: true }); let alto = 0; while (!s.a.enPiso) { s.corre(PASO); alto = Math.max(alto, s.a.y); } expect(alto).toBeGreaterThan(3.5);
    const v = dos(); v.a.rasgos = ["velocidad"]; v.b.z = -6; v.a.x = -5; v.corre(500, { poder: true, x: 1 }); expect(v.a.x + 5).toBeGreaterThan(4);
  });
  it("cada personaje saca el suyo de su ficha", () => {
    expect(rasgosDe([{ id: "pecho", efectos: [{ tipo: "rayo" }] }, { id: "volar" }], false)).toEqual(["rayo", "salto"]);
    expect(rasgosDe([], true)).toEqual(["onda"]); expect(rasgosDe(undefined, false)).toEqual(["salto"]);
  });
});

describe("equipos", () => {
  it("reparte parejo, respeta a quien eligió y arma hasta cuatro parejas", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];
    expect(bandos("equipos", 8)).toBe(2); expect(bandos("parejas", 8)).toBe(4); expect(bandos("parejas", 14)).toBe(7);
    const r = repartir(ids, "equipos", { h: 0, g: 0, f: 0, e: 0 });
    expect(ids.filter(i => r[i] === 0)).toHaveLength(4); expect(r.h === 0 && r.g === 0).toBe(true);
    const p = repartir(ids, "parejas"); for (const b of [0, 1, 2, 3]) expect(ids.filter(i => p[i] === b)).toHaveLength(2);
    expect(crearPlataforma(["a", "b", "c", "d"], "parejas", 0)!.modalidad).toBe("parejas");
  });
  it("los del mismo equipo no se pegan ni se agarran", () => {
    const { corre } = dos({ amigos: () => true });
    const ev = [...corre(300, { golpe: true }), ...corre(300, { agarrar: true }), ...corre(500, { poder: true })];
    expect(ev.some(v => v.tipo === "golpe" || v.tipo === "agarra")).toBe(false);
  });
  it("el celular manda botones y bandos válidos", () => {
    const v = (tipo: string, d: object) => validarDeCelular({ de: "c1", tipo, d: { n: 1, ...d } });
    expect(v("boton", { b: "agarrar" })).toEqual({ n: 1, b: "agarrar" }); expect(v("equipo", { e: 3 })).toEqual({ n: 1, e: 3 });
    expect(v("equipo", { e: 9 })).toBeNull(); expect(v("empezar", { modalidad: "parejas", escenario: "ring" })).toEqual({ n: 1, modalidad: "parejas", escenario: "ring" });
  });
});

describe("escenarios", () => {
  const LOSAS = ESCENARIOS.map(x => x.id).filter((x): x is Exclude<IdEscenario, "azotea"> => x !== "azotea");
  it("todos empiezan sobre piso firme, se encogen y siempre les queda algo", () => {
    for (const id of LOSAS) {
      const l = losasDe(id);
      for (let n = 2; n <= 8; n++) for (const p of salidas(id, n)) expect(hayPisoEn(l, p.x, p.z, -1), `${id} ${n}`).toBe(true);
      expect(l.every(x => puesta(x, -1)), id).toBe(true);
      if (id === "tren") continue; // el andén no se cae: ahí se pierde en las vías (escenarios.test.ts)
      const quedan = l.filter(x => puesta(x, 1)).length; expect(quedan).toBeGreaterThan(0); expect(quedan).toBeLessThan(l.length / 2);
      expect(l.some(x => x.cae <= 1 && avisa(x, x.cae - 0.05))).toBe(true);
    }
  });
  it("la mezcla da uno distinto por ronda", () => {
    expect(new Set([1, 2, 3].map(r => escenarioDeRonda(null, 2, r))).size).toBe(3); expect(escenarioDeRonda("ring", 0, 2)).toBe("ring");
  });
  it("el viento avisa antes de soplar y se puede aguantar caminando", () => {
    const c = crearCuarto().cfg; let aviso = false, sopla = 0;
    for (let s = 0; s < 40; s += 0.05) { const v = vientoEn("rascacielos", s); aviso ||= v.llega; sopla = Math.max(sopla, Math.hypot(v.x, v.z), Math.hypot(vientoEn("avion", s).x, vientoEn("avion", s).z)); }
    expect(aviso).toBe(true); expect(sopla).toBeGreaterThan(2); expect(sopla).toBeLessThan(c.correr / 2);
  });
  it("mojado resbala un poco y la tormenta empuja sin ganarle a quien camina", () => {
    const frena = (resbala: number) => { const { a, corre } = dos({ hayPiso: () => true, resbala }); a.x = 0; corre(500, { x: 1 }); const x = a.x; corre(600); return a.x - x; };
    expect(frena(0)).toBeLessThan(0.15);
    const d = frena(climaEnPista("lluvia", 0).resbala); expect(d).toBeGreaterThan(0.3); expect(d).toBeLessThan(1.5);
    { const k = climaEnPista("despejado", 9); expect(k.resbala + Math.hypot(k.x, k.z)).toBe(0); }
    for (let s = 0; s < 60; s += 0.1) { const k = climaEnPista("tormenta", s); expect(Math.hypot(k.x, k.z)).toBeLessThan(crearCuarto().cfg.caminar / 2); }
  });
  it("las cuerdas rebotan a quien camina y dejan pasar a quien sale volando", () => {
    const { a, corre } = dos({ hayPiso: (x, z) => Math.abs(x) <= 6 && Math.abs(z) <= 6, cuerdas: 5.7 });
    a.x = 4.5; expect(corre(900, { x: 1 }).some(v => v.tipo === "cuerda")).toBe(true); expect(a.cayendo).toBe(false);
    a.x = 5; a.empujeX = 12; corre(700); expect(a.cayendo).toBe(true);
  });
  it("los rivales juegan en los cuatro: se tiran entre ellos y casi no se caen solos", () => {
    const usos = new Set<string>(); let azar = 7; const rnd = () => ((azar = (azar * 16807) % 2147483647) / 2147483647);
    for (const id of ESCENARIOS.map(x => x.id)) {
      let solos = 0, tirados = 0;
      for (let k = 0; k < 6; k++) {
        const e = crearCuarto(PELEA), ids = ["a", "b", "c", "d"], riv = new Map(ids.map(i => [i, crearRival("normal", rnd)])), vivos = new Set(ids), piensa: Record<string, number> = {}, golpe: Record<string, number> = {};
        let avance = -1; const l = losasDe(id);
        if (l.length) e.cfg.hayPiso = (x, z) => hayPisoEn(l, x, z, avance);
        if (id === "ring") e.cfg.cuerdas = 5.7;
        ids.forEach(i => { entrar(e, i).rasgos = ["rayo"]; }); colocar(e, ids, 4); salidas(id, 4).forEach((p, i) => Object.assign(e.cuerpos.get(ids[i]!)!, p));
        for (let t = 0; t < 45000 && vivos.size > 1; t += PASO) {
          avance = (t / 1000 - 20) / 40; if (avance > 0) e.cfg.cuerdas = null; e.cfg.viento = vientoEn(id, t / 1000);
          for (const i of vivos) if (t >= (piensa[i] ?? 0)) { const d = pensarVacio(riv.get(i)!, i, e, vivos, () => false, rnd); mandar(e, i, d.mando); piensa[i] = t + d.esperaMs; }
          for (const v of pasoCuarto(e, PASO)) { usos.add(v.tipo); if (v.tipo === "golpe") golpe[v.a] = t; if (v.tipo === "agarra") golpe[v.a] = t; if (v.tipo === "cae") { vivos.delete(v.id); if (t - (golpe[v.id] ?? -9e9) < 3000) tirados++; else solos++; } }
        }
      }
      expect(tirados, `${id}: tirados ${tirados}, solos ${solos}`).toBeGreaterThan(solos);
    }
    expect(usos.has("agarra") && usos.has("poder")).toBe(true);
  });
});
