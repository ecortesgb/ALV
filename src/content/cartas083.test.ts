// La 083 lleva a mano las cartas y los sobres: esta prueba revisa que sean iguales a content/.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RAREZAS, nivelRareza } from "../engine/sobresTienda";
import { PERSONAJES_OCULTOS } from "../personajes/integracion";
import { CARTAS_ESPECIALES } from "./cartasEspeciales";
import { TRAJES_SECUNDARIOS, rarezaPersonaje } from "./personajesTienda";
import { MONEDAS_SI_TOPE, PAGO_REPETIDA, SOBRES_ALV, TOPE_COMODIN } from "./tienda";

const sql = readFileSync(new URL("../../supabase/migrations/083_sobres_cartas.sql", import.meta.url), "utf8");
const sql088 = readFileSync(new URL("../../supabase/migrations/088_cartas_personajes_nuevos.sql", import.meta.url), "utf8");
const sql090 = readFileSync(new URL("../../supabase/migrations/090_roster_final.sql", import.meta.url), "utf8");
const sql093 = readFileSync(new URL("../../supabase/migrations/093_spider_man_holland_y_cientifico.sql", import.meta.url), "utf8");
const sql095 = readFileSync(new URL("../../supabase/migrations/095_doctor_doom_doomsday.sql", import.meta.url), "utf8");
const sql097 = readFileSync(new URL("../../supabase/migrations/097_tanda_forge_1.sql", import.meta.url), "utf8");
const apagadas = new Set([...sql090.match(/catalogo_cartas set activo = false[^(]*\(([^)]+)\)/)![1]!.matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1]!));
const cartas = [...(sql + sql088 + sql090 + sql093 + sql095 + sql097).matchAll(/\('(personaje|coleccionable)', '([a-z0-9-]+)', '(comun|rara|epica|legendaria)'\)/g)].map(m => ({ tipo: m[1], id: m[2]!, rareza: m[3] }));

describe("083 igual a content/", () => {
  it("las mismas cartas con la misma rareza", () => {
    expect(cartas.filter(c => c.tipo === "coleccionable").map(c => [c.id, c.rareza])).toEqual(CARTAS_ESPECIALES.map(c => [c.id, c.rareza]));
    const pj = cartas.filter(c => c.tipo === "personaje" && !apagadas.has(c.id));
    expect(pj.length).toBeGreaterThan(150);
    for (const c of pj) { expect(c.rareza, c.id).toBe(rarezaPersonaje(c.id)); expect(PERSONAJES_OCULTOS.has(c.id), c.id).toBe(false); }
    for (const id of TRAJES_SECUNDARIOS) expect(pj.some(c => c.id === id), id).toBe(true);
  });
  it("los mismos sobres", () => {
    const filas = [...sql.matchAll(/\('(\w+)', (\d+), (\d), '\{([\d.,]+)\}', (null|\d)\)/g)].map(m => ({ id: m[1], precio: +m[2]!, extras: +m[3]!, pesos: m[4]!.split(",").map(Number), asegura: m[5] === "null" ? null : +m[5]! }));
    expect(filas).toEqual(SOBRES_ALV.map(s => ({ id: s.id, precio: s.precio, extras: s.ranuras.length - 3, pesos: RAREZAS.map(r => s.pesos[r]), asegura: s.asegura ? nivelRareza(s.asegura) + 1 : null })));
    for (const f of filas) expect(f.pesos.reduce((a, b) => a + b)).toBe(100);
  });
  it("el mismo pago por repetida y el mismo tope de comodín", () => {
    expect(sql).toContain(`when 'comun' then ${PAGO_REPETIDA.comun} when 'rara' then ${PAGO_REPETIDA.rara} when 'epica' then ${PAGO_REPETIDA.epica} else ${PAGO_REPETIDA.legendaria} end`);
    expect(sql).toContain(`when c.especial then ${PAGO_REPETIDA.rara} else ${PAGO_REPETIDA.comun} end`);
    expect(sql).toContain(`where j.cantidad < ${TOPE_COMODIN}`); expect(sql).toContain(`'cantidad', ${MONEDAS_SI_TOPE}, 'comodin'`);
  });
});
