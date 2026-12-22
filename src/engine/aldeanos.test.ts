// Aldeanos (versión de Hombre lobo / Mafia): reparto de papeles, noche, día, disparo del pistolero, puntos, secretos y
// reconstrucción. El motor es propio (aldeanos.ts); El impostor no cambia (lo cubren sus pruebas).
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { aplicar, crearPartida, quienesContestan, resultados, SALTAR_VOTO, vivos, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import { aAccion, armarArranque, claveTurno, JUEGOS_CON_TEMPORIZADOR, reconstruir, relojLogico, type FilaAccion } from "./nucleo";
import { vistaJugador, vistaPublica } from "./vistas";
import { rolAldeano, repartoPapeles, type RolAldeano } from "./aldeanos";
import type { OpcionesAldeanos, OpcionesPartida } from "./types";

const def = JUEGOS.find(j => j.id === "aldeanos")!;
const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `J${i}` }));
let k = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `n${++k}` } as Accion, CONTENIDO);

function partida(n: number, semilla = 1, op: Partial<OpcionesAldeanos> = {}, extra: OpcionesPartida = {}, rondas?: number) {
  const a = armarArranque(gente(n), "aldeanos", 8, 2, semilla, { ...extra, aldeanos: op })!;
  return crearPartida(def, a.cfg, a.semilla, CONTENIDO, rondas ?? a.rondas);
}
const rol = (e: EstadoPartida, j: string) => rolAldeano(e, j)!;
const de = (e: EstadoPartida, r: RolAldeano) => e.cfg.jugadores.map(j => j.id).filter(j => rol(e, j) === r);
const conteo = (e: EstadoPartida) => {
  const c: Record<string, number> = {};
  for (const j of e.cfg.jugadores) c[rol(e, j.id)] = (c[rol(e, j.id)] ?? 0) + 1;
  return c;
};
/** Todos ven su papel y el anfitrión abre la primera noche. */
function arranca(e: EstadoPartida) {
  for (const j of e.cfg.jugadores) e = juega(e, { tipo: "visto", jugador: j.id });
  return juega(e, { tipo: "discutir" });
}
/** Lo que cada quien toca por omisión: nada que salve ni que mate a quien no se quiere. */
function porOmision(e: EstadoPartida, j: string): unknown {
  const quedan = vivos(e), t = e.seleccion?.tipo;
  if (t === "dia") return SALTAR_VOTO;
  const p = e.privado[j] as { rol: RolAldeano; ultimo?: string };
  if (t === "disparo") return { objetivo: quedan[0] };
  if (p.rol === "asesino") return { objetivo: quedan.find(x => rol(e, x) !== "asesino") };
  if (p.rol === "paramedico") return { reanimar: false };
  if (p.rol === "doctor") return { objetivo: quedan.find(x => x !== p.ultimo) };
  return { objetivo: quedan.find(x => x !== j) };
}
/** Todos los que deben contestar lo hacen (con `especial` se cambia lo de alguien). */
function toca(e: EstadoPartida, especial: Record<string, unknown> = {}) {
  // `undefined` en `especial`: esa persona no toca nada (el anfitrión sigue sin ella).
  for (const j of quienesContestan(e)) if (!(j in especial) || especial[j] !== undefined) e = juega(e, { tipo: "contestar", jugador: j, valor: j in especial ? especial[j] : porOmision(e, j) });
  return e;
}
const revela = (e: EstadoPartida) => juega(e, { tipo: quienesContestan(e).every(j => j in e.respuestas) ? "revelar" : "seguir-sin" });
const sigue = (e: EstadoPartida) => juega(e, { tipo: "siguiente" });
const rev = (e: EstadoPartida) => e.revelado as Record<string, unknown>;
const primero = (e: EstadoPartida, r: RolAldeano) => de(e, r)[0]!;
/** Una noche completa y su revelado. */
const noche = (e: EstadoPartida, especial: Record<string, unknown> = {}) => revela(toca(e, especial));
/** Un día completo: abre la votación, votan como diga `voto` (por omisión, «Nadie») y se revela. */
function dia(e: EstadoPartida, voto: (j: string) => string = () => SALTAR_VOTO) {
  e = juega(e, { tipo: "discutir" });
  for (const j of quienesContestan(e)) e = juega(e, { tipo: "contestar", jugador: j, valor: voto(j) });
  return revela(e);
}

