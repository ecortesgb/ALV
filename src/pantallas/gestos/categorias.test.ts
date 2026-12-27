import { describe, expect, it } from "vitest";
import { armarRueda, enCruz, pagina } from "./categorias";

describe("círculo por categorías", () => {
  const sets = [
    { set: "vuelo", nombre: "Volar", movs: [{ id: "vuelo-despegar", nombre: "Despegar" }] },
    { set: "pelea", nombre: "Pelea", movs: [{ id: "pelea-golpe1", nombre: "Gancho" }, { id: "pelea-golpe2", nombre: "Patada" }] },
    { set: "base", nombre: "Bailes y burlas", movs: [{ id: "base-bailar", nombre: "Breakdance" }, { id: "base-burla", nombre: "Burla" }] },
    { set: "reacciones", nombre: "Reacciones", movs: [{ id: "reacciones-aturdido", nombre: "Mareado" }] },
  ];
  it("cuatro flechas y lo demás al centro", () => {
    const r = armarRueda([{ id: "repulsor", nombre: "Repulsor", tipo: "rayo" }], sets);
    expect(r.principal).toEqual(["baile", "festejo", "saludo", "derrota"]);
    expect(r.opciones.baile.map(o => o.cual)).toEqual(["mov:base-bailar"]);
    expect(r.opciones.saludo.map(o => o.cual)).toEqual(["saludar", "especial", "mov:base-burla"]);
    expect(r.opciones.derrota.map(o => o.cual)).toEqual(["derrota", "mov:reacciones-aturdido"]);
    expect(r.opciones.poderes.map(o => o.cual)).toEqual(["poder:repulsor", "mov:vuelo-despegar", "mov:pelea-golpe1", "mov:pelea-golpe2"]);
    expect(r.opciones.poderes.map(o => o.tipo)).toEqual(["rayo", "vuelo", "golpe", "patada"]);
  });
  it("sin poderes ni movimientos quedan los cuatro principales y nada al centro", () => {
    const r = armarRueda([], []);
    expect(r.principal.map(c => r.opciones[c].map(o => o.cual))).toEqual([["especial"], ["victoria"], ["saludar"], ["derrota"]]);
    expect(r.opciones.poderes).toEqual([]);
  });
  it("cuatro movimientos: el primero arriba, luego derecha, izquierda y abajo", () => {
    expect(enCruz(["arriba", "derecha", "izquierda", "abajo"])).toEqual(["izquierda", "arriba", "derecha", "abajo"]);
  });
  it("más de 8: páginas de 7 con «Más» que da la vuelta", () => {
    const l = Array.from({ length: 10 }, (_, i) => ({ cual: "mov:x" + i, txt: "x" + i, tipo: "golpe" as const }));
    expect(pagina(l, 0).map(o => o.cual)).toEqual([...l.slice(0, 7).map(o => o.cual), "mas"]);
    expect(pagina(l, 1).map(o => o.cual)).toEqual([...l.slice(7).map(o => o.cual), "mas"]);
    expect(pagina(l, 2)[0]!.cual).toBe("mov:x0");
    expect(pagina(l.slice(0, 8), 0)).toHaveLength(8);
  });
});

it("la rueda oculta gestos sin recurso y quita el mismo clip aunque cambie su nombre", () => {
  const r = armarRueda([{id:"salto",nombre:"Despegar",recurso:"g#CHEER"}], [{set:"base",nombre:"Base",movs:[{id:"base-burla",nombre:"Burla",recurso:"otro#CHEER"},{id:"base-bailar",nombre:"Baile",recurso:"otro#DANCE"}]}], {saludar:"a#WAVE",victoria:"a#CHEER",derrota:null,especial:"a#CLAP"});
  const opciones=Object.values(r.opciones).flat();
  expect(opciones.some(o=>o.cual==="derrota")).toBe(false);
  expect(opciones.filter(o=>["victoria","poder:salto","mov:base-burla"].includes(o.cual))).toHaveLength(1);
});
