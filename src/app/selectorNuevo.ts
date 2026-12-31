// El selector de personajes por niveles se prueba con ?selector=nuevo mientras convive con el de siempre (31 dic 2026).
export const selectorNuevo = (busqueda: string = typeof location !== "undefined" ? location.search : ""): boolean => new URLSearchParams(busqueda).get("selector") === "nuevo";
