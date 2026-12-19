import { describe, expect, it } from "vitest";
import { crearAzar } from "../azar";
import { EVENTOS } from "./eventos";
import { MAPA_CIUDAD } from "./mapa";
import { ESPERA_TIRAR_POR, SOCIAL_CUMPLIDA, aplicarJugada, retosParaXp, controlTablero, crearTablero, enTurno, type CartaSocial, type EstadoTablero, type OpcionesTablero } from "./tablero";

const OP: OpcionesTablero = { largo: "normal", social: true, minijuegos: ["bala"] };
const SOCIALES: CartaSocial[] = [{ id: "v1" }, { id: "v2" }, { id: "r1", contacto: true, nombra: true }, { id: "r2" }];
const ctx = { sociales: SOCIALES, ahora: 0 };
const SIN_CONTACTO: CartaSocial[] = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }, { id: "e" }];
const ctxSin = { sociales: SIN_CONTACTO, ahora: 0 };
const nuevo = (n = 3, op = OP) => crearTablero(Array.from({ length: n }, (_, i) => `j${i + 1}`), op, crearAzar(5));
const dadoFijo = (v: number) => ({ siguiente: () => 0.5, entero: (m: number) => (m === 6 ? v - 1 : 0), elegir: <T,>(l: readonly T[]) => l[0]!, mezclar: <T,>(l: readonly T[]) => [...l] });
const tipo = (id: number) => MAPA_CIUDAD.find(c => c.id === id)!.tipo;
function en(t: EstadoTablero, casilla: number, monedas = 2, extra = {}): EstadoTablero {
  const j = enTurno(t);
  return { ...t, corona: 30, jugadores: { ...t.jugadores, [j]: { ...t.jugadores[j]!, casilla, monedas, ...extra } } };
}
/** Cae en la casilla `destino` tirando desde la anterior (1 paso). */
const caer = (t: EstadoTablero, destino: number, azar = dadoFijo(1)) => aplicarJugada(en(t, destino - 1), enTurno(t), { que: "tirar" }, azar, ctx);

