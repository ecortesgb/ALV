/**
 * A quién nombra el anfitrión para llevar la partida si se cae su celular (Elías, 17 dic): alguien de la partida con su propio
 * celular conectado. El que ya estaba se queda mientras siga conectado, para no cambiarlo sin razón.
 */
export function elegirRelevo({ jugadores, anfitrion, oyendo, excluir, actual }: {
  jugadores: readonly string[]; anfitrion: string;
  /** Celulares que se oyen ahora. */ oyendo: readonly string[];
  /** Juegan en el aparato del anfitrión: se caerían con él. */ excluir: readonly string[];
  actual: string | null;
}): string | null {
  const sirve = (id: string) => id !== anfitrion && jugadores.includes(id) && oyendo.includes(id) && !excluir.includes(id);
  return actual && sirve(actual) ? actual : jugadores.find(sirve) ?? null;
}
