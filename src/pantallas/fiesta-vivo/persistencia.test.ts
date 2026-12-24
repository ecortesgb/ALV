import { describe, expect, it } from "vitest";
import { RETOS_FIESTA } from "../../content/fiestaVivo";
import { sacarFrase } from "../../content/narrador";
import { GRABADAS } from "../../content/narradorVoz";
import { crearFiesta, iniciarFiesta, avanzarReloj, terminarRonda, registrarRonda, rankingFiesta } from "../../engine/fiestaVivo";
import { nuevaFiesta, recuperarFiesta, claveFiesta } from "./persistencia";

const activa = () => ({ ...nuevaFiesta(), nombres: ["Ana", "Luis"], retos: ["pong"],
  f: crearFiesta(["Ana", "Luis"], ["pong"], RETOS_FIESTA) });
describe("persistencia de Fiesta en Vivo", () => {
  it("recupera por sala configuración, partida y premios entregados", () => {
    const estado = { ...activa(), paso: 2, usados: [1], sorpresa: "Regalo sorpresa", orden: ["2", "1"] };
    expect(recuperarFiesta(JSON.stringify(estado))).toEqual(estado);
    expect(claveFiesta("A")).not.toEqual(claveFiesta("B"));
  });
  it("descarta fase, jugadores, retos, números o premios inválidos", () => {
    const e = activa();
    for (const f of [
      { ...e.f, fase: "falso" }, { ...e.f, jugadores: [] }, { ...e.f, retos: ["inventado"] },
      { ...e.f, hasta: "NaN" }, { ...e.f, puntos: { "1": 100, "2": 0 } },
    ]) expect(recuperarFiesta(JSON.stringify({ ...e, f }))).toEqual(nuevaFiesta());
    expect(recuperarFiesta("{roto")).toEqual(nuevaFiesta());
    expect(recuperarFiesta(JSON.stringify({ ...e, usados: [99] }))).toEqual(nuevaFiesta());
  });
  it("al recargar durante el reloj, recupera la copa pausada", () => {
    const e = activa();
    const f = avanzarReloj(iniciarFiesta(e.f, 0), 3000);
    const res = recuperarFiesta(JSON.stringify({ ...e, f }), 13000);
    expect(res.f?.fase).toBe("pausa");
    expect(res.f?.restante).toBe(50000);
    const cuenta = recuperarFiesta(JSON.stringify({ ...e, f: iniciarFiesta(e.f, 0) }), 1000);
    expect(cuenta.f?.fase).toBe("pausa");
    expect(cuenta.f?.restante).toBe(60000);
  });
  it("conserva un empate en primer lugar", () => {
    const e = activa();
    const f = registrarRonda(terminarRonda(avanzarReloj(iniciarFiesta(e.f, 0), 3000)), []);
    const res = recuperarFiesta(JSON.stringify({ ...e, f }));
    expect(res.f?.fase).toBe("final");
    expect(rankingFiesta(res.f!).map(j => res.f!.puntos[j.id])).toEqual([0, 0]);
  });
  it("la voz de copa y empate corresponde a una grabación existente", () => {
    for (const momento of ["copa", "empate"] as const) {
      const r = sacarFrase(momento, "familiar", { nombre: "Ana" }, {}, () => 0, true, 7000);
      expect(r?.v).toBeTruthy();
      expect(GRABADAS.some(g => g.m === momento && g.v === r?.v)).toBe(true);
    }
  });
});
