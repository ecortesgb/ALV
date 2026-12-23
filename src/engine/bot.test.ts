// Jugadores de prueba (Local): contestan solos lo que pide cada etapa. Aquí se juega una partida entera de cada juego
// solo con ellos, por el mismo camino que la app (armarArranque → crearPartida → aplicar), y se revisa que no se trabe.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { MODALIDADES_JUEGO } from "../content/configurar";
import { accionesBot, filasBot } from "./bot";
import { crearAzar } from "./azar";
import { aAccion, armarArranque, relojLogico } from "./nucleo";
import { anfitrionDe, aplicar, crearPartida, enCarga, parejasPorDecidir, quienesContestan, type AccionSinId, type EstadoPartida } from "./partida";

const def = (id: string) => JUEGOS.find(j => j.id === id)!;
const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `Persona ${i}` }));
let k = 0;
const juega = (e: EstadoPartida, a: AccionSinId): EstadoPartida => aplicar(e, { ...a, id: `bot-${++k}` } as never, CONTENIDO);

function nueva(juego: string, n: number, semilla: number): EstadoPartida {
  const a = armarArranque(gente(n), juego, 5, 2, semilla, { ejes: { temperatura: 2, voltaje: 2, drunk: false } });
  expect(a, `${juego}: no arranca con ${n}`).not.toBeNull();
  return { ...crearPartida(def(juego), a!.cfg, a!.semilla, CONTENIDO, a!.rondas), control: "j0" };
}

/** Los falsos votan lo mismo en la primera ronda; devuelve la partida lista para revelar. */
function votanLosFalsos(e: EstadoPartida, bots: string[], empate: boolean) {
  for (const f of accionesBot(e, bots, crearAzar(3), { empate })) e = juega(e, f);
  return e;
}

describe("jugadores de prueba: empate de prueba", () => {
  it("El impostor: con «empate de prueba» dos quedan con los mismos votos y se abre la segunda vuelta", () => {
    const a = armarArranque(gente(5), "impostor", 8, 2, 7, { impostor: { cantidad: 1, tema: null, nave: true, adivina: false } })!;
    let e = { ...crearPartida(def("impostor"), a.cfg, a.semilla, CONTENIDO, a.rondas), control: "j0" } as EstadoPartida;
    e = juega(e, { tipo: "discutir" });
    for (const j of e.cfg.jugadores) e = juega(e, { tipo: "visto", jugador: j.id });
    // Pistas: cada quien dice la suya (por turno).
    for (let n = 0; n < 12 && e.turnoDe; n++) e = juega(e, { tipo: "pista", jugador: e.turnoDe, texto: "x" });
    const bots = ["j1", "j2", "j3", "j4"];
    e = votanLosFalsos(e, bots, true);
    // La persona (j0) vota por alguien de afuera del par, y se revela.
    const [par1, par2] = [...bots].slice(-2);
    const fuera = e.cfg.jugadores.map(x => x.id).find(x => x !== "j0" && x !== par1 && x !== par2)!;
    e = juega(e, { tipo: "contestar", jugador: "j0", valor: fuera });
    e = juega(e, { tipo: "revelar" });
    expect(e.fase).toBe("contestando");
    expect(e.desempate?.candidatos.sort()).toEqual([par1, par2].sort());
  });
});

describe("jugadores de prueba", () => {
  it("no contestan por quien no es un jugador de prueba", () => {
    const e = juega(nueva("verdad-reto", 4, 11), { tipo: "comenzar" });
    expect(accionesBot(e, [], crearAzar(1))).toEqual([]);
    const solo = accionesBot(e, ["j1"], crearAzar(1));
    for (const a of solo) expect((a as { jugador?: string }).jugador).toBe("j1");
  });

  it("sus filas las lee el motor igual que las de una persona (contestar, pista y papel visto)", () => {
    const lee = (e: EstadoPartida, bots: string[]) => filasBot(e, bots, crearAzar(1)).map(f => aAccion({ id: `f-${++k}`, creada: "", ...f }, []));
    const trivia = juega(nueva("trivia", 4, 5), { tipo: "comenzar" });
    const [c] = lee(trivia, ["j1"]);
    expect(c).toMatchObject({ tipo: "contestar", jugador: "j1" });
    expect(juega(trivia, c as never).respuestas["j1"]).toBeDefined();
    // El impostor: primero el papel, luego la pista de a quien le toca.
    let imp = juega(nueva("impostor", 5, 9), { tipo: "comenzar" });
    if (imp.naveEtapa === "papeles") {
      expect(lee(imp, ["j2"])).toEqual([{ id: expect.any(String), tipo: "visto", jugador: "j2" }]);
      for (const j of imp.cfg.jugadores) imp = juega(imp, { tipo: "visto", jugador: j.id });
      imp = juega(imp, { tipo: "discutir" });
    }
    const turno = imp.turnoDe!;
    expect(lee(imp, [turno])).toEqual([expect.objectContaining({ tipo: "pista", jugador: turno })]);
  });

  // Aldeanos pide 5 o más; los demás juegan con 6.
  // ALV Tablero no tiene rondas reveladas: su partida entera con falsos está en tablero/integracion.test.ts.
  for (const juego of Object.keys(MODALIDADES_JUEGO).filter(j => !["tablero", "regalos", "jeopardy"].includes(j))) {
    it(`${juego}: una partida entera solo con jugadores de prueba`, () => {
      const az = crearAzar(7);
      let e = nueva(juego, 6, 3);
      const todos = e.cfg.jugadores.map(j => j.id);
      let pasos = 0, saltos = 0;
      while (e.fase !== "terminada") {
        if (++pasos > 600) throw new Error(`${juego}: se trabó en la ronda ${e.ronda} (${e.fase})`);
        if (enCarga(e)) { e = juega(e, { tipo: "comenzar" }); continue; }
        if (e.fase === "revelada") { e = juega(e, { tipo: "siguiente" }); continue; }
        // Los falsos contestan lo que se pide (papeles incluidos); el anfitrión pasa de papeles a la discusión.
        const acciones = accionesBot(e, todos, az);
        let avanzo = false;
        for (const a of acciones) { const n2 = juega(e, a); if (n2 !== e) { e = n2; avanzo = true; } }
        if (e.naveEtapa === "papeles") { const n2 = juega(e, { tipo: "discutir" }); if (n2 !== e) { e = n2; continue; } }
        // Lo que decide el anfitrión en la app: las parejas que no coinciden y el paso de la discusión de Aldeanos a la votación.
        for (const p of parejasPorDecidir(e)) { e = juega(e, { tipo: "contestar", jugador: anfitrionDe(e), valor: { decide: p, coinciden: true } }); avanzo = true; }
        if (e.naveEtapa === "discusion") { e = juega(e, { tipo: "saltar" }); continue; }
        if (e.fase === "contestando" && relojLogico(e).listos) { e = juega(e, { tipo: "revelar" }); continue; }
        if (!avanzo) {
          // La salida que tiene el anfitrión en la app (por ejemplo, la última oportunidad del impostor).
          saltos++;
          const n2 = juega(e, { tipo: "saltar" });
          expect(n2, `${juego}: atorada en la ronda ${e.ronda}, esperados ${JSON.stringify(quienesContestan(e))}`).not.toBe(e);
          e = n2;
        }
      }
      // En los juegos físicos el anfitrión da los puntos; en los demás, los falsos bastan para avanzar solos.
      if (e.motor !== "fisico") expect(saltos, `${juego}: el anfitrión tuvo que saltar`).toBe(0);
      expect(e.fase).toBe("terminada");
    });
  }
});
