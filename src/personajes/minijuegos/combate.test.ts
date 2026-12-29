// Controles nuevos de ALVacío (Elías, 24 dic 2026): salto suave y encadenado, golpe rápido, agarre, poderes, equipos y escenarios.
import { describe, expect, it } from "vitest";
import { colocar, crearCuarto, dejarDeFijar, duraSalto, entrar, fijar, formaDe, mandar, pasoCuarto, type ConfigCuarto, type EventoCuarto, type Mando } from "./cuarto";
import { avisa, climaEnPista, ESCENARIOS, escenarioDeRonda, hayPisoEn, losasDe, puesta, salidas, vientoEn, type IdEscenario } from "./escenarios";
import { bandos, crearPlataforma, repartir } from "./plataforma";
import { crearRival, pensarVacio } from "./rivales";
import { estiloDe, rasgosDe } from "./rasgos";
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

describe("cubrirse y apuntar", () => {
  const golpeado = (cubre: boolean, rot = Math.PI) => { const { b, corre } = dos(); b.rot = rot; corre(60, {}, { cubre }); const ev = []; for (let i = 0; i < 40; i++) { ev.push(...corre(PASO, i ? {} : { golpe: true }, { cubre })); } return { z: b.z, ev }; };
  it("cubierto solo lo recorre un poco y no queda herido; descubierto lo avienta", () => {
    const si = golpeado(true), no = golpeado(false);
    expect(si.ev).toContainEqual({ tipo: "bloquea", de: "a", a: "b" }); expect(si.ev.some(v => v.tipo === "golpe")).toBe(false);
    expect(si.z - 1.4).toBeGreaterThan(0.05); expect(si.z - 1.4).toBeLessThan((no.z - 1.4) * 0.4);
  });
  it("por la espalda el escudo no sirve", () => expect(golpeado(true, 0).ev.some(v => v.tipo === "golpe")).toBe(true));
  it("cubierto no ataca ni salta, camina lento, y se le puede agarrar", () => {
    const { a, b, corre } = dos();
    expect(corre(300, { cubre: true, golpe: true, saltar: true }).length).toBe(0); expect(a.anim).toBe("reposo"); // solo el primer paso llevó el botón
    b.z = 1.2; for (let i = 0; i < 10; i++) corre(PASO, {}, { cubre: true });
    expect(b.anim).toBe("cubre"); expect(corre(PASO, { agarrar: true }, { cubre: true }).some(v => v.tipo === "agarra")).toBe(true);
  });
  it("el rayo mueve poco a quien se cubre", () => {
    const mueve = (cubre: boolean) => { const { a, b, corre } = dos(); a.rasgos = ["rayo"]; b.z = 5; for (let t = 0; t < 1400; t += PASO) corre(PASO, t ? {} : { poder: true }, { cubre }); return b.z - 5; };
    expect(mueve(true)).toBeGreaterThan(0.2); expect(mueve(true)).toBeLessThan(mueve(false) * 0.4);
  });
  it("L1 fija al de enfrente, luego pasa al que sigue, y la palanca derecha escoge por lado", () => {
    const { e, a, b, corre } = dos(); const c = entrar(e, "c"); Object.assign(c, { x: 3, z: 0 }); b.z = 3;
    expect(fijar(e, "a")).toBe("b"); expect(fijar(e, "a")).toBe("c"); expect(fijar(e, "a")).toBe("b");
    expect(fijar(e, "a", 1, 0)).toBe("c"); a.rot = 0; corre(PASO, { golpe: true }); expect(a.rot).toBeCloseTo(Math.PI / 2, 1);
    c.cayendo = true; corre(PASO); expect(a.fija).toBeNull();
    fijar(e, "a"); dejarDeFijar(e, "a"); expect(a.fija).toBeNull();
  });
  it("el celular solo puede mandar el escudo como 1", () => {
    expect(validarDeCelular({ de: "a", tipo: "mando", d: { n: 1, x: 0, z: 0, c: 1 } })).toMatchObject({ c: 1 });
    expect(validarDeCelular({ de: "a", tipo: "mando", d: { n: 1, x: 0, z: 0, c: "x" } })).not.toHaveProperty("c");
    expect(validarDeCelular({ de: "a", tipo: "boton", d: { n: 1, b: "fijar", x: 1, z: 0 } })).toMatchObject({ b: "fijar", x: 1 });
  });
});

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
    expect(corre(1400, { poder: true })).toContainEqual({ tipo: "rayado", de: "a", a: "b" });
    expect(b.z).toBeGreaterThan(6.4); expect(b.z).toBeLessThan(7.6); expect(b.anim).not.toBe("herido"); // lo mueve un poco, sin tirarlo
    expect(corre(5000, { poder: true }).some(v => v.tipo === "poder")).toBe(false); // el rayo tarda 7 s en cargar
    corre(1000); expect(corre(PASO, { poder: true }).some(v => v.tipo === "poder")).toBe(true);
  });
  it("rayo: se acomoda hacia quien casi apunta, se corrige con la palanca, y el otro se puede quitar de lado", () => {
    const { a, b, corre } = dos(); a.rasgos = ["rayo"]; Object.assign(b, { x: 2, z: 4.5 });
    corre(1300, { poder: true }); expect(Math.hypot(b.x, b.z)).toBeGreaterThan(6);
    const f = dos(); f.a.rasgos = ["rayo"]; f.b.z = 5; f.corre(1300, { poder: true }, { x: 1 }); expect(f.b.z).toBeLessThan(6);
    const g = dos(); g.a.rasgos = ["rayo"]; Object.assign(g.b, { x: 4, z: 0 }); g.corre(1300, { poder: true, x: 1 }); expect(g.b.x).toBeGreaterThan(4.2);
  });
  it("telaraña: acerca sin encimar; hielo: deja lento; un golpe corta el rayo", () => {
    const j = dos(); j.a.rasgos = ["jala"]; j.b.z = 5; j.corre(1400, { poder: true }); expect(j.b.z).toBeLessThan(3.6); expect(j.b.z).toBeGreaterThan(1);
    const h = dos(); h.a.rasgos = ["hielo"]; h.b.z = 5; h.corre(1400, { poder: true }); h.b.x = 0; h.corre(500, {}, { x: 1 }); expect(h.b.x).toBeLessThan(1.3);
    const c = dos(); c.a.rasgos = ["rayo"]; const d = entrar(c.e, "c"); Object.assign(d, { x: 0, z: -1.4, rot: 0 });
    c.corre(PASO, { poder: true }); mandar(c.e, "c", { x: 0, z: 0, golpe: true }); c.corre(300); expect(c.a.haz).toBeNull();
  });
  it("el que vuela cae planeando, salvo que lo golpeen", () => {
    const aire = (estilo: "salto" | "vuelo") => { const { a, corre } = dos(); a.estilo = estilo; corre(PASO, { saltar: true }); let n = 0; while (!a.enPiso && n < 300) { corre(PASO); n++; } return n / 60; };
    expect(aire("vuelo")).toBeGreaterThan(aire("salto") + 0.05); expect(aire("vuelo")).toBeLessThan(1.4);
  });
  it("la silla del Profesor X gira, avanza y va en reversa, sin caminar de lado", () => {
    const { a, b, corre } = dos(); a.estilo = "silla"; b.z = -6;
    corre(600, { z: -1 }); expect(a.z).toBeLessThan(-0.8); expect(Math.abs(a.rot)).toBeLessThan(0.1); // reversa: sigue mirando al frente
    Object.assign(a, { x: 0, z: 0, rot: 0 }); corre(120, { x: 1 }); expect(a.x).toBeLessThan(0.2); corre(900, { x: 1 }); expect(a.x).toBeGreaterThan(1); // primero gira
  });
  it("cómo salta cada quien", () => {
    expect(estiloDe("profesor-x", [], false)).toBe("silla");
    expect(estiloDe("abominacion", [], true)).toBe("atras"); expect(estiloDe("hulk", [], true)).toBe("salto");
    expect(estiloDe("nova", [{ id: "volar" }], false)).toBe("vuelo"); expect(estiloDe("spider-man", [], false)).toBe("pirueta");
  });
  it("gigante aguanta y empuja más, chico es más difícil de tocar, y las formas se acaban solas", () => {
    const vuela = (de?: "gigante", a?: "gigante") => { const { a: x, b, corre } = dos(); if (de) { x.forma = de; x.velozHasta = 9e9; } if (a) { b.forma = a; b.velozHasta = 9e9; } b.z = 1.2; corre(PASO, { golpe: true }); let n = 0; corre(700); n = b.z; return n; };
    expect(vuela("gigante")).toBeGreaterThan(vuela()); expect(vuela(undefined, "gigante")).toBeLessThan(vuela());
    const c = dos(); c.a.rasgos = ["chico"]; const r = c.a.radio; c.corre(PASO, { poder: true }); c.corre(PASO); expect(c.a.radio).toBeLessThan(r); expect(formaDe(c.e, c.a)).toBe("chico");
    c.corre(4000); expect(c.a.radio).toBe(r); expect(formaDe(c.e, c.a)).toBeNull();
  });
  it("el aplauso de Hulk llega lejos pero empuja menos que la onda", () => {
    const lanza = (rasgo: "onda" | "trueno", z: number) => { const { a, b, corre } = dos(); a.rasgos = [rasgo]; b.z = z; corre(1500, { poder: true }); return b.z - z; };
    expect(lanza("trueno", 2)).toBeGreaterThan(0.1); expect(lanza("trueno", 2)).toBeLessThan(lanza("onda", 2)); expect(lanza("trueno", 5)).toBeGreaterThan(0);
  });
  it("onda: alrededor; supersalto: más alto que un salto; velocidad: corre más", () => {
    const o = dos(); o.b.z = -2.5; expect(o.corre(400, { poder: true }).some(v => v.tipo === "golpe")).toBe(true);
    const s = dos(); s.a.rasgos = ["salto"]; s.b.z = 7; s.corre(PASO, { poder: true }); let alto = 0; while (!s.a.enPiso) { s.corre(PASO); alto = Math.max(alto, s.a.y); } expect(alto).toBeGreaterThan(3.5);
    const v = dos(); v.a.rasgos = ["velocidad"]; v.b.z = -6; v.a.x = -5; v.corre(500, { poder: true, x: 1 }); expect(v.a.x + 5).toBeGreaterThan(4);
  });
  it("portal: sale detrás del rival, y si ahí no hay piso, en otro lado con piso", () => {
    const p = dos(); p.a.rasgos = ["portal"]; p.b.z = 4; p.b.rot = Math.PI; p.corre(600, { poder: true });
    expect(p.a.z).toBeGreaterThan(p.b.z); expect(Math.abs(p.a.rot)).toBeCloseTo(Math.PI, 1);
    const o = dos(); o.a.rasgos = ["portal"]; o.b.z = 7; o.b.rot = Math.PI; o.corre(600, { poder: true });
    expect(o.a.cayendo).toBe(false); expect(o.a.z).not.toBe(0); expect(Math.hypot(o.a.x, o.a.z)).toBeLessThan(7.5);
  });
  it("portal: un golpe antes de cruzar lo cancela", () => {
    const p = dos(); p.a.rasgos = ["portal"]; p.a.poderListo = 0; p.b.golpeHasta = 0; p.corre(700, { poder: true }, { golpe: true });
    expect(p.a.z).toBeLessThan(0.1);
  });
  it("graznido: solo a los de enfrente", () => {
    const g = (z: number) => { const { a, b, corre } = dos(); a.rasgos = ["grito"]; b.z = z; return corre(500, { poder: true }).some(v => v.tipo === "golpe"); };
    expect(g(4)).toBe(true); expect(g(-2)).toBe(false);
  });
  it("Hulk enojado: su aplauso crece con lo que recibió y luego se calma", () => {
    const t = (furia: number) => { const { a, b, corre } = dos(); a.rasgos = ["trueno"]; a.furia = furia; b.z = 2; corre(1500, { poder: true }); return { z: b.z, furia: a.furia }; };
    expect(t(4).z).toBeGreaterThan(t(0).z); expect(t(4).furia).toBe(0);
    const h = dos(); h.b.furioso = true; h.corre(400, { golpe: true }); expect(h.b.furia).toBe(1);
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
