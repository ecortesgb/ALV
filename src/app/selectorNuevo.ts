// El selector de personajes por niveles es el normal (Elías lo aprobó el 31 dic 2026). El anterior queda de respaldo con
// ?selector=viejo hasta probar el nuevo con control físico y celular real.
export const selectorNuevo = (busqueda: string = typeof location !== "undefined" ? location.search : ""): boolean => new URLSearchParams(busqueda).get("selector") !== "viejo";
