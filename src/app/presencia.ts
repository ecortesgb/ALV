/**
 * ¿Se cayó el celular del anfitrión? Ahí corre la partida (Elías, 17 dic). `control`: quién la lleva según lo publicado; si ya es
 * un relevo, quien acaba de recargar también lo sabe aunque nunca haya oído al anfitrión.
 */
export const anfitrionCaido = (anfitrion: string | undefined, vistos: ReadonlySet<string>, oyendo: readonly string[], control?: string) =>
  !!anfitrion && !oyendo.includes(anfitrion) && (vistos.has(anfitrion) || (!!control && control !== anfitrion));

/**
 * Celulares caídos en una sala en línea (Elías, 16 dic): cada celular late por el canal de la sala y el del anfitrión los oye
 * (`celularesEnSala`). Se considera caído a quien ya se oyó alguna vez y ahora calla; quien nunca se oyó no cuenta
 * (aún no conecta, o juega en el aparato del anfitrión).
 */
export function desconectados({ candidatos, vistos, oyendo, excluir }: {
  /** A quién se busca (p. ej. a quien se espera). */ candidatos: readonly string[];
  /** Quién se ha oído alguna vez. */ vistos: ReadonlySet<string>;
  /** Quién se oye ahora. */ oyendo: readonly string[];
  /** Quién no late por su cuenta (el anfitrión, los que juegan en su aparato). */ excluir: readonly string[];
}): string[] {
  return candidatos.filter(id => !excluir.includes(id) && vistos.has(id) && !oyendo.includes(id));
}
