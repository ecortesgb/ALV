import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { CARTAS_ESPECIALES } from "../../content/cartasEspeciales";
import { FICHAS_PERSONAJES } from "../../content/fichasPersonajes";
import { COMODINES } from "../../content/tienda";
import { subsagaDe } from "../../personajes/integracion";
import { SUBSAGAS } from "../../personajes/niveles/paraAlbum";
import { ambienteDe, CON_SECCION } from "./ambientes";
import { ESPECIALES, especialesEn } from "./especiales";
import { especialDeCarta, mezclar, paginaDe, SIN_SAGA, sitioDe } from "./sitios";

describe("ambientes del álbum", () => {
  it("cada sección de Marvel tiene su lugar, y su imagen existe en los dos tamaños", () => {
    const subs = ["avengers", "x-men", "guardianes", "cuatro-fantasticos", "mundo-aracnido", "villanos-marvel", "otros"];
    const l = [undefined, ...subs].map(s => ambienteDe("marvel", s));
    expect(new Set(l.map(x => x.fondo)).size).toBe(l.length);
    for (const x of [...l, ...ESPECIALES.map(e => e.lugar)]) for (const m of ["", "-m"]) expect(existsSync(`public/arte/lugares/${x.fondo}${m}.webp`), x.fondo + m).toBe(true);
  });
  it("una saga sin tabla propia hereda su portada y su color", () => { const a = ambienteDe("dc"); expect(a.fondo).toBe("dc"); expect(a.color).toMatch(/^#/); expect(a.efecto).toBe("nada"); });
});
describe("páginas especiales", () => {
  it("solo usan figuras conocidas, sin repetir, en una saga con sección", () => {
    for (const e of ESPECIALES) { const ids = e.piezas.map(p => p[0]); expect(new Set(ids).size).toBe(ids.length); expect(ids.filter(id => !FICHAS_PERSONAJES[id])).toEqual([]); expect(CON_SECCION.has(e.saga)).toBe(true); expect(especialesEn(e.saga, e.sub)).toContain(e); }
  });
});
describe("dónde va cada arte y cada táctica", () => {
  const todas = [...CARTAS_ESPECIALES.map(c => ({ tipo: "coleccionable", id: c.id, saga: c.saga })), ...COMODINES.map(c => ({ tipo: "comodin", id: c.id, saga: "" }))];
  it("todas tienen lugar; solo tres no son de ninguna saga", () => { expect(todas.filter(c => sitioDe(c).saga === SIN_SAGA).map(c => c.id).sort()).toEqual(["anillo", "dragon", "jumanji"]); });
  it("el arte se queda en su saga, la sección existe y el dueño es de ahí", () => {
    for (const c of todas) {
      const s = sitioDe(c); if (c.tipo === "coleccionable") expect(s.saga, c.id).toBe(c.saga);
      if (SUBSAGAS[s.saga]) expect(SUBSAGAS[s.saga]!.some(x => x.id === s.sub), c.id).toBe(true); else expect(s.sub, c.id).toBeUndefined();
      if (s.junto) { expect(FICHAS_PERSONAJES[s.junto], c.id).toBeDefined(); if (s.sub) expect(subsagaDe(s.junto, s.saga)!.id, c.id).toBe(s.sub); }
    }
  });
  it("las de Iron Man van en su página; las demás, en su sección", () => {
    expect(todas.filter(c => especialDeCarta(c)?.id === "iron-man").map(c => c.id).sort()).toEqual(["civil-war-7", "repulsor"]);
    expect(paginaDe({ tipo: "comodin", id: "repulsor", saga: "" })).toBe("e.iron-man"); expect(paginaDe({ tipo: "coleccionable", id: "endgame", saga: "marvel" })).toBe("s.marvel.avengers"); expect(paginaDe({ tipo: "comodin", id: "jumanji", saga: "" })).toBe(SIN_SAGA); expect(paginaDe({ tipo: "coleccionable", id: "simpson-familia", saga: "simpsons" })).toBe("s.simpsons");
  });
  it("se ponen después de su dueño; si no está, al final, y ninguna se pierde", () => {
    const c = (tipo: string, id: string) => ({ tipo, id, saga: "marvel" }), l = mezclar([{ id: "hulk" }, { id: "thor" }], p => p.id, [c("comodin", "thor"), c("coleccionable", "endgame"), c("comodin", "furia"), c("comodin", "rebaja")]);
    expect(l.map(x => x.id)).toEqual(["hulk", "furia", "thor", "thor", "endgame", "rebaja"]);
  });
});
