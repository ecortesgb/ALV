import { describe, expect, it, vi } from "vitest";
import { apretados, botonDeTecla, pulsar, vecino, teclaVale } from "./mando";

const boton = (i: number[]) => Array.from({ length: 16 }, (_, k) => ({ pressed: i.includes(k) }));
const caja = (left: number, top: number, width = 100, height = 50) => ({ left, top, width, height });

describe("mando de los menús", () => {
  it("cada tecla corresponde a un botón y las demás a ninguno", () => {
    expect([" ", "Enter", "Escape", "t", "C", "q", "E", "ArrowLeft"].map(botonDeTecla)).toEqual(["x", "x", "o", "t", "c", "l1", "r1", "izq"]);
    expect(botonDeTecla("a")).toBeNull();
    expect(botonDeTecla("Backspace")).toBeNull();
  });
  it("lee los botones del control y la palanca, con zona muerta", () => {
    expect([...apretados({ buttons: boton([0, 5]), axes: [0, 0] })]).toEqual(["x", "r1"]);
    expect([...apretados({ buttons: boton([]), axes: [.4, -.5] })]).toEqual([]);
    expect([...apretados({ buttons: boton([]), axes: [-.9, .7] })]).toEqual(["izq"]);
    expect([...apretados({ buttons: boton([]), axes: [.1, .8] })]).toEqual(["aba"]);
    expect([...apretados({ buttons: [], axes: [] })]).toEqual([]);
  });
  it("la flecha va al botón más cercano de ese lado", () => {
    const otros = [caja(0, 0), caja(200, 0), caja(400, 0), caja(0, 100), caja(0, 300)];
    expect(vecino(otros[0]!, otros, "der")).toBe(1);
    expect(vecino(otros[2]!, otros, "izq")).toBe(1);
    expect(vecino(otros[0]!, otros, "aba")).toBe(3);
    expect(vecino(otros[4]!, otros, "arr")).toBe(3);
  });
  it("prefiere el que está enfrente al que está cerca pero de lado, y no inventa si no hay", () => {
    const de = caja(0, 0);
    expect(vecino(de, [caja(120, 400), caja(320, 0)], "der")).toBe(1);
    expect(vecino(de, [caja(200, 0)], "izq")).toBe(-1);
    expect(vecino(de, [caja(60, 90), caja(140, 0)], "der")).toBe(1);
  });
});

describe("respuestas que no se deshacen", () => {
  it("Esc no las aprieta, pero sí un «Atrás» normal; las demás teclas siguen igual", () => {
    expect(teclaVale("Escape", true)).toBe(false);
    expect(teclaVale("Escape", false)).toBe(true);
    expect(teclaVale("t", true)).toBe(true);
    expect(teclaVale("Enter", true)).toBe(true);
  });
});

describe("flechas directas y dejar presionado", () => {
  class Elemento {
    disabled = false; clics = 0; eventos: string[] = []; dataset = {}; tabIndex = 0;
    classList = { add() {}, remove() {} };
    getBoundingClientRect() { return { width: 80, height: 44, left: 0, top: 0, bottom: 44, right: 80 }; }
    closest() { return null; } matches() { return false; } focus() {}
    click() { this.clics++; }
    dispatchEvent(e: { type: string }) { this.eventos.push(e.type); return true; }
  }
  const con = (botones: Record<string, Elemento>, f: (raiz: ParentNode) => void) => {
    vi.useFakeTimers();
    vi.stubGlobal("HTMLElement", Elemento); vi.stubGlobal("HTMLInputElement", class {}); vi.stubGlobal("PointerEvent", class { constructor(public type: string) {} });
    vi.stubGlobal("document", { querySelectorAll: () => [], activeElement: null });
    vi.stubGlobal("getComputedStyle", () => ({ visibility: "visible" })); vi.stubGlobal("innerHeight", 540); vi.stubGlobal("innerWidth", 960);
    const lista = (s: string) => Object.entries(botones).filter(([k]) => s.startsWith(k)).map(([, b]) => b);
    try { f({ querySelectorAll: lista, querySelector: (s: string) => lista(s)[0] ?? null, contains: () => false } as unknown as ParentNode); }
    finally { vi.runAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); }
  };
  it("la flecha aprieta el botón que la pantalla puso ahí; apagado no hace nada ni se va a otro", () => {
    const der = new Elemento(), izq = new Elemento(); izq.disabled = true;
    con({ '[data-ir~="der"]': der, '[data-ir~="izq"]': izq }, raiz => {
      expect(pulsar("der", raiz)).toBe(true); expect(der.clics).toBe(1);
      expect(pulsar("izq", raiz)).toBe(true); expect(izq.clics).toBe(0);
    });
  });
  it("la palanca derecha cambia el selector que la pantalla le puso", () => {
    const saga = new Elemento();
    con({ '[data-ir~="vaba"]': saga }, raiz => { expect(pulsar("vaba", raiz)).toBe(true); expect(saga.clics).toBe(1); });
  });
  it("un botón de dejar presionado no se compra con un toque, y se suelta solo si el celular deja de avisar", () => {
    const comprar = new Elemento();
    con({ '[data-b="x"]': comprar }, raiz => {
      expect(pulsar("x", raiz)).toBe(true); expect(comprar.clics).toBe(0); expect(comprar.eventos).toEqual(["pointerdown"]);
      vi.advanceTimersByTime(400); expect(pulsar("sigue", raiz)).toBe(true);
      vi.advanceTimersByTime(400); expect(comprar.eventos).toEqual(["pointerdown"]);
      vi.advanceTimersByTime(300); expect(comprar.eventos).toEqual(["pointerdown", "pointerup"]);
      expect(pulsar("sigue", raiz)).toBe(false);
    });
  });
});

