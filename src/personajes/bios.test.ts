import { describe, expect, it } from "vitest";
import { accionesDe } from "./acciones";
import { PODERES, PRESTADOS } from "./poderes";
import { SETS, setsDe } from "./sets";
import { BIOS } from "../content/bios";
import { FICHAS_PERSONAJES } from "../content/fichasPersonajes";

describe("bios", () => {
  it.each(Object.keys(BIOS))("%s trae datos, poderes, movimientos propios y una flecha suya en cada lado", id => {
    expect(FICHAS_PERSONAJES[id]).toBeTruthy(); expect(PODERES[id] ?? PRESTADOS[id]).toBeTruthy();
    const suyo = setsDe(id)[0]!; expect(SETS[suyo]!.anfitrion).toBe(id);
    const movs = setsDe(id).flatMap(s => Object.entries(SETS[s]!.movs).map(([m, d]) => ({ id: `${s}-${m}`, nombre: d.nombre })));
    const a = accionesDe(id, movs);
    for (const f of ["arr", "der", "aba"] as const) expect(a[f][0]!.id, f).toMatch(new RegExp(`^${suyo}-`));
    for (const f of BIOS[id]!.frases) expect(f.length).toBeLessThan(32);
  });
});
