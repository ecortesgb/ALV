import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FICHAS_PERSONAJES } from "../../content/fichasPersonajes";
import { NUMEROS_PERSONAJES } from "../../content/numerosPersonajes";
import { estilosDe, trajesDe } from "../formas";
import type { Tarjeta } from "../galeriaDatos";
import { SUBSAGAS } from "../subsagas";
import type { FiguraV3 } from "../tipos";
import { GRUPOS_VARIANTES, principales } from "../variantes";
import { buscar, columnasDe, CON_PEDESTAL, CON_PORTADA, figuraDe, filasDe, JUNTOS, logoDe, logoDebut, lugarDe, papelDe, personas, pisosHasta, SIN_FILTRO, vaSinCasco } from "./selectorEstado";
import { sueloEn } from "./visor";
import { selectorNuevo } from "../../app/selectorNuevo";

const sagaDe = (id: string) => Object.keys(SUBSAGAS).find(s => SUBSAGAS[s]!.some(g => g.ids.includes(id))) ?? "otros";
const t = (id: string): Tarjeta => ({ id, nombre: id.replace(/-/g, " "), saga: sagaDe(id), grupo: sagaDe(id), bando: "heroe", familia: "minifig", tamano: "normal", foto: null, prueba: false });
const IDS = [...new Set([...Object.keys(FICHAS_PERSONAJES), ...Object.keys(NUMEROS_PERSONAJES), ...GRUPOS_VARIANTES.flatMap(g => g.variantes.map(([id]) => id))].flatMap(id => [id, ...trajesDe(id).map(([x]) => x), ...estilosDe(id)]))];
const todos = personas(principales(IDS.map(t))), de = (id: string) => todos.find(p => p.formas.some(f => f.id === id))!;

describe("selector por niveles", () => {
  it("ninguna figura se pierde ni se repite al juntar trajes", () => {
    expect(todos.flatMap(p => columnasDe(p).flatMap(c => c.trajes.filter(x => !x.f.cambio).map(x => x.f.id))).sort()).toEqual([...IDS].sort());
    for (const p of todos) for (const c of columnasDe(p)) { expect(c.trajes.length, p.id).toBeGreaterThan(0); expect(new Set(c.trajes.map(x => x.f.clave)).size).toBe(c.trajes.length); }
  });
  it("los trajes que van juntos son del mismo personaje", () => {
    for (const j of JUNTOS) if (j.every(id => IDS.includes(id))) expect(new Set(j.map(id => de(id).id)).size, j.join()).toBe(1);
  });
  it("una fila por subsección, sin perder a nadie; favoritos en una sola", () => {
    expect(filasDe(todos).flatMap(g => g.lista).length).toBe(todos.length);
    expect(filasDe(todos, true).length).toBe(1); expect(filasDe([], true)).toEqual([]);
  });
  it("cada lugar, portada y logo tiene su imagen, grande y chica", () => {
    for (const l of new Set([...todos.map(lugarDe), ...CON_PEDESTAL, ...CON_PORTADA])) for (const m of ["", "-m"]) expect(existsSync(`public/arte/lugares/${l}${m}.webp`), l + m).toBe(true);
    for (const l of new Set(todos.flatMap(p => p.formas.flatMap(f => [logoDe(f.t), logoDebut(f.t)])))) expect(existsSync("public/arte/" + l), l).toBe(true);
  });
  it("el elevador termina en el lugar del personaje y no pasa por donde ya está", () => {
    const p = de("batman"), l = pisosHasta(p, todos.filter(x => x.saga === p.saga), "dc");
    expect(l.at(-1)).toBe(lugarDe(p)); expect(l).not.toContain("dc"); expect(l.length).toBeLessThanOrEqual(4);
  });
  it("busca sin acentos y pone primero a quien empieza con lo escrito", () => {
    expect(buscar(todos, SIN_FILTRO).length).toBe(todos.length);
    expect(buscar(todos, { ...SIN_FILTRO, texto: "BÁTman" })[0]!.id).toBe("batman");
    expect(buscar(todos, { ...SIN_FILTRO, texto: "zzqx" })).toEqual([]);
  });
  it("papeles", () => { expect(papelDe(t("deadpool"))).toBe("Antihéroe"); expect(papelDe(t("piolin"))).toBe("Neutral"); expect(papelDe(t("batman"))).toBe("Héroe"); });
  it("guardar: la figura propia queda como estaba; otra entra limpia y con lo demás del jugador", () => {
    const mia = { familia: "minifig", origen: { tipo: "catalogo", personaje: "batman", version: "base", revision: 1 }, piezas: { capa: { id: "x" } } } as unknown as FiguraV3;
    expect(figuraDe({ id: "batman", cambio: "" }, "minifig", mia, new Map())).toBe(mia);
    const otra = figuraDe({ id: "robin", cambio: "" }, "minifig", mia, new Map());
    expect(otra.origen).toMatchObject({ personaje: "robin" }); expect(otra.piezas).toEqual({}); expect(vaSinCasco(otra)).toBe(false);
  });
  it("el pie de la figura cae dentro de la pantalla en los dos tamaños", () => {
    for (const [w, h, m] of [[1366, 768, { x: .02, y: -.075, z: 1.12 }], [375, 812, { x: 0, y: -.015, z: 1.42 }]] as const) { const y = sueloEn(m, 2.7, 1.8, w, h); expect(y).toBeGreaterThan(h * .5); expect(y).toBeLessThan(h); }
  });
  it("es el selector normal; el anterior queda con ?selector=viejo", () => { expect(selectorNuevo("?yo=Ana")).toBe(true); expect(selectorNuevo("?yo=Ana&selector=viejo")).toBe(false); });
});
