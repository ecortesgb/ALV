// Reglas claras de cada mecánica, escritas a partir de cómo puntúa el motor (engine/partida.ts).
// Si cambia la puntuación del motor, se cambia aquí también.
import type { Motor } from "../engine/types";

export interface Reglas { objetivo: string; puntos: string[]; gana: string }

export const REGLAS: Record<Motor, Reglas> = {
  "turnos-cartas": {
    objetivo: "Una herramienta elige quién pregunta y quién responde. Quien responde elige Verdad (solo una vez) o Reto; quien pregunta la saca de ALV o la dice en voz alta y califica.",
    puntos: ["Verdad cumplida: +1 punto", "Reto cumplido: +2 puntos (y cuenta como reto para tu XP)", "Tomar en vez de cumplir: +1 punto", "Pasar con comodín: 0"],
    gana: "Quien junte más puntos al terminar las rondas.",
  },
  botella: {
    objetivo: "El reloj elige quién pregunta y quién responde una verdad.",
    puntos: ["Responder: +1 punto", "Pasar: 0, sin castigo"],
    gana: "Quien junte más puntos al terminar las rondas.",
  },
  ruleta: {
    objetivo: "La ruleta elige a alguien y le toca un castigo divertido.",
    puntos: ["Cumplir el castigo: +1 punto", "Pasar: 0, sin castigo"],
    gana: "Quien junte más puntos al terminar las rondas.",
  },
  dados: {
    objetivo: "Por turnos, cada quien tira los dados con su pareja: acción, zona y tiempo.",
    puntos: ["Cumplir: +1 punto", "No hacerlo: −1 punto (con Drunk, toma algo y queda en 0)", "Pasar gratis solo con un comodín"],
    gana: "Quien junte más puntos al terminar las rondas.",
  },
  votacion: {
    objetivo: "Sale un «¿Qué prefieres?». Cada quien elige A o B en secreto y se revela al mismo tiempo.",
    puntos: ["Con 3 o más: elegir lo mismo que la mayoría, +1", "Con empate entre A y B, nadie suma", "Con 2: adivinar lo que eligió tu rival, +1", "Opcional: la minoría bebe algo (lo que quiera, agua vale). No da puntos"],
    gana: "Quien junte más puntos al terminar las rondas.",
  },
  "rol-secreto": {
    objetivo: "Todos ven la palabra secreta menos los impostores. Por turnos, cada quien dice una palabra que tenga que ver, sin decir la secreta, y al final de la vuelta todos votan.",
    puntos: ["Votar por un impostor: +1", "Impostor que sobrevive una votación: +1", "Al final: +2 a cada civil si ganan o +3 a cada impostor (en la nave, +3 y +5)", "El más votado sale. Con empate se vota otra vez solo entre los empatados; si vuelve a empatar, nadie sale"],
    gana: "Quien junte más puntos al terminar.",
  },
  pareja: {
    objetivo: "En cada pareja, uno contesta sobre sí y el otro adivina, sin verse. Luego los dos ven ambas respuestas y marcan si coinciden.",
    puntos: ["Si los dos marcan que coinciden: +2 a cada uno", "Si no: 0", "Si no se ponen de acuerdo, decide el anfitrión"],
    gana: "La pareja que más coincida.",
  },
  conteo: {
    objetivo: "Contra reloj: di, describe o actúa todas las que puedas antes de que se acabe el tiempo.",
    puntos: ["Cada una que logres: +1 punto"],
    gana: "Quien junte más puntos al terminar las rondas.",
  },
  confesion: {
    objetivo: "Sale un «Yo nunca…». Quien sí lo haya hecho, lo confiesa y bebe algo (lo que quiera, agua vale).",
    puntos: ["No da puntos: es para platicar", "Al terminar, cada quien gana la XP y las monedas de la partida según las rondas jugadas"],
    gana: "Nadie: no hay podio.",
  },
  trivia: {
    objetivo: "Sale una pregunta con cuatro respuestas. Contesta antes de que se acaben los 15 segundos.",
    puntos: ["Acertar: +2 puntos", "El primero en acertar: +1 más", "En un solo teléfono no hay punto por rapidez"],
    gana: "Quien junte más puntos al terminar las preguntas.",
  },
  verdadera: {
    objetivo: "Sale un dato real con un hueco. Inventa en secreto una respuesta falsa que parezca de verdad; luego todos votan cuál creen que es la verdadera.",
    puntos: ["Elegir la verdadera: +2 puntos", "Cada voto que recibe tu respuesta falsa: +1", "No puedes votar la tuya"],
    gana: "Quien junte más puntos al terminar los datos.",
  },
  mejor: {
    objetivo: "Sale una pregunta divertida. Todos escriben su respuesta en secreto y luego votan cuál les gustó más.",
    puntos: ["Cada voto que recibe tu respuesta: +1", "La más votada gana +1 más (en empate, todas)", "No puedes votar la tuya"],
    gana: "Quien junte más puntos al terminar las preguntas.",
  },
  senalar: {
    objetivo: "«¿Quién es más probable que…?». Todos señalan en secreto y se revela al mismo tiempo.",
    puntos: ["Coincidir con la mayoría: +1 punto", "Si empatan los más votados, todos ellos cuentan como mayoría", "Puedes votar por ti"],
    gana: "Quien mejor conozca al grupo.",
  },
  competencia: {
    objetivo: "Una competencia real del lugar. El anfitrión marca quién ganó cada ronda.",
    puntos: ["Ganar la ronda: +3 puntos", "Empate: +1 a cada quien empató", "Nadie ganó: 0"],
    gana: "Quien gane más rondas.",
  },
  fisico: {
    objetivo: "Retos en persona. ALV sugiere uno por ronda (se puede cambiar) y el administrador usa dados, ruleta, carta, orden, palabra, pregunta o cronómetro.",
    puntos: ["El administrador da o quita de 1 a 5 puntos a quien quiera, cuando quiera", "Quien termina la ronda con puntos a favor cumple un reto (cuenta para tu XP)"],
    gana: "Quien junte más puntos al terminar las rondas (o el grupo, según el modo de juego).",
  },
  aldeanos: {
    objetivo: "Hay asesinos escondidos en el pueblo. De noche eligen a quién matar; de día, todos discuten y votan para sacar a uno. Cada quien tiene un papel secreto: algunos protegen, investigan o disparan.",
    puntos: ["Votar por un asesino: +1", "Asesino que no sale en la votación: +1", "Al final: +3 a cada uno del pueblo si lo atrapa, o +5 a cada asesino si gana", "El más votado sale. Con empate se vota otra vez solo entre los empatados; si vuelve a empatar, o si gana «Nadie», nadie sale"],
    gana: "El pueblo gana si no queda ningún asesino. Los asesinos ganan si igualan al resto.",
  },
  tablero: {
    objetivo: "Cada quien tira el dado y avanza por la ciudad. Junta monedas y compra coronas en el puesto de la corona. Al cerrar cada ronda se juega un minijuego.",
    puntos: ["Casilla azul: +3 monedas · roja: −3", "Casilla social cumplida: +5", "Minijuego: 1.º +10, 2.º +6, 3.º +4, los demás +2", "Corona: 20 monedas"],
    gana: "Quien tenga más coronas al final; si empatan, quien tenga más monedas. Al final hay 2 premios sorpresa de una corona.",
  },
  regalos: {
    objetivo: "De 2 a 14 jugadores, con un regalo por persona en el centro y el orden al azar. Por turnos tiran el dado durante tres vueltas.",
    puntos: ["Par: elige un regalo del centro o de alguien más", "Impar: no tomas nada y pasa el turno", "Puedes juntar varios regalos; los robos no tienen límite", "Si no hay regalos que puedas tomar, pasa el turno"],
    gana: "Todos ganan: al terminar las tres vueltas, cada quien se queda con los regalos que juntó.",
  },
  jeopardy: {
    objetivo: "Tablero de 5 temas (2 de Navidad y 3 generales) con preguntas de 100 a 500. Quien tiene el turno elige categoría y valor; el anfitrión la lee y la familia contesta en voz alta.",
    puntos: ["Acertar: el valor de la casilla y eliges la siguiente", "Con opciones: salen cuatro, cada quien elige una y quien atine gana la mitad", "Nadie acierta: nadie suma y el turno pasa al siguiente", "No se restan puntos"],
    gana: "Quien (o el equipo que) junte más puntos cuando se acaben las casillas.",
  },
};

