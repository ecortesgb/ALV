import { describe, expect, it } from "vitest";
import { hace, nombreGrupo } from "../pantallas/chat/textos";
import { limpiarTexto, MAX_TEXTO } from "./chat";
import { unirPresencia } from "./hubVivo";
import { leerGente, leerSenal, leToca } from "./voz";

describe("chat y voz: lo que llega de la red", () => {
  it("una fila por cuenta aunque abra varias pestañas, en orden", () => {
    expect(unirPresencia([{ id: "b", nombre: "Beto" }, { id: "a", nombre: "Ana" }, { id: "b", nombre: "Beto" }, { basura: 1 }, null])).toEqual([{ id: "a", nombre: "Ana" }, { id: "b", nombre: "Beto" }]);
  });
  it("el texto se junta y se recorta", () => { const t = limpiarTexto(" a  b\n".repeat(200)); expect(t.length).toBeLessThanOrEqual(MAX_TEXTO); expect(t.startsWith("a b a b")).toBe(true); expect(limpiarTexto(" \n ")).toBe(""); });
  it("la voz solo acepta saludos para mí y bien formados", () => {
    const s = { de: "a", para: "b", n: "1", sdp: { type: "offer", sdp: "v=0" } };
    expect(leerSenal(s, "b")).toEqual(s);
    for (const malo of [null, { ...s, para: "c" }, { ...s, de: "b" }, { ...s, sdp: { type: "rollback", sdp: "" } }, { ...s, sdp: { type: "offer", sdp: "x".repeat(20001) } }]) expect(leerSenal(malo, "b")).toBeNull();
  });
  it("la gente de la voz va por conexión y sin basura", () => { expect(leerGente([{ con: "2", id: "a", nombre: "Ana", mudo: "si" }, { con: "1", id: "a", nombre: "Ana", mudo: true }, {}])).toEqual([{ con: "1", id: "a", nombre: "Ana", mudo: true }, { con: "2", id: "a", nombre: "Ana", mudo: false }]); });
  it("de cada par llama uno solo", () => { expect(leToca("a", "b")).not.toBe(leToca("b", "a")); });
});
describe("textos del chat", () => {
  it("última visita", () => { const t = 1e12; expect(hace(null)).toBe("Sin entrar aún"); expect(hace(t, t)).toBe("Hace un momento"); expect(hace(t, t + 2 * 36e5)).toBe("Hace 2 h"); expect(hace(t, t + 864e5)).toBe("Ayer"); });
  it("nombre de grupo cabe en 30", () => { expect(nombreGrupo(["Ana", "Beto", "Caro"])).toBe("Ana, Beto y Caro"); expect(nombreGrupo(Array(9).fill("Fernanda")).length).toBeLessThanOrEqual(30); expect(nombreGrupo(["Ana"])).toBe("Con Ana"); });
});