describe("casilla social", () => {
  it("saca una carta del montón permitido y no la repite en la partida", () => {
    expect(tipo(2)).toBe("social");
    let t = nuevo(6); // 6 jugadores: las 5 tiradas caben en una ronda
    const vistas = new Set<string>();
    for (let k = 0; k < SIN_CONTACTO.length; k++) {
      t = aplicarJugada(en(t, 1), enTurno(t), { que: "tirar" }, { ...dadoFijo(1), elegir: <T,>(l: readonly T[]) => l[l.length - 1]! }, ctxSin);
      expect(t.etapa).toMatchObject({ e: "casilla", tipo: "social" });
      const c = (t.etapa as { carta?: string }).carta!;
      expect(SIN_CONTACTO.map(x => x.id)).toContain(c);
      expect(vistas.has(c)).toBe(false);
      vistas.add(c);
      t = controlTablero(t, "cumplio", {}, crearAzar(1), ctxSin);
    }
  });

  it("con «Sin lo social» paga como azul", () => {
    const t = caer(nuevo(3, { ...OP, social: false }), 2);
    expect(t.etapa).toEqual({ e: "tirar" });
  });

  it("una carta de trago cumplida da sus monedas pero no cuenta como reto para la XP (tomar nunca da XP)", () => {
    const ctxTrago = { sociales: [{ id: "t1", trago: true }], ahora: 0 };
    const t0 = nuevo(), j = enTurno(t0);
    let t = aplicarJugada(en(t0, 1), j, { que: "tirar" }, dadoFijo(1), ctxTrago);
    expect(t.etapa).toMatchObject({ e: "casilla", tipo: "social", carta: "t1" });
    t = controlTablero(t, "cumplio", {}, crearAzar(1), ctxTrago);
    expect(t.jugadores[j]).toMatchObject({ monedas: 2 + SOCIAL_CUMPLIDA, sociales: 1 });
    expect(retosParaXp(t.jugadores[j]!)).toBe(0);
    const t2 = controlTablero(aplicarJugada(en(t0, 1), j, { que: "tirar" }, dadoFijo(1), ctxSin), "cumplio", {}, crearAzar(1), ctxSin);
    expect(retosParaXp(t2.jugadores[j]!)).toBe(1);
  });

  it("«Lo cumplió» da +5 y cuenta la social; luego pasa el turno", () => {
    const t0 = nuevo(), j = enTurno(t0);
    let t = aplicarJugada(en(t0, 1), j, { que: "tirar" }, dadoFijo(1), ctxSin);
    t = controlTablero(t, "cumplio", {}, crearAzar(1), ctxSin);
    expect(t.jugadores[j]).toMatchObject({ monedas: 2 + SOCIAL_CUMPLIDA, sociales: 1 });
    expect(enTurno(t)).not.toBe(j);
  });

  it("el comodín pasa sin monedas; sin comodín no se puede pasar", () => {
    const j0 = enTurno(nuevo());
    const t = aplicarJugada(en(nuevo(), 1, 2, { objetos: ["comodin"] }), j0, { que: "tirar" }, dadoFijo(1), ctxSin);
    const pasa = aplicarJugada(t, j0, { que: "comodin" }, crearAzar(1), ctxSin);
    expect(pasa.jugadores[j0]).toMatchObject({ monedas: 2, objetos: [], sociales: 0 });
    expect(enTurno(pasa)).not.toBe(j0);
    const sin = caer(nuevo(), 2);
    expect(aplicarJugada(sin, enTurno(sin), { que: "comodin" }, crearAzar(1), ctx)).toBe(sin);
  });

  it("una carta de contacto espera el sí de quien lo recibe; «no» la cambia por una sin contacto", () => {
    const solo = { sociales: [{ id: "r1", contacto: true, nombra: true }, { id: "v1" }], ahora: 0 };
    let t = aplicarJugada(en(nuevo(), 1), enTurno(nuevo()), { que: "tirar" }, { ...dadoFijo(1), elegir: <T,>(l: readonly T[]) => l[0]! }, solo);
    const e = t.etapa as { carta: string; consentimiento?: string; receptor?: string };
    expect(e).toMatchObject({ carta: "r1", consentimiento: "pendiente" });
    const receptor = e.receptor!;
    expect(receptor).not.toBe(enTurno(t));
    expect(controlTablero(t, "cumplio", {}, crearAzar(1), solo)).toBe(t); // sin el sí no se puede dar por cumplido
    const otro = t.orden.find(x => x !== receptor && x !== enTurno(t))!;
    expect(aplicarJugada(t, otro, { que: "consiente", si: true }, crearAzar(1), solo)).toBe(t);
    const si = aplicarJugada(t, receptor, { que: "consiente", si: true }, crearAzar(1), solo);
    expect(si.etapa).toMatchObject({ carta: "r1", consentimiento: "si" });
    const no = aplicarJugada(t, receptor, { que: "consiente", si: false }, crearAzar(1), solo);
    expect(no.etapa).toMatchObject({ carta: "v1", consentimiento: "no" });
    t = controlTablero(si, "cumplio", {}, crearAzar(1), solo);
    expect(t.etapa).toEqual({ e: "tirar" });
  });

  it("si dicen que no y la carta nueva nombra a alguien, también trae a quién nombrar", () => {
    const cs = { sociales: [{ id: "r1", contacto: true, nombra: true }, { id: "n1", nombra: true }], ahora: 0 };
    const t = aplicarJugada(en(nuevo(), 1), enTurno(nuevo()), { que: "tirar" }, { ...dadoFijo(1), elegir: <T,>(l: readonly T[]) => l[0]! }, cs);
    const r = (t.etapa as { receptor?: string }).receptor!;
    const no = aplicarJugada(t, r, { que: "consiente", si: false }, crearAzar(1), cs);
    expect(no.etapa).toMatchObject({ carta: "n1", consentimiento: "no" });
    expect((no.etapa as { receptor?: string }).receptor).toBeDefined();
  });

  it("contacto «con el grupo» (no nombra a nadie): el sí lo da quien está en turno, que es quien lo recibe", () => {
    const grupo = { sociales: [{ id: "g1", contacto: true }], ahora: 0 };
    const t0 = nuevo(), j = enTurno(t0);
    const t = aplicarJugada(en(t0, 1), j, { que: "tirar" }, dadoFijo(1), grupo);
    expect(t.etapa).toMatchObject({ carta: "g1", consentimiento: "pendiente", receptor: j });
    expect(aplicarJugada(t, j, { que: "consiente", si: true }, crearAzar(1), grupo).etapa).toMatchObject({ consentimiento: "si" });
  });

  it("una carta sin contacto que nombra a alguien elige a otro jugador para el nombre, sin pedir permiso", () => {
    const nombra = { sociales: [{ id: "n1", nombra: true }], ahora: 0 };
    const t0 = nuevo(), j = enTurno(t0);
    const t = aplicarJugada(en(t0, 1), j, { que: "tirar" }, dadoFijo(1), nombra);
    const e = t.etapa as { carta: string; consentimiento?: string; receptor?: string };
    expect(e.carta).toBe("n1");
    expect(e.consentimiento).toBeUndefined();
    expect(e.receptor).toBeDefined();
    expect(e.receptor).not.toBe(j);
  });

  it("una carta de contacto con alguien, sin nadie más en juego, se cambia por una sin contacto (nunca sin consentimiento)", () => {
    const solo = { sociales: [{ id: "r1", contacto: true, nombra: true }, { id: "v1" }], ahora: 0 };
    let t0 = nuevo(2);
    const j = enTurno(t0), otro = t0.orden.find(x => x !== j)!;
    t0 = { ...t0, jugadores: { ...t0.jugadores, [otro]: { ...t0.jugadores[otro]!, fuera: true } } };
    const t = aplicarJugada(en(t0, 1), j, { que: "tirar" }, { ...dadoFijo(1), elegir: <T,>(l: readonly T[]) => l[0]! }, solo);
    expect(t.etapa).toMatchObject({ carta: "v1" });
  });
});

