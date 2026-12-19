// Cupo de una sala (lobby): un solo número para el servicio, el lobby y los textos. La base lo valida igual (migración 070).
export const CUPO_LOBBY = 16;
/** Jugadores por página del lobby (cabinas): con más, se reparten en páginas de 8. */
export const POR_PAGINA_LOBBY = 8;

/**
 * Qué lugares del lobby se dibujan en una página. `total` = lugares a dibujar (ya con mínimo 4 y tope del cupo).
 * Hasta 8 lugares hay una sola página y todo sale como siempre; de 9 a 16 se reparten en páginas de 8.
 * `desde` y `lugares` son índices globales (P1 = 0); la última página se completa a 4 lugares como mínimo.
 */
export function paginaLobby(total: number, pagina = 0): { pagina: number; paginas: number; desde: number; lugares: number } {
  const t = Math.max(0, Math.floor(total));
  if (t <= POR_PAGINA_LOBBY) return { pagina: 0, paginas: 1, desde: 0, lugares: t };
  const paginas = Math.ceil(t / POR_PAGINA_LOBBY);
  const p = Math.min(paginas - 1, Math.max(0, Math.floor(pagina)));
  const desde = p * POR_PAGINA_LOBBY;
  return { pagina: p, paginas, desde, lugares: Math.max(4, Math.min(POR_PAGINA_LOBBY, t - desde)) };
}

/** Página donde cae el lugar `indice` (para abrir el lobby en la página de quien lo mira). */
export const paginaDeLugar = (indice: number) => Math.max(0, Math.floor(indice / POR_PAGINA_LOBBY));