describe("Aldeanos: reparto de papeles", () => {
  it("la tabla por número de jugadores", () => {
    expect(repartoPapeles(5)).toEqual({ asesinos: 1, especiales: ["detective", "suertudo"] });
    expect(repartoPapeles(9)).toEqual({ asesinos: 2, especiales: ["detective", "suertudo", "doctor"] });
    expect(repartoPapeles(12).especiales).toContain("pistolero");
    expect(repartoPapeles(13)).toEqual({ asesinos: 3, especiales: ["detective", "suertudo", "doctor", "pistolero", "paramedico"] });
    expect(repartoPapeles(13, false)).toEqual({ asesinos: 3, especiales: [] });
  });
  it("con 5 jugadores: 1 asesino, detective y suertudo", () => {
    expect(conteo(partida(5))).toEqual({ asesino: 1, detective: 1, suertudo: 1, aldeano: 2 });
  });
  it("con 7 jugadores: 2 asesinos y doctor", () => {
    expect(conteo(partida(7))).toEqual({ asesino: 2, detective: 1, suertudo: 1, doctor: 1, aldeano: 2 });
  });
  it("con 10 jugadores: se suma el pistolero", () => {
    expect(conteo(partida(10))).toEqual({ asesino: 2, detective: 1, suertudo: 1, doctor: 1, pistolero: 1, aldeano: 4 });
  });
  it("con 13 jugadores: 3 asesinos y paramédico", () => {
    expect(conteo(partida(13))).toEqual({ asesino: 3, detective: 1, suertudo: 1, doctor: 1, pistolero: 1, paramedico: 1, aldeano: 5 });
  });
  it("con especiales apagados solo hay asesinos y aldeanos", () => {
    expect(conteo(partida(7, 3, { especiales: false }))).toEqual({ asesino: 2, aldeano: 5 });
    expect(conteo(partida(13, 3, { especiales: false }))).toEqual({ asesino: 3, aldeano: 10 });
  });
  it("los asesinos se conocen y los demás no ven compañeros", () => {
    const e = partida(7, 9);
    const as = de(e, "asesino");
    expect(as).toHaveLength(2);
    for (const a of as) expect((e.privado[a] as { companeros: string[] }).companeros).toEqual(as.filter(x => x !== a));
    for (const j of e.cfg.jugadores) if (rol(e, j.id) !== "asesino") expect(e.privado[j.id]).not.toHaveProperty("companeros");
  });
  it("el reparto sale de la semilla: misma semilla, mismos papeles", () => {
    expect(partida(8, 5).privado).toEqual(partida(8, 5).privado);
    expect(JSON.stringify(partida(8, 5).privado)).not.toBe(JSON.stringify(partida(8, 6).privado));
  });
});

describe("Aldeanos: arranque", () => {
  it("armarArranque valida lo que llega del navegador y pone 4 rondas por jugador", () => {
    const a = armarArranque(gente(6), "aldeanos", 8, 2, 1, { aldeanos: { revelar: "no", votos: "raro", castigo: 0, especiales: "x" } as never })!;
    expect(a.cfg.aldeanos).toEqual({ revelar: true, votos: "visibles", castigo: true, especiales: true });
    expect(a.rondas).toBe(24);
    expect(armarArranque(gente(6), "aldeanos", 8, 2, 1, { aldeanos: 5 as never })!.cfg.aldeanos).toEqual({ revelar: true, votos: "visibles", castigo: true, especiales: true });
    const b = armarArranque(gente(6), "aldeanos", 8, 2, 1, { aldeanos: { revelar: false, votos: "secretos", castigo: false, especiales: false } })!;
    expect(b.cfg.aldeanos).toEqual({ revelar: false, votos: "secretos", castigo: false, especiales: false });
  });
  it("pide al menos 5 jugadores y usa el temporizador de la discusión", () => {
    expect(armarArranque(gente(4), "aldeanos", 8, 2, 1)).toBeNull();
    expect(JUEGOS_CON_TEMPORIZADOR).toContain("aldeanos");
    expect(armarArranque(gente(5), "aldeanos", 8, 2, 1, { temporizador: 60 })!.cfg.temporizador).toBe(60);
  });
  it("nace en papeles: cada quien ve el suyo y el anfitrión abre la primera noche", () => {
    let e = partida(5);
    expect(e.naveEtapa).toBe("papeles");
    expect(vistaPublica(e).aldeanos!.etapa).toBe("papeles");
    expect(vistaPublica(e).aldeanos!.vistos).toEqual([]);
    // Nadie contesta ni revela mientras están los papeles.
    expect(juega(e, { tipo: "contestar", jugador: "j0", valor: { objetivo: "j1" } })).toBe(e);
    expect(juega(e, { tipo: "revelar" })).toBe(e);
    e = juega(e, { tipo: "visto", jugador: "j2" });
    expect(vistaPublica(e).aldeanos!.vistos).toEqual(["j2"]);
    e = arranca(e);
    expect(e.naveEtapa).toBeUndefined();
    expect(e.seleccion).toEqual({ tipo: "noche", noche: 1 });
    expect(e.ronda).toBe(1);
    expect(vistaPublica(e).aldeanos!.etapa).toBe("noche");
    expect(vistaPublica(e).esperados).toEqual(["j0", "j1", "j2", "j3", "j4"]);
  });
});

