// Las 26 cartas nuevas en los juegos de mesa (reglas aprobadas por Elías, 27 dic 2026): una prueba por carta y partidas al azar.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { CARTAS_NUEVAS, COMODINES_PARTIDA, CON_OBJETIVO, REGLAS } from "../content/comodinesPartida";
import { COMODINES, COMODINES_NUEVOS, comodinPorId } from "../content/tienda";
import { crearAzar } from "./azar";
import { respuestaBot } from "./bot";
import { aplicar, castigoDe, comodinesUsables, crearPartida, enCarga, objetivoComodin, objetivosComodin, quienesContestan, resultados, type Accion, type AccionSinId, type EstadoPartida } from "./partida";
import { gratisUsables, puedeMandar } from "./comodinesNuevos";
import { aAccion, armarArranque, idAutoRevelar, objetivosLargos, paraPublicar } from "./nucleo";
import { vistaJugador, vistaPublica } from "./vistas";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `J${i}` }));
let k = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `c26-${++k}-xxxx` } as Accion, CONTENIDO);
const usa = (e: EstadoPartida, jugador: string, carta: string, a?: string, gratis = false) => {
  if (a) e = juega(e, { tipo: "apuntar", jugador, a });
  const n = juega(e, { tipo: "usar-carta", jugador, carta, ...(gratis ? { gratis: true } : { cuenta: true }) });
  expect(n, `${carta} de ${jugador} no entró`).not.toBe(e);
  return n;
};
function juego(id: string, n = 4, semilla = 3, op: Parameters<typeof armarArranque>[5] = {}) {
  const a = armarArranque(gente(n), id, 8, 2, semilla, { cartasNuevas: true, ...op })!;
  return crearPartida(JUEGOS.find(j => j.id === id)!, a.cfg, a.semilla, CONTENIDO, a.rondas);
}
const cierra = (e: EstadoPartida) => juega(juega(e, { tipo: "revelar" }), { tipo: "siguiente" });
const contesta = (e: EstadoPartida, valor: unknown) => juega(e, { tipo: "contestar", jugador: e.turnoDe!, valor });
const cumple = (e: EstadoPartida) => cierra(contesta(e, "cumplio"));
/** Un juego por turnos con carta a la vista: Botella (1 punto por cumplir). */
const TURNOS = JUEGOS.find(j => j.motor === "botella")!.id;
const turnos = (semilla = 3, n = 4) => juego(TURNOS, n, semilla);
const otro = (e: EstadoPartida, ...sin: string[]) => e.cfg.jugadores.map(j => j.id).find(j => !sin.includes(j))!;
/** Avanza sin cumplir hasta que le toque a esa persona. */
function hastaQueToque(e: EstadoPartida, j: string) {
  for (let i = 0; i < 40 && e.fase !== "terminada" && e.turnoDe !== j; i++) e = cierra(contesta(e, "paso"));
  expect(e.turnoDe).toBe(j);
  return e;
}
function ruletaA(e: EstadoPartida, j: string) {
  for (let i = 0; i < 80 && e.ruletaExtra?.jugador !== j; i++) e = juega(e, { tipo: "ruleta" });
  expect(e.ruletaExtra?.jugador).toBe(j);
  return e;
}
/** Semilla en la que `j` vuelve a salir después de la primera ronda (la Botella sortea). */
function conTurnoDespues(quien: (e: EstadoPartida) => string) {
  for (let s = 1; s < 60; s++) {
    let e = turnos(s); const j = quien(e);
    const ini = e;
    for (let i = 0; i < 7 && e.fase !== "terminada"; i++) { e = cierra(contesta(e, "paso")); if (e.turnoDe === j && e.fase === "contestando") return { e: ini, j }; }
  }
  throw new Error("sin semilla");
}

