import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement as h } from "react";
import { EsperandoA } from "./espera";

const v = (extra: object = {}) => ({
  fase: "contestando", pausada: false, esperados: ["a", "b"], contestaron: ["b"],
  jugadores: [{ id: "a", nombre: "Ana" }, { id: "b", nombre: "Beto" }], ...extra,
}) as never;

describe("EsperandoA", () => {
  it("dice a quién se espera cuando la espera venció", () => {
    const html = renderToStaticMarkup(h(EsperandoA, { v: v(), vencida: true }));
    expect(html).toContain("Esperando a");
    expect(html).toContain("Ana");
    expect(html).not.toContain("Beto");
  });
  it("no sale antes de que venza, en pausa, fuera de contestar ni sin nadie pendiente", () => {
    expect(renderToStaticMarkup(h(EsperandoA, { v: v(), vencida: false }))).toBe("");
    expect(renderToStaticMarkup(h(EsperandoA, { v: v({ pausada: true }), vencida: true }))).toBe("");
    expect(renderToStaticMarkup(h(EsperandoA, { v: v({ fase: "revelada" }), vencida: true }))).toBe("");
    expect(renderToStaticMarkup(h(EsperandoA, { v: v({ contestaron: ["a", "b"] }), vencida: true }))).toBe("");
  });
  it("en la TV usa la clase grande", () => {
    expect(renderToStaticMarkup(h(EsperandoA, { v: v(), vencida: true, tv: true }))).toContain("es-espera tv");
  });
});
