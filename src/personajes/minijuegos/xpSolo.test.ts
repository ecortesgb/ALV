import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { NIVELES_RIVAL } from "../../content/rivales";
import { JUEGO_XP } from "./xpSala";
import { reportarSolo, textoXpSolo } from "./xpSolo";

const p = { juegoTv: "bala", nivel: "normal", lugar: 1, rivales: 3 } as const;
const cli = (data: unknown, error: unknown = null, session: unknown = {}) => ({ rpc: vi.fn(async () => ({ data, error })), auth: { getSession: async () => ({ data: { session } }) } });

describe("XP jugando solo", () => {
  it("manda juego, nivel, lugar y rivales; nunca cuánta XP", async () => {
    const c = cli({ xp: 18, monedas: 5 });
    expect(await reportarSolo(c, p)).toEqual({ tipo: "ganada", xp: 18, monedas: 5 });
    expect(c.rpc).toHaveBeenCalledWith("terminar_solo", { p_juego: "mj-bala", p_nivel: "normal", p_lugar: 1, p_rivales: 3 });
  });
  it("con datos imposibles no llama al servidor", async () => {
    const c = cli({ xp: 1, monedas: 1 });
    for (const x of [{ lugar: 0 }, { lugar: 5 }, { lugar: 1.5 }, { rivales: 0 }, { juegoTv: "toString" }, { juegoTv: "fisico" }, { nivel: "dios" as never }])
      expect(await reportarSolo(c, { ...p, ...x })).toEqual({ tipo: "error" });
    expect(c.rpc).not.toHaveBeenCalled();
  });
  it("dice por qué no hubo XP", async () => {
    expect(await reportarSolo(null, p)).toEqual({ tipo: "sinCuenta" });
    expect(await reportarSolo(cli({}, null, null), p)).toEqual({ tipo: "sinCuenta" });
    expect(await reportarSolo(cli(null, { code: "PGRST202" }), p)).toEqual({ tipo: "inactiva" });
    expect(await reportarSolo(cli({ xp: 0, monedas: 0 }), p)).toEqual({ tipo: "tope" });
    const w = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await reportarSolo(cli(null, { code: "P0001" }), p)).toEqual({ tipo: "error" });
    w.mockRestore();
    expect(await reportarSolo(cli({ xp: 9999, monedas: 0 }), p)).toEqual({ tipo: "error" });
  });
  it("texto de la tarjeta", () => {
    expect(textoXpSolo({ tipo: "ganada", xp: 18, monedas: 5 })).toBe("+18 XP · +5 monedas");
    expect(textoXpSolo({ tipo: "ganada", xp: 0, monedas: 5 })).toBe("+5 monedas");
  });
  it("la migración 075 acepta los mismos juegos y niveles, valida la sesión y se cierra a quien no entró", () => {
    const sql = readFileSync(new URL("../../../supabase/migrations/075_xp_solo.sql", import.meta.url), "utf8");
    const ids = (t: string) => [...t.matchAll(/'([a-z-]+)'/g)].map(m => m[1]).sort();
    expect(ids(sql.match(/v_juegos text\[\] := array\[([^\]]+)\]/)![1]!)).toEqual(Object.values(JUEGO_XP).sort());
    expect(ids(sql.match(/p_nivel not in \(([^)]+)\)/)![1]!)).toEqual(NIVELES_RIVAL.map(n => n.id).sort());
    expect(sql).toContain("if v_uid is null then raise exception");
    expect(sql).toMatch(/revoke execute on function public\.terminar_solo\(text, text, int, int\) from public, anon;/);
    expect(sql).toMatch(/security definer set search_path = ''/);
  });
  it("un juego que la base no conoce no se reporta y lo dice", async () => {
    let llamadas = 0;
    const c = { rpc: async () => { llamadas++; return { data: null, error: null }; }, auth: { getSession: async () => ({ data: { session: {} } }) } };
    const r = await reportarSolo(c, { juegoTv: "piso", nivel: "normal", lugar: 1, rivales: 3 });
    expect(r).toEqual({ tipo: "sinXp" }); expect(llamadas).toBe(0);
    expect(textoXpSolo(r)).toBe("Este juego todavía no da XP.");
  });
});
