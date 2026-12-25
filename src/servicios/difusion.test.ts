import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface Falso { nombre: string; estado: (s: string) => void; llega: (x: { payload: unknown }) => void; enviados: unknown[] }
const h = vi.hoisted(() => ({ canales: [] as unknown[], quitados: [] as unknown[] }));
vi.mock("./cliente", () => ({ cliente: {
  channel: (nombre: string) => {
    const c = { nombre, enviados: [] as unknown[], estado: (_: string) => {}, llega: (_: unknown) => {},
      on(_a: string, _b: unknown, f: (x: unknown) => void) { c.llega = f; return c; }, subscribe(f: (s: string) => void) { c.estado = f; return c; },
      send: async (x: { payload: unknown }) => { c.enviados.push(x.payload); return "ok"; } };
    h.canales.push(c); return c;
  },
  removeChannel: async (c: unknown) => { h.quitados.push(c); return "ok"; },
} }));
import { abrirDifusion, ESPERA_CIERRE_MS, REABRIR_MS } from "./difusion";
const canales = h.canales as Falso[];

describe("difusión con nube: el canal se levanta solo", () => {
  beforeEach(() => { vi.useFakeTimers(); canales.length = 0; h.quitados.length = 0; });
  afterEach(() => { vi.useRealTimers(); });

  it("si el servidor cierra el canal, se reabre y vuelve a oír los botones", async () => {
    const oido: string[] = [], d = abrirDifusion("mando-a", e => oido.push(e));
    canales[0]!.estado("SUBSCRIBED");
    canales[0]!.estado("CLOSED");
    d.enviar("pantalla", { n: 1 });
    expect(canales[0]!.enviados).toEqual([]);
    await vi.advanceTimersByTimeAsync(REABRIR_MS + 10);
    expect(canales).toHaveLength(2);
    canales[1]!.estado("SUBSCRIBED");
    expect(canales[1]!.enviados).toEqual([{ e: "pantalla", d: { n: 1 } }]);
    canales[1]!.llega({ payload: { e: "boton", d: {} } });
    expect(oido).toEqual(["boton"]);
    d.cerrar(); await vi.advanceTimersByTimeAsync(ESPERA_CIERRE_MS + 10);
  });
  it("cerrar y abrir el mismo nombre al cambiar de pantalla no tumba el canal", async () => {
    const a = abrirDifusion("mando-b"); canales[0]!.estado("SUBSCRIBED");
    a.cerrar();
    const oido: string[] = [], b = abrirDifusion("mando-b", e => oido.push(e));
    await vi.advanceTimersByTimeAsync(ESPERA_CIERRE_MS * 3);
    expect(canales).toHaveLength(1); expect(h.quitados).toHaveLength(0);
    canales[0]!.llega({ payload: { e: "boton" } }); expect(oido).toEqual(["boton"]);
    b.cerrar(); await vi.advanceTimersByTimeAsync(ESPERA_CIERRE_MS + 10);
    expect(h.quitados).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(30000); expect(canales).toHaveLength(1);
  });
});
