import { describe, expect, it } from "vitest";
import { RETOS_FIESTA } from "../../content/fiestaVivo";
import { sacarFrase } from "../../content/narrador";
import { GRABADAS } from "../../content/narradorVoz";
import { crearFiesta, iniciarFiesta, avanzarReloj, terminarRonda, terminarReto, podioTodos, cambiarForma, ganaLado, siguienteReto, rankingFiesta } from "../../engine/fiestaVivo";
import { nuevaFiesta, recuperarFiesta, claveFiesta, genteDelLobby } from "./persistencia";

const activa = () => ({ ...nuevaFiesta(), nombres: ["Ana", "Luis"], retos: ["pong"],
  f: crearFiesta(["Ana", "Luis"], ["pong"], RETOS_FIESTA) });
describe("persistencia de Fiesta en Vivo", () => {
  it("recupera por sala configuración, partida y premios entregados", () => {
    const estado = { ...activa(), paso: 2, usados: [1], sorpresa: "Regalo sorpresa" };
    expect(recuperarFiesta(JSON.stringify(estado))).toEqual(estado);
    expect(claveFiesta("A")).not.toEqual(claveFiesta("B"));
  });
  it("descarta fase, jugadores, retos, números o premios inválidos", () => {
    const e = activa();
    for (const f of [
      { ...e.f, fase: "falso" }, { ...e.f, jugadores: [] }, { ...e.f, retos: ["inventado"] },
      { ...e.f, hasta: "NaN" }, { ...e.f, puntos: { "1": 100, "2": 0 } },
      { ...e.f, tanda: { ...e.f.tanda, lados: [["1"], ["9"]] } }, { ...e.f, tanda: { ...e.f.tanda, i: 7 } }, { ...e.f, tanda: undefined },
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
  it.each([0, 1000])("al recargar con el tiempo vencido (%i ms), permite repetir solo el reto actual", demora => {
    const retos = ["pong", "derriba"];
    let f = crearFiesta(["Ana", "Luis"], retos, RETOS_FIESTA);
    f = siguienteReto(podioTodos(terminarRonda(avanzarReloj(iniciarFiesta(cambiarForma(f, "todos"), 0), 3000), 9000), ["1"]), "duelo");
    f = avanzarReloj(iniciarFiesta(f, 100000), 103000);
    const estado = { ...activa(), retos, f, usados: [0], sorpresa: "Dulces" };
    const res = recuperarFiesta(JSON.stringify(estado), f.hasta + demora);
    expect(res).toEqual({ ...estado, f: { ...f, fase: "preparar", hasta: 0, restante: 0 } });
    expect(iniciarFiesta(res.f!, f.hasta + demora).fase).toBe("cuenta");
  });
  it("conserva un empate en primer lugar", () => {
    const e = activa();
    const f = terminarReto(e.f, "mas");
    const res = recuperarFiesta(JSON.stringify({ ...e, f }));
    expect(res.f?.fase).toBe("final");
    expect(rankingFiesta(res.f!).map(j => res.f!.puntos[j.id])).toEqual([0, 0]);
  });
  it("a media eliminatoria recupera quién sigue; un reto suelto no pide que coincida con la copa guardada", () => {
    const nombres = ["Ana", "Luis", "Paz", "Beto", "Eva"];
    const f = ganaLado(terminarRonda(avanzarReloj(iniciarFiesta(crearFiesta(nombres, ["piramide"], RETOS_FIESTA), 0), 3000), 9000), 1);
    expect(recuperarFiesta(JSON.stringify({ ...nuevaFiesta(), nombres, f })).f).toEqual(f);
  });
  it("la voz de copa y empate corresponde a una grabación existente", () => {
    for (const momento of ["copa", "empate"] as const) {
      const r = sacarFrase(momento, "familiar", momento === "empate" ? {} : { nombre: "Ana" }, {}, () => 0, true, 7000);
      expect(r?.v).toBeTruthy();
      expect(GRABADAS.some(g => g.m === momento && g.v === r?.v)).toBe(true);
      if (momento === "empate") expect(r?.texto).not.toContain("Ana");
    }
  });
});

describe("la gente sale del lobby", () => {
  it("respeta el orden, distingue nombres iguales y deja máximo 14", () => {
    expect(genteDelLobby([{ nombre: "Ana" }, { nombre: " ana " }, { nombre: "" }]).map(g => g.nombre)).toEqual(["Ana", "ana 2", "Jugador 3"]);
    expect(genteDelLobby(Array.from({ length: 16 }, (_, i) => ({ nombre: "J" + i })))).toHaveLength(14);
  });
  it("conserva lo demás de cada persona (su figura)", () => {
    expect(genteDelLobby([{ nombre: "Ana", figura: 7 }])[0]).toEqual({ nombre: "Ana", figura: 7 });
  });
});