describe("solo donde están activas", () => {
  it("sin activar, la partida ofrece y acepta lo mismo que antes", () => {
    const e = juego("que-prefieres", 4, 3, { cartasNuevas: false });
    expect(comodinesUsables(e, "j2")).toEqual(["mesero", "doble-castigo", "candado"]);
    for (const c of CARTAS_NUEVAS) expect(juega(e, { tipo: "usar-carta", jugador: "j2", carta: c, cuenta: true })).toBe(e);
    expect(vistaJugador(e, "j2").misGratis).toBeUndefined();
    expect(juega(e, { tipo: "tengo", jugador: "j2", lista: { escudo: 1 } })).toBe(e);
  });
  it("las 26 tienen nombre, texto y precio, y ninguna está en sobres ni en la Tienda", () => {
    expect(CARTAS_NUEVAS).toHaveLength(26);
    expect(COMODINES_NUEVOS.map(c => c.id).sort()).toEqual([...CARTAS_NUEVAS].sort());
    expect(COMODINES.map(c => c.id).filter(id => (CARTAS_NUEVAS as string[]).includes(id))).toEqual([]);
    for (const id of COMODINES_PARTIDA) expect(comodinPorId(id)?.efecto, id).toBeTruthy();
  });
});

describe("Magia", () => {
  it("Congelado: pierde su próximo turno, sin puntos", () => {
    const { e: ini, j } = conTurnoDespues(e => otro(e, e.turnoDe!));
    let e = usa(ini, otro(ini, j), "congelado", j);
    e = hastaQueToque(cierra(contesta(e, "paso")), j);
    expect(e.respuestas[j]).toBe("paso");
    expect(e.efectos?.congelado).toBe(j);
    expect(e.duraderos?.trampas).toEqual([]);
    expect(cierra(e).puntos[j]).toBe(0);
  });
  it("Congelado en Verdad o reto: la ronda queda lista", () => {
    let e = juego("verdad-reto");
    const j = "j1"; // en orden: ronda 2
    e = usa(e, "j2", "congelado", j);
    e = juega(e, { tipo: "saltar" }); e = juega(e, { tipo: "siguiente" });
    expect(objetivoComodin(e)).toBe(j);
    expect(vistaPublica(e).verdadReto?.etapa).toBe("listo");
  });
  it("Factor regenerativo quita el castigo, y si no hay, la trampa", () => {
    let e = ruletaA(juego("que-prefieres"), "j1");
    e = usa(e, "j1", "regenera");
    expect(castigoDe(e, "j1")).toBeNull();
    let f = usa(juego("que-prefieres"), "j0", "lado-oscuro", "j1");
    f = usa(f, "j1", "regenera");
    expect(f.duraderos?.trampas).toEqual([]);
  });
  it("Velocidad extrema: dos cartas seguidas, suma las dos y luego sigue la partida", () => {
    let e = turnos(); const j = e.turnoDe!, carta = e.carta!.id;
    e = usa(e, j, "velocidad");
    const rev = idAutoRevelar("partida", e);
    e = cumple(e);
    expect([e.ronda, e.turnoDe, e.fase]).toEqual([1, j, "contestando"]);
    expect(e.carta!.id).not.toBe(carta);
    expect(idAutoRevelar("partida", e)).not.toBe(rev); // si no, la segunda revelación se descartaba
    expect(comodinesUsables(e, j)).toEqual([]);
    e = cumple(e);
    expect(e.ronda).toBe(2);
    expect(e.puntos[j]).toBe(2);
  });
  it("Velocidad extrema en la última ronda no se pierde, y no manda rondas ni retos de más al servidor", () => {
    let e = juego("verdad-reto");
    while (e.ronda < e.totalRondas) e = juega(juega(e, { tipo: "saltar" }), { tipo: "siguiente" });
    const j = objetivoComodin(e)!, p = () => (e.seleccion as { pregunta: string }).pregunta;
    e = usa(e, j, "velocidad");
    for (let i = 0; i < 2; i++) {
      e = juega(e, { tipo: "contestar", jugador: j, valor: { elige: "reto" } });
      e = juega(e, { tipo: "contestar", jugador: p(), valor: { fuente: "voz" } });
      e = cierra(juega(e, { tipo: "contestar", jugador: p(), valor: "cumplio" }));
    }
    expect(e.fase).toBe("terminada");
    expect(e.puntos[j]).toBe(4);
    const r = resultados(e).find(x => x.jugador === j)!;
    expect(r.rondas).toBeLessThanOrEqual(e.totalRondas);
    expect(r.retos).toBeLessThanOrEqual(Math.ceil(r.rondas / 4));
  });
  it("Ira de Thor quita lo de su última carta, una sola vez", () => {
    let e = turnos(); const j = e.turnoDe!, yo = otro(e, j);
    e = cumple(e);
    e = usa(e, yo, "thor", j);
    expect(e.puntos[j]).toBe(0);
    expect(objetivosComodin(e, otro(e, j, yo), "thor")).not.toContain(j);
  });
  it("Furia verde: la próxima carta cumplida vale doble y se gasta", () => {
    let e = turnos(); const j = e.turnoDe!;
    e = juega(contesta(usa(e, j, "furia"), "cumplio"), { tipo: "revelar" });
    expect(e.puntos[j]).toBe(2);
    expect(e.efectos?.furia).toEqual([j]);
    expect(e.duraderos?.furia).toEqual([]);
  });
});

