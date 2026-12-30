// Sables de luz de la Arena (Arena 3): números y color. Las reglas están en arena.ts y el dibujo en tools/personajes/minijuegos/arena-sable.js.

/** Combo de tres cortes, bloqueo que devuelve disparos y choque entre hojas. Los usos son los de HEROE.sable. */
export const SABLE = {
  /** Daño y espera de cada corte; `cadena`: milisegundos para seguir el combo antes de que regrese al primero. */
  dano: [22, 22, 36], cada: [380, 380, 700], cadena: 950, alcance: 3.6,
  /** Usos que cuestan un corte y lanzarlo (el `balas--` del lanzamiento cuenta uno de ellos). */
  corte: 2, lanza: 8,
  /** Del daño de un disparo frenado: cuánto gasta y cuánto regresa a quien lo tiró. */
  frena: 0.5, devuelve: 0.5,
  /** Milisegundos que un corte recién tirado todavía para el de enfrente; y medio ángulo (radianes) que cubre. */
  choque: 260, cubre: 1.2,
} as const;

export const COLORES_SABLE = { azul: "#3aa0ff", verde: "#4dff6a", rojo: "#ff3434", morado: "#b45cff" } as const;
const SUYOS: Readonly<Record<string, keyof typeof COLORES_SABLE>> = {
  "darth-vader": "rojo", "darth-vader-minifig": "rojo", "darth-maul": "rojo",
  luke: "verde", "luke-skywalker": "verde", yoda: "verde",
  "anakin-skywalker": "azul", rey: "azul", "mace-windu": "morado",
};
export const DUENOS_SABLE: readonly string[] = Object.keys(SUYOS);
/** Sale solo del personaje: así se ve igual en todas las pantallas sin mandar nada. */
export function colorSable(personaje: string): string {
  if (Object.hasOwn(SUYOS, personaje)) return COLORES_SABLE[SUYOS[personaje]!];
  const l = Object.values(COLORES_SABLE); let h = 0; for (const c of personaje) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return l[h % l.length]!;
}
