/** Mapas de la Arena que se pueden elegir. Aparte de arena-mapa.ts para que el resto de la app no cargue sus piezas. */
export const MAPAS = [{ id: "puerto", nombre: "El puerto" }, { id: "mexico", nombre: "México" }, { id: "valle", nombre: "El valle" }] as const;
export type MapaId = (typeof MAPAS)[number]["id"];
export const mapaValido = (x: unknown): x is MapaId => MAPAS.some(m => m.id === x);
