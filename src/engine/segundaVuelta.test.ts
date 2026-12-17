// Segunda vuelta de votación (Elías, 16 dic: «Sí, empieza»): si una votación del día (El impostor con eliminación y
// Aldeanos) empata entre dos o más personas, se vota otra vez solo entre ellas y sin ellas. Si vuelve a empatar, nadie sale.
// Un empate con «Nadie» (los votos de «Nadie» igualan o pasan al más votado) sigue cerrando la ronda de una vez.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { accionesBot } from "./bot";
import { crearAzar } from "./azar";
import { aplicar, crearPartida, quienesContestan, SALTAR_VOTO, vivos, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import { armarArranque, idAutoRevelar } from "./nucleo";
import { vistaPublica } from "./vistas";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `J${i}` }));
let k = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `sv${++k}` } as Accion, CONTENIDO);

// ---------- El impostor ----------
const impostorDef = JUEGOS.find(j => j.id === "impostor")!;
function impostor(n: number, semilla = 5) {
  const a = armarArranque(gente(n), "impostor", 8, 2, semilla, { impostor: { cantidad: 1, tema: null, nave: true, adivina: false } })!;
  return crearPartida(impostorDef, a.cfg, a.semilla, CONTENIDO, a.rondas);
}
/** Todos dicen su palabra y queda abierta la votación. */
function alVoto(e: EstadoPartida) {
  e = juega(e, { tipo: "discutir" });
  for (const j of vistaPublica(e).impostor!.orden) e = juega(e, { tipo: "pista", jugador: j, texto: `dice ${j}` });
  return e;
}
const vota = (e: EstadoPartida, voto: (j: string) => string) => {
  for (const j of quienesContestan(e)) e = juega(e, { tipo: "contestar", jugador: j, valor: voto(j) });
  return e;
};
/** Con 6 en la nave: J0 y J1 empatan con 2 votos. */
const empateDe6 = (j: string) => ({ j0: "j1", j1: "j0", j2: "j0", j3: "j1", j4: "j2", j5: "j3" })[j]!;
type Rev = { eliminado: string | null; empate: boolean; desempate?: { candidatos: string[]; primera: Record<string, number> } };
const rev = (e: EstadoPartida) => e.revelado as Rev;

describe("Revelación automática de la segunda vuelta", () => {
  it("lleva otro id que la de la primera, o la sala la descarta como repetida y la ronda se traba", () => {
    const primera = vota(alVoto(impostor(6)), empateDe6);
    const segunda = juega(primera, { tipo: "revelar" });
    expect(segunda.desempate).toBeDefined();
    expect(idAutoRevelar("partida-1", segunda)).not.toBe(idAutoRevelar("partida-1", primera));
  });
});

describe("Empate de prueba de los jugadores falsos", () => {
  it("Aldeanos: los falsos dejan a los dos últimos empatados y se abre la segunda vuelta", () => {
    let e = alDia(aldea(8, 3));
    const v = vivos(e), persona = v[0]!, bots = v.slice(1), par = v.slice(-2);
    for (const a of accionesBot(e, bots, crearAzar(2), { empate: true })) e = juega(e, a);
    const suelto = v.find(x => x !== persona && !par.includes(x))!;
    e = juega(e, { tipo: "contestar", jugador: persona, valor: suelto });
    e = juega(e, { tipo: "revelar" });
    expect(e.fase).toBe("contestando");
    expect([...(e.desempate?.candidatos ?? [])].sort()).toEqual([...par].sort());
  });
});

describe("Segunda vuelta: El impostor", () => {
  it("un empate entre personas abre otra votación en vez de revelar", () => {
    const e = juega(vota(alVoto(impostor(6)), empateDe6), { tipo: "revelar" });
    expect(e.fase).toBe("contestando");
    expect(e.revelado).toBeUndefined();
    expect(e.respuestas).toEqual({});
    expect(e.desempate!.candidatos.sort()).toEqual(["j0", "j1"]);
    expect(e.desempate!.primera).toMatchObject({ j0: 2, j1: 2 });
    // Los empatados no votan: la votación espera solo a los otros cuatro.
    expect(quienesContestan(e)).toEqual(["j2", "j3", "j4", "j5"]);
    const v = vistaPublica(e);
    expect(v.desempate!.candidatos.sort()).toEqual(["j0", "j1"]);
    expect(v.esperados).toEqual(["j2", "j3", "j4", "j5"]);
  });

  it("solo se puede votar a los empatados, y ellos no votan", () => {
    const e = juega(vota(alVoto(impostor(6)), empateDe6), { tipo: "revelar" });
    expect(juega(e, { tipo: "contestar", jugador: "j2", valor: "j4" })).toBe(e); // no empatado
    expect(juega(e, { tipo: "contestar", jugador: "j0", valor: "j1" })).toBe(e); // empatado: no vota
    expect(juega(e, { tipo: "contestar", jugador: "j2", valor: "j0" })).not.toBe(e);
  });

  it("la segunda vuelta desempata: sale el más votado y se ve la primera", () => {
    let e = juega(vota(alVoto(impostor(6)), empateDe6), { tipo: "revelar" });
    e = juega(vota(e, () => "j0"), { tipo: "revelar" });
    expect(e.fase).toBe("revelada");
    expect(rev(e)).toMatchObject({ eliminado: "j0", empate: false });
    expect(rev(e).desempate!.candidatos.sort()).toEqual(["j0", "j1"]);
    expect(e.eliminados).toEqual(["j0"]);
  });

  it("si vuelve a empatar, nadie sale y no hay tercera votación", () => {
    let e = juega(vota(alVoto(impostor(6)), empateDe6), { tipo: "revelar" });
    e = juega(vota(e, j => (j === "j2" || j === "j3" ? "j0" : "j1")), { tipo: "revelar" });
    expect(e.fase).toBe("revelada");
    expect(rev(e)).toMatchObject({ eliminado: null, empate: true });
    expect(e.eliminados ?? []).toEqual([]);
  });

  it("«Nadie» que iguala al más votado cierra la ronda sin segunda vuelta", () => {
    const e = juega(vota(alVoto(impostor(6)), j => (j === "j0" ? "j1" : j === "j1" ? "j0" : SALTAR_VOTO)), { tipo: "revelar" });
    expect(e.fase).toBe("revelada");
    expect(e.desempate).toBeUndefined();
    expect(rev(e)).toMatchObject({ eliminado: null, empate: true });
  });

  it("sin empate no cambia nada", () => {
    const e = juega(vota(alVoto(impostor(6)), j => (j === "j0" ? "j1" : "j0")), { tipo: "revelar" });
    expect(e.fase).toBe("revelada");
    expect(e.desempate).toBeUndefined();
    expect(rev(e).eliminado).toBe("j0");
  });

  it("la ronda siguiente empieza sin desempate", () => {
    let e = juega(vota(alVoto(impostor(6)), empateDe6), { tipo: "revelar" });
    e = juega(vota(e, () => "j0"), { tipo: "revelar" });
    const n = juega(e, { tipo: "siguiente" });
    if (n.fase !== "terminada") expect(n.desempate).toBeUndefined();
  });

  it("«Seguir sin él» en la primera votación también abre la segunda si hay empate", () => {
    // J5 no vota: con 5 votos, j0 y j1 empatan.
    let e = alVoto(impostor(6));
    for (const j of ["j0", "j1", "j2", "j3", "j4"]) e = juega(e, { tipo: "contestar", jugador: j, valor: ({ j0: "j1", j1: "j0", j2: "j0", j3: "j1", j4: "j2" })[j]! });
    e = juega(e, { tipo: "seguir-sin" });
    expect(e.fase).toBe("contestando");
    expect(e.desempate!.candidatos.sort()).toEqual(["j0", "j1"]);
  });
});

