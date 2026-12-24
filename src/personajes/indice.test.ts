import { expect, it } from "vitest";
import { cargarIndice } from "./indice";

it("Don ALVur viaja en el índice pero no es personaje elegible ni cuenta como error", async () => {
  const datos = { personajes: [{ id: "don-alvur", ruta: "catalogo/don-alvur/", ficha: { id: "don-alvur", rol: "narrador", bando: "narrador" } }] };
  const r = await cargarIndice("http://x/", (async () => ({ ok: true, json: async () => datos })) as unknown as typeof fetch);
  expect(r.catalogo.size).toBe(0);
  expect(r.errores).toEqual([]);
});
