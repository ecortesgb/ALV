// Tinte de la pared del menú: dos colores que se mezclan de lado a lado (hoy lo usa el editor de personaje). Sin tinte, la
// pared es la de siempre. `antes` se ve en las piezas que todavía no se voltean.
export const tinte: { antes: readonly [string, string] | null; hoy: readonly [string, string] | null } = { antes: null, hoy: null };