describe("Trampa", () => {
  it("Telaraña: en su próximo turno no puede usar comodines", () => {
    const { e: ini, j } = conTurnoDespues(e => otro(e, e.turnoDe!));
    let e = usa(ini, otro(ini, j), "telarana", j);
    e = hastaQueToque(cierra(contesta(e, "paso")), j);
    expect(e.efectos?.telarana).toEqual([j]);
    expect(comodinesUsables(e, j)).toEqual([]);
  });
  it("El chasquido congela a todos menos a quien lo usa, y el Campo de fuerza salva", () => {
    let e = turnos(); const [a, b, c, d] = e.cfg.jugadores.map(j => j.id) as [string, string, string, string];
    e = usa(usa(e, b, "candado"), a, "chasquido");
    expect(e.duraderos?.trampas?.map(t => t.a).sort()).toEqual([c, d].sort());
    expect(e.duraderos?.candados).toEqual([]);
    expect(e.cartaUsada?.nota).toContain("J1");
  });
  it("Campo magnético: usa un comodín del otro, gratis; el dueño no lo puede usar mientras", () => {
    let e = juego("que-prefieres");
    expect(comodinesUsables(e, "j0")).not.toContain("magnetico");
    e = juega(e, { tipo: "tengo", jugador: "j1", lista: { mesero: 1, inventada: 3, anillos: 2, dragon: 1, candado: -1 } });
    expect(e.cartas40?.tienen.j1).toEqual({ mesero: 1, anillos: 2, dragon: 1 });
    expect(juega(e, { tipo: "tengo", jugador: "j1", lista: { mesero: 9 } })).toBe(e); // solo una vez
    e = usa(e, "j0", "magnetico", "j1");
    expect(vistaJugador(e, "j0").misGratis).toEqual(["mesero"]);
    expect(comodinesUsables(e, "j1")).not.toContain("mesero");
    e = usa(e, "j0", "mesero", "j2", true);
    expect(e.duraderos?.mesero?.jugador).toBe("j2");
    expect(vistaJugador(e, "j0").misGratis).toEqual([]);
    expect(JSON.stringify(vistaPublica(e))).not.toContain("tienen");
  });
  it("Penitencia: si no lo cumple (o no contesta) pierde 1; si lo cumple, nada", () => {
    for (const [cumplio, pts] of [[true, 0], [false, -1], [undefined, -1]] as const) {
      let e = usa(turnos(), "j0", "penitencia", "j1");
      expect(e.duraderos?.reto?.para).toEqual(["j1"]);
      expect(juega(e, { tipo: "reto-extra", jugador: "j2", cumplio: true })).toBe(e);
      if (cumplio !== undefined) e = juega(e, { tipo: "reto-extra", jugador: "j1", cumplio });
      e = cierra(contesta(e, "paso"));
      expect(e.puntos.j1).toBe(pts);
      expect(e.duraderos?.reto).toBeUndefined();
    }
  });
  it("Simbiosis: usa gratis lo último que jugó otra persona", () => {
    let e = usa(juego("que-prefieres"), "j0", "mesero", "j1");
    expect(comodinesUsables(e, "j0")).toEqual([]);
    e = usa(e, "j2", "simbiosis");
    expect(gratisUsables(e, "j2", comodinesUsables(e, "j2"))).toEqual(["mesero"]);
    e = usa(e, "j2", "mesero", "j0", true);
    expect(e.duraderos?.mesero).toMatchObject({ jugador: "j0", de: "j2" });
  });
  it("Lado oscuro: los puntos de su próximo turno son de quien la lanzó", () => {
    const { e: ini, j } = conTurnoDespues(e => otro(e, e.turnoDe!)), yo = otro(ini, j);
    let e = usa(ini, yo, "lado-oscuro", j);
    e = hastaQueToque(cierra(contesta(e, "paso")), j);
    const antes = e.puntos[yo]!;
    e = cumple(e);
    expect(e.puntos[j]).toBe(0);
    expect(e.puntos[yo]).toBe(antes + 1);
  });
  it("Kriptonita: sin comodines por una vuelta", () => {
    let e = usa(turnos(), "j0", "kriptonita", "j1");
    for (let i = 0; i < 4; i++) { expect(comodinesUsables(e, "j1")).toEqual([]); e = cierra(contesta(e, "paso")); }
    expect(comodinesUsables(e, "j1").length).toBeGreaterThan(0);
  });
  it("el Campo de fuerza para una carta nueva y Defensa divina la regresa", () => {
    let e = usa(juego("que-prefieres"), "j1", "candado");
    e = usa(e, "j0", "lado-oscuro", "j1");
    expect(e.duraderos?.trampas ?? []).toEqual([]);
    expect(e.efectos?.bloqueo).toEqual({ de: "j0", a: "j1", carta: "lado-oscuro" });
    let f = usa(juego("que-prefieres"), "j0", "lado-oscuro", "j1");
    f = usa(f, "j1", "rebote");
    expect(f.duraderos?.trampas).toMatchObject([{ carta: "lado-oscuro", a: "j0", de: "j1" }]);
  });
});

