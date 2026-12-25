// El anfitrión usa su panel mientras los demás juegan: nada debe trabar la partida ni dejarla sin equipos, turno o jugadores.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { crearAzar } from "../engine/azar";
import { filasBot } from "../engine/bot";
import { aAccion, armarArranque, crearCinta, paraPublicar, reconstruir, type FilaAccion } from "../engine/nucleo";
import { crearPartida, enCarga, type EstadoPartida } from "../engine/partida";
import { bytes, escenarios, type Escenario } from "./celulares";

function correr(caso: Escenario, semilla: number) {
  const az = crearAzar(semilla), uno = <T,>(l: readonly T[]) => l[Math.floor(az.siguiente() * l.length)]!;
  const gente = Array.from({ length: Math.min(16, caso.cantidad + 2) }, (_, i) => ({ id: `persona-${i}`, nombre: `Persona ${i}` })), dentro = gente.slice(0, caso.cantidad), yo = dentro[0]!.id;
  const arranque = armarArranque(dentro, caso.juego, 3, 1, semilla, { modalidad: caso.modalidad, explicar: false, comodines: true, grupos: Object.fromEntries(dentro.map((j, i) => [j.id, i % 2 ? "a" : "b"])) })!;
  const filas: FilaAccion[] = [];
  const nueva = (jugador: string, tipo: FilaAccion["tipo"], datos: Record<string, unknown>): FilaAccion => ({ id: `anfitrion-${filas.length}`, jugador, tipo, datos, creada: "2026-12-25T00:00:00.000Z" });
  filas.push(nueva(yo, "control", { que: "arranque", ...arranque }));
  const cinta = crearCinta({ ...crearPartida(JUEGOS.find(j => j.id === caso.juego)!, arranque.cfg, semilla, CONTENIDO, arranque.rondas), control: yo });
  const dar = (f: FilaAccion) => { filas.push(f); const a = aAccion(f, [yo]); if (a) cinta.dar(a); };
  const control = (que: string, datos: Record<string, unknown> = {}) => dar(nueva(yo, "control", { que, ...datos }));
  const e = (): EstadoPartida => cinta.estado;
  let movidos = 0;
  for (let i = 0; i < 70 && e().fase !== "terminada"; i++) {
    if (enCarga(e())) control("comenzar");
    const antes = e(), ids = antes.cfg.jugadores.map(j => j.id), quien = uno([...ids, "a", "b"]);
    switch (Math.floor(az.siguiente() * 11)) {
      case 0: control("admin-puntos", { quien, puntos: uno([-100, -1, 1, 100]) }); break;
      case 1: control("admin-turno", { quien }); break;
      case 2: control("admin-carta"); break;
      case 3: control("admin-casilla", { casilla: Math.floor(az.siguiente() * 25) }); break;
      case 4: control("admin-equipo", { jugador: uno(ids), equipo: uno(["a", "b"]) }); break;
      case 5: control("admin-quitar", { jugador: uno(ids) }); break;
      case 6: control("admin-agregar", { jugador: uno(gente).id, nombre: "Quien llegó" }); break;
      case 7: control("admin-deshacer"); break;
      case 8: control(antes.fase === "revelada" ? "siguiente" : "saltar"); break;
      default: for (const f of filasBot(antes, ids, az)) dar(nueva(f.jugador, f.tipo, f.datos));
    }
    if (e() !== antes) movidos++;
    const x = e(), js = x.cfg.jugadores.map(j => j.id);
    expect(js.length).toBeGreaterThanOrEqual(2);
    expect(new Set(js).size).toBe(js.length);
    expect(js).toContain(yo);
    if (x.fase === "contestando" && x.turnoDe) expect(js).toContain(x.turnoDe);
    if (caso.modalidad === "equipos") for (const g of ["a", "b"]) expect(x.cfg.jugadores.some(j => j.equipo === g), "equipo vacío").toBe(true);
    if (x.navidad?.juego === "jeopardy") expect(x.navidad.participantes[x.navidad.turno]).toBeTruthy();
    const pub = paraPublicar(x, null);
    expect(bytes(pub.publico)).toBeLessThanOrEqual(50000);
    // Ya revelada, `esperados` solo recuerda quién jugó: nadie lo está esperando.
    if (x.fase === "contestando") for (const j of pub.publico.esperados) expect(js, "se espera a alguien que ya no está").toContain(j);
    for (const p of Object.values(pub.privados)) expect(bytes(p)).toBeLessThanOrEqual(4000);
  }
  expect(reconstruir(filas, yo)).toEqual(e());
  control("terminar");
  expect(e().fase).toBe("terminada");
  return movidos;
}

describe("panel del anfitrión en plena partida", () => {
  for (const caso of escenarios.filter(c => c.cantidad === 13 || c.cantidad === 8)) it(`${caso.juego}: ${caso.cantidad}, ${caso.modalidad}`, () => {
    for (const semilla of [7, 88, 1225]) expect(correr(caso, semilla)).toBeGreaterThan(0);
  });
});
