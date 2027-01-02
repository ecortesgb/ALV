// Lo que el menú le enseña al escenario: los retratos de tus figuras guardadas, colgados en el vestidor (lugares.ts).
export const muestras = { retratos: [] as readonly string[], version: 0 };
export function colgarRetratos(r: readonly string[]) { if (r.join() === muestras.retratos.join()) return; muestras.retratos = r; muestras.version++; }
