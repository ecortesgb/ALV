// Galería y colección del sistema de personajes nuevo.
import { readFileSync } from "node:fs";
import { PERSONAJES_OCULTOS } from "./cabezas";
import { ofertasPersonajes, rarezaPersonaje } from "../content/personajesTienda";
import { personajesElegibles, type CatalogoV3 } from "./integracion";
import { describe, expect, it } from "vitest";
import { leerFicha } from "./ficha";
import { deCatalogo } from "./figura";
import { SIN_FILTRO, caben, categorias, filtrar, paginas, porPersonaje, tarjetas, type Tarjeta } from "./galeriaDatos";
import { figuraActiva, normalizar, ponerEnColeccion, vacia } from "./coleccion";
import type { Catalogo } from "./plano";
import type { Ficha } from "./tipos";

const ficha = (id: string, extra: Record<string, unknown> = {}): Ficha => {
  const r = leerFicha({
    id, nombre: id.replace(/-/g, " "), saga: "marvel", grupo: "avengers", bando: "heroe", familia: "minifig", rig: "esqueleto",
    glb: id + ".glb", fotos: { tarjeta: id + "-tarjeta.webp", busto: id + "-busto.webp" }, huesos: { cabeza: "Head" },
    animaciones: { mapa: { reposo: "Idle" }, respaldo: {}, vida: [], sentado: null }, medidas: { altura: 0.38, pies_en_cero: true, frente: "+Z" },
    carga: { colores_srgb: false, rugosidad: null, metal: [] }, origen: { fuente: "juego" }, publica: false, calidad: { estado: "jugable" }, ...extra,
  });
  if (!r.ok) throw new Error(r.errores.join());
  return r.ficha;
};
const cat = (...f: Ficha[]): Catalogo => new Map(f.map(x => [x.id, { ficha: x, base: `http://127.0.0.1:4193/catalogo/${x.id}/` }]));

const C = cat(
  ficha("iron-man"), ficha("hulk", { familia: "bigfig" }), ficha("loki", { bando: "villano" }),
  ficha("batman", { saga: "dc", grupo: "liga" }), ficha("borrador-x", { calidad: { estado: "borrador" } }),
);

describe("colección simple (077)", () => {
  it("los retirados coinciden con las migraciones 077 y 090 y nova, menos los que volvieron", () => {
    const sql = readFileSync(new URL("../../supabase/migrations/077_coleccion_simple.sql", import.meta.url), "utf8");
    const bloque = sql.match(/where id in \(([^;]+)\);/)![1]!;
    const ids = [...bloque.matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1]!);
    expect(ids).toHaveLength(56);
    const sql090 = readFileSync(new URL("../../supabase/migrations/090_roster_final.sql", import.meta.url), "utf8");
    const nuevos = [...sql090.match(/where tipo = 'personaje' and id in \(([^)]+)\)/)![1]!.matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1]!);
    const volvieron = ["iron-man-mk6", "rescue", "pepper-potts"]; // Gwen Stacy no se oculta: es estilo de Spider-Gwen
    expect([...PERSONAJES_OCULTOS].sort()).toEqual(["nova", ...ids.filter(id => !volvieron.includes(id)), ...nuevos.filter(id => id !== "gwen-stacy")].sort());
  });
  it("galería, álbum, tienda y selector comparten el catálogo visible", () => {
    const catalogo = cat(...[...PERSONAJES_OCULTOS, "batman", "batman-returns", "capitan-america"].map(id => ficha(id)));
    const lista = tarjetas(catalogo);
    expect(lista.map(t => t.id).sort()).toEqual(["batman", "batman-returns", "capitan-america"]);
    expect(categorias(lista, new Set())[0]?.cuantos).toBe(3);
    expect(ofertasPersonajes(lista).map(t => t.id)).toEqual(["batman-returns"]);
    expect(personajesElegibles({ catalogo } as CatalogoV3, () => true).sort()).toEqual(["batman", "batman-returns", "capitan-america"]);
    expect(tarjetas(catalogo, { conBorradores: true }).length).toBe(PERSONAJES_OCULTOS.size + 3);
    expect(rarezaPersonaje("capitan-america")).toBe("comun");
    expect(lista.find(t => t.id === "batman")?.nombre).toBe("Batman gris");
  });
});

