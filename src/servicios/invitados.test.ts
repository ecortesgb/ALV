import { beforeEach, describe, expect, it } from "vitest";
import {
  agregarInvitado,
  cambiarControl,
  cambiarFiguraInvitado,
  configurarInvitadosSala,
  esCpu,
  esInvitado,
  llenarConCpu,
  leerInvitados,
  quitarInvitado,
} from "./invitados";

const SALA = "sala-prueba";

beforeEach(() => {
  const datos = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => { datos.set(k, String(v)); },
    removeItem: (k: string) => { datos.delete(k); },
    clear: () => datos.clear(),
  } });
  configurarInvitadosSala(SALA, { anfitrion: true, miembrosReales: 1 });
});

describe("invitados", () => {
  it("crea ids válidos, limita nombres y persiste por sala", () => {
    const p = agregarInvitado(SALA, { nombre: "  Ana    Luisa  ", figura: null, cpu: false });
    expect(p).toMatchObject({ nombre: "Ana Luisa", figura: null });
    expect(p?.id).toMatch(/^inv-[a-z0-9]{10}$/);
    expect(leerInvitados(SALA)).toEqual([p]);
    expect(leerInvitados("otra-sala")).toEqual([]);
  });

  it("cambia el prefijo sin cambiar nombre ni figura y permite quitarlo", () => {
    const p = agregarInvitado(SALA, { nombre: "Beto", figura: { version: 2 }, cpu: true })!;
    expect(esCpu(p.id)).toBe(true);
    expect(esInvitado(p.id)).toBe(true);
    const cambiado = cambiarControl(SALA, p.id, false)!;
    const otroId = cambiado.id;
    expect(otroId).toMatch(/^inv-[a-z0-9]{10}$/);
    expect(leerInvitados(SALA)[0]).toMatchObject({ id: otroId, nombre: "Beto", figura: { version: 2 } });
    const figura = { version: 2 as const, nombre: "Azul" };
    cambiarFiguraInvitado(SALA, otroId, figura);
    expect(leerInvitados(SALA)[0]?.figura).toEqual(figura);
    quitarInvitado(SALA, otroId);
    expect(leerInvitados(SALA)).toEqual([]);
  });

  it("rechaza nombres vacíos, limita a CUPO_LOBBY y llena con CPUs", () => {
    expect(agregarInvitado(SALA, { nombre: " ", figura: null, cpu: false })).toBeNull();
    const p = llenarConCpu(SALA, 20, ["CPU uno", "CPU dos"], []);
    expect(p).toHaveLength(13);
    expect(p.every(x => esCpu(x.id))).toBe(true);
    expect(agregarInvitado(SALA, { nombre: "Ya no cabe", figura: null, cpu: false })).toBeNull();
  });

  it("al reservar lugar para una persona real saca el último CPU primero", () => {
    llenarConCpu(SALA, 13, Array.from({ length: 13 }, (_, i) => `CPU ${i + 1}`), []);
    const cpu = leerInvitados(SALA);
    configurarInvitadosSala(SALA, { anfitrion: true, miembrosReales: 2 });
    expect(leerInvitados(SALA).some(x => x.id === cpu[12]?.id)).toBe(false);
    expect(leerInvitados(SALA)).toHaveLength(12);
  });

  it("no cambia el control durante una partida y descarta datos corruptos al leer", () => {
    const p = agregarInvitado(SALA, { nombre: "Caro", figura: null, cpu: false })!;
    configurarInvitadosSala(SALA, { anfitrion: true, miembrosReales: 1, enPartida: true });
    expect(cambiarControl(SALA, p.id, true)).toBeNull();
    localStorage.setItem(`alv-invitados-${SALA}`, JSON.stringify([
      { id: "inv-malo", nombre: "No", figura: null },
      { id: "inv-abcdefgh12", nombre: "N".repeat(21), figura: null },
      { id: "cpu-abcdefgh12", nombre: "CPU", figura: { version: 1 } },
    ]));
    expect(leerInvitados(SALA)).toEqual([]);
  });

  it("deja a los aparatos no anfitriones solo reflejar la lista recibida", () => {
    const p = agregarInvitado(SALA, { nombre: "Anfitrión", figura: null, cpu: false })!;
    configurarInvitadosSala(SALA, { anfitrion: false, miembrosReales: 1 });
    expect(agregarInvitado(SALA, { nombre: "Otro", figura: null, cpu: true })).toBeNull();
    expect(cambiarControl(SALA, p.id, true)).toBeNull();
    expect(cambiarFiguraInvitado(SALA, p.id, { version: 2 as const })).toBe(false);
    expect(llenarConCpu(SALA, 2, ["CPU"], [])).toEqual([]);
    quitarInvitado(SALA, p.id);
    expect(leerInvitados(SALA)).toEqual([p]);
  });
});