describe("Defensa", () => {
  it("Desaparición fuera de turno solo cancela el comodín", () => {
    let e = usa(juego("que-prefieres"), "j0", "lado-oscuro", "j1");
    e = usa(e, "j1", "desaparicion");
    expect(e.duraderos?.trampas).toEqual([]);
  });
  it("Desaparición en su turno: pasa al final de la vuelta y se cambian los lugares", () => {
    let e = juego("verdad-reto"); // en orden
    e = usa(e, "j1", "lado-oscuro", "j0");
    e = usa(e, "j0", "desaparicion");
    expect(objetivoComodin(e)).toBe("j3");
    const orden = [objetivoComodin(e)];
    while (e.ronda < 5) { e = juega(juega(e, { tipo: "saltar" }), { tipo: "siguiente" }); orden.push(objetivoComodin(e)); }
    expect(orden).toEqual(["j3", "j1", "j2", "j0", "j0"]);
  });
  it("Repulsor: quien te atacó pierde 1 punto, una vez", () => {
    let e = usa(juego("que-prefieres"), "j0", "mesero", "j1");
    e = usa(e, "j1", "repulsor");
    expect(e.puntos.j0).toBe(-1);
    expect(e.duraderos?.ataque).toEqual({});
  });
  it("Suerte pirata: sin castigo y de 1 a 3 puntos", () => {
    const e = usa(ruletaA(juego("que-prefieres"), "j1"), "j1", "pirata");
    expect(castigoDe(e, "j1")).toBeNull();
    expect([1, 2, 3]).toContain(e.puntos.j1);
  });
  it("Piel de piedra: el próximo castigo va a la mitad; con Broma del Joker queda normal", () => {
    let e = ruletaA(usa(juego("que-prefieres"), "j1", "piedra"), "j1");
    expect(e.ruletaExtra?.mitad).toBe(true);
    expect(e.duraderos?.piedra).toEqual([]);
    e = ruletaA(usa(usa(juego("que-prefieres"), "j1", "piedra"), "j0", "doble-castigo", "j1"), "j1");
    expect([e.ruletaExtra?.mitad, e.ruletaExtra?.doble]).toEqual([undefined, undefined]);
  });
});