describe("galería", () => {
  it("una saga chica sin botón propio va a «Otros» con su nombre de grupo", () => {
    const t = tarjetas(cat(ficha("iron-man"), ficha("marty", { saga: "volver-al-futuro", grupo: "volver-al-futuro" }), ficha("sonic", { saga: "sonic", grupo: "sonic" })));
    expect(t.map(x => [x.id, x.saga, x.grupo])).toEqual([["iron-man", "marvel", "avengers"], ["marty", "otros", "volver-al-futuro"], ["sonic", "otros", "sonic"]]);
  });
  it("ordena por saga y nombre, sin borradores", () => {
    const t = tarjetas(C);
    expect(t.map(x => x.id)).toEqual(["hulk", "iron-man", "loki", "batman"]);
    expect(t[0]!.tamano).toBe("grande");
    expect(t[1]!.foto).toBe("http://127.0.0.1:4193/catalogo/iron-man/iron-man-tarjeta.webp");
    expect(tarjetas(C, { conBorradores: true }).length).toBe(5);
  });
  it("categorías solo de lo que hay, favoritos si hay", () => {
    const t = tarjetas(C);
    expect(categorias(t, new Set()).map(c => c.id)).toEqual(["todos", "marvel", "dc"]);
    expect(categorias(t, new Set(["loki"])).map(c => `${c.id}:${c.cuantos}`)).toEqual(["todos:4", "favoritos:1", "marvel:3", "dc:1"]);
  });
  it("filtra por categoría, bando, tamaño y favoritos", () => {
    const t = tarjetas(C), fav = new Set(["batman"]);
    expect(filtrar(t, { ...SIN_FILTRO, categoria: "dc" }, fav).map(x => x.id)).toEqual(["batman"]);
    expect(filtrar(t, { ...SIN_FILTRO, bando: "villano" }, fav).map(x => x.id)).toEqual(["loki"]);
    expect(filtrar(t, { ...SIN_FILTRO, tamano: "grande" }, fav).map(x => x.id)).toEqual(["hulk"]);
    expect(filtrar(t, { ...SIN_FILTRO, categoria: "favoritos" }, fav).map(x => x.id)).toEqual(["batman"]);
  });
  it("páginas y cuántas caben", () => {
    expect(paginas([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(paginas([], 4)).toEqual([[]]);
    expect(caben(500, 400)).toEqual({ columnas: 3, filas: 1 }); // tarjetas de 160 × 208
    expect(caben(500, 500)).toEqual({ columnas: 3, filas: 2 });
    expect(caben(60, 60)).toEqual({ columnas: 1, filas: 1 });
  });
});

describe("colección v3", () => {
  const f = deCatalogo(ficha("iron-man")), g = deCatalogo(ficha("hulk", { familia: "bigfig" }));
  it("pone en el primer vacío y lo activa; después reemplaza el activo", () => {
    let c = ponerEnColeccion(vacia(), f);
    expect(c.activa).toBe(0);
    c = ponerEnColeccion(c, g);
    expect(c.activa).toBe(0);
    expect(figuraActiva(c)?.familia).toBe("bigfig");
    c = ponerEnColeccion(c, f, 2);
    expect(c.activa).toBe(2);
  });
  it("limpia lo que llega roto", () => {
    expect(normalizar({ activa: 1, espacios: [f, { version: 2 }, "x"] })).toEqual({ version: 1, activa: 0, espacios: [f, null, null] });
    expect(normalizar(null)).toEqual(vacia());
  });
});

describe("porPersonaje", () => {
  const t = (id: string, saga = "marvel") => ({ tipo: "traje", id, nombre: id, saga }) as unknown as Tarjeta;
  it("junta los trajes de cada quien, sin repetir ni inventar", () => {
    const lista = ["spider-man", "hulk", "peter-parker", "batman"].map(id => t(id, id === "batman" ? "dc" : "marvel"));
    const gente = porPersonaje(lista);
    expect(gente.flatMap(p => p.trajes.map(x => x.t.id)).sort()).toEqual(lista.map(x => x.id).sort());
    expect(gente.find(p => p.trajes.some(x => x.t.id === "spider-man"))!.trajes.map(x => x.t.id)).toContain("peter-parker");
    expect(gente.at(-1)!.id).toBe("batman");
  });
});
