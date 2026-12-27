import { describe, expect, it } from "vitest";
import { aroDeSaga, digitosDe, rangoDeNivel, tonoDePixeles } from "./medallon";

describe("rangoDeNivel", () => {
  it("un rango cada 10 niveles hasta Leyenda ALV en el 100", () => {
    expect(rangoDeNivel(1)).toBe("comun");
    expect(rangoDeNivel(9)).toBe("comun");
    expect(rangoDeNivel(10)).toBe("rara");
    expect(rangoDeNivel(29)).toBe("epica");
    expect(rangoDeNivel(30)).toBe("legendaria");
    expect(rangoDeNivel(99)).toBe("inmortal");
    expect(rangoDeNivel(100)).toBe("leyenda");
  });
  it("niveles fuera de rango no rompen", () => {
    expect(rangoDeNivel(150)).toBe("leyenda");
    expect(rangoDeNivel(0)).toBe("comun");
    expect(rangoDeNivel(-3)).toBe("comun");
    expect(rangoDeNivel(NaN)).toBe("comun");
  });
});

describe("aroDeSaga", () => {
  it("cada saga lleva el suyo; sin personaje, el blanco", () => {
    expect(aroDeSaga("marvel")).toBe("saga-heroes");
    expect(aroDeSaga("dc")).toBe("saga-noche");
    expect(aroDeSaga("looney-tunes")).toBe("saga-caricatura");
    expect(aroDeSaga(null)).toBe("blanco");
  });
});

describe("digitosDe", () => {
  it("un dígito ocupa el 62 % de la cara", () => {
    const d = digitosDe(7, 100);
    expect(d).toHaveLength(1);
    expect(d[0]!.alto).toBeCloseTo(62);
    expect(d[0]!.margen).toBeCloseTo(62 * 0.04);
  });
  it("dos dígitos al 56 % con el ancho de cada uno", () => {
    const d = digitosDe(42, 100);
    expect(d.map(x => x.d)).toEqual(["4", "2"]);
    expect(d[0]!.alto).toBeCloseTo(56);
    expect(d[0]!.ancho).toBeCloseTo(87 / 120 * 56);
  });
  it("tres dígitos al 42 % y nunca más de 100", () => {
    expect(digitosDe(100, 100).map(x => x.alto)).toEqual([42, 42, 42]);
    expect(digitosDe(250, 100).map(x => x.d).join("")).toBe("100");
  });
});

describe("tonoDePixeles", () => {
  const pix = (r: number, g: number, b: number, a = 255, n = 50) => {
    const x = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) x.set([r, g, b, a], i * 4);
    return x;
  };
  it("figura cálida (roja) va sobre celeste", () => expect(tonoDePixeles(pix(220, 30, 30))).toBe("celeste"));
  it("figura fría (azul) va sobre amarillo", () => expect(tonoDePixeles(pix(30, 60, 220))).toBe("amarillo"));
  it("sin pixeles opacos va sobre amarillo", () => expect(tonoDePixeles(pix(220, 30, 30, 0))).toBe("amarillo"));
});

describe("arte del medallón", () => {
  it("cada aro y cada medalla tienen su archivo, con el frente de inmortal y los 10 dígitos", async () => {
    const { existsSync } = await import("node:fs");
    const { archivoAro, archivoMedalla, archivoDigito, SAGAS: sagas } = await import("./medallon");
    const aros = ["blanco", "comun", "rara", "epica", "legendaria", "maestro", "gran-maestro", "diamante", "campeon", "mitico", "inmortal", "leyenda", ...sagas] as const;
    for (const a of aros) {
      expect(existsSync(`public/arte/${archivoAro(a)}`), a).toBe(true);
      expect(existsSync(`public/arte/${archivoMedalla(a)}`), a).toBe(true);
    }
    expect(existsSync(`public/arte/${archivoAro("inmortal", true)}`)).toBe(true);
    expect(existsSync(`public/arte/${archivoMedalla("inmortal", true)}`)).toBe(true);
    for (let d = 0; d <= 9; d++) expect(existsSync(`public/arte/${archivoDigito(String(d))}`), String(d)).toBe(true);
  });
});
