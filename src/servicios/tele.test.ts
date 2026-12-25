import { describe, expect, it } from "vitest";
import { canalTele, cifrar, claveNueva, descifrar, leerClaveTele, numeroTele } from "./tele";

describe("conectar la tele con QR", () => {
  it("la clave es larga, distinta cada vez y se lee del QR", () => {
    const a = claveNueva(), b = claveNueva();
    expect(leerClaveTele(a)).toBe(a); expect(a).not.toBe(b);
    for (const x of [undefined, "", "ABC", a + "A", a.slice(1) + "/", "<script>"]) expect(leerClaveTele(x)).toBeNull();
  });
  it("el nombre del canal no trae la clave completa", () => { const a = claveNueva(); expect(canalTele(a)).not.toContain(a); });
  it("solo quien tiene el QR lee lo que se manda", async () => {
    const a = claveNueva(), x = await cifrar(a, { uid: "u1", r: "secreto" });
    expect(JSON.stringify(x)).not.toContain("secreto");
    expect(await descifrar(a, { ...x })).toEqual({ uid: "u1", r: "secreto" });
    expect(await descifrar(claveNueva(), { ...x })).toBeNull();
    expect(await descifrar(a, { i: 3, d: "x" })).toBeNull();
    expect(await descifrar(a.slice(0, 8) + claveNueva().slice(8), { ...x })).toBeNull(); // saber el canal no basta
  });
  it("tele y celular enseñan el mismo número", async () => { const a = claveNueva(); expect(await numeroTele(a)).toMatch(/^\d{4}$/); expect(await numeroTele(a)).toBe(await numeroTele(a)); });
});
