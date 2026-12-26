import { describe, expect, it } from "vitest";
import { debeDetenerAudio, peticionVigente, reintentarErrorAudio } from "./vozNarrador";

describe("decisiones de reproducción de Don ALVur", () => {
  it("conserva una petición solo durante cuatro segundos", () => {
    const p = { frase: "saludo-1", creada: 1000, segundos: 8 };
    expect(peticionVigente(p, 5000)).toBe(true);
    expect(peticionVigente(p, 5001)).toBe(false);
    expect(peticionVigente(null, 1000)).toBe(false);
  });

  it("reintenta una falla de archivo una vez e ignora AbortError", () => {
    expect(reintentarErrorAudio(new Error("falló el archivo"), 0)).toBe(true);
    expect(reintentarErrorAudio(new Error("falló el archivo"), 1)).toBe(false);
    const cancelado = new Error("cambió el origen");
    cancelado.name = "AbortError";
    expect(reintentarErrorAudio(cancelado, 0)).toBe(false);
  });

  it("una limpieza vieja no detiene una frase iniciada después", () => {
    expect(debeDetenerAudio(4, 4)).toBe(true);
    expect(debeDetenerAudio(4, 5)).toBe(false);
  });
});
