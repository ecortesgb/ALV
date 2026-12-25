import { describe, expect, it } from "vitest";
import { almacenDemo, clavePerfil, esNickPerfil, leerGuardados, nickPerfil, olvidarPerfil, perfilesLibres, recordarPerfil, slugPerfil, type Almacen } from "./perfiles";

const almacen = (): Almacen & { datos: Map<string, string> } => {
  const datos = new Map<string, string>();
  return { datos, getItem: k => datos.get(k) ?? null, setItem: (k, v) => void datos.set(k, v), removeItem: k => void datos.delete(k) };
};

describe("perfiles rápidos: el nombre es el usuario y la llave", () => {
  it("el usuario sale del nombre sin acentos, espacios ni signos; mayúsculas no importan", () => {
    expect(slugPerfil("Ana María")).toBe("anamaria");
    expect(slugPerfil("  PEÑA  ")).toBe("pena");
    expect(slugPerfil("Juan 2")).toBe("juan2");
    expect(slugPerfil("José-Luis!")).toBe("joseluis");
    expect(slugPerfil("ana maría")).toBe(slugPerfil("ANA MARIA"));
  });
  it("muy corto, muy largo o sin letras no sirve", () => {
    expect(slugPerfil("A")).toBeNull();
    expect(slugPerfil("!!")).toBeNull();
    expect(slugPerfil("x".repeat(17))).toBeNull();
    expect(slugPerfil("Maximiliano Pérez")).toBe("maximilianoperez");
  });
  it("usuario interno y llave del perfil; nunca chocan con las cuentas normales", () => {
    expect(nickPerfil("ana")).toBe("perfil_ana");
    expect(clavePerfil("ana").length).toBeGreaterThanOrEqual(8);
    expect(clavePerfil("ana")).toBe(clavePerfil("ana"));
    expect(clavePerfil("ana")).not.toBe(clavePerfil("beto"));
    expect(esNickPerfil("perfil_ana")).toBe(true);
    expect(esNickPerfil("ana")).toBe(false);
  });
});

describe("perfiles que recuerda este aparato (como Netflix)", () => {
  it("guarda el último primero, sin repetir, y hasta 8", () => {
    const a = almacen();
    recordarPerfil({ slug: "ana", nombre: "Ana" }, a);
    recordarPerfil({ slug: "beto", nombre: "Beto" }, a);
    recordarPerfil({ slug: "ana", nombre: "Ana María" }, a);
    expect(leerGuardados(a).map(p => p.nombre)).toEqual(["Ana María", "Beto"]);
    for (let i = 0; i < 10; i++) recordarPerfil({ slug: `p${i}x`, nombre: `P${i}` }, a);
    expect(leerGuardados(a)).toHaveLength(8);
    expect(leerGuardados(a)[0]?.nombre).toBe("P9");
  });
  it("conserva la figura si al volver a entrar no se sabe", () => {
    const a = almacen();
    const figura = { version: 2 } as never;
    recordarPerfil({ slug: "ana", nombre: "Ana", figura }, a);
    recordarPerfil({ slug: "ana", nombre: "Ana" }, a);
    expect(leerGuardados(a)[0]?.figura).toEqual(figura);
  });
  it("se puede quitar uno de este aparato", () => {
    const a = almacen();
    recordarPerfil({ slug: "ana", nombre: "Ana" }, a);
    recordarPerfil({ slug: "beto", nombre: "Beto" }, a);
    olvidarPerfil("ana", a);
    expect(leerGuardados(a).map(p => p.slug)).toEqual(["beto"]);
  });
  it("datos dañados o ajenos no rompen la lista", () => {
    const a = almacen();
    a.setItem("alv-perfiles-aparato", "{no es json");
    expect(leerGuardados(a)).toEqual([]);
    a.setItem("alv-perfiles-aparato", JSON.stringify([{ slug: "ana", nombre: "Ana" }, { slug: 5 }, null, { slug: "../x", nombre: "X" }]));
    expect(leerGuardados(a).map(p => p.slug)).toEqual(["ana"]);
  });
});

describe("agregar jugadores por nombre en el lobby", () => {
  it("ofrece los guardados que todavía no están adentro, sin fijarse en acentos ni mayúsculas", () => {
    const g = [{ slug: "anamaria", nombre: "Ana María" }, { slug: "beto", nombre: "Beto" }];
    expect(perfilesLibres(g, ["ANA MARIA", "!!"]).map(p => p.slug)).toEqual(["beto"]);
  });
  it("los de la demostración no se mezclan con los que entran con cuenta", () => {
    const a = almacen(), demo = almacenDemo(a);
    recordarPerfil({ slug: "beto", nombre: "Beto" }, demo);
    expect(leerGuardados(demo).map(p => p.slug)).toEqual(["beto"]);
    expect(leerGuardados(a)).toEqual([]);
  });
});