describe("Aldeanos: la noche", () => {
  it("cada papel valida lo suyo", () => {
    const e = arranca(partida(13, 4));
    const as = primero(e, "asesino"), otroAs = de(e, "asesino")[1]!;
    const al = primero(e, "aldeano"), doc = primero(e, "doctor"), par = primero(e, "paramedico"), det = primero(e, "detective");
    const sin = (j: string, valor: unknown) => juega(e, { tipo: "contestar", jugador: j, valor }) === e;
    // Asesino: no puede matar a un asesino ni a sí mismo.
    expect(sin(as, { objetivo: otroAs })).toBe(true);
    expect(sin(as, { objetivo: as })).toBe(true);
    expect(sin(as, { objetivo: al })).toBe(false);
    // Detective y aldeano: a otro, nunca a sí mismos.
    expect(sin(det, { objetivo: det })).toBe(true);
    expect(sin(det, { objetivo: as })).toBe(false);
    expect(sin(al, { objetivo: al })).toBe(true);
    // Doctor: a quien sea, también a él.
    expect(sin(doc, { objetivo: doc })).toBe(false);
    // Paramédico: solo sí o no.
    expect(sin(par, { objetivo: al })).toBe(true);
    expect(sin(par, { reanimar: "si" })).toBe(true);
    expect(sin(par, { reanimar: true })).toBe(false);
    // Un objetivo que no existe o un valor raro nunca pasa.
    expect(sin(al, { objetivo: "nadie" })).toBe(true);
    expect(sin(al, "j1")).toBe(true);
    expect(sin(al, null)).toBe(true);
  });
  it("todos tocan algo y, al terminar, se revela solo (suspenso del reloj)", () => {
    let e = arranca(partida(5, 2));
    expect(relojLogico(e).listos).toBe(false);
    for (const j of ["j0", "j1", "j2", "j3"]) e = juega(e, { tipo: "contestar", jugador: j, valor: porOmision(e, j) });
    expect(relojLogico(e).listos).toBe(false);
    e = juega(e, { tipo: "contestar", jugador: "j4", valor: porOmision(e, "j4") });
    expect(relojLogico(e).listos).toBe(true);
    expect(relojLogico(e).conReloj).toBe(false);
  });
  it("el asesino mata a su víctima; nadie más muere", () => {
    let e = arranca(partida(5, 2));
    const as = primero(e, "asesino"), al = primero(e, "aldeano");
    e = noche(e, { [as]: { objetivo: al } });
    expect(rev(e)).toMatchObject({ tipo: "noche", muerto: al, fin: null, papel: "aldeano" });
    expect(e.eliminados).toEqual([al]);
    expect(vivos(e)).toHaveLength(4);
    // Nadie eligió: no hay víctima.
    const f = noche(arranca(partida(5, 2)), { [as]: undefined });
    expect(rev(f).muerto).toBeNull();
  });
  it("sin que nadie puntúe en la noche", () => {
    const e = noche(arranca(partida(5, 2)));
    expect(Object.values(e.puntos).every(p => p === 0)).toBe(true);
  });
  it("el doctor salva a quien protege y no puede repetir", () => {
    let e = arranca(partida(7, 6));
    const as = de(e, "asesino"), doc = primero(e, "doctor"), al = primero(e, "aldeano");
    // Los dos asesinos eligen a la misma persona y el doctor la protege.
    e = noche(e, { [as[0]!]: { objetivo: al }, [as[1]!]: { objetivo: al }, [doc]: { objetivo: al } });
    expect(rev(e)).toMatchObject({ muerto: null, fin: null });
    expect(rev(e)).not.toHaveProperty("papel");
    expect(e.eliminados ?? []).toEqual([]);
    expect((e.privado[doc] as { ultimo: string }).ultimo).toBe(al);
    // Noche 2: no puede protegerlo otra vez, pero sí a otra persona o a sí mismo.
    e = dia(sigue(e));
    e = sigue(e);
    expect(e.seleccion).toEqual({ tipo: "noche", noche: 2 });
    expect(juega(e, { tipo: "contestar", jugador: doc, valor: { objetivo: al } })).toBe(e);
    expect(juega(e, { tipo: "contestar", jugador: doc, valor: { objetivo: doc } })).not.toBe(e);
  });
  it("el suertudo sobrevive una vez y la segunda muere", () => {
    let e = arranca(partida(5, 2));
    const as = primero(e, "asesino"), su = primero(e, "suertudo");
    e = noche(e, { [as]: { objetivo: su } });
    expect(rev(e).muerto).toBeNull();
    expect((e.privado[su] as { usado: boolean }).usado).toBe(true);
    e = sigue(e);
    e = sigue(dia(e));
    e = noche(e, { [as]: { objetivo: su } });
    expect(rev(e)).toMatchObject({ muerto: su, papel: "suertudo" });
    expect(vivos(e)).not.toContain(su);
  });
  it("el paramédico salva una vez, la gasta al elegirla y no se puede repetir", () => {
    let e = arranca(partida(13, 8));
    const as = de(e, "asesino"), par = primero(e, "paramedico"), doc = primero(e, "doctor"), al = primero(e, "aldeano");
    const mata = Object.fromEntries(as.map(a => [a, { objetivo: al }]));
    e = noche(e, { ...mata, [par]: { reanimar: true }, [doc]: { objetivo: doc } });
    expect(rev(e).muerto).toBeNull();
    expect((e.privado[par] as { usado: boolean }).usado).toBe(true);
    e = sigue(e);
    e = sigue(dia(e));
    // Ya no puede pedir reanimar; sí puede mandar «no».
    expect(juega(e, { tipo: "contestar", jugador: par, valor: { reanimar: true } })).toBe(e);
    e = noche(e, { ...mata, [par]: { reanimar: false }, [doc]: { objetivo: par } });
    expect(rev(e).muerto).toBe(al);
  });
  it("el paramédico gasta su salvada aunque no haya víctima", () => {
    let e = arranca(partida(13, 8));
    const par = primero(e, "paramedico");
    e = noche(e, Object.fromEntries([...de(e, "asesino").map(a => [a, undefined]), [par, { reanimar: true }]]));
    expect(rev(e).muerto).toBeNull();
    expect((e.privado[par] as { usado: boolean }).usado).toBe(true);
  });
  it("el empate entre asesinos lo decide la semilla: siempre sale lo mismo", () => {
    const juegaNoche = (semilla: number) => {
      const e = arranca(partida(7, semilla));
      const as = de(e, "asesino"), doc = primero(e, "doctor");
      const [a, b] = de(e, "aldeano");
      const r = noche(e, { [as[0]!]: { objetivo: a }, [as[1]!]: { objetivo: b }, [doc]: { objetivo: doc } });
      return { muerto: rev(r).muerto as string, a: a!, b: b! };
    };
    for (const semilla of [1, 2, 3, 4, 5, 6]) {
      const x = juegaNoche(semilla), y = juegaNoche(semilla);
      expect(x.muerto).toBe(y.muerto);
      expect([x.a, x.b]).toContain(x.muerto);
    }
    // No es siempre el primero ni siempre el segundo.
    const sale = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => { const x = juegaNoche(s); return x.muerto === x.a; }));
    expect(sale.size).toBe(2);
  });
  it("gana la más votada entre los asesinos", () => {
    let e = arranca(partida(7, 7));
    const as = de(e, "asesino"), doc = primero(e, "doctor"), [a, b] = de(e, "aldeano");
    e = noche(e, { [as[0]!]: { objetivo: a }, [as[1]!]: { objetivo: a }, [doc]: { objetivo: b } });
    expect(rev(e).muerto).toBe(a);
  });
  it("el detective recibe lo que investigó solo en su privado", () => {
    let e = arranca(partida(5, 2));
    const det = primero(e, "detective"), as = primero(e, "asesino"), al = primero(e, "aldeano");
    e = noche(e, { [det]: { objetivo: as }, [as]: { objetivo: al } });
    expect(vistaJugador(e, det).mio).toMatchObject({ rol: "detective", investigados: [{ id: as, asesino: true }] });
    for (const j of e.cfg.jugadores) if (j.id !== det) expect(JSON.stringify(vistaJugador(e, j.id).mio)).not.toContain("investigados");
    expect(JSON.stringify(vistaPublica(e))).not.toContain("investigados");
    // Una segunda noche suma otra investigación.
    e = sigue(dia(sigue(e)));
    e = noche(e, { [det]: { objetivo: de(e, "suertudo")[0] ?? "j0" } });
    expect((vistaJugador(e, det).mio as { investigados: unknown[] }).investigados).toHaveLength(2);
  });
});

