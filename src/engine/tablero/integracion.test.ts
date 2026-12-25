// ALV Tablero conectado al motor de ALV: arranque, jugadas como «contestar», controles del anfitrión como filas
// `control` con `que: "tablero-…"`, falsos y reconstrucción desde las filas.
import { describe, expect, it } from "vitest";
import { calcularCopas, esResultado, type ResultadoJuego } from "../copas";
import { CONTENIDO } from "../../content";
import { JUEGOS } from "../../content/catalogo";
import { MODALIDADES_JUEGO } from "../../content/configurar";
import { crearAzar } from "../azar";
import { accionesBot } from "../bot";
import { aAccion, armarArranque, reconstruir, relojLogico, type FilaAccion } from "../nucleo";
import { aplicar, crearPartida, enCarga, juegoParaGuardar, resultados, type AccionSinId, type EstadoPartida } from "../partida";
import { vistaPublica } from "../vistas";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `Persona ${i}` }));
const def = JUEGOS.find(j => j.id === "tablero")!;
let k = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `ti-${++k}` } as never, CONTENIDO);
const OP = { ejes: { temperatura: 2 as const, voltaje: 2 as const, drunk: true }, tablero: { largo: "corta" as const, social: true, minijuegos: ["bala", "martillazo"] } };

function nueva(n: number, semilla: number, op: object = OP): EstadoPartida {
  const a = armarArranque(gente(n), "tablero", 5, 2, semilla, op as never);
  expect(a, `tablero con ${n}: no arranca`).not.toBeNull();
  return { ...crearPartida(def, a!.cfg, a!.semilla, CONTENIDO, a!.rondas), control: "j0" };
}

/** Juega toda la partida: los falsos contestan y el anfitrión da por cumplidas las sociales y manda el podio del minijuego. */
function jugarToda(e0: EstadoPartida, semilla: number, alPaso?: (e: EstadoPartida) => void) {
  const az = crearAzar(semilla);
  const todos = e0.cfg.jugadores.map(j => j.id);
  let e = e0, pasos = 0;
  while (e.tablero!.etapa.e !== "final") {
    if (++pasos > 2000) throw new Error(`trabada en la ronda ${e.ronda}: ${JSON.stringify(e.tablero?.etapa)}`);
    if (enCarga(e)) { e = juega(e, { tipo: "comenzar" }); continue; }
    const t = e.tablero!, et = t.etapa;
    expect(JSON.stringify(vistaPublica(e).tablero)).toBe(JSON.stringify(t));
    alPaso?.(e);
    if (et.e === "casilla" && et.tipo === "social" && et.consentimiento !== "pendiente") { e = juega(e, { tipo: "tablero", que: "cumplio", datos: {} }); continue; }
    if (et.e === "minijuego" && et.mini !== "reloj") {
      const orden = az.mezclar(todos);
      e = juega(e, { tipo: "tablero", que: "mj-podio", datos: { ronda: t.ronda, podio: orden.map((j, i) => ({ jugador: j, lugar: i + 1 })) } });
      continue;
    }
    const acciones = accionesBot(e, todos, az);
    expect(acciones.length, `nadie puede jugar: ${JSON.stringify(et)}`).toBeGreaterThan(0);
    for (const a of acciones) e = juega(e, a);
  }
  return { e, pasos };
}