describe("Caos", () => {
  it("Cuarta pared: se escoge una regla de la lista y dura una vuelta", () => {
    let e = usa(turnos(), "j0", "cuarta-pared", REGLAS[1]!.id);
    expect(e.duraderos?.regla).toEqual({ id: REGLAS[1]!.id, de: "j0", hasta: 4 });
    for (let i = 0; i < 4; i++) { expect(e.duraderos?.regla).toBeTruthy(); e = cierra(contesta(e, "paso")); }
    expect(e.duraderos?.regla).toBeUndefined();
    expect(juega(turnos(), { tipo: "apuntar", jugador: "j0", a: "regla-inventada" }).apuntado).toBeUndefined();
  });
  it("Marejada: todos pierden 1, menos quien la usa y quien tiene Campo de fuerza", () => {
    const e = usa(usa(juego("que-prefieres"), "j1", "candado"), "j0", "marejada");
    expect(e.puntos).toEqual({ j0: 0, j1: 0, j2: -1, j3: -1 });
  });
  it("Anillos de Sonic no toca los puntos ni se puede copiar", () => {
    const e = usa(juego("que-prefieres"), "j0", "anillos");
    expect(e.puntos.j0).toBe(0);
    expect(comodinesUsables(e, "j1")).not.toContain("simbiosis");
  });
  it("Cambio de humor: cada quien pasa un comodín a su derecha", () => {
    let e = juego("que-prefieres");
    for (const [j, c] of [["j0", "mesero"], ["j1", "candado"], ["j3", "marejada"]] as const) e = juega(e, { tipo: "tengo", jugador: j, lista: { [c]: 1 } });
    e = usa(e, "j0", "humor");
    expect(Object.fromEntries(Object.entries(e.cartas40!.gratis).map(([j, l]) => [j, l.map(x => x.carta)]))).toEqual({ j1: ["mesero"], j2: ["candado"], j0: ["marejada"] });
  });
  it("El Kraken: todos hacen el reto y nadie pierde puntos", () => {
    let e = usa(turnos(), "j0", "kraken");
    expect(e.duraderos?.reto?.para).toHaveLength(4);
    e = cierra(contesta(e, "paso"));
    expect(Object.values(e.puntos)).toEqual([0, 0, 0, 0]);
  });
  it("Jumanji: quien falla pierde 1 punto", () => {
    let e = usa(turnos(), "j0", "jumanji");
    for (const j of ["j0", "j1", "j2"]) e = juega(e, { tipo: "reto-extra", jugador: j, cumplio: j !== "j2" });
    e = cierra(contesta(e, "paso"));
    expect(e.puntos).toEqual({ j0: 0, j1: 0, j2: -1, j3: -1 });
  });
  it("los retos extra nunca son de contacto, de pareja ni de trago", () => {
    for (let s = 1; s < 40; s++) {
      const t = usa(turnos(s), "j0", "kraken").duraderos!.reto!.texto, c = CONTENIDO.cartas.find(x => x.texto === t)!;
      expect([!!c.contacto, c.pidePareja, c.drunk, c.adulto]).toEqual([false, false, false, false]);
    }
  });
});

