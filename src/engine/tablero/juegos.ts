// ALV Tablero como forma de jugar (Elías, 26 dic 2026): al cerrar cada ronda puede salir cualquiera de estos juegos, jugado
// ahí mismo como una partida corta (o un minijuego de ALV PARTY). Solo datos: sin ciclos con el resto del motor.
// Fuera, a propósito: parejas (¿Cuánto conoces?, Dados HOT), sin ganador claro (Yo nunca), herramientas (reloj, ruleta),
// con papeles secretos y largos (El impostor, Aldeanos), Verdad o reto (ya es la casilla social), Jeopardy y Robo de regalos
// (no tienen versión corta), los juegos en persona con preparación y el propio tablero.

export type GrupoTablero = "Preguntas" | "Votar" | "Actuar" | "En persona";
export interface JuegoTablero {
  grupo: GrupoTablero;
  /** Con menos jugadores activos no sale. */ min: number;
  rondas: number;
  /** Se juega por turnos: cada vez empiezan otras personas y no hay más rondas que jugadores. */ turnos?: boolean;
}

export const JUEGOS_TABLERO: Record<string, JuegoTablero> = {
  trivia: { grupo: "Preguntas", min: 2, rondas: 3 },
  verdadera: { grupo: "Preguntas", min: 2, rondas: 1 },
  "mejor-respuesta": { grupo: "Preguntas", min: 3, rondas: 1 },
  "mas-probable": { grupo: "Votar", min: 3, rondas: 3 },
  "que-prefieres": { grupo: "Votar", min: 2, rondas: 3 },
  mimica: { grupo: "Actuar", min: 2, rondas: 3, turnos: true },
  prohibida: { grupo: "Actuar", min: 2, rondas: 3, turnos: true },
  lista: { grupo: "Actuar", min: 2, rondas: 3, turnos: true },
  bienvenida: { grupo: "Actuar", min: 2, rondas: 3, turnos: true },
  "dame-tres": { grupo: "En persona", min: 2, rondas: 3, turnos: true },
  "rima-o-paga": { grupo: "En persona", min: 2, rondas: 3, turnos: true },
  "termina-frase": { grupo: "En persona", min: 2, rondas: 3 },
  "al-reves": { grupo: "En persona", min: 2, rondas: 3 },
  "reto-lugar": { grupo: "En persona", min: 2, rondas: 1 },
};

/** ¿Este texto de `tablero.juegos` («juego:<id>» o «mini:<id>») puede salir ahora? En un solo celular no hay minijuegos. */
export function sirveEnTablero(x: string, jugadores: number, sinControles?: boolean): boolean {
  if (x.startsWith("mini:")) return !sinControles;
  const id = x.slice(6);
  return Object.hasOwn(JUEGOS_TABLERO, id) && jugadores >= JUEGOS_TABLERO[id]!.min;
}