// ---------- Aldeanos ----------
const aldeanosDef = JUEGOS.find(j => j.id === "aldeanos")!;
function aldea(n: number, semilla = 1) {
  const a = armarArranque(gente(n), "aldeanos", 8, 2, semilla, { aldeanos: {} })!;
  return crearPartida(aldeanosDef, a.cfg, a.semilla, CONTENIDO, a.rondas);
}
/** Papeles vistos, primera noche (cada quien toca algo que no mata de más) y amanecer: queda abierto el día. */
function alDia(e: EstadoPartida) {
  for (const j of e.cfg.jugadores) e = juega(e, { tipo: "visto", jugador: j.id });
  e = juega(e, { tipo: "discutir" });
  for (const j of quienesContestan(e)) {
    const p = e.privado[j] as { rol: string; ultimo?: string };
    const quedan = vivos(e);
    const valor = p.rol === "paramedico" ? { reanimar: false } : p.rol === "doctor" ? { objetivo: quedan.find(x => x !== p.ultimo) } : { objetivo: quedan.find(x => x !== j && (p.rol !== "asesino" || (e.privado[x] as { rol: string }).rol !== "asesino")) };
    e = juega(e, { tipo: "contestar", jugador: j, valor });
  }
  e = juega(e, { tipo: "revelar" });
  e = juega(e, { tipo: "siguiente" });
  return juega(e, { tipo: "discutir" });
}

/** Con 5 o más vivos: L0 y L1 empatan con 2 votos; los demás reparten un voto sueltos (L2, L3 o L4 con uno). */
const votoEmpate = (L: string[]) => (j: string) => {
  const i = L.indexOf(j), suelto = [L[3]!, L[2]!, L[4]!];
  return i === 0 ? L[1]! : i === 1 ? L[0]! : i === 2 ? L[0]! : i === 3 ? L[1]! : suelto[i - 4]!;
};

describe("Segunda vuelta: Aldeanos", () => {
  it("un empate de día abre la segunda vuelta solo entre los empatados", () => {
    let e = alDia(aldea(7));
    expect(e.seleccion).toMatchObject({ tipo: "dia" });
    const L = vivos(e);
    e = vota(e, votoEmpate(L));
    e = juega(e, { tipo: "revelar" });
    expect(e.fase).toBe("contestando");
    expect(e.desempate!.candidatos.sort()).toEqual([L[0]!, L[1]!].sort());
    expect(quienesContestan(e)).toEqual(L.filter(j => j !== L[0] && j !== L[1]));
    expect(juega(e, { tipo: "contestar", jugador: L[2]!, valor: L[4]! })).toBe(e);
    e = juega(vota(e, () => L[0]!), { tipo: "revelar" });
    expect(e.fase).toBe("revelada");
    expect(e.revelado).toMatchObject({ tipo: "dia", eliminado: L[0], empate: false });
    expect((e.revelado as Rev).desempate).toBeDefined();
  });

  it("si la segunda vuelta también empata, nadie sale", () => {
    let e = alDia(aldea(7));
    const L = vivos(e);
    e = juega(vota(e, votoEmpate(L)), { tipo: "revelar" });
    const votantes = quienesContestan(e);
    // Dos votos a cada uno; si sobra alguien, vota «Nadie» (1 voto de «Nadie» no alcanza a los 2 de cada empatado).
    e = vota(e, j => { const i = votantes.indexOf(j); return i < 2 ? L[0]! : i < 4 ? L[1]! : SALTAR_VOTO; });
    e = juega(e, { tipo: "revelar" });
    expect(e.fase).toBe("revelada");
    expect(e.revelado).toMatchObject({ eliminado: null, empate: true });
  });
});