describe("Aldeanos: la vista pública no filtra secretos", () => {
  it("durante la noche no hay respuestas, papeles ni lo que investigó o protegió cada quien", () => {
    let e = arranca(partida(7, 3));
    const as = primero(e, "asesino"), al = primero(e, "aldeano"), doc = primero(e, "doctor"), det = primero(e, "detective");
    for (const [j, valor] of [[as, { objetivo: al }], [doc, { objetivo: al }], [det, { objetivo: as }]] as const) e = juega(e, { tipo: "contestar", jugador: j, valor });
    const v = vistaPublica(e);
    const json = JSON.stringify(v);
    for (const prohibido of ['"objetivo"', '"reanimar"', '"respuestas"', '"companeros"', '"investigados"', '"ultimo"', '"papel"', '"muerto"']) expect(json, prohibido).not.toContain(prohibido);
    expect(v.revelado).toBeUndefined();
    expect(v.votosDe).toBeUndefined();
    // Quién tocó algo sí se sabe (todos tocan, así que no delata), pero no qué.
    expect(v.contestaron).toEqual(expect.arrayContaining([as, doc, det]));
    // Ni el celular de otro la trae.
    const otro = primero(e, "aldeano") === al ? de(e, "aldeano")[1]! : primero(e, "aldeano");
    expect(JSON.stringify(vistaJugador(e, otro))).not.toContain('"objetivo"');
    expect(vistaJugador(e, as).mio).toMatchObject({ rol: "asesino" });
  });
  it("el bloque público dice cuántos asesinos y qué papeles hay, no quién", () => {
    const e = arranca(partida(10, 3));
    const a = vistaPublica(e).aldeanos!;
    expect(a).toMatchObject({ asesinos: 2, etapa: "noche", tipo: "noche", noche: 1, eliminados: [], opciones: { revelar: true, votos: "visibles", castigo: true } });
    expect(a.papeles).toEqual(["asesino", "aldeano", "detective", "suertudo", "doctor", "pistolero"]);
    expect(JSON.stringify(a)).not.toContain("companeros");
  });
  it("el disparo tampoco publica a quién apuntó antes de revelar", () => {
    let e = arranca(partida(10, 3));
    const p = primero(e, "pistolero"), as = de(e, "asesino"), doc = primero(e, "doctor");
    e = noche(e, { ...Object.fromEntries(as.map(a => [a, { objetivo: p }])), [doc]: { objetivo: doc } });
    e = sigue(e);
    const blanco = de(e, "aldeano")[0]!;
    e = juega(e, { tipo: "contestar", jugador: p, valor: { objetivo: blanco } });
    expect(JSON.stringify(vistaPublica(e))).not.toContain('"objetivo"');
    expect(vistaPublica(e).votosDe).toBeUndefined();
  });
});

