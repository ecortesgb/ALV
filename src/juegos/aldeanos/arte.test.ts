// Cada papel y cada final de Aldeanos tiene su imagen en `public/arte/` (si falta una, en la partida saldría un hueco).
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ARTE_JUEGOS } from "../../content/arteJuegos";
import { NOMBRE_ROL } from "./logica";

const hay = (x: string) => existsSync(`public/arte/${x}`);
describe("arte de Aldeanos", () => {
  it.each(Object.keys(NOMBRE_ROL))("%s tiene figura y cara", rol => { expect(hay(`aldeanos/${rol}.webp`)).toBe(true); expect(hay(`aldeanos/cara-${rol}.webp`)).toBe(true); });
  it("los dos finales", () => { expect(hay("aldeanos/gana-pueblo.webp")).toBe(true); expect(hay("aldeanos/gana-asesinos.webp")).toBe(true); });
  it("toda portada anotada existe", () => { expect(ARTE_JUEGOS.aldeanos).toBeTruthy(); expect(Object.values(ARTE_JUEGOS).filter(x => !hay(x))).toEqual([]); });
});
