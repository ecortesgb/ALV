import { expect, it } from "vitest";
import { codigoInvitado, invitacion, type Canal } from "../servicios/chat";
import { enLineaVisible, seEnsena, sinLeerDe } from "./hubVivo";

it("la pantalla que ven todos no enseña ni cuenta chats privados o de grupo", () => {
  const c = (tipo: Canal["tipo"], sinLeer: number) => ({ id: tipo, tipo, nombre: null, evento: null, miembros: [], texto: null, t: null, sinLeer });
  const l = [c("general", 1), c("sala", 2), c("directo", 4), c("grupo", 8)];
  expect(l.filter(x => seEnsena(x, true)).map(x => x.tipo)).toEqual(["general", "sala"]);
  expect(sinLeerDe(l, true)).toBe(3); expect(sinLeerDe(l, false)).toBe(15);
});

it("en línea no sale a quien bloqueé ni quien me bloqueó (no viene en los perfiles)", () => {
  const l = ["yo", "ana", "bloqueado", "me-bloqueo"].map(id => ({ id, nombre: id })), p = (id: string) => ({ id, nombre: id, figura: null, nivel: 1, visto: null, rapida: false });
  expect(enLineaVisible(l, { perfiles: [p("ana"), p("bloqueado")], relaciones: { bloqueado: "bloqueado" } }, "yo").map(x => x.id)).toEqual(["yo", "ana"]);
  expect(enLineaVisible(l, { perfiles: [], relaciones: {} }, "yo")).toHaveLength(4);
});

it("solo un mensaje de invitación completo lleva a una sala", () => {
  expect(codigoInvitado(invitacion("K7PQ2M"))).toBe("K7PQ2M");
  for (const t of ["Ven a mi sala: K7PQ2", "Ven a mi sala: K7PQ2M/x", "oye, Ven a mi sala: K7PQ2M", "¿Jugamos?"]) expect(codigoInvitado(t)).toBeNull();
});