describe("Legendarias", () => {
  it("Infinity Gauntlet: un comodín gratis en cada uno de sus próximos 3 turnos; el que no usa se vence", () => {
    let e = usa(juego("que-prefieres"), "j0", "guantelete");
    const salieron: number[] = [];
    for (let r = 0; r < 5; r++) {
      for (const j of quienesContestan(e)) e = juega(e, { tipo: "contestar", jugador: j, valor: "a" });
      e = cierra(e);
      salieron.push(vistaJugador(e, "j0").misGratis!.length);
    }
    expect(salieron).toEqual([1, 1, 1, 0, 0]);
  });
  it("Dragon Ball: la carta que quiera, menos una legendaria; una sola", () => {
    let e = usa(juego("que-prefieres"), "j0", "dragon");
    const g = vistaJugador(e, "j0").misGratis!;
    expect(g).toContain("marejada");
    for (const c of ["chasquido", "cuarta-pared", "guantelete", "reliquias", "anillos"]) expect(g).not.toContain(c);
    expect(juega(e, { tipo: "usar-carta", jugador: "j0", carta: "reliquias", gratis: true })).toBe(e);
    e = usa(e, "j0", "marejada", undefined, true);
    expect(e.cartas40?.gratis.j0).toEqual([]);
    expect(juega(juego("que-prefieres"), { tipo: "usar-carta", jugador: "j0", carta: "marejada", gratis: true }).cartaUsada).toBeUndefined();
  });
  it("El Anillo Único: decide quién hace cada carta por una vuelta y el Escudo salva", () => {
    let e = turnos(); const hace = e.turnoDe!, yo = otro(e, hace), va = otro(e, hace, yo);
    e = usa(e, yo, "anillo");
    expect(puedeMandar(e, va, CONTENIDO)).toEqual([]);
    expect(vistaJugador(e, yo).puedoMandar).not.toContain(hace);
    e = juega(e, { tipo: "manda", jugador: yo, a: va });
    expect(e.turnoDe).toBe(va);
    expect(puedeMandar(e, yo, CONTENIDO)).toEqual([]); // una vez por carta
    e = usa(e, va, "escudo");
    expect(e.respuestas[va]).toBe("paso");
    for (let i = 0; i < 4; i++) { expect(e.duraderos?.anillo).toBeTruthy(); e = cierra(e.respuestas[e.turnoDe!] ? e : contesta(e, "paso")); }
    expect(e.duraderos?.anillo).toBeUndefined();
  });
  it("El Anillo Único nunca manda un reto de contacto", () => {
    const base = usa(juego("verdad-reto"), "j1", "anillo"), c = CONTENIDO.cartas.find(x => x.contacto)!;
    expect(puedeMandar(base, "j1", CONTENIDO).length).toBeGreaterThan(0);
    expect(puedeMandar({ ...base, carta: { id: c.id, texto: c.texto } }, "j1", CONTENIDO)).toEqual([]);
  });
  it("Las Reliquias: ningún castigo le toca en 3 rondas", () => {
    let e = usa(juego("que-prefieres"), "j1", "reliquias");
    e = ruletaA(e, "j1");
    expect(e.ruletaExtra?.anulado).toBe(true);
    expect(objetivosComodin(e, "j0", "penitencia")).not.toContain("j1");
    for (let i = 0; i < 3; i++) e = juega(juega(e, { tipo: "saltar" }), { tipo: "siguiente" });
    expect(objetivosComodin(e, "j0", "penitencia")).toContain("j1");
  });
});

describe("lo que viaja", () => {
  const fila = (datos: Record<string, unknown>) => aAccion({ id: "x", jugador: "j0", tipo: "carta", datos } as never, []);
  it("las filas gratis se traducen y lo mal formado se ignora", () => {
    expect(fila({ que: "gratis", carta: "marejada" })).toMatchObject({ tipo: "usar-carta", gratis: true });
    expect(fila({ que: "gratis", carta: "marejada" })).not.toHaveProperty("cuenta");
    expect(fila({ que: "manda", a: "j1" })).toMatchObject({ tipo: "manda", a: "j1" });
    expect(fila({ que: "reto", cumplio: "si" })).toBeNull();
    expect(fila({ que: "tengo", lista: [1] })).toBeNull();
  });
  it("con 14 jugadores y nombres largos cabe en lo que acepta la base, y el celular recupera a quién va", () => {
    const js = Array.from({ length: 14 }, (_, i) => ({ id: `00000000-0000-4000-8000-0000000000${10 + i}`, nombre: `Jugador número ${i}` }));
    const a = armarArranque(js, "que-prefieres", 8, 2, 3, { cartasNuevas: true })!;
    let e = crearPartida(JUEGOS.find(j => j.id === "que-prefieres")!, a.cfg, a.semilla, CONTENIDO, a.rondas);
    for (const j of js) e = juega(e, { tipo: "tengo", jugador: j.id, lista: Object.fromEntries(COMODINES_PARTIDA.map(c => [c, 9])) });
    const p = paraPublicar(e, null, null, null);
    expect(new TextEncoder().encode(JSON.stringify(p.privados)).length).toBeLessThan(50000);
    expect(new TextEncoder().encode(JSON.stringify(p.publico)).length).toBeLessThan(50000);
    const v = vistaJugador(e, js[0]!.id);
    expect(objetivosLargos((p.privados[js[0]!.id] as { misObjetivos: unknown }).misObjetivos, js)).toEqual(v.misObjetivos);
    expect(objetivosLargos({ mesero: ["a"] }, js)).toEqual({ mesero: ["a"] });
  });
});