describe("ALV Tablero en el motor de ALV", () => {
  it("está en el catálogo, de 2 a 14, individual", () => {
    expect(def).toMatchObject({ motor: "tablero", minJugadores: 2, maxJugadores: 14 });
    expect(MODALIDADES_JUEGO.tablero).toEqual(["individual"]);
  });

  for (const n of [2, 5, 8, 14]) it(`una partida entera con ${n} falsos llega al final`, () => {
    const { e, pasos } = jugarToda(nueva(n, 40 + n), n);
    expect(pasos).toBeLessThan(2000);
    expect(e.tablero!.etapa).toEqual({ e: "final" });
    const r = resultados(e);
    expect(r).toHaveLength(n);
    // El lugar va por coronas y luego monedas.
    const x = (id: string) => e.tablero!.jugadores[id]!;
    for (let i = 1; i < r.length; i++) {
      const a = x(r[i - 1]!.jugador), b = x(r[i]!.jugador);
      expect(a.coronas > b.coronas || (a.coronas === b.coronas && a.monedas >= b.monedas)).toBe(true);
    }
    for (const y of r) expect(y.puntos).toBe(x(y.jugador).coronas);
    expect(Object.keys(e.privado)).toEqual([]);
  });

  it("las cartas que nombran a alguien dicen el nombre de un jugador, nunca «alguien» a secas", () => {
    let vistas = 0;
    for (const semilla of [3, 8, 21, 34]) jugarToda(nueva(8, semilla), semilla, e => {
      const id = e.carta?.id;
      const original = id ? CONTENIDO.cartas.find(c => c.id === id)?.texto : undefined;
      if (!original || !/\{(alguien|pareja)\}/.test(original)) return;
      vistas++;
      expect(e.carta!.texto, original).toMatch(/Persona \d/);
      expect(e.carta!.texto).not.toContain("{");
    });
    expect(vistas).toBeGreaterThan(0);
  });

  it("el final se queda en pantalla con los premios hasta que el anfitrión sigue", () => {
    const { e } = jugarToda(nueva(4, 77), 4);
    expect(e.fase).toBe("revelada");
    expect(vistaPublica(e).revelado).toMatchObject({ fin: true });
    expect(e.tablero!.premios?.masMj.length).toBeGreaterThan(0);
    const otro = juega(e, { tipo: "contestar", jugador: "j1", valor: { que: "tirar" } } as never);
    expect(otro.fase).toBe("revelada");
    const fin = juega(e, { tipo: "siguiente" } as never);
    expect(fin.fase).toBe("terminada");
    expect(resultados(fin)).toHaveLength(4);
  });

  it("lo que va a la nube (071): id tablero, rondas jugadas, retos = sociales cumplidas y nunca más que las rondas", () => {
    const { e } = jugarToda(nueva(6, 91), 6);
    const fin = juega(e, { tipo: "siguiente" } as never);
    expect(juegoParaGuardar(fin)).toBe("tablero");
    const r = resultados(fin);
    for (const y of r) {
      expect(y.rondas).toBe(fin.totalRondas);
      expect(y.retos).toBe(fin.tablero!.jugadores[y.jugador]!.sociales);
      expect(y.retos).toBeLessThanOrEqual(y.rondas); // el tope del servidor para el tablero
      expect(y.lugar).toBeGreaterThanOrEqual(1); expect(y.lugar).toBeLessThanOrEqual(6);
    }
    expect(r.some(y => y.retos > 0)).toBe(true);
  });

  it("si se termina a media ronda, los retos nunca pasan de las rondas pagadas (si no, la nube tira la fila entera)", () => {
    const e = nueva(3, 17);
    const r = resultados({ ...e, retos: { j0: 2, j1: 1 } });
    for (const y of r) expect(y.retos).toBeLessThanOrEqual(y.rondas);
  });

  it("cuenta para las copas de la noche con sus coronas", () => {
    const { e } = jugarToda(nueva(3, 31), 3);
    const fin = juega(e, { tipo: "siguiente" } as never);
    const v = vistaPublica(fin);
    expect(esResultado(v)).toBe(true);
    const c = calcularCopas([v as unknown as ResultadoJuego]);
    for (const j of fin.cfg.jugadores) expect(c.totales[j.id]).toBe(fin.tablero!.jugadores[j.id]!.coronas);
  });

  it("terminar antes deja la partida terminada sin premios sorpresa", () => {
    const e = juega(nueva(3, 5), { tipo: "terminar" } as never);
    expect(e.fase).toBe("terminada");
  });

  it("sin controles toca «Para el reloj» y los falsos lo juegan", () => {
    const { e } = jugarToda(nueva(3, 9, { ...OP, tablero: { ...OP.tablero, sinControles: true } }), 3);
    expect(e.tablero!.etapa).toEqual({ e: "final" });
    expect(e.tablero!.miniUsados).toEqual([]); // sin controles nunca se abre un minijuego de ALV PARTY
  });

  it("la casilla social trae una carta del contenido con los filtros de la sala", () => {
    let e = nueva(6, 77);
    const todos = e.cfg.jugadores.map(j => j.id), az = crearAzar(2);
    for (let i = 0; i < 400 && !(e.tablero!.etapa.e === "casilla" && e.tablero!.etapa.tipo === "social"); i++) {
      if (enCarga(e)) { e = juega(e, { tipo: "comenzar" }); continue; }
      const et = e.tablero!.etapa;
      if (et.e === "minijuego") { e = juega(e, { tipo: "tablero", que: "mj-saltar", datos: { ronda: e.tablero!.ronda } }); continue; }
      for (const a of accionesBot(e, todos, az)) e = juega(e, a);
    }
    const et = e.tablero!.etapa as { carta: string };
    const c = CONTENIDO.cartas.find(x => x.id === et.carta)!;
    expect(["verdad", "reto"]).toContain(c.mazo);
    expect(e.carta?.id).toBe(c.id);
    expect(c.nivel).toBeLessThanOrEqual(2);
  });

  it("una fila `tablero-…` solo cuenta si viene de quien controla", () => {
    const f: FilaAccion = { id: "f1", jugador: "j3", tipo: "control", datos: { que: "tablero-mj-podio", ronda: 1, podio: [] }, creada: "" };
    expect(aAccion(f, ["j0"])).toBeNull();
    expect(aAccion({ ...f, jugador: "j0" }, ["j0"])).toMatchObject({ tipo: "tablero", que: "mj-podio", datos: { ronda: 1 } });
    expect(aAccion({ ...f, jugador: "j0", datos: { que: "tablero-borrar-todo" } }, ["j0"])).toBeNull();
  });

  it("recargar a mitad de un turno deja la partida igual, sin volver a tirar", () => {
    const a = armarArranque(gente(4), "tablero", 5, 2, 123, OP as never)!;
    const filas: FilaAccion[] = [{ id: "a0", jugador: "j0", tipo: "control", datos: { que: "arranque", ...a }, creada: "" }];
    let e = reconstruir(filas, "j0")!;
    const az = crearAzar(5), todos = e.cfg.jugadores.map(j => j.id);
    for (let i = 0; i < 6; i++) {
      for (const acc of accionesBot(e, todos, az)) {
        if (acc.tipo !== "contestar") continue;
        filas.push({ id: `c${filas.length}`, jugador: acc.jugador, tipo: "contestar", datos: { valor: acc.valor }, creada: "" });
      }
      e = reconstruir(filas, "j0")!;
    }
    const otra = reconstruir(filas, "j0")!;
    expect(otra.tablero).toEqual(e.tablero);
    expect(otra.tablero!.dado).toEqual(e.tablero!.dado);
  });

  it("en el minijuego no se pide «revelar» automático (el tablero no revela rondas)", () => {
    let e = nueva(3, 5);
    const todos = e.cfg.jugadores.map(j => j.id), az = crearAzar(3);
    for (let i = 0; i < 300 && e.tablero!.etapa.e !== "minijuego"; i++) {
      if (enCarga(e)) { e = juega(e, { tipo: "comenzar" }); continue; }
      const et = e.tablero!.etapa;
      if (et.e === "casilla" && et.tipo === "social" && et.consentimiento !== "pendiente") { e = juega(e, { tipo: "tablero", que: "cumplio", datos: {} }); continue; }
      for (const a of accionesBot(e, todos, az)) e = juega(e, a);
    }
    expect(e.tablero!.etapa.e).toBe("minijuego");
    expect(relojLogico(e).listos).toBe(false);
  });

  it("recargar desde las filas da lo mismo que jugar paso a paso, también con los controles del anfitrión", () => {
    const a = armarArranque(gente(4), "tablero", 5, 2, 123, OP as never)!;
    const filas: FilaAccion[] = [{ id: "a0", jugador: "j0", tipo: "control", datos: { que: "arranque", ...a }, creada: "" }];
    let e = reconstruir(filas, "j0")!;
    const az = crearAzar(5), todos = e.cfg.jugadores.map(j => j.id);
    let controles = 0, recargas = 0;
    const fila = (x: Omit<FilaAccion, "id" | "creada">) => { filas.push({ ...x, id: `f${filas.length}`, creada: "" } as FilaAccion); };
    for (let i = 0; i < 120 && e.tablero!.ronda < 3; i++) {
      if (enCarga(e)) { fila({ jugador: "j0", tipo: "control", datos: { que: "comenzar" } }); }
      else {
        const t = e.tablero!, et = t.etapa;
        if (et.e === "casilla" && et.tipo === "social" && et.consentimiento !== "pendiente") { fila({ jugador: "j0", tipo: "control", datos: { que: "tablero-cumplio" } }); controles++; }
        else if (et.e === "minijuego") { fila({ jugador: "j0", tipo: "control", datos: { que: "tablero-mj-podio", ronda: t.ronda, podio: todos.map((j, k) => ({ jugador: j, lugar: k + 1 })) } }); controles++; }
        else for (const acc of accionesBot(e, todos, az)) if (acc.tipo === "contestar") fila({ jugador: acc.jugador, tipo: "contestar", datos: { valor: acc.valor } });
      }
      // Paso a paso: el estado anterior más la última fila, con `aplicar`…
      const ult = filas[filas.length - 1]!, acc = aAccion(ult, ["j0"]);
      expect(acc, JSON.stringify(ult)).not.toBeNull();
      const paso = aplicar(e, { ...acc!, id: ult.id } as never, CONTENIDO);
      // …contra recargar: todas las filas desde el arranque, más una repetida (mismo id) que no debe contar dos veces.
      const recargada = reconstruir([...filas, ult], "j0")!;
      expect(recargada.tablero).toEqual(paso.tablero);
      expect(recargada.version).toBe(paso.version);
      recargas++;
      e = paso;
    }
    expect(e.tablero!.ronda).toBeGreaterThanOrEqual(3); // pasó por minijuegos y siguió
    expect(controles).toBeGreaterThan(0);
    expect(recargas).toBeGreaterThan(10);
  });

  it("un podio repetido o de otra ronda no paga dos veces", () => {
    let e = nueva(3, 5);
    const todos = e.cfg.jugadores.map(j => j.id), az = crearAzar(3);
    for (let i = 0; i < 300 && e.tablero!.etapa.e !== "minijuego"; i++) {
      if (enCarga(e)) { e = juega(e, { tipo: "comenzar" }); continue; }
      const et = e.tablero!.etapa;
      if (et.e === "casilla" && et.tipo === "social" && et.consentimiento !== "pendiente") { e = juega(e, { tipo: "tablero", que: "cumplio", datos: {} }); continue; }
      for (const acc of accionesBot(e, todos, az)) e = juega(e, acc);
    }
    const podio = { ronda: 1, podio: [{ jugador: "j1", lugar: 1 }] };
    const una = juega(e, { tipo: "tablero", que: "mj-podio", datos: podio });
    const m = una.tablero!.jugadores.j1!.monedas;
    const dos = juega(una, { tipo: "tablero", que: "mj-podio", datos: podio });
    expect(dos.tablero!.jugadores.j1!.monedas).toBe(m);
    expect(juega(e, { tipo: "tablero", que: "mj-podio", datos: { ...podio, ronda: 2 } }).tablero).toEqual(e.tablero);
  });
});
