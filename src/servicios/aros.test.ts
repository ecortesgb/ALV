import { describe, expect, it } from "vitest";
import { comprarAro, estadoAros, nivelesSala, type ClienteRpc } from "./aros";

const falso = (respuestas: Record<string, { data?: unknown; error?: { message: string } | null }[]>): ClienteRpc & { llamadas: string[] } => {
  const llamadas: string[] = [];
  return {
    llamadas,
    rpc: async (nombre: string) => {
      llamadas.push(nombre);
      const r = respuestas[nombre]?.shift() ?? { error: { message: "no existe" } };
      return { data: r.data ?? null, error: r.error ?? null };
    },
  };
};

describe("aros: niveles de la sala", () => {
  it("arma el mapa y descarta los aros que no son saga", async () => {
    const c = falso({ niveles_sala: [{ data: [
      { jugador: "a", nivel: 12, aro: "saga-noche" },
      { jugador: "b", nivel: 100, aro: null },
      { jugador: "c", nivel: 3, aro: "saga-falsa" },
    ] }] });
    const m = await nivelesSala("ev", c);
    expect(m.get("a")).toEqual({ nivel: 12, aro: "saga-noche" });
    expect(m.get("b")).toEqual({ nivel: 100, aro: null });
    expect(m.get("c")).toEqual({ nivel: 3, aro: null });
  });
  it("sin servidor devuelve mapa vacío", async () => {
    expect((await nivelesSala("ev", falso({}))).size).toBe(0);
    expect((await nivelesSala("ev", null)).size).toBe(0);
  });
});

describe("aros: estado y compra", () => {
  it("estado: solo sagas válidas; sin la 072 es null", async () => {
    const c = falso({ estado_aros: [{ data: { precio: 250, sagas: ["saga-magia", "x"], mios: ["saga-magia"], elegido: "saga-magia" } }] });
    expect(await estadoAros(c)).toEqual({ precio: 250, sagas: ["saga-magia"], mios: ["saga-magia"], elegido: "saga-magia" });
    expect(await estadoAros(falso({}))).toBeNull();
  });
  it("comprar traduce saldo y precio", async () => {
    expect(await comprarAro("saga-magia", 250, falso({ comprar_aro: [{ error: { message: "saldo insuficiente" } }] }))).toEqual({ ok: false, motivo: "saldo" });
    expect(await comprarAro("saga-magia", 250, falso({ comprar_aro: [{ error: { message: "el precio cambió" } }] }))).toEqual({ ok: false, motivo: "precio" });
    expect(await comprarAro("saga-magia", 250, falso({ comprar_aro: [{ data: { monedas: 750, aro: "saga-magia" } }] }))).toEqual({ ok: true, monedas: 750 });
  });
  it("comprar reintenta una vez si falla la red", async () => {
    const c = falso({ comprar_aro: [{ error: { message: "Failed to fetch" } }, { data: { monedas: 10 } }] });
    expect(await comprarAro("saga-cuento", 250, c)).toEqual({ ok: true, monedas: 10 });
    expect(c.llamadas).toEqual(["comprar_aro", "comprar_aro"]);
  });
});

describe("aros: nivel y aro de cada quien", () => {
  it("usa el de la sala; si no está y soy yo, el mío; a los demás nada", async () => {
    const { nivelYAro } = await import("./aros");
    const m = new Map([["b", { nivel: 40, aro: null }]]);
    expect(nivelYAro(m, "b", "a", 7, "saga-cuento")).toEqual({ nivel: 40, aro: null });
    expect(nivelYAro(m, "a", "a", 7, "saga-cuento")).toEqual({ nivel: 7, aro: "saga-cuento" });
    expect(nivelYAro(m, "c", "a", 7, null)).toEqual({ nivel: null, aro: null });
  });
});
