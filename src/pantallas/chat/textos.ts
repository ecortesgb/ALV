const rel = new Intl.RelativeTimeFormat("es", { numeric: "auto", style: "narrow" });
/** «hace 2 h», «ayer». */
export function hace(t: number | null, ahora = Date.now()): string {
  if (!t) return "Sin entrar aún";
  const min = Math.round((ahora - t) / 60000), texto = min < 2 ? "Hace un momento" : min < 60 ? rel.format(-min, "minute") : min < 1440 ? rel.format(-Math.round(min / 60), "hour") : rel.format(-Math.round(min / 1440), "day");
  return texto[0]!.toUpperCase() + texto.slice(1);
}
/** Nombre de un grupo sin nombre: «Ana, Beto y Caro», hasta 30 letras. */
export function nombreGrupo(nombres: string[]): string {
  const t = nombres.length < 2 ? nombres[0] ? `Con ${nombres[0]}` : "" : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`;
  return t.length > 30 ? t.slice(0, 29).trimEnd() + "…" : t;
}
