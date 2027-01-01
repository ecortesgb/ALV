/** Cómo se juega una partida de Arena: lo que se elige antes de empezar. Viaja como un solo texto (`?reglas=` y en `inicio`). */
export const OPCIONES = {
  clima: [{ id: "dia", nombre: "Día" }, { id: "tarde", nombre: "Atardecer" }, { id: "noche", nombre: "Noche" }, { id: "lluvia", nombre: "Lluvia" }, { id: "niebla", nombre: "Niebla" }],
  pelea: [{ id: "todo", nombre: "Armas y poderes" }, { id: "armas", nombre: "Solo armas" }, { id: "poderes", nombre: "Solo poderes" }],
  municion: [{ id: "cartuchos", nombre: "Con cartuchos" }, { id: "infinita", nombre: "Infinita" }],
  poder: [{ id: "normal", nombre: "Normal" }, { id: "rapido", nombre: "Rápida" }, { id: "infinito", nombre: "Sin límite" }],
  recarga: [{ id: "manual", nombre: "Manual" }, { id: "auto", nombre: "Automática" }],
  espera: [{ id: "60", nombre: "1 minuto" }, { id: "30", nombre: "30 segundos" }, { id: "0", nombre: "Desde el salto" }],
  relevo: [{ id: "si", nombre: "Sí" }, { id: "no", nombre: "No" }],
  duracion: [{ id: "normal", nombre: "Normal (9 min)" }, { id: "corta", nombre: "Corta (5 min)" }, { id: "larga", nombre: "Larga (14 min)" }],
  modo: [{ id: "ultimo", nombre: "Último en pie" }, { id: "defensa", nombre: "Defensa" }],
} as const;
export type Regla = keyof typeof OPCIONES;
/** modo de juego · duración · clima · qué se puede usar · munición · qué tan rápido vuelve el poder · recargar a mano o sola · segundos sin poderes al empezar · seguir con un compañero del CPU. */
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
/** Estilos rápidos del configurador: un toque pone todas las reglas. El clima y la hora se quedan como estén. */
export const ESTILOS: { id: string; nombre: string; reglas: Omit<ReglasArena, "clima" | "duracion" | "modo"> & { duracion?: ReglasArena["duracion"] } }[] = [
  { id: "clasica", nombre: "Clásica", reglas: sinClima({}) },
  { id: "armas", nombre: "Solo armas", reglas: sinClima({ pelea: "armas" }) },
  { id: "poderes", nombre: "Poderes sin límite", reglas: sinClima({ pelea: "poderes", poder: "infinito", espera: "0", municion: "infinita", recarga: "auto" }) },
  { id: "relampago", nombre: "Relámpago", reglas: { ...sinClima({ poder: "rapido", espera: "30" }), duracion: "corta" } },
];
function sinClima(x: Partial<ReglasArena>): Omit<ReglasArena, "clima" | "duracion" | "modo"> { const { clima: _, duracion: __, modo: ___, ...r } = { ...REGLAS, ...x }; return r; }
/** Cuál estilo coincide con lo elegido; null si se cambió algo a mano. La duración solo cuenta en el estilo que la fija (Relámpago). */
export const estiloDe = (r: ReglasArena): string | null => ESTILOS.find(e => CLAVES.every(k => k === "clima" || k === "modo" || (k === "duracion" && !e.reglas.duracion) || e.reglas[k as Exclude<Regla, "clima" | "modo">] === r[k]))?.id ?? null;
/** Las reglas elegidas, en palabras, para la carga. */
export const textoReglas = (r: ReglasArena): [string, string][] => CLAVES.map(k => [ROTULOS[k], OPCIONES[k].find(o => o.id === r[k])!.nombre]);
export const ROTULOS: Record<Regla, string> = { clima: "Clima", pelea: "Se usa", municion: "Munición", recarga: "Recarga", poder: "Poderes", espera: "Poderes tras", relevo: "Relevo", duracion: "Duración", modo: "Modo" };
/** Cuánto se estiran los tiempos de zona, suministros y bóveda (1 = los 790 s de las fases del mapa grande). */
export const ritmo = (r: ReglasArena) => ({ corta: 300, normal: 540, larga: 840 })[r.duracion] / 790;
/** La partida en una frase: «México de noche, en parejas, contra 9 rivales difíciles. 5 minutos.» */
export function resumenArena(lugar: string, r: ReglasArena, modalidad: "solos" | "parejas" | "equipos", cpu: number, nivel: string): string {
  const cuando = { dia: "de día", tarde: "al atardecer", noche: "de noche", lluvia: "con lluvia", niebla: "con niebla" }[r.clima];
  const juntos = { solos: "cada quien por su lado", parejas: "en parejas", equipos: "por equipos" }[modalidad];
  const [uno, varios] = ({ facil: ["fácil", "fáciles"], dificil: ["difícil", "difíciles"] } as Record<string, [string, string]>)[nivel] ?? ["normal", "normales"];
  const rivales = cpu <= 0 ? "sin rivales CPU" : cpu === 1 ? `contra 1 rival ${uno}` : `contra ${cpu} rivales ${varios}`;
  if (r.modo === "defensa") return `${lugar} ${cuando}: ${cpu <= 0 ? "ustedes solos" : cpu === 1 ? "ustedes y 1 compañero CPU" : `ustedes y ${cpu} compañeros CPU`} contra un Centinela gigante.`;
  return `${lugar} ${cuando}, ${juntos}, ${rivales}. ${{ corta: 5, normal: 9, larga: 14 }[r.duracion]} minutos.`;
}
