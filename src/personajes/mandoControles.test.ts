import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createRequire } from "node:module";
import { debeVolverAlMando, leerPalanca, puedePulsar } from "../pantallas/mando/palanca";
const ts = createRequire(import.meta.url)("typescript") as typeof import("typescript");

describe("controles del celular", () => {
  it("rechaza un segundo dedo y el doble toque, sin bloquear la siguiente acción", () => {
    expect(puedePulsar(null, 1000, 0)).toBe(true);
    expect(puedePulsar(7, 1000, 0)).toBe(false);
    expect(puedePulsar(null, 1100, 1000)).toBe(false);
    expect(puedePulsar(null, 1150, 1000)).toBe(true);
  });
  it("regresa al mando en la primera conexión a una partida y solo una vez", () => {
    expect(debeVolverAlMando(true, "tv", undefined)).toBe(true);
    expect(debeVolverAlMando(true, "tv", "menu")).toBe(true);
    expect(debeVolverAlMando(true, "tv", "tv")).toBe(false);
    expect(debeVolverAlMando(false, "tv", undefined)).toBe(false);
    expect(debeVolverAlMando(true, "menu", undefined)).toBe(false);
    expect(debeVolverAlMando(true, "tv", undefined, true)).toBe(false);
    expect(debeVolverAlMando(true, "tv", "menu", true)).toBe(true);
  });
  it("la palanca ignora otro dedo y deja de repetir al cancelar, perder captura u ocultarse", () => {
    vi.useFakeTimers();
    try {
      const fuente = readFileSync(new URL("../pantallas/mando/MandoCelular.tsx", import.meta.url), "utf8");
      const palanca = fuente.slice(fuente.indexOf("function Palanca("), fuente.indexOf("export function MandoCelular("));
      const codigo = ts.transpileModule(palanca + "\nglobalThis.probar = Palanca;", { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText;
      for (const salida of ["blur", "pagehide", "visibilitychange", "pointercancel", "pointerup", "lostpointercapture"]) {
        const eventos = new Map<string, (e?: unknown) => void>(), efectos: (() => void)[] = [], posiciones: unknown[] = [];
        const dar = vi.fn();
        const contexto = {
          React: { createElement: (_: unknown, props: unknown) => ({ props }) },
          useRef: (current: unknown) => ({ current }),
          useState: (valor: unknown) => [valor, (p: unknown) => posiciones.push(p)],
          useEffect: (f: () => () => void) => efectos.push(f()), leerPalanca,
          clearInterval, clearTimeout,
          window: { setTimeout, setInterval },
          addEventListener: (nombre: string, f: (e?: unknown) => void) => eventos.set(nombre, f),
          removeEventListener: (nombre: string) => eventos.delete(nombre),
          document: { hidden: true, addEventListener: (nombre: string, f: () => void) => eventos.set(nombre, f), removeEventListener: (nombre: string) => eventos.delete(nombre) },
          probar: undefined as undefined | ((p: unknown) => { props: Record<string, any> }),
        };
        runInNewContext(codigo, contexto);
        const { props } = contexto.probar!({ girado: false, dar });
        const base = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }), setPointerCapture: () => {} };
        props.ref.current = base;
        const toque = { pointerId: 7, clientX: 180, clientY: 100, preventDefault() {}, currentTarget: base };
        props.onPointerDown(toque);
        expect(dar).toHaveBeenCalledTimes(1);
        props.onPointerMove({ ...toque, pointerId: 8, clientX: 0 });
        props.onPointerUp({ ...toque, pointerId: 8 });
        vi.advanceTimersByTime(600);
        expect(dar.mock.calls.length).toBeGreaterThan(1);
        if (salida === "lostpointercapture") props.onLostPointerCapture(toque);
        else eventos.get(salida)!({ pointerId: 7 });
        const antes = dar.mock.calls.length;
        props.onPointerMove(toque);
        vi.advanceTimersByTime(1000);
        expect(dar).toHaveBeenCalledTimes(antes);
        expect(posiciones.at(-1)).toEqual({ x: 0, y: 0 });
        efectos.forEach(f => f());
      }
    } finally { vi.useRealTimers(); }
  });
  it("los botones reales del minijuego disparan al bajar sin duplicar el clic y conservan el deslizado del catálogo", () => {
    const fuente = readFileSync(new URL("../../tools/personajes/minijuegos/control.js", import.meta.url), "utf8");
    const codigo = fuente.slice(fuente.indexOf("// El dedo dispara"), fuente.indexOf("// Las fotos de las tarjetas"));
    const eventos = new Map<string, (e?: any) => void>();
    let ahora = 1000;
    const accion = vi.fn();
    class Boton {
      id = "empezar"; disabled = false; grid = false; onclick = accion;
      classList = { add: vi.fn(), remove: vi.fn() };
      closest(selector: string) { return selector === "#grid" ? this.grid ? this : null : this; }
      setPointerCapture() {}
      click() { const e = evento(this, -1); e.detail = 0; eventos.get("click")!(e); if (!e.rechazado) this.onclick(); }
    }
    const evento = (target: Boton, pointerId: number) => ({ target, pointerId, detail: 1, rechazado: false, preventDefault() {}, stopImmediatePropagation() { this.rechazado = true; } });
    runInNewContext(codigo, {
      Map, WeakMap, Element: Boton, puedePulsar, ultimo: null,
      performance: { now: () => ahora },
      addEventListener: (n: string, f: (e?: any) => void) => eventos.set(n, f),
      document: { hidden: true, addEventListener: (n: string, f: (e?: any) => void) => eventos.set(n, f) },
    });
    const b = new Boton();
    eventos.get("pointerdown")!(evento(b, 1));
    expect(accion).toHaveBeenCalledTimes(1);
    const segundo = evento(b, 2); eventos.get("pointerdown")!(segundo);
    expect(segundo.rechazado).toBe(true);
    eventos.get("pointercancel")!(evento(b, 1));
    const doble = evento(b, 3); eventos.get("pointerdown")!(doble);
    expect(doble.rechazado).toBe(true);
    ahora += 150;
    eventos.get("pointerdown")!(evento(b, 4));
    expect(accion).toHaveBeenCalledTimes(2);
    const clic = evento(b, 4); eventos.get("click")!(clic);
    expect(clic.rechazado).toBe(true);
    eventos.get("blur")!();
    expect(b.classList.remove).toHaveBeenCalledWith("toca");
    b.grid = true;
    const catalogo = evento(b, 5); eventos.get("pointerdown")!(catalogo);
    expect(catalogo.rechazado).toBe(false);
    expect(accion).toHaveBeenCalledTimes(2);
    eventos.get("click")!(catalogo);
    expect(catalogo.rechazado).toBe(false);
  });
});