describe("Aldeanos: el día", () => {
  /** Una partida de 5 que ya pasó su primera noche (murió `al`). */
  function conDia(extra: OpcionesPartida = {}, op: Partial<OpcionesAldeanos> = {}) {
    let e = arranca(partida(5, 2, op, extra));
    const as = primero(e, "asesino"), al = primero(e, "aldeano");
    e = noche(e, { [as]: { objetivo: al } });
    return { e: sigue(e), as, al };
  }
  it("empieza con la discusión: nadie vota ni se revela", () => {
    const { e, al } = conDia();
    expect(e.naveEtapa).toBe("discusion");
    expect(e.seleccion).toEqual({ tipo: "dia", noche: 1 });
    expect(vistaPublica(e).aldeanos!.etapa).toBe("discusion");
    expect(vistaPublica(e).esperados).toEqual([]);
    const otro = vivos(e)[0]!;
    expect(juega(e, { tipo: "contestar", jugador: otro, valor: vivos(e)[1]! })).toBe(e);
    expect(juega(e, { tipo: "revelar" })).toBe(e);
    // Saltar no se salta el día: abre la votación (la salida del anfitrión sin temporizador).
    const saltada = juega(e, { tipo: "saltar" });
    expect(saltada.naveEtapa).toBeUndefined();
    expect(saltada.fase).toBe("contestando");
    expect(vistaPublica(saltada).aldeanos!.etapa).toBe("votar");
    expect(relojLogico(e).listos).toBe(false);
    expect(vivos(e)).not.toContain(al);
  });
  it("«discutir» abre la votación y solo votan los vivos", () => {
    const { e, al, as } = conDia();
    const v = juega(e, { tipo: "discutir" });
    expect(v.naveEtapa).toBeUndefined();
    expect(vistaPublica(v).aldeanos!.etapa).toBe("votar");
    expect(quienesContestan(v)).toEqual(vivos(v));
    // Un muerto no vota; nadie vota por sí mismo ni por un muerto.
    expect(juega(v, { tipo: "contestar", jugador: al, valor: as })).toBe(v);
    expect(juega(v, { tipo: "contestar", jugador: as, valor: as })).toBe(v);
    expect(juega(v, { tipo: "contestar", jugador: as, valor: al })).toBe(v);
    expect(juega(v, { tipo: "contestar", jugador: as, valor: SALTAR_VOTO })).not.toBe(v);
  });
  it("el temporizador cierra la discusión (clave propia) y la votación no corre tiempo", () => {
    const { e } = conDia({ temporizador: 60 });
    expect(claveTurno(e)).toBe("2-al-disc-0");
    expect(relojLogico(e).claveTurno).toBe("2-al-disc-0");
    const v = juega(e, { tipo: "tiempo" });
    expect(v.naveEtapa).toBeUndefined();
    expect(claveTurno(v)).toBeNull();
    // Sin discusión, el tiempo no hace nada; ni de noche.
    expect(juega(v, { tipo: "tiempo" })).toBe(v);
    const n = arranca(partida(5, 2, {}, { temporizador: 60 }));
    expect(claveTurno(n)).toBeNull();
    expect(juega(n, { tipo: "tiempo" })).toBe(n);
  });
  it("sin temporizador el tiempo no cierra nada", () => {
    const { e } = conDia();
    expect(juega(e, { tipo: "tiempo" })).toBe(e);
  });
  it("el más votado sale; con empate o «Nadie», nadie sale", () => {
    const { e, as } = conDia();
    const [a, b, c] = vivos(e).filter(j => j !== as);
    const resultado = (voto: (j: string) => string) => rev(dia(e, voto));
    // Sale el asesino (todos menos él votan por él).
    expect(resultado(j => (j === as ? a! : as))).toMatchObject({ tipo: "dia", eliminado: as, empate: false, papel: "asesino" });
    // Empate 2-2: se vota otra vez entre a y b (ellos no votan); si vuelve a empatar, nadie.
    const empatan = (j: string) => (j === as ? a! : j === a ? b! : j === b ? a! : b!);
    let otra = dia(e, empatan);
    expect(otra.fase).toBe("contestando");
    expect(otra.desempate!.candidatos.sort()).toEqual([a!, b!].sort());
    for (const j of quienesContestan(otra)) otra = juega(otra, { tipo: "contestar", jugador: j, valor: j === as ? a! : b! });
    expect(rev(revela(otra))).toMatchObject({ eliminado: null, empate: true });
    // «Nadie» con tantos votos como el más votado: nadie.
    const nadie = resultado(j => (j === as ? SALTAR_VOTO : j === a ? SALTAR_VOTO : j === b ? c! : b!));
    expect(nadie).toMatchObject({ eliminado: null, saltos: 2, empate: true });
    // Gana la persona si supera a «Nadie».
    expect(resultado(j => (j === as ? SALTAR_VOTO : j === c ? a! : c!))).toMatchObject({ eliminado: c, saltos: 1 });
  });
  it("revelar apagado no dice el papel de quien salió, pero sí quién salió", () => {
    const { e, as } = conDia({}, { revelar: false });
    const a = vivos(e).find(j => j !== as)!;
    const r = rev(dia(e, j => (j === as ? a : as)));
    expect(r).toMatchObject({ eliminado: as });
    expect(r).not.toHaveProperty("papel");
    // Y en la noche tampoco.
    const n = noche(arranca(partida(5, 2, { revelar: false })));
    expect(rev(n).muerto).toBeTruthy();
    expect(rev(n)).not.toHaveProperty("papel");
  });
  it("votos visibles: se ven en vivo y al revelar; secretos: nunca", () => {
    const visibles = conDia().e, secretos = conDia({}, { votos: "secretos" }).e;
    for (const [base, ve] of [[visibles, true], [secretos, false]] as const) {
      let e = juega(base, { tipo: "discutir" });
      const [x, y] = vivos(e);
      e = juega(e, { tipo: "contestar", jugador: x!, valor: y! });
      expect(vistaPublica(e).aldeanos!.votosEnVivo !== undefined).toBe(ve);
      if (ve) expect(vistaPublica(e).aldeanos!.votosEnVivo).toEqual({ [x!]: y });
      for (const j of quienesContestan(e)) e = juega(e, { tipo: "contestar", jugador: j, valor: SALTAR_VOTO });
      e = revela(e);
      expect(vistaPublica(e).votosDe !== undefined).toBe(ve);
      expect(vistaPublica(e).aldeanos!.votosEnVivo).toBeUndefined();
      // El conteo siempre es público.
      expect(rev(e)).toHaveProperty("votos");
    }
  });
  it("puntos del día: +1 a quien votó por el asesino y +1 al asesino que no salió", () => {
    const { e, as } = conDia();
    const otros = vivos(e).filter(j => j !== as);
    // Todos menos uno votan por un aldeano; sale ese aldeano, el asesino suma por sobrevivir y nadie por votar bien.
    const v = otros[0]!;
    const r = dia(e, j => (j === v ? otros[1]! : v));
    expect(rev(r).eliminado).toBe(v);
    expect(r.puntos[as]).toBe(1);
    expect(otros.every(j => r.puntos[j] === 0)).toBe(true);
  });
});

