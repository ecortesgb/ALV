import { expect, it } from "vitest";
import { dibujoMapa } from "./arenaDibujos";
import { MAPAS } from "./arenaMapas";
import { ESTILOS, estiloDe, leerReglas, REGLAS, textoReglas } from "./arenaReglas";
import { conVuelta, urlsParty } from "./party";

it("cada estilo pone reglas válidas, respeta el clima y se reconoce", () => {
  for (const e of ESTILOS) {
    const r = { modo: "ultimo" as const, duracion: "normal" as const, ...e.reglas, clima: "noche" as const };
    expect(estiloDe(r)).toBe(e.id);
    expect(leerReglas(Object.keys(REGLAS).map(k => r[k as keyof typeof r]).join("."))).toEqual(r);
  }
  expect(ESTILOS[0]!.reglas.pelea).toBe(REGLAS.pelea);
  expect(estiloDe({ ...REGLAS, relevo: "no" })).toBeNull();
  expect(textoReglas(REGLAS)).toHaveLength(9);
});
it("al salir se vuelve a la sala, y un código raro no viaja", () => {
  const u = "https://x.test/tools/personajes/minijuegos/arena.html?alv=1";
  expect(new URL(conVuelta(u, "K7PQ2M")).searchParams.get("volver")).toBe("K7PQ2M");
  expect(conVuelta(u, "#/admin")).toBe(u);
});
it("el celular recibe las reglas y cada mapa tiene dibujo", () => {
  const r = { ...REGLAS, clima: "lluvia" as const };
  expect(leerReglas(new URL(urlsParty({ juego: "arena", ambiente: "dia", reglas: r }, "ABCD", "https://x.test/").mando).searchParams.get("reglas"))).toEqual(r);
  for (const m of MAPAS) expect(dibujoMapa(m.id)).toMatch(new RegExp(`arte/party/arena-${m.id}\\.webp$`));
  expect(dibujoMapa("nuevo")).toMatch(/arte\/party\/arena\.webp$/);
});
