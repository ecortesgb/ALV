import { BaseSequencer, type WorkspaceSpec } from "vitest/node";

// Segundos medidos en GitHub (1 ene 2027). Solo sirven para repartir: una prueba que no esté aquí corre igual.
const PESO: [string, number][] = [
  ["arena-protagonistas-cpu", 163], ["arena-cpu-poderes", 70], ["partidasCompletas", 69], ["arena-cpu-formas", 60], ["arena-cpu-armas", 37],
  ["arena.test", 36], ["arena-cpu-accesorios", 29], ["simulacion/anfitrion", 22], ["personajesPrivados", 21], ["simulacion/celulares", 11],
  ["arena-autos", 10], ["arena-valle", 7], ["tablero/anidada", 7], ["arena-mapa-mexico", 7],
];
const peso = (f: WorkspaceSpec) => PESO.find(([n]) => f.moduleId.replace(/\\/g, "/").includes("/" + n))?.[1] ?? 0.3;
const porPeso = (L: WorkspaceSpec[]) => [...L].sort((a, b) => peso(b) - peso(a) || (a.moduleId < b.moduleId ? -1 : 1));

/** Las pruebas largas primero y, con `--shard=i/n`, partes parejas en tiempo (no en número de archivos). Cada archivo cae en una sola parte. */
export class Reparto extends BaseSequencer {
  override async sort(L: WorkspaceSpec[]) { return porPeso(L); }
  override async shard(L: WorkspaceSpec[]) {
    const { index, count } = this.ctx.config.shard!, partes = Array.from({ length: count }, () => ({ total: 0, L: [] as WorkspaceSpec[] }));
    for (const f of porPeso(L)) { const p = partes.reduce((a, b) => (b.total < a.total ? b : a)); p.L.push(f); p.total += peso(f); }
    return partes[index - 1]!.L;
  }
}