/** Reglas propias de un juego cuando no son las de su mecánica (Mímica y Descríbelo comparten mecánica con Lista relámpago). */
export const REGLAS_JUEGO: Record<string, Reglas> = {
  mimica: {
    objetivo: "Por turnos, quien actúa ve las palabras en su celular y las representa sin hablar. Los demás gritan la respuesta.",
    puntos: ["Cada palabra adivinada: +1 a quien actúa y +1 a quien la adivinó", "Quien actúa marca en su celular quién adivinó cada una"],
    gana: "Quien junte más puntos al terminar las rondas.",
  },
  prohibida: {
    objetivo: "Por turnos, quien describe ve la palabra y 3 palabras tachadas que no puede decir. Los demás adivinan.",
    puntos: ["Cada palabra adivinada: +1 a quien describe y +1 a quien la adivinó", "Si dice una tachada, esa palabra se pierde: 0"],
    gana: "Quien junte más puntos al terminar las rondas.",
  },
};

/** Reglas de un juego: las suyas si las tiene, o las de su mecánica. */
export const reglasDe = (j: { id: string; motor: Motor }): Reglas => REGLAS_JUEGO[j.id] ?? REGLAS[j.motor];

/** Cómo se gana la XP en cualquier juego (resumen de engine/economia.ts). */
export const REGLAS_XP = [
  "Terminar la partida: +20 XP, más +2 por ronda",
  "Cada reto cumplido: +3 XP",
  "1.º, 2.º y 3.º lugar: +15, +10 y +5 XP",
  "La partida cuenta para XP desde 5 rondas",
];
