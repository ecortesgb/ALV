import { beforeEach, describe, expect, it, vi } from "vitest";

describe("pantalla completa", () => {
  let activa: object | null, oyentes: Record<string, (() => void)[]>, guardado: Record<string, string>, pide: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.resetModules(); vi.useFakeTimers(); activa = null; oyentes = {}; guardado = {};
    const oye = (t: string, f: () => void) => { (oyentes[t] ??= []).push(f); }, deja = (t: string, f: () => void) => { oyentes[t] = (oyentes[t] ?? []).filter(x => x !== f); };
    pide = vi.fn(async () => { activa = {}; });
    vi.stubGlobal("localStorage", { getItem: (k: string) => guardado[k] ?? null, setItem: (k: string, v: string) => { guardado[k] = v; }, removeItem: (k: string) => { delete guardado[k]; } });
    vi.stubGlobal("document", { get fullscreenElement() { return activa; }, fullscreenEnabled: true, visibilityState: "visible", documentElement: { requestFullscreen: pide }, exitFullscreen: async () => { activa = null; }, addEventListener: oye, removeEventListener: deja });
    vi.stubGlobal("addEventListener", oye); vi.stubGlobal("removeEventListener", deja);
  });
  const lanza = (t: string) => [...(oyentes[t] ?? [])].forEach(f => f());

  it("al cambiar de página vuelve con el primer toque, una sola vez", async () => {
    guardado["alv-pantalla-completa"] = "si";
    const m = await import("./pantallaCompleta"); m.recordarCompleta(); expect(pide).not.toHaveBeenCalled();
    lanza("click"); lanza("click"); expect(pide).toHaveBeenCalledTimes(1);
  });
  it("quien no la pidió no la recibe, y salir con «atrás» la olvida", async () => {
    const m = await import("./pantallaCompleta"); m.recordarCompleta(); lanza("click"); expect(pide).not.toHaveBeenCalled();
    await m.ponerCompleta(); expect(guardado["alv-pantalla-completa"]).toBe("si");
    activa = null; lanza("fullscreenchange"); vi.advanceTimersByTime(1600); expect(guardado["alv-pantalla-completa"]).toBeUndefined();
  });
});