describe("Aldeanos: el pistolero", () => {
  it("si muere de noche, dispara; luego sigue el día", () => {
    let e = arranca(partida(10, 3));
    const p = primero(e, "pistolero"), as = de(e, "asesino"), doc = primero(e, "doctor");
    e = noche(e, { ...Object.fromEntries(as.map(a => [a, { objetivo: p }])), [doc]: { objetivo: doc } });
    expect(rev(e)).toMatchObject({ tipo: "noche", muerto: p, pistolero: true, fin: null });
    e = sigue(e);
    expect(e.seleccion).toEqual({ tipo: "disparo", noche: 1, tirador: p, despues: "dia" });
    expect(e.naveEtapa).toBeUndefined();
    expect(vistaPublica(e).aldeanos).toMatchObject({ etapa: "disparo", tipo: "disparo", tirador: p });
    expect(quienesContestan(e)).toEqual([p]);
    // Solo él dispara, a alguien vivo que no sea él.
    const otro = vivos(e)[0]!;
    expect(juega(e, { tipo: "contestar", jugador: otro, valor: { objetivo: vivos(e)[1] } })).toBe(e);
    expect(juega(e, { tipo: "contestar", jugador: p, valor: { objetivo: p } })).toBe(e);
    expect(relojLogico(e).listos).toBe(false);
    e = juega(e, { tipo: "contestar", jugador: p, valor: { objetivo: as[0] } });
    expect(relojLogico(e).listos).toBe(true);
    e = revela(e);
    expect(rev(e)).toMatchObject({ tipo: "disparo", tirador: p, muerto: as[0], papel: "asesino", fin: null });
    expect(vivos(e)).not.toContain(as[0]);
    e = sigue(e);
    expect(e.seleccion).toEqual({ tipo: "dia", noche: 1 });
    expect(e.naveEtapa).toBe("discusion");
  });
  it("si sale por voto, dispara; luego sigue la noche siguiente", () => {
    let e = arranca(partida(10, 3));
    const p = primero(e, "pistolero"), as = de(e, "asesino"), doc = primero(e, "doctor"), al = primero(e, "aldeano");
    e = sigue(noche(e, { ...Object.fromEntries(as.map(a => [a, { objetivo: al }])), [doc]: { objetivo: doc } }));
    const otro = vivos(e).find(j => j !== p)!;
    e = dia(e, j => (j === p ? otro : p));
    expect(rev(e)).toMatchObject({ tipo: "dia", eliminado: p, pistolero: true, fin: null });
    e = sigue(e);
    expect(e.seleccion).toEqual({ tipo: "disparo", noche: 1, tirador: p, despues: "noche" });
    e = revela(toca(e, { [p]: { objetivo: otro } }));
    expect(rev(e)).toMatchObject({ muerto: otro });
    e = sigue(e);
    expect(e.seleccion).toEqual({ tipo: "noche", noche: 2 });
    expect(e.naveEtapa).toBeUndefined();
  });
  it("el anfitrión puede saltar el disparo: nadie muere", () => {
    let e = arranca(partida(10, 3));
    const p = primero(e, "pistolero"), as = de(e, "asesino"), doc = primero(e, "doctor");
    e = sigue(noche(e, { ...Object.fromEntries(as.map(a => [a, { objetivo: p }])), [doc]: { objetivo: doc } }));
    const antes = vivos(e).length;
    e = juega(e, { tipo: "saltar" });
    expect(e.fase).toBe("revelada");
    expect(rev(e)).toMatchObject({ tipo: "disparo", muerto: null, fin: null });
    expect(vivos(e)).toHaveLength(antes);
    expect(sigue(e).seleccion).toEqual({ tipo: "dia", noche: 1 });
  });
});

