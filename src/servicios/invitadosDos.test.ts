// El anfitrión en dos aparatos: su celular y la pantalla (26 dic). La lista vieja de uno no borra la nueva del otro.
import { beforeEach, describe, expect, it, vi } from "vitest";

const SALA = "sala-dos";
type Oye = (e: string, d: Record<string, unknown>) => void;
const bus: { oyentes: Set<Oye>; cola: [Oye, string, Record<string, unknown>][] } = { oyentes: new Set(), cola: [] };
vi.mock("./difusion", () => ({ abrirDifusion: (_: string, f: Oye) => {
  bus.oyentes.add(f);
  return { enviar: (e: string, d: Record<string, unknown>) => { for (const o of bus.oyentes) if (o !== f) bus.cola.push([o, e, structuredClone(d)]); }, cerrar: () => bus.oyentes.delete(f) };
} }));
let actual: Map<string, string>;
/** Un aparato: su propia copia del módulo y su propio almacenamiento. */
async function aparato() {
  const datos = new Map<string, string>(); vi.resetModules(); const m = await import("./invitados");
  const en = <T,>(f: () => T) => { const antes = actual; actual = datos; try { return f(); } finally { actual = antes; } };
  const yo = [...bus.oyentes]; en(() => m.configurarInvitadosSala(SALA, { anfitrion: true, miembrosReales: 1 }));
  const mio = [...bus.oyentes].find(o => !yo.includes(o))!; bus.oyentes.delete(mio); bus.oyentes.add((e, d) => en(() => mio(e, d)));
  return { agregar: (nombre: string) => en(() => m.agregarInvitado(SALA, { nombre, figura: null, cpu: true })), repetir: () => en(() => m.configurarInvitadosSala(SALA, { anfitrion: true, miembrosReales: 1 })), lista: () => en(() => m.leerInvitados(SALA).map(x => x.nombre)) };
}
const entregar = () => { for (let i = 0; bus.cola.length && i < 500; i++) { const [o, e, d] = bus.cola.shift()!; o(e, d); } };

describe("rivales con el anfitrión en dos aparatos", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 1_800_000_000_000 }); bus.oyentes.clear(); bus.cola.length = 0; actual = new Map();
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => actual.get(k) ?? null, setItem: (k: string, v: string) => { actual.set(k, v); }, removeItem: (k: string) => { actual.delete(k); } } });
  });
  it("los tres quedan aunque el celular repita su lista mientras se agregan", async () => {
    const pantalla = await aparato(), celular = await aparato();
    for (const n of ["Chuy", "Lupita", "Beto"]) { vi.advanceTimersByTime(3); pantalla.agregar(n); vi.advanceTimersByTime(3); celular.repetir(); if (n === "Chuy") entregar(); }
    entregar();
    expect(pantalla.lista()).toEqual(["Chuy", "Lupita", "Beto"]);
    expect(celular.lista()).toEqual(["Chuy", "Lupita", "Beto"]);
    vi.useRealTimers();
  });
});
