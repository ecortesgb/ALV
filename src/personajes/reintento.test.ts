import { afterEach, describe, expect, it, vi } from "vitest";
// Error de Elías (23 dic): al crear un perfil rápido, la sesión existe un instante antes de que la cuenta sea mayor de edad
// (crear_perfil_rapido llega después del signUp); el catálogo se pedía en ese instante, la nube decía «sin permiso» y el
// null quedaba guardado: «No se pudieron cargar los personajes». Al entrar de verdad se vuelve a pedir si había fallado.
import { catalogoParaEscena, reintentarSiFallo } from "./integracion";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("reintentarSiFallo", () => {
  it("si el catálogo falló, lo vuelve a pedir (antes se quedaba en null para siempre)", async () => {
    vi.stubEnv("VITE_PERSONAJES_V3", "1");
    vi.stubEnv("VITE_PERSONAJES_PRIVADOS_URL", "");
    expect(await catalogoParaEscena()).toBeNull(); // sin fuente: falla
    const pedidos: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (u: string) => { pedidos.push(String(u)); throw new Error("sin red"); }));
    vi.stubEnv("VITE_PERSONAJES_PRIVADOS_URL", "http://privados.test/");
    expect(await catalogoParaEscena()).toBeNull();
    expect(pedidos).toEqual([]); // sin reintento: sigue el null guardado
    expect(reintentarSiFallo()).toBe(true);
    await catalogoParaEscena();
    expect(pedidos.length).toBeGreaterThan(0); // ahora sí lo pidió
  });

  it("mientras carga no lo interrumpe", async () => {
    vi.stubEnv("VITE_PERSONAJES_V3", "1");
    vi.stubEnv("VITE_PERSONAJES_PRIVADOS_URL", "http://privados.test/");
    let soltar: () => void = () => {};
    vi.stubGlobal("fetch", vi.fn(() => new Promise((_, no) => { soltar = () => no(new Error("x")); })));
    reintentarSiFallo(); // limpia lo de la prueba anterior
    const p = catalogoParaEscena();
    expect(reintentarSiFallo()).toBe(false);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    soltar();
    expect(await p).toBeNull();
    expect(reintentarSiFallo()).toBe(true);
  });
});
