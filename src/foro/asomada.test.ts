import { beforeEach, describe, expect, it, vi } from "vitest";
import { asomada, asomar } from "./asomada";
import { SECCIONES_FORO } from "./dibujos";
import { ENCUADRE, esInicio, foroDeAsomada, foroDeRuta } from "./vista";

describe("secciones asomadas", () => {
  it("cada una trae su pared y su encuadre, distintos de todos los demás", () => {
    const vistas = SECCIONES_FORO.map(s => foroDeAsomada(s));
    expect(vistas.map(v => v.seccion)).toEqual([...SECCIONES_FORO]);
    for (const k of ["ancho", "alto"] as const) expect(new Set(vistas.map(v => JSON.stringify(ENCUADRE[v.vista][k]))).size).toBe(SECCIONES_FORO.length);
    expect(vistas.every(v => esInicio(v.vista) && ENCUADRE[v.vista].ancho.columna === 1)).toBe(true); // la figura sigue de pie
  });
  it("siempre el mismo objeto: pintar de nuevo no repite el viaje", () => {
    for (const s of SECCIONES_FORO) expect(foroDeAsomada(s)).toBe(foroDeAsomada(s));
    expect(foroDeAsomada("jugar")).toBe(foroDeRuta("inicio"));
  });
});

describe("moverse por el menú sin entrar", () => {
  const atras = vi.fn(), reemplaza = vi.fn();
  const lugar = { hash: "", replace: (h: string) => { reemplaza(h); lugar.hash = h; } }, historia = { state: null as unknown, length: 2, back: atras, replaceState: (s: unknown) => { historia.state = s; } };
  const abrir = async (hash: string, state: unknown = null) => {
    lugar.hash = hash; historia.state = state; atras.mockClear(); reemplaza.mockClear();
    vi.stubGlobal("location", lugar); vi.stubGlobal("history", historia);
    return import("../app/rutas");
  };
  beforeEach(() => asomar("jugar"));

  it("en el menú solo cambia la asomada, sin tocar la dirección", async () => {
    await abrir("#/inicio"); asomar("logros");
    expect(asomada()).toBe("logros"); expect(lugar.hash).toBe("#/inicio");
  });
  it("entrar recuerda de dónde se vino y salir regresa por ahí", async () => {
    const r = await abrir("#/inicio"); r.ir("ranking");
    expect(historia.state).toEqual({ de: "inicio" });
    lugar.hash = "#/ranking"; r.alMenu();
    expect(atras).toHaveBeenCalledOnce(); expect(reemplaza).not.toHaveBeenCalled();
  });
  it("con la liga directa, «atrás» cae en el menú en lugar de salirse de ALV", async () => {
    const r = await abrir("#/ranking"); r.atras();
    expect(reemplaza).toHaveBeenCalledWith("#/inicio"); expect(atras).not.toHaveBeenCalled();
  });
  it("desde otra pantalla, «atrás» sigue siendo el paso anterior", async () => {
    const r = await abrir("#/personalizar", { de: "perfil" }); r.atras();
    expect(atras).toHaveBeenCalledOnce();
  });
});