describe("Aldeanos: su mazo de castigos", () => {
  const cartas = CONTENIDO.cartas.filter(c => c.mazo === "castigo-aldea");
  it("48 castigos, 8 por nivel con y sin trago, sin nada de la nave", () => {
    expect(cartas).toHaveLength(48);
    for (const n of [1, 2, 3]) for (const t of [true, false]) expect(cartas.filter(c => c.nivel === n && c.drunk === t), `${n} ${t}`).toHaveLength(8);
    for (const c of cartas) expect(c.texto, c.id).not.toMatch(/nave|espacial|gravedad|astronaut|piloto|robot|despeg|aterriz|impostor|expuls/i);
  });
  it("las de trago dejan elegir qué tomar y ninguna pide tocar a nadie", () => {
    for (const c of cartas.filter(c => c.drunk)) expect(c.texto, c.id).toMatch(/lo que (tengas|estés tomando|haya)|con o sin alcohol/i);
    for (const c of cartas) expect(c.contacto, c.id).toBeFalsy();
  });
});

describe("Aldeanos: el final", () => {
  it("gana el pueblo: puntos de votar, de sobrevivir y +3 a todo el pueblo (también a los muertos); castigo a los asesinos", () => {
    let e = arranca(partida(5, 2));
    const as = primero(e, "asesino"), al = primero(e, "aldeano");
    e = sigue(noche(e, { [as]: { objetivo: al } }));
    const pueblo = vivos(e).filter(j => j !== as);
    e = dia(e, j => (j === as ? pueblo[0]! : as));
    expect(rev(e)).toMatchObject({ tipo: "dia", eliminado: as, fin: "pueblo" });
    expect((rev(e).papeles as Record<string, string>)[as]).toBe("asesino");
    expect(Object.keys(rev(e).papeles as object)).toHaveLength(5);
    for (const j of pueblo) expect(e.puntos[j], j).toBe(1 + 3);
    expect(e.puntos[al]).toBe(3); // murió pero es del pueblo
    expect(e.puntos[as]).toBe(0);
    // El castigo es para quien perdió.
    expect(Object.keys(rev(e).castigos as object)).toEqual([as]);
    e = sigue(e);
    expect(e.fase).toBe("terminada");
    expect(resultados(e)[0]!.puntos).toBe(4);
  });
  it("ganan los asesinos al igualar al pueblo: +1 por día sobrevivido y +5 al final; castigo a todo el pueblo", () => {
    let e = arranca(partida(5, 2));
    const as = primero(e, "asesino"), [a1, a2] = de(e, "aldeano"), det = primero(e, "detective"), su = primero(e, "suertudo");
    e = sigue(noche(e, { [as]: { objetivo: a1 } }));
    e = sigue(dia(e));
    expect(e.puntos[as]).toBe(1);
    e = sigue(noche(e, { [as]: { objetivo: a2 } }));
    e = sigue(dia(e));
    expect(e.puntos[as]).toBe(2);
    expect(e.fase).toBe("contestando");
    e = noche(e, { [as]: { objetivo: det } });
    expect(rev(e)).toMatchObject({ tipo: "noche", muerto: det, fin: "asesinos" });
    expect(e.puntos[as]).toBe(2 + 5);
    expect(e.puntos[su]).toBe(0);
    expect(e.puntos[a1!]).toBe(0);
    expect(Object.keys(rev(e).castigos as object).sort()).toEqual([a1, a2, det, su].sort());
    // Castigos de la aldea, no los de la nave de El impostor (Elías, 21 dic: «Imita el sonido de la nave…» en Aldeanos).
    const deAldea = new Set(CONTENIDO.cartas.filter(c => c.mazo === "castigo-aldea").map(c => c.texto));
    for (const x of Object.values(rev(e).castigos as Record<string, { texto: string }>)) expect(deAldea.has(x.texto), x.texto).toBe(true);
    expect(sigue(e).fase).toBe("terminada");
  });
  it("sin castigo no hay castigos", () => {
    let e = arranca(partida(5, 2, { castigo: false }));
    const as = primero(e, "asesino"), al = primero(e, "aldeano");
    e = sigue(noche(e, { [as]: { objetivo: al } }));
    e = dia(e, j => (j === as ? vivos(e).find(x => x !== as)! : as));
    expect(rev(e).fin).toBe("pueblo");
    expect(rev(e)).not.toHaveProperty("castigos");
    expect(rev(e)).toHaveProperty("papeles");
  });
  it("si se acaban las rondas, ganan los asesinos", () => {
    let e = arranca(partida(5, 2, {}, {}, 2));
    expect(e.totalRondas).toBe(2);
    const as = primero(e, "asesino"), al = primero(e, "aldeano");
    e = sigue(noche(e, { [as]: { objetivo: al } }));
    expect(e.ronda).toBe(2);
    e = dia(e);
    expect(rev(e)).toMatchObject({ tipo: "dia", fin: "asesinos" });
    expect(e.puntos[as]).toBe(1 + 5);
    expect(sigue(e).fase).toBe("terminada");
  });
  it("saltar una noche o un día la cierra sin muertos ni puntos", () => {
    let e = arranca(partida(5, 2));
    e = juega(e, { tipo: "saltar" });
    expect(rev(e)).toMatchObject({ tipo: "noche", muerto: null, fin: null });
    e = sigue(e);
    e = juega(juega(e, { tipo: "discutir" }), { tipo: "saltar" });
    expect(rev(e)).toMatchObject({ tipo: "dia", eliminado: null, fin: null });
    expect(Object.values(e.puntos).every(p => p === 0)).toBe(true);
  });
});

