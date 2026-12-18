// Físico: evento de puntos (`ultimo`), castigo con permiso de contacto y quién puede contestarlo.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { RISA, contactoRisa } from "../content/risa";
import { aplicar, crearPartida, type Accion, type AccionSinId, type EstadoPartida, type SeleccionFisico } from "./partida";
import { armarArranque } from "./nucleo";
import { filasBot } from "./bot";
import { crearAzar } from "./azar";
import type { LugarId } from "./types";

const gente = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${i}`, nombre: `J${i}` }));
let k = 0;
const juega = (e: EstadoPartida, a: AccionSinId) => aplicar(e, { ...a, id: `fc${++k}` } as Accion, CONTENIDO);
const contesta = (e: EstadoPartida, j: string, valor: unknown) => juega(e, { tipo: "contestar", jugador: j, valor });
const sel = (e: EstadoPartida) => (e.seleccion ?? {}) as unknown as SeleccionFisico;
function partida(lugar: LugarId = "alberca", id = "no-te-rias"): EstadoPartida {
  const a = armarArranque(gente(3), id, 5, 1, 7, {})!;
  const def = JUEGOS.find(j => j.id === id)!;
  return { ...crearPartida(def, { ...a.cfg, lugar, intensidad: 3 }, a.semilla, CONTENIDO, a.rondas), control: "j0" };
}
const R = RISA["no-te-rias"]!;

describe("castigo con permiso en Físico", () => {
  it("el anfitrión castiga en exterior: de contacto, pregunta primero", () => {
    const e = contesta(partida(), "j0", { castigo: "j1" });
    expect(sel(e).castigo).toMatchObject({ jugador: "j1", contacto: true, estado: "pregunta", texto: R.castigo.exterior });
  });
  it("la persona castigada acepta: queda puesto", () => {
    let e = contesta(partida(), "j0", { castigo: "j1" });
    e = contesta(e, "j1", { consiento: true });
    expect(sel(e).castigo?.estado).toBe("puesto");
  });
  it("la persona castigada dice no: cambia al castigo de interior", () => {
    let e = contesta(partida(), "j0", { castigo: "j1" });
    e = contesta(e, "j1", { consiento: false });
    expect(sel(e).castigo).toMatchObject({ estado: "cambiado", texto: R.castigo.interior });
  });
  it("otra persona o el anfitrión no pueden aceptar por ella", () => {
    const e = contesta(partida(), "j0", { castigo: "j1" });
    expect(sel(contesta(e, "j2", { consiento: true })).castigo?.estado).toBe("pregunta");
    expect(sel(contesta(e, "j0", { consiento: true })).castigo?.estado).toBe("pregunta");
  });
  it("el anfitrión puede cambiarlo a uno sin contacto", () => {
    let e = contesta(partida(), "j0", { castigo: "j1" });
    e = contesta(e, "j0", { castigo: "j1", sinContacto: true });
    expect(sel(e).castigo).toMatchObject({ estado: "cambiado", texto: R.castigo.interior });
  });
  it("en interior nunca pregunta", () => {
    const e = contesta(partida("interior"), "j0", { castigo: "j1" });
    expect(sel(e).castigo).toMatchObject({ contacto: false, estado: "puesto", texto: R.castigo.interior });
  });
  it("jugador inexistente, quien no es anfitrión o castigo pendiente: se ignora", () => {
    const e = partida();
    expect(sel(contesta(e, "j0", { castigo: "nadie" })).castigo).toBeUndefined();
    expect(sel(contesta(e, "j1", { castigo: "j2" })).castigo).toBeUndefined();
    const con = contesta(e, "j0", { castigo: "j1" });
    expect(sel(contesta(con, "j0", { castigo: "j2" })).castigo?.jugador).toBe("j1");
  });
  it("un juego que no es de risa no tiene castigo", () => {
    const e = partida("alberca", "fisico");
    expect(sel(contesta(e, "j0", { castigo: "j1" })).castigo).toBeUndefined();
  });
  it("contactoRisa solo marca los de exterior", () => {
    expect(contactoRisa(R, "alberca")).toBe(true);
    expect(contactoRisa(R, "interior")).toBe(false);
    expect(contactoRisa(RISA["sin-decirla"]!, "alberca")).toBe(false);
  });
  it("los falsos contestan que sí al permiso", () => {
    const e = contesta(partida(), "j0", { castigo: "j1" });
    const filas = filasBot(e, ["j1"], crearAzar(1));
    expect(filas).toEqual([{ jugador: "j1", tipo: "contestar", datos: { valor: { consiento: true } } }]);
  });
});

describe("evento de puntos (`ultimo`)", () => {
  it("dar +2 dos veces seguidas sube n", () => {
    let e = contesta(partida(), "j0", { puntos: { jugador: "j1", delta: 2 } });
    expect(sel(e).ultimo).toEqual({ jugador: "j1", delta: 2, n: 1 });
    e = contesta(e, "j0", { puntos: { jugador: "j1", delta: 2 } });
    expect(sel(e).ultimo).toEqual({ jugador: "j1", delta: 2, n: 2 });
  });
  it("la ronda siguiente arranca sin castigo ni ultimo", () => {
    let e = contesta(partida(), "j0", { puntos: { jugador: "j1", delta: 2 } });
    e = contesta(e, "j0", { castigo: "j1" });
    e = juega(juega(contesta(e, "j0", "listo"), { tipo: "revelar" }), { tipo: "siguiente" });
    expect(sel(e).castigo).toBeUndefined();
    expect(sel(e).ultimo).toBeUndefined();
  });
});
