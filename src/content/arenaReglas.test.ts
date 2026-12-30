import { expect, it } from "vitest";
import { escribeReglas, leerReglas, REGLAS } from "./arenaReglas";
import { leerAvisoParty, urlSolo, urlsParty } from "./party";
it("las reglas de Arena van y vienen, y lo raro queda en lo de siempre", () => {
  const r = { ...REGLAS, clima: "noche", municion: "infinita", espera: "0" } as const;
  expect(leerReglas(escribeReglas(r))).toEqual(r);
  for (const x of [undefined, 4, "", "<b>.x", "noche.nada"]) expect(leerReglas(x)).toMatchObject({ pelea: "todo", municion: "cartuchos" });
  const c = { juego: "arena" as const, ambiente: "dia" as const, nivel: "normal" as const, cpu: 2, reglas: r }, de = (u: string) => leerReglas(new URL(u).searchParams.get("reglas"));
  expect(de(urlSolo(c, "https://x.test/"))).toEqual(r); expect(de(urlsParty(c, "ABCD", "https://x.test/").tv)).toEqual(r);
  expect(leerAvisoParty({ sala: "ABCD", juego: "arena", ambiente: "dia", modalidad: "solos", reglas: r })?.reglas).toEqual(r);
});
