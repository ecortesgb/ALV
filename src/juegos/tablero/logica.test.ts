import { describe, expect, it } from "vitest";
import { crearAzar } from "../../engine/azar";
import { crearTablero, type EstadoTablero } from "../../engine/tablero/tablero";
import { marcadorTablero, textoAviso, textoEtapa, tramoNuevo } from "./logica";
import { marcador, type Publico } from "../general/texto";

const nombres: Record<string, string> = { a: "Ana", b: "Beto", c: "Carla" };
const nombre = (id?: string) => (id ? nombres[id] ?? "alguien" : "alguien");
const base = (): EstadoTablero => ({ ...crearTablero(["a", "b", "c"], { largo: "normal", social: true, minijuegos: ["bala"] }, crearAzar(1)), orden: ["a", "b", "c"], turno: 0 });
const con = (t: EstadoTablero, cambios: Record<string, Partial<EstadoTablero["jugadores"][string]>>): EstadoTablero =>
  ({ ...t, jugadores: Object.fromEntries(Object.entries(t.jugadores).map(([k, x]) => [k, { ...x, ...cambios[k] }])) });

describe("TV del tablero: marcador", () => {
  it("ordena por coronas y luego monedas, con lugares compartidos", () => {
    const t = con(base(), { a: { coronas: 1, monedas: 3 }, b: { coronas: 2, monedas: 0 }, c: { coronas: 1, monedas: 3 } });
    expect(marcadorTablero(t).map(x => [x.id, x.lugar])).toEqual([["b", 1], ["a", 2], ["c", 2]]);
  });
});

describe("TV del tablero: textos de cada etapa", () => {
  it("turno, desvío, corona y tienda nombran a quien juega", () => {
    const t = base();
    expect(textoEtapa(t, nombre).titulo).toBe("Le toca a Ana");
    expect(textoEtapa({ ...t, etapa: { e: "moviendo", quedan: 2, pregunta: "desvio" } }, nombre).titulo).toBe("Ana llegó a un desvío");
    expect(textoEtapa({ ...t, etapa: { e: "moviendo", quedan: 2, pregunta: "corona" } }, nombre).titulo).toBe("¡Ana pasa por la corona!");
    expect(textoEtapa({ ...t, etapa: { e: "moviendo", quedan: 0, pregunta: "tienda" } }, nombre).sub).toContain("Comodín ALV");
  });

  it("social: espera el sí de quien recibe el contacto; duelo: quién contra quién", () => {
    const t = base();
    expect(textoEtapa({ ...t, etapa: { e: "casilla", tipo: "social", carta: "x", consentimiento: "pendiente", receptor: "c" } }, nombre).sub).toBe("Esperando el «Sí, va» de Carla");
    expect(textoEtapa({ ...t, etapa: { e: "casilla", tipo: "duelo" } }, nombre).sub).toBe("Ana elige rival");
    expect(textoEtapa({ ...t, etapa: { e: "casilla", tipo: "duelo", rival: "b", tiempos: {} } }, nombre).titulo).toBe("Ana contra Beto");
  });

  it("minijuego, «Para el reloj» y final", () => {
    const t = base();
    expect(textoEtapa({ ...t, etapa: { e: "minijuego", mini: "bala" } }, nombre)).toEqual({ titulo: "¡Minijuego!", sub: "Esquiva la bala" });
    expect(textoEtapa({ ...t, etapa: { e: "minijuego", mini: "reloj", tiempos: {} } }, nombre).titulo).toBe("¡Para el reloj!");
    expect(textoEtapa({ ...t, etapa: { e: "final" } }, nombre).titulo).toBe("¡Se acabó!");
  });

  it("avisos de evento y de duelo", () => {
    expect(textoAviso({ tipo: "evento", id: "lluvia", quien: "a" }, nombre)).toEqual({ titulo: "Lluvia de monedas", sub: "Llueven monedas sobre la ciudad: todos ganan 3." });
    expect(textoAviso({ tipo: "duelo", quien: "a", contra: "b", gana: "b" }, nombre).titulo).toBe("¡Beto gana el duelo!");
    expect(textoAviso({ tipo: "duelo", quien: "a", contra: "b", gana: null }, nombre).titulo).toBe("Duelo empatado");
  });
});

describe("TV del tablero: caminata", () => {
  it("manda solo los pasos nuevos de la misma tirada", () => {
    const uno = tramoNuevo(null, { jugador: "a", casillas: [4, 5], n: 1 });
    expect(uno.mover).toEqual({ id: "a", camino: [4, 5], n: 1 });
    const dos = tramoNuevo(uno.visto, { jugador: "a", casillas: [4, 5, 24, 25], n: 1 });
    expect(dos.mover).toEqual({ id: "a", camino: [24, 25], n: 2 });
    expect(tramoNuevo(dos.visto, { jugador: "a", casillas: [4, 5, 24, 25], n: 1 }).mover).toBeNull();
    // Otra tirada (aunque sea del mismo jugador): desde el principio.
    expect(tramoNuevo(dos.visto, { jugador: "a", casillas: [26], n: 2 }).mover).toEqual({ id: "a", camino: [26], n: 3 });
  });
});

