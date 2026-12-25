/** ¿Este aparato lleva la portada en 3D? Si no, se queda el cielo de noche con luces (sin foto: Elías, 24 dic). `memoria` en
 *  GB (solo la dice Chrome). */
export const puedePortadaViva = (a: { quieto: boolean; memoria?: number; ahorro?: boolean }): boolean =>
  !a.quieto && !a.ahorro && (a.memoria === undefined || a.memoria > 2);

export type Calidad = "alta" | "media" | "baja";
/** Con qué calidad empieza la portada. */
export const calidadPortada = (pedida: string, tactil: boolean): Calidad => (pedida === "baja" ? "baja" : tactil || pedida === "media" ? "media" : "alta");
/** Si va lenta se dibuja más sencilla, sin quitar a los personajes; null: ya no hay más sencilla. */
export const masSencilla = (c: Calidad): Calidad | null => (c === "alta" ? "media" : c === "media" ? "baja" : null);
