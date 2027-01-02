import { beforeEach, describe, expect, it, vi } from "vitest";
import { LOGROS_ETAPA1 } from "../../content/logros";
import type { FilaLogro, Objetivo } from "../../servicios/logros";
import { armarSalas, caminar, descubierto, porDescubrir, salaDe } from "./salas";

const filas = (ganados: string[] = [], destacados: string[] = []): FilaLogro[] => LOGROS_ETAPA1.map(l => {
  const si = ganados.includes(l.clave), tapado = !!l.oculto && !si;
  return { ...l, oculto: !!l.oculto, nombre: tapado ? null : l.nombre, descripcion: tapado ? null : l.descripcion, pista: l.pista ?? null, va: si ? l.meta : 0, ganado: si ? "2026-12-01T00:00:00Z" : null, destacado: destacados.includes(l.clave), en_uso: false };
});
const obj = (clave: string, va: number, reclamado = false): Objetivo => ({ clave, periodo: "dia", nombre: clave, meta: 2, va, xp: 50, reclamado, termina: "2027-01-02T00:00:00Z", orden: 1 });

describe("salas de la galería", () => {
  it("cuelga cada logro en una sola sala propia", () => {
    const s = armarSalas(filas(), []);
    const propias = s.filter(x => ["logros", "juego", "ocultos"].includes(x.tipo)).flatMap(x => x.piezas.map(p => p.id));
    expect([...propias].sort()).toEqual(LOGROS_ETAPA1.map(l => l.clave).sort());
    expect(new Set(s.map(x => x.id)).size).toBe(s.length);
  });
  it("un juego completo es sala maestra y uno a medias no", () => {
    const uno = armarSalas(filas(["detective"]), []).find(x => x.id === "juego-impostor")!;
    expect([uno.cuenta, uno.maestra]).toEqual(["1 de 2", false]);
    const todo = armarSalas(filas(["detective", "cara-de-poker"]), []).find(x => x.id === "juego-impostor")!;
    expect([todo.cuenta, todo.maestra]).toEqual(["2 de 2", true]);
  });
  it("tu obra tiene siempre tres lugares y el título", () => {
    expect(armarSalas(filas(["mvp"], ["mvp"]), [])[0]!.piezas.map(p => p.tipo)).toEqual(["logro", "hueco", "hueco", "titulo"]);
  });
  it("lo siguiente abre con lo que se cobra y cierra con lo cobrado", () => {
    const s = armarSalas(filas(), [obj("a", 0), obj("b", 2, true), obj("c", 2)]).find(x => x.id === "siguiente")!;
    expect(s.cuenta).toBe("1 por cobrar");
    expect(s.piezas.filter(p => p.tipo === "objetivo").map(p => p.id)).toEqual(["c", "a", "b"]);
    expect(s.piezas.at(-1)!.id).toBe("b");
  });
  it("se camina de sala en sala y las puntas detienen", () => {
    const s = armarSalas(filas(), []), fin = s.length - 1;
    expect(caminar(s, 0, 3, 1)).toEqual({ sala: 1, pieza: 0 });
    expect(caminar(s, 1, 0, -1)).toEqual({ sala: 0, pieza: 3 });
    expect(caminar(s, 0, 0, -1)).toEqual({ sala: 0, pieza: 0 });
    expect(caminar(s, fin, 3, 1)).toEqual({ sala: fin, pieza: 3 });
    expect(s[salaDe(s, "caos")]!.id).toBe("ocultos");
  });
});

describe("logros por descubrir", () => {
  const m = new Map<string, string>();
  beforeEach(() => { m.clear(); vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) }); });
  it("la primera visita no tapa nada; después, solo lo nuevo", () => {
    expect(porDescubrir("u", filas(["mvp"]))).toEqual([]);
    expect(porDescubrir("u", filas(["mvp", "caos"]))).toEqual(["caos"]);
    descubierto("u", "caos");
    expect(porDescubrir("u", filas(["mvp", "caos"]))).toEqual([]);
  });
});
