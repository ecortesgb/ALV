/** ¿Este aparato lleva la portada en 3D? Si no, se queda la foto. `memoria` en GB (solo la dice Chrome). */
export const puedePortadaViva = (a: { quieto: boolean; calidad: string; memoria?: number; ahorro?: boolean }): boolean =>
  !a.quieto && a.calidad !== "baja" && !a.ahorro && (a.memoria === undefined || a.memoria > 2);
