import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NOMBRE_FORMA } from "../servicios/enlace";
import { puedeEmpezar, soloAnfitrion } from "./anfitrion";

const sql = readFileSync(new URL("../../supabase/migrations/080_una_sala_por_modo.sql", import.meta.url), "utf8");
const cuerpo = (f: string) => { const i = sql.indexOf(`function public.${f}(`); return sql.slice(i, sql.indexOf("end $$;", i)); };

describe("solo el administrador empieza (Elías, 26 dic)", () => {
  it("con nube, solo la cuenta administradora", () => {
    expect(puedeEmpezar({ admin: true }, true)).toBe(true);
    expect(puedeEmpezar({ admin: false }, true)).toBe(false);
  });
  it("un invitado entra a la sala del administrador, pero no juega por su cuenta", () => {
    for (const r of ["solo", "rapido", "formas", "modo"] as const) expect(soloAnfitrion(r, false)).toBe(true);
    for (const r of ["sala", "configurar", "party"] as const) { expect(soloAnfitrion(r, false)).toBe(false); expect(soloAnfitrion(r, true)).toBe(true); }
    for (const r of ["inicio", "jugar", "tienda", "personalizar", "control", "tv"] as const) expect(soloAnfitrion(r, true)).toBe(false);
  });
  it("la base lo exige al abrir, mover y jugar solo", () => {
    for (const f of ["crear_evento", "mover_sala", "terminar_solo"]) { expect(cuerpo(f)).toContain("not public.soy_admin()"); expect(cuerpo(f)).toContain("security definer set search_path = ''"); }
  });
  it("los nombres de cada modo son los mismos en la app y en la base", () => {
    const lista = cuerpo("mover_sala").match(/not in \(([^)]+)\)/)![1]!;
    expect([...lista.matchAll(/'([^']+)'/g)].map(m => m[1]).sort()).toEqual(Object.values(NOMBRE_FORMA).sort());
    expect(new Set(Object.values(NOMBRE_FORMA)).size).toBe(3);
  });
});
