/** Nombre que nadie en la sala usa todavía: si «Ana» ya está, el nuevo queda «Ana 2» (sin distinguir mayúsculas). Máximo 20 letras. */
export function nombreLibre(existentes: readonly string[], nombre: string, max = 20): string {
  const base = nombre.replace(/\s+/g, " ").trim();
  const usados = new Set(existentes.map(n => n.trim().toLowerCase()));
  if (!usados.has(base.toLowerCase())) return base.slice(0, max);
  for (let n = 2; ; n++) {
    const sufijo = ` ${n}`;
    const candidato = base.slice(0, max - sufijo.length).trimEnd() + sufijo;
    if (!usados.has(candidato.toLowerCase())) return candidato;
  }
}