describe("duelo", () => {
  it("si ya no queda nadie más en juego, el duelo no se queda esperando un rival", () => {
    let t = nuevo(2);
    const j = enTurno(t), otro = t.orden.find(x => x !== j)!;
    t = { ...t, jugadores: { ...t.jugadores, [otro]: { ...t.jugadores[otro]!, fuera: true } } };
    t = caer(t, 11);
    expect(t.etapa).not.toMatchObject({ e: "casilla", tipo: "duelo" });
  });

  it("elige rival, cada uno apuesta 5 y el más rápido se lleva el bote", () => {
    expect(tipo(11)).toBe("duelo");
    let t = caer(nuevo(), 11);
    const j = enTurno(t), r = t.orden.find(x => x !== j)!;
    t = { ...t, jugadores: { ...t.jugadores, [j]: { ...t.jugadores[j]!, monedas: 10 }, [r]: { ...t.jugadores[r]!, monedas: 3 } } };
    expect(t.etapa).toMatchObject({ e: "casilla", tipo: "duelo" });
    t = aplicarJugada(t, j, { que: "rival", a: r }, crearAzar(1), ctx);
    expect(t.etapa).toMatchObject({ rival: r });
    t = aplicarJugada(t, r, { que: "duelo", ms: 300 }, crearAzar(1), ctx);
    t = aplicarJugada(t, j, { que: "duelo", ms: 450 }, crearAzar(1), ctx);
    expect(t.jugadores[r]!.monedas).toBe(3 + 5); // ganó: recupera lo suyo (3) y gana 5 de j
    expect(t.jugadores[j]!.monedas).toBe(5);
    expect(enTurno(t)).not.toBe(j);
  });

  it("no se puede elegir de rival a uno mismo ni a quien está fuera", () => {
    const t = caer(nuevo(), 11);
    const j = enTurno(t), r = t.orden.find(x => x !== j)!;
    const fuera = { ...t, jugadores: { ...t.jugadores, [r]: { ...t.jugadores[r]!, fuera: true } } };
    expect(aplicarJugada(t, j, { que: "rival", a: j }, crearAzar(1), ctx)).toBe(t);
    expect(aplicarJugada(fuera, j, { que: "rival", a: r }, crearAzar(1), ctx)).toBe(fuera);
  });
});

describe("eventos", () => {
  it("hay entre 8 y 10, con texto y peso, y ninguno deja monedas negativas", () => {
    expect(EVENTOS.length).toBeGreaterThanOrEqual(8);
    expect(EVENTOS.length).toBeLessThanOrEqual(10);
    for (const ev of EVENTOS) {
      expect(ev.texto.length).toBeGreaterThan(10);
      expect(ev.peso).toBeGreaterThan(0);
      for (let s = 0; s < 20; s++) {
        const t0 = nuevo(4);
        const pobres = { ...t0, jugadores: Object.fromEntries(Object.entries(t0.jugadores).map(([k, x], i) => [k, { ...x, monedas: i }])) };
        const t = ev.aplicar(pobres, enTurno(pobres), crearAzar(s));
        for (const x of Object.values(t.jugadores)) expect(x.monedas).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("caer en evento aplica uno, lo deja anotado para la TV y pasa el turno", () => {
    expect(tipo(3)).toBe("evento");
    const t0 = nuevo();
    const t = caer(t0, 3);
    expect(t.aviso).toMatchObject({ tipo: "evento", quien: enTurno(t0) });
    expect(EVENTOS.map(e => e.id)).toContain((t.aviso as { id: string }).id);
    expect(enTurno(t)).not.toBe(enTurno(t0));
  });
});

describe("cuando alguien no responde o se va", () => {
  it("«Tirar por él» solo después de la espera; resuelve con la opción por omisión", () => {
    const t = { ...nuevo(), desdeTurno: 1000 };
    const j = enTurno(t);
    expect(controlTablero(t, "tirar-por", {}, dadoFijo(1), { ...ctx, ahora: 1000 + ESPERA_TIRAR_POR - 1 })).toBe(t);
    const s = controlTablero(t, "tirar-por", {}, dadoFijo(1), { ...ctx, ahora: 1000 + ESPERA_TIRAR_POR });
    expect(enTurno(s)).not.toBe(j);
    // en una social, se salta sin monedas
    const soc = { ...caer(nuevo(), 2), desdeTurno: 0 };
    const k = enTurno(soc);
    const m = soc.jugadores[k]!.monedas;
    const sal = controlTablero(soc, "tirar-por", {}, dadoFijo(1), { ...ctx, ahora: ESPERA_TIRAR_POR });
    expect(sal.jugadores[k]!.monedas).toBe(m);
    expect(enTurno(sal)).not.toBe(k);
  });

  it("quien sale queda fuera, se saltan sus turnos y no bloquea", () => {
    let t = nuevo(3);
    const [a, b] = t.orden as [string, string];
    t = controlTablero(t, "salio", { jugador: a }, dadoFijo(1), ctx);
    expect(t.jugadores[a]!.fuera).toBe(true);
    expect(enTurno(t)).toBe(b);
  });
});
