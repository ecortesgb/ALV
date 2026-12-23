// Elegir personaje rápido (Elías, 23 dic: «al entrar directamente te deje elegir rápidamente un personaje para ya comenzar
// a jugar, como en LEGO Party»). Reglas puras: dónde queda el personaje elegido sin pisar una figura armada a mano.

/** Un espacio de la colección: vacío, un personaje del catálogo tal cual (`personaje`) o una figura armada a mano. */
export interface EspacioRapido { vacio: boolean; personaje: string | null; armado: boolean }

/** Qué hacer con el personaje elegido: activar el espacio que ya lo tiene, guardarlo en un espacio o nada (ya está en juego). */
export function dondeGuardar(espacios: EspacioRapido[], activa: number | null, personaje: string): { accion: "nada" | "activar" | "guardar"; espacio: number } {
  const ya = espacios.findIndex(e => !e.vacio && !e.armado && e.personaje === personaje);
  if (ya >= 0) return { accion: ya === activa ? "nada" : "activar", espacio: ya };
  const enJuego = activa != null ? espacios[activa] : undefined;
  if (activa != null && enJuego && (enJuego.vacio || !enJuego.armado)) return { accion: "guardar", espacio: activa };
  const vacio = espacios.findIndex(e => e.vacio);
  if (vacio >= 0) return { accion: "guardar", espacio: vacio };
  const tal = espacios.findIndex(e => !e.armado);
  if (tal >= 0) return { accion: "guardar", espacio: tal };
  // Los tres armados a mano: se deja el que está en juego y se usa el último de los otros.
  for (let i = espacios.length - 1; i >= 0; i--) if (i !== activa) return { accion: "guardar", espacio: i };
  return { accion: "guardar", espacio: 0 };
}
