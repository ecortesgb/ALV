// Juegos físicos en familia: aptos para niños, sin trago ni contacto en el castigo.
import { describe, expect, it } from "vitest";
import { CONTENIDO } from ".";
import { JUEGOS } from "./catalogo";
import { JUEGOS_FISICO, JUEGOS_NAVIDAD } from "./configurar";
import { EMOJI_JUEGO } from "./arteJuegos";
import { RISA } from "./risa";

const FISICOS = ["mimica-navidad", "dibujalo", "globos-vasos", "tararea", "congelados", "momia-navidena", "galleta-frente"];

describe("juegos físicos en familia", () => {
  it("existen, son de Físico, son de familia y tienen emoji", () => {
    for (const id of FISICOS) {
      expect(RISA[id], id).toBeTruthy();
      expect(JUEGOS_FISICO, id).toContain(id);
      expect(JUEGOS_NAVIDAD, id).toContain(id);
      expect(JUEGOS.find(j => j.id === id)?.motor, id).toBe("fisico");
      expect(EMOJI_JUEGO[id], id).toBeTruthy();
    }
  });
  it("cada uno tiene 20 cartas o más, sin nada adulto ni de trago, y sin repetir texto", () => {
    for (const id of FISICOS) {
      const cartas = CONTENIDO.cartas.filter(c => c.mazo === `risa-${id}`);
      expect(cartas.length, id).toBeGreaterThanOrEqual(20);
      expect(cartas.every(c => !c.adulto && !c.drunk && !c.contacto), id).toBe(true);
      expect(new Set(cartas.map(c => c.texto)).size, id).toBe(cartas.length);
    }
  });
  it("ni los nombres ni las tarjetas son navideños (Elías, 27 dic 2026)", () => {
    const NAVIDAD = /navid|santa\b|villancico|\breno\b|nochebuena|posada|reyes magos|grinch|duende/i;
    for (const j of JUEGOS) expect(`${j.nombre} ${j.descripcion}`, j.id).not.toMatch(NAVIDAD);
    for (const id of FISICOS) expect(CONTENIDO.cartas.filter(c => c.mazo === `risa-${id}` && NAVIDAD.test(c.texto)).map(c => c.texto), id).toEqual([]);
  });
  it("los castigos no piden tomar nada ni tienen contacto", () => {
    for (const id of FISICOS) {
      const c = RISA[id]!.castigo;
      expect(c.contacto, id).toBeFalsy();
      expect(`${c.exterior} ${c.interior}`, id).not.toMatch(/beb|tom[ae]|trago|alcohol/i);
    }
  });
});
