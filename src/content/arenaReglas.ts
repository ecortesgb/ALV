/** Cómo se juega una partida de Arena: lo que se elige antes de empezar. Viaja como un solo texto (`?reglas=` y en `inicio`). */
export const OPCIONES = {
  clima: [{ id: "dia", nombre: "Día" }, { id: "tarde", nombre: "Atardecer" }, { id: "noche", nombre: "Noche" }, { id: "lluvia", nombre: "Lluvia" }, { id: "niebla", nombre: "Niebla" }],
  pelea: [{ id: "todo", nombre: "Armas y poderes" }, { id: "armas", nombre: "Solo armas" }, { id: "poderes", nombre: "Solo poderes" }],
  municion: [{ id: "cartuchos", nombre: "Con cartuchos" }, { id: "infinita", nombre: "Infinita" }],
  poder: [{ id: "normal", nombre: "Normal" }, { id: "rapido", nombre: "Rápida" }, { id: "infinito", nombre: "Sin límite" }],
  recarga: [{ id: "manual", nombre: "Manual" }, { id: "auto", nombre: "Automática" }],
  espera: [{ id: "60", nombre: "1 minuto" }, { id: "30", nombre: "30 segundos" }, { id: "0", nombre: "Desde el salto" }],
  relevo: [{ id: "si", nombre: "Sí" }, { id: "no", nombre: "No" }],
} as const;
export type Regla = keyof typeof OPCIONES;
/** clima · qué se puede usar · munición · qué tan rápido vuelve el poder · recargar a mano o sola · segundos sin poderes al empezar · seguir con un compañero del CPU. */
export type ReglasArena = { [K in Regla]: (typeof OPCIONES)[K][number]["id"] };
const CLAVES = Object.keys(OPCIONES) as Regla[];
/** La primera opción de cada regla es la de siempre. */
export const REGLAS = Object.fromEntries(CLAVES.map(k => [k, OPCIONES[k][0].id])) as ReglasArena;
export const escribeReglas = (r: ReglasArena): string => CLAVES.map(k => r[k]).join(".");
/** Lo que no se reconozca queda en la opción de siempre: el texto llega de otro aparato. */
export function leerReglas(t: unknown): ReglasArena {
  const p = typeof t === "string" ? t.split(".") : [];
  return Object.fromEntries(CLAVES.map((k, i) => [k, OPCIONES[k].some(o => o.id === p[i]) ? p[i] : REGLAS[k]])) as ReglasArena;
}
