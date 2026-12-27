import { describe, expect, it } from "vitest";
import { guardarCuentaAparte, leerCuentaAparte, perfilDeCuenta, SLUG_CUENTA } from "./cuentaAparte";
import { slugPerfil } from "./perfiles";
const caja = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
describe("cuenta que se deja a un lado al cambiar de perfil", () => {
  it("se guarda, se lee y se borra", () => {
    const a = caja(); expect(leerCuentaAparte(a)).toBeNull();
    guardarCuentaAparte({ nombre: "Ana", figura: null, a: "x", r: "y" }, a); expect(leerCuentaAparte(a)).toEqual({ nombre: "Ana", figura: null, a: "x", r: "y" });
    guardarCuentaAparte(null, a); expect(leerCuentaAparte(a)).toBeNull();
  });
  it("lo dañado no se usa", () => { const a = caja(); a.setItem("alv-cuenta-aparte", "{mal"); expect(leerCuentaAparte(a)).toBeNull(); a.setItem("alv-cuenta-aparte", "{\"nombre\":\"Ana\"}"); expect(leerCuentaAparte(a)).toBeNull(); });
  it("sale en la lista solo cuando se está con otro perfil, y ningún perfil puede llamarse igual", () => {
    const c = { nombre: "Ana", figura: null, a: "", r: "" };
    expect(perfilDeCuenta(c, "ana")).toEqual([]); expect(perfilDeCuenta(null, "Beto")).toEqual([]);
    expect(perfilDeCuenta(c, "Beto")).toEqual([{ slug: SLUG_CUENTA, nombre: "Ana", figura: null }]); expect(slugPerfil(SLUG_CUENTA)).not.toBe(SLUG_CUENTA);
  });
});