describe("partidas completas al azar con las 26", () => {
  const JUEGOS_PRUEBA = ["verdad-reto", TURNOS, "que-prefieres", "impostor", ...["ruleta", "conteo", "senalar", "confesion", "fisico", "dados", "pareja", "competencia"].flatMap(m => JUEGOS.find(j => j.motor === m)?.id ?? [])];
  it.each(JUEGOS_PRUEBA)("%s", id => {
    const usadas = new Set<string>();
    let jugadas = 0;
    for (let s = 1; s <= 12; s++) {
      const az = crearAzar(s * 7 + 3), a = armarArranque(gente(4), id, 6, 4, s, { cartasNuevas: true, modalidad: ["dados", "pareja"].includes(JUEGOS.find(j => j.id === id)!.motor!) ? "parejas" : "individual" });
      if (!a) continue;
      let e: EstadoPartida = { ...crearPartida(JUEGOS.find(j => j.id === id)!, a.cfg, a.semilla, CONTENIDO, a.rondas), control: "j0" };
      for (const j of a.cfg.jugadores) e = juega(e, { tipo: "tengo", jugador: j.id, lista: Object.fromEntries(COMODINES_PARTIDA.map(c => [c, 1])) });
      let pasos = 0;
      while (e.fase !== "terminada") {
        if (++pasos > 500) throw new Error(`${id}/${s}: se trabó en la ronda ${e.ronda} (${e.fase}), última carta ${e.cartaUsada?.carta}`);
        if (enCarga(e)) { e = juega(e, { tipo: "comenzar" }); continue; }
        if (az.entero(3) === 0) e = juega(e, { tipo: "ruleta" }); // castigos: Suerte pirata, Piel de piedra, Factor regenerativo
        for (const j of az.mezclar(e.cfg.jugadores.map(x => x.id)).slice(0, 2)) {
          const lista = comodinesUsables(e, j), g = gratisUsables(e, j, lista);
          if (!lista.length) continue;
          const nuevas = lista.filter(c => (CARTAS_NUEVAS as string[]).includes(c)), c = az.elegir(g.length ? g : nuevas.length ? nuevas : lista);
          const o = (CON_OBJETIVO as string[]).includes(c) ? az.elegir(objetivosComodin(e, j, c as never)) : undefined;
          e = usa(e, j, c, o, g.length > 0); usadas.add(c); jugadas++;
          if (e.efectos?.caminos) e = juega(e, { tipo: "camino", jugador: j, i: 0 });
        }
        for (const j of e.cfg.jugadores) { const m = puedeMandar(e, j.id, CONTENIDO); if (m.length) e = juega(e, { tipo: "manda", jugador: j.id, a: az.elegir(m) }); }
        for (const p of Object.values(e.puntos)) expect(Number.isFinite(p)).toBe(true);
        if (e.fase === "revelada") { const n = juega(e, { tipo: "siguiente" }); e = n === e ? juega(e, { tipo: "saltar" }) : n; continue; }
        const antes = e;
        for (const j of quienesContestan(e)) if (!(j in e.respuestas)) { const r = respuestaBot(e, j, az); if (r) e = juega(e, r as AccionSinId); }
        const n = juega(e, { tipo: "revelar" });
        if (n !== e) e = n; else if (e === antes) e = juega(e, { tipo: "saltar" });
      }
      for (const r of resultados(e)) { expect(r.rondas).toBeLessThanOrEqual(e.totalRondas); expect(r.retos).toBeLessThanOrEqual(Math.ceil(r.rondas / e.cfg.jugadores.length)); }
    }
    expect(jugadas, id).toBeGreaterThan(20);
    if (id === "verdad-reto") expect(CARTAS_NUEVAS.filter(c => !usadas.has(c))).toEqual([]);
  });
});