describe("cada botón con su botón físico y las flechas para elegir", () => {
  class Op {
    disabled = false; clics = 0; tabIndex = 0; classList = { add() {}, remove() {} };
    constructor(public x: number, public dataset: Record<string, string> = {}, public dentro: Record<string, unknown> = {}, public sirve: string[] = []) {}
    getBoundingClientRect() { return { width: 80, height: 44, left: this.x, top: 0, bottom: 44, right: this.x + 80 }; }
    closest(s: string) { return this.dentro[s] ?? null; }
    matches(s: string) { return this.sirve.some(x => s.includes(x)); }
    focus() { (document as unknown as { activeElement: unknown }).activeElement = this; }
    click() { this.clics++; } dispatchEvent() { return true; }
  }
  const con = (ops: Op[], f: (raiz: ParentNode) => void) => {
    vi.useFakeTimers();
    vi.stubGlobal("HTMLElement", Op); vi.stubGlobal("HTMLInputElement", class {}); vi.stubGlobal("PointerEvent", class {});
    vi.stubGlobal("document", { querySelectorAll: () => [], activeElement: null, dispatchEvent: () => true });
    vi.stubGlobal("getComputedStyle", () => ({ visibility: "visible" })); vi.stubGlobal("innerHeight", 540); vi.stubGlobal("innerWidth", 960);
    const lista = (s: string) => s.startsWith("button") ? ops : ops.filter(o => o.dataset.b && s.startsWith(`[data-b="${o.dataset.b}"]`));
    try { f({ querySelectorAll: lista, querySelector: () => null, contains: (o: Op) => ops.includes(o) } as unknown as ParentNode); }
    finally { vi.runAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); }
  };
  const foco = () => (document as unknown as { activeElement: unknown }).activeElement;
  it("la flecha se salta lo que ya tiene su botón y las barras", () => {
    const uno = new Op(0), chat = new Op(100, { b: "c" }), barra = new Op(200, {}, { "[data-tira]": {} }), dos = new Op(300);
    con([uno, chat, barra, dos], raiz => { uno.focus(); pulsar("der", raiz); expect(foco()).toBe(dos); });
  });
  it("en una fila de una sola la flecha va eligiendo; en las demás solo señala", () => {
    const fila = { contains: () => true };
    const a = new Op(0, {}, { "[data-una]": fila }, ["true"]), b = new Op(100, {}, { "[data-una]": fila }, ["false"]);
    con([a, b], raiz => { a.focus(); pulsar("der", raiz); expect(foco()).toBe(b); expect(b.clics).toBe(1); });
    const voto = new Op(0, {}, {}, ["true"]), otro = new Op(100, {}, {}, ["false"]);
    con([voto, otro], raiz => { voto.focus(); pulsar("der", raiz); expect(foco()).toBe(otro); expect(otro.clics).toBe(0); });
  });
});
