import { describe, expect, it } from "vitest";
import { CONTENIDO } from "../content";
import { JUEGOS } from "../content/catalogo";
import { MODALIDADES_JUEGO } from "../content/configurar";
import { armarArranque, paraPublicar, reconstruir } from "../engine/nucleo";
import { controlRegalos, crearRegalos } from "../engine/navidad/regalos";
import { crearAzar } from "../engine/azar";
import { codificarSalieron } from "../engine/yaSalieron";
import { partir, unir } from "./trozos";

const uid = (i: number) => `3f2a9c1e-7b4d-4e8a-9c55-${String(i).padStart(12, "0")}`;
const gente = Array.from({ length: 14 }, (_, i) => ({ id: uid(i), nombre: `Concepción Ñu ${i}` }));
const yaSalieron = codificarSalieron(CONTENIDO.cartas.map(c => c.id));
const filas = (datos: Record<string, unknown>) => partir("arranque-c90ef200-1ebc-4ee0-badd-dae4695d874b", datos)
  .map(p => ({ ...p, jugador: uid(0), tipo: "control" as const, creada: "2026-12-25T08:00:00Z" }));

describe("acciones grandes en trozos (tope de 2,000 bytes de la base)", () => {
  it("lo chico viaja igual que siempre", () => { expect(partir("a-1234567", { que: "tirar" })).toEqual([{ id: "a-1234567", datos: { que: "tirar" } }]); });
  it("con 14 jugadores todos los juegos caben, se unen idénticos y arrancan", () => {
    for (const juego of Object.keys(MODALIDADES_JUEGO)) {
      const def = JUEGOS.find(j => j.id === juego)!;
      const a = armarArranque(gente.slice(0, def.maxJugadores), juego, 14, 1, 1234567, { yaSalieron });
      if (!a) continue;
      const datos = JSON.parse(JSON.stringify({ que: "arranque", ...a })) as Record<string, unknown>;
      const f = filas(datos);
      for (const x of f) { expect(new TextEncoder().encode(JSON.stringify(x.datos)).length, juego).toBeLessThan(1950); expect(x.id.length).toBeLessThanOrEqual(64); }
      expect(new Set(f.map(x => x.id)).size).toBe(f.length);
      const u = unir([...f].reverse());
      expect(u, juego).toHaveLength(1);
      expect(u[0]!.datos, juego).toEqual(datos);
      const e = reconstruir(u, uid(0));
      expect(e, juego).not.toBeNull();
      const p = paraPublicar(e!, null);
      expect(JSON.stringify(p.publico).length, juego).toBeLessThan(33000);
      for (const v of Object.values(p.privados)) expect(JSON.stringify(v).length, juego).toBeLessThan(2800);
    }
  });
  it("Jeopardy con 13 sí se parte", () => { expect(filas({ que: "arranque", ...armarArranque(gente.slice(0, 13), "jeopardy", 5, 1, 1, { yaSalieron })! }).length).toBeGreaterThan(1); });
  it("si falta un trozo no arranca a medias", () => { expect(unir(filas({ que: "arranque", x: "a".repeat(4000) }).slice(1))).toEqual([]); });
  it("Robo de regalos con 14 cabe hasta la última tirada", () => {
    const a = armarArranque(gente, "regalos", 5, 1, 1)!;
    let e = reconstruir(filas({ que: "arranque", ...a }).length ? unir(filas({ que: "arranque", ...a })) : [], uid(0))!;
    let t = crearRegalos(gente.map(g => g.id), crearAzar(5)), pasos = 0;
    while (t.etapa !== "final" && pasos++ < 200) {
      t = t.etapa === "tirar" ? controlRegalos(t, "tirar", {}) : controlRegalos(t, "tomar", { regalo: t.regalos.find(r => r.de !== t.activo)!.id });
      e = { ...e, navidad: t };
      const publico = paraPublicar(e, null).publico as { navidad?: { historial: unknown[] } };
      expect(JSON.stringify(publico).length).toBeLessThan(12000);
      expect(publico.navidad!.historial).toHaveLength(1);
    }
    expect(t.etapa).toBe("final");
  });
});
