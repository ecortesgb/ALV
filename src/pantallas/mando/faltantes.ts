// Quién estaba jugando con su celular y dejó de contestar (Elías, 26 dic 2026).
/** `vistos`: los que ya se habían oído en esta partida; `sin`: con los que se decidió seguir sin esperar. */
export const faltantes = (o: { vistos: ReadonlySet<string>; celulares: readonly string[]; jugadores: readonly string[]; miembros: readonly string[]; sin: ReadonlySet<string> }): string[] =>
  o.jugadores.filter(id => o.vistos.has(id) && !o.celulares.includes(id) && o.miembros.includes(id) && !o.sin.has(id));
