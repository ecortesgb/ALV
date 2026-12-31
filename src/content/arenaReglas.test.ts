import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { escribeReglas, ESTILOS, estiloDe, leerReglas, REGLAS, resumenArena } from "./arenaReglas";
import { ARENA, leerAvisoParty, urlSolo, urlsParty } from "./party";
it("Relámpago se reconoce solo con su duración corta, y los demás la ignoran", () => {
  const r = { ...REGLAS, ...ESTILOS.find(e => e.id === "relampago")!.reglas, clima: "noche" as const };
  expect(estiloDe(r)).toBe("relampago");
  expect(estiloDe({ ...r, duracion: "larga" })).toBeNull();
  expect(estiloDe({ ...REGLAS, duracion: "corta" })).toBe("clasica");
});
it("la frase resume la partida", () => {
  expect(resumenArena("México", { ...REGLAS, clima: "noche", duracion: "corta" }, "parejas", 9, "dificil")).toBe("México de noche, en parejas, contra 9 rivales difíciles. 5 minutos.");
  expect(resumenArena("El valle", REGLAS, "solos", 1, "facil")).toBe("El valle de día, cada quien por su lado, contra 1 rival fácil. 9 minutos.");
  expect(resumenArena("El puerto", REGLAS, "equipos", 0, "normal")).toContain("sin rivales CPU");
});
it("las reglas escritas en la carga son las del tutorial", () => {
  const html = readFileSync("tools/personajes/minijuegos/arena.html", "utf8");
  for (const t of ARENA.tutorial) expect(html).toContain(t);
});
it("las reglas de Arena van y vienen, y lo raro queda en lo de siempre", () => {
  const r = { ...REGLAS, clima: "noche", municion: "infinita", espera: "0" } as const;
  expect(leerReglas(escribeReglas(r))).toEqual(r);
  for (const x of [undefined, 4, "", "<b>.x", "noche.nada"]) expect(leerReglas(x)).toMatchObject({ pelea: "todo", municion: "cartuchos" });
  const c = { juego: "arena" as const, ambiente: "dia" as const, nivel: "normal" as const, cpu: 2, reglas: r }, de = (u: string) => leerReglas(new URL(u).searchParams.get("reglas"));
  expect(de(urlSolo(c, "https://x.test/"))).toEqual(r); expect(de(urlsParty(c, "ABCD", "https://x.test/").tv)).toEqual(r);
  expect(leerAvisoParty({ sala: "ABCD", juego: "arena", ambiente: "dia", modalidad: "solos", reglas: r })?.reglas).toEqual(r);
});