describe("Aldeanos: reconstrucción desde las filas guardadas", () => {
  it("la misma semilla y las mismas acciones dan la misma partida", () => {
    const a = armarArranque(gente(10), "aldeanos", 8, 2, 31, { aldeanos: { votos: "secretos" } })!;
    const filas: FilaAccion[] = [{ id: "arr", jugador: "j0", tipo: "control", datos: { que: "arranque", ...a }, creada: "" }];
    let c = 0;
    const control = (que: string) => filas.push({ id: `f${++c}`, jugador: "j0", tipo: "control", datos: { que }, creada: "" });
    const contesta = (jugador: string, valor: unknown) => filas.push({ id: `f${++c}`, jugador, tipo: "contestar", datos: { valor }, creada: "" });
    let e: EstadoPartida = { ...crearPartida(def, a.cfg, a.semilla, CONTENIDO, a.rondas), control: "j0" };
    const aplicaFilas = (desde: number) => { for (const f of filas.slice(desde)) { const acc = aAccion(f, ["j0", e.control ?? "j0"]); if (acc) e = aplicar(e, acc, CONTENIDO); } };
    let hecho = 1;
    const vuelca = () => { aplicaFilas(hecho); hecho = filas.length; };
    // Papeles: «Ya lo vi» viaja como fila `carta`.
    for (const j of e.cfg.jugadores) filas.push({ id: `f${++c}`, jugador: j.id, tipo: "carta", datos: { que: "visto" }, creada: "" });
    control("discutir"); vuelca();
    // Noche 1 con el pistolero muerto, su disparo, el día y la noche 2.
    const p = primero(e, "pistolero"), as = de(e, "asesino"), doc = primero(e, "doctor");
    for (const j of quienesContestan(e)) contesta(j, as.includes(j) ? { objetivo: p } : j === doc ? { objetivo: doc } : porOmision(e, j));
    vuelca();
    control("revelar"); control("siguiente"); vuelca();
    expect(e.seleccion).toMatchObject({ tipo: "disparo", tirador: p });
    contesta(p, { objetivo: as[0] }); control("revelar"); control("siguiente"); vuelca();
    control("discutir"); vuelca();
    for (const j of quienesContestan(e)) contesta(j, j === vivos(e)[0] ? vivos(e)[1]! : vivos(e)[0]!);
    control("revelar"); control("siguiente"); vuelca();
    expect(e.bitacora.filter(b => b.tipo === "revelada").length).toBeGreaterThanOrEqual(3);
    const r = reconstruir(filas, "j0")!;
    expect(r).toEqual(e);
    expect(JSON.stringify(vistaPublica(r))).toBe(JSON.stringify(vistaPublica(e)));
  });
});
