import { expect, it } from "vitest";
import type { Canal } from "../servicios/chat";
import { seEnsena, sinLeerDe } from "./hubVivo";

it("la pantalla que ven todos no enseña ni cuenta chats privados o de grupo", () => {
  const c = (tipo: Canal["tipo"], sinLeer: number) => ({ id: tipo, tipo, nombre: null, evento: null, miembros: [], texto: null, t: null, sinLeer });
  const l = [c("general", 1), c("sala", 2), c("directo", 4), c("grupo", 8)];
  expect(l.filter(x => seEnsena(x, true)).map(x => x.tipo)).toEqual(["general", "sala"]);
  expect(sinLeerDe(l, true)).toBe(3); expect(sinLeerDe(l, false)).toBe(15);
});