describe("posiciones de siempre (lobby y TV) con el tablero", () => {
  it("con las mismas coronas desempata por monedas, igual que el final del tablero", () => {
    const t = con(base(), { a: { coronas: 2, monedas: 32 }, b: { coronas: 2, monedas: 45 }, c: { coronas: 0, monedas: 50 } });
    const v = { jugadores: [{ id: "a", nombre: "Ana" }, { id: "b", nombre: "Beto" }, { id: "c", nombre: "Carla" }], puntos: { a: 2, b: 2, c: 0 }, tablero: t } as unknown as Publico;
    expect(marcador(v).map(j => [j.id, j.lugar, j.puntos])).toEqual([["b", 1, 2], ["a", 2, 2], ["c", 3, 0]]);
  });
});

describe("Arte del tablero", () => {
  it("cada ícono que pide la pantalla existe, y la portada y la tarjeta de Modos también", async () => {
    const { existsSync } = await import("node:fs");
    const { ICONOS_TABLERO, archivoIcono } = await import("./logica");
    const { ARTE_JUEGOS } = await import("../../content/arteJuegos");
    expect(ICONOS_TABLERO.length).toBe(12);
    for (const n of ICONOS_TABLERO) expect(existsSync(`public/arte/${archivoIcono(n)}`), n).toBe(true);
    expect(ARTE_JUEGOS.tablero).toBe("juegos/tablero.webp");
    expect(existsSync("public/arte/juegos/tablero.webp")).toBe(true);
    expect(existsSync("public/arte/modos/modo-tablero.webp")).toBe(true);
  });
  it("hay un ícono para cada tipo de casilla del mapa", async () => {
    const { ICONOS_TABLERO, CASILLAS_ESCENA } = await import("./logica");
    for (const c of CASILLAS_ESCENA) expect(ICONOS_TABLERO, c.tipo).toContain(c.tipo);
  });
});

describe("Celular: tiempos que el motor acepta", () => {
  it("un toque del duelo muy tarde se manda como el más lento, no se rechaza (antes trababa el duelo)", async () => {
    const { msDuelo } = await import("./logica");
    const { validaJugada } = await import("../../engine/tablero/tablero");
    const t: EstadoTablero = { ...base(), etapa: { e: "casilla", tipo: "duelo", rival: "b", tiempos: {} } };
    expect(validaJugada(t, "a", { que: "duelo", ms: msDuelo(true, 32275) })).toBe(true);
    expect(msDuelo(true, 412.6)).toBe(413);
    expect(msDuelo(false, 900)).toBe(0);
  });
  it("«Para el reloj» detenido muy tarde también se acepta", async () => {
    const { msReloj } = await import("./logica");
    const { validaJugada } = await import("../../engine/tablero/tablero");
    const t: EstadoTablero = { ...base(), etapa: { e: "minijuego", mini: "reloj", tiempos: {} } };
    expect(validaJugada(t, "a", { que: "reloj", ms: msReloj(95000) })).toBe(true);
    expect(msReloj(5012.4)).toBe(5012);
  });
});

describe("Celular y anfitrión: que nada se quede trabado (revisión final)", () => {
  it("el botón del duelo no se reinicia cuando el rival ya tocó (solo cambian los tiempos)", async () => {
    const { claveReaccion } = await import("./logica");
    const t: EstadoTablero = { ...base(), etapa: { e: "casilla", tipo: "duelo", rival: "b", tiempos: {} } };
    const conTiempo: EstadoTablero = { ...t, etapa: { e: "casilla", tipo: "duelo", rival: "b", tiempos: { b: 312 } } };
    expect(claveReaccion(conTiempo)).toBe(claveReaccion(t));
    expect(claveReaccion({ ...t, ronda: t.ronda + 1 })).not.toBe(claveReaccion(t));
  });

  it("al pausar o seguir, el celular suelta los botones que esperaban respuesta", async () => {
    const { claveCelular } = await import("./logica");
    expect(claveCelular(base(), true)).not.toBe(claveCelular(base(), false));
  });

  it("a quién se espera: el del turno, quien debe aceptar un contacto o quien falta tocar en el duelo", async () => {
    const { esperadoTablero } = await import("./logica");
    expect(esperadoTablero(base())).toBe("a");
    expect(esperadoTablero({ ...base(), etapa: { e: "casilla", tipo: "social", carta: "r1", consentimiento: "pendiente", receptor: "c" } })).toBe("c");
    expect(esperadoTablero({ ...base(), etapa: { e: "casilla", tipo: "duelo", rival: "b", tiempos: { a: 400 } } })).toBe("b");
    expect(esperadoTablero({ ...base(), etapa: { e: "minijuego", mini: "bala" } as EstadoTablero["etapa"] })).toBeNull();
    // «Para el reloj»: el primero que no ha parado (para poder sacarlo si se fue).
    expect(esperadoTablero({ ...base(), etapa: { e: "minijuego", mini: "reloj", tiempos: { a: 4000 } } })).toBe("b");
  });

  it("lugares a mano: el orden en que se tocan es el podio, y el motor lo acepta", async () => {
    const { podioManual } = await import("./logica");
    const { controlTablero, terminarTurno } = await import("../../engine/tablero/tablero");
    expect(podioManual(["c", "a"])).toEqual([{ jugador: "c", lugar: 1 }, { jugador: "a", lugar: 2 }]);
    let t = base();
    for (let k = 0; k < 10 && t.etapa.e !== "minijuego"; k++) t = terminarTurno(t, crearAzar(k));
    const s = controlTablero(t, "mj-manual", { ronda: t.ronda, podio: podioManual(["c", "a"]) }, crearAzar(1));
    expect(s.ronda).toBe(t.ronda + 1);
  });
});
