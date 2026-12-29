import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { abrirCanalNube, validarDeCelular, type CanalRealtime, type ClienteRealtime } from "./canal";
beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });
function nubeFalsa() {
  const canales: { avisa: (e: string) => void; enviados: unknown[] }[] = [];
  const cli = { channel: () => {
    const yo = { avisa: (_: string) => {}, enviados: [] as unknown[] }; canales.push(yo);
    const c = { on: () => c, subscribe: (f: (e: string) => void) => { yo.avisa = f; f("SUBSCRIBED"); }, send: (m: { payload: unknown }) => { yo.enviados.push(m.payload); }, track: () => {} };
    return c as unknown as CanalRealtime;
  }, removeChannel: () => Promise.resolve() } as unknown as ClienteRealtime;
  return { cli, canales };
}
it("si el servidor cierra el canal, se levanta solo y manda lo que quedó pendiente", async () => {
  const { cli, canales } = nubeFalsa(), estados: boolean[] = [];
  const c = abrirCanalNube(cli, "ABCD", "c1", () => {}, undefined, a => estados.push(a));
  canales[0]!.avisa("CLOSED"); c.enviar("ping", { t0: 1 });
  expect(canales[0]!.enviados).toHaveLength(0);
  await vi.advanceTimersByTimeAsync(1100);
  expect(canales).toHaveLength(2); expect(canales[1]!.enviados).toHaveLength(1); expect(estados).toEqual([true, false, true]);
  canales[0]!.avisa("CLOSED"); await vi.advanceTimersByTimeAsync(20_000); expect(canales).toHaveLength(2); // lo que diga el viejo ya no cuenta
  c.cerrar(); canales[1]!.avisa("CLOSED"); await vi.advanceTimersByTimeAsync(20_000); expect(canales).toHaveLength(2);
});
it("distingue irse a propósito de caerse, y quién es el anfitrión", () => {
  const v = (tipo: string, d: object) => validarDeCelular({ de: "c1", tipo, d: { n: 1, ...d } });
  expect(v("adios", { va: true })).toEqual({ n: 1, va: true }); expect(v("adios", { va: "x" })).toEqual({ n: 1 });
  expect(v("hola", { nombre: "a", personaje: "b", manda: true })).toEqual({ n: 1, nombre: "a", personaje: "b", manda: true });
});
it("sin conexión guarda solo la última palanca y el último estado", async () => {
  const { cli, canales } = nubeFalsa(), c = abrirCanalNube(cli, "ABCD", "c1", () => {});
  canales[0]!.avisa("CLOSED"); c.enviar("hola", { nombre: "a" }); for (let i = 1; i <= 80; i++) { c.enviar("mando", { x: i }); c.enviar("estado", { t: i }); }
  await vi.advanceTimersByTimeAsync(1100);
  expect(canales[1]!.enviados.map(p => { const m = p as { tipo: string; d: { x?: number; t?: number } }; return [m.tipo, m.d.x ?? m.d.t]; })).toEqual([["hola", undefined], ["mando", 80], ["estado", 80]]);
  c.cerrar();
});
