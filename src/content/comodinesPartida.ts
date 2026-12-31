// Comodines de la colección en la partida (Elías, 27 nov, Maestro v1.72; los 18 desde v1.74, 28 nov).
// Primera tanda (v1.72): 8 comodines de turno para Verdad o reto, Dados HOT y los juegos por turno.
// Segunda tanda (v1.74): los 10 de castigo, mesero, trampa y pista. Los que se lanzan contra otra persona los puede usar
// cualquiera de la mesa, en cualquier juego. Los comodines solo salen de sobres o de la colección (no se ganan).
import type { Motor } from "../engine/types";

export type IdComodinPartida =
  | "turno" | "escudo" | "cambio" | "dos-caminos" | "rebaja" | "segundo-intento" | "prorroga" | "suerte"
  | "salvavidas" | "relevo" | "doble-castigo" | "mesero" | "mano-amiga" | "rebote" | "contrarreloj" | "candado" | "pista-extra" | "duelo-dados" | IdCartaNueva;

/** Las 26 cartas aprobadas el 27 dic 2026 (22 y 4 legendarias). Sus reglas viven en `engine/comodinesNuevos.ts`. */
export type IdCartaNueva =
  | "congelado" | "regenera" | "velocidad" | "thor" | "furia" | "telarana" | "chasquido" | "magnetico" | "penitencia" | "simbiosis" | "lado-oscuro"
  | "kriptonita" | "desaparicion" | "repulsor" | "pirata" | "piedra" | "cuarta-pared" | "marejada" | "anillos" | "humor" | "kraken" | "jumanji"
  | "guantelete" | "dragon" | "anillo" | "reliquias";

/** Qué hace cada uno en la partida (texto corto para el botón del celular). */
export const EFECTO_EN_PARTIDA: Record<IdComodinPartida, string> = {
  turno: "Pasas sin cumplir ni tomar. 0 puntos.",
  escudo: "Te salvas de cumplir o tomar (0 puntos), o cancelas tu castigo.",
  cambio: "La app te da otra carta.",
  "dos-caminos": "La app te muestra dos cartas y tú eliges una.",
  rebaja: "Tu reto se hace a la mitad: la mitad del tiempo o de las repeticiones.",
  "segundo-intento": "Si no lo cumples, lo intentas una vez más.",
  prorroga: "Tu turno tiene 30 segundos más.",
  suerte: "Al azar: tu reto se suaviza, se duplica, se anula, pasa a otra persona o lo hace toda la mesa.",
  salvavidas: "Le quitas a otra persona su castigo o el delantal de mesero.",
  relevo: "Otra persona cumple tu castigo.",
  "doble-castigo": "El siguiente castigo de quien elijas se cumple dos veces.",
  mesero: "Quien elijas sirve de beber a todos hasta que acabe este juego (lo que cada quien pida, agua vale).",
  "mano-amiga": "Alguien hace tu reto contigo. Los puntos son tuyos.",
  rebote: "Le regresas a quien te la lanzó la última táctica que te tocó.",
  contrarreloj: "El siguiente turno de quien elijas tiene la mitad del tiempo.",
  candado: "En esta ronda, la siguiente táctica que te lancen no hace nada.",
  "pista-extra": "Si eres el impostor, ves una pista de la palabra. En la TV sale como táctica secreta.",
  "duelo-dados": "Retas a alguien a tirar un dado: quien saque menos cumple la carta.",
  congelado: "Quien elijas pierde su próximo turno.",
  regenera: "Te quitas un castigo, el delantal de mesero o la última trampa que te lanzaron.",
  velocidad: "Haces dos cartas seguidas y sumas las dos.",
  thor: "Quien elijas pierde los puntos de su última carta.",
  furia: "Tu próxima carta vale el doble de puntos.",
  telarana: "Quien elijas contesta su próximo turno sin levantarse y sin tácticas.",
  chasquido: "Todos pasan una vez, menos tú.",
  magnetico: "Te llevas una táctica al azar de quien elijas y la usas gratis. Al acabar la partida regresa a su dueño.",
  penitencia: "Quien elijas cumple un reto extra o pierde 1 punto.",
  simbiosis: "Usas gratis la última táctica que jugó otra persona.",
  "lado-oscuro": "Los puntos que gane quien elijas en su próximo turno son tuyos.",
  kriptonita: "Quien elijas no puede usar tácticas en una ronda.",
  desaparicion: "Cancelas la última táctica que te lanzaron. Si es tu turno, pasa al final.",
  repulsor: "El último que te atacó pierde 1 punto.",
  pirata: "Te quitas tu castigo y ganas de 1 a 3 puntos.",
  piedra: "Tu próximo castigo se hace a la mitad.",
  "cuarta-pared": "Escoges una regla y todos la cumplen en la ronda.",
  marejada: "Todos pierden 1 punto, menos tú.",
  anillos: "Ganas 3 monedas.",
  humor: "Cada quien pasa una táctica a la persona de su derecha. Al acabar la partida regresan a su dueño.",
  kraken: "Todos cumplen un reto juntos.",
  jumanji: "Un reto para todos: quien falle pierde 1 punto.",
  guantelete: "Una táctica al azar gratis en cada uno de tus próximos 3 turnos.",
  dragon: "Usas gratis la carta que quieras, menos otra legendaria.",
  anillo: "Tú decides quién hace cada carta en la ronda. Un Escudo de vibranium salva.",
  reliquias: "Ningún castigo te toca en 3 rondas.",
};

export const LEGENDARIAS: IdComodinPartida[] = ["chasquido", "cuarta-pared", "guantelete", "dragon", "anillo", "reliquias"];
export const CARTAS_NUEVAS: IdCartaNueva[] = ["congelado", "regenera", "velocidad", "thor", "furia", "telarana", "chasquido", "magnetico", "penitencia", "simbiosis", "lado-oscuro",
  "kriptonita", "desaparicion", "repulsor", "pirata", "piedra", "cuarta-pared", "marejada", "anillos", "humor", "kraken", "jumanji", "guantelete", "dragon", "anillo", "reliquias"];
export const esCartaNueva = (id: string): id is IdCartaNueva => (CARTAS_NUEVAS as string[]).includes(id);
/** Las que dan otra carta: usarlas no gasta el comodín de la ronda, para poder jugar la que dan. */
export const DAN_CARTA: IdComodinPartida[] = ["magnetico", "simbiosis", "dragon"];

/** Cuarta pared: las reglas para escoger. Nadie pierde puntos si se equivoca: la mesa decide qué hacer. */
export const REGLAS: { id: string; texto: string }[] = [
  { id: "regla-susurro", texto: "Todos hablan en susurros" },
  { id: "regla-si-no", texto: "Nadie puede decir «sí» ni «no»" },
  { id: "regla-nombres", texto: "Nadie puede decir nombres" },
  { id: "regla-novela", texto: "Todos hablan como en telenovela" },
  { id: "regla-cantar", texto: "Todos contestan cantando" },
  { id: "regla-aplauso", texto: "Antes de hablar, un aplauso" },
];

export const COMODINES_PARTIDA = Object.keys(EFECTO_EN_PARTIDA) as IdComodinPartida[];

/** Los que cambian la carta que tienes enfrente: se sugieren en tu turno, en este orden (Elías, 27 dic 2026). */
export const DEL_TURNO: IdComodinPartida[] = ["rebaja", "cambio", "dos-caminos", "segundo-intento", "mano-amiga", "velocidad", "furia", "prorroga", "duelo-dados", "suerte", "escudo", "turno"];
/** Responden a algo que te acaba de pasar: se sugieren en ese momento, aunque no sea tu turno. */
export const PARA_DEFENDERSE: IdComodinPartida[] = ["rebote", "relevo", "pirata", "regenera", "desaparicion", "repulsor"];

/** Comodines en los que quien lo usa elige a otra persona antes de pagarlo. */
export const CON_OBJETIVO: IdComodinPartida[] = ["salvavidas", "relevo", "doble-castigo", "mesero", "mano-amiga", "contrarreloj", "duelo-dados",
  "congelado", "thor", "telarana", "magnetico", "penitencia", "lado-oscuro", "kriptonita", "cuarta-pared"];
/** Los que van contra la persona elegida: el Candado los para (Salvavidas y Mano amiga no, porque ayudan). */
export const CONTRA_OTRO: IdComodinPartida[] = ["relevo", "doble-castigo", "mesero", "contrarreloj", "duelo-dados", "rebote",
  "congelado", "thor", "telarana", "magnetico", "penitencia", "lado-oscuro", "kriptonita"];

/** Juegos por turno con carta: ahí sirven los 8 comodines de turno, Mano amiga y Duelo de dados. En Dados HOT todo es de
 * contacto entre la pareja: la suerte nunca lo pasa a otra persona ni a toda la mesa, y no hay ayuda ni duelo. */
export const MOTORES_DE_TURNO: Motor[] = ["turnos-cartas", "botella", "ruleta", "dados"];
/** Juegos donde se pueden usar comodines (v1.74: todos). Mesero, castigos y trampas sirven en cualquiera. */
export const MOTORES_CON_COMODINES: Motor[] = [...MOTORES_DE_TURNO, "votacion", "rol-secreto", "pareja", "conteo", "confesion", "senalar", "competencia", "fisico"];

/** Segundos que agrega la Prórroga. */
export const PRORROGA_S = 30;

/** Resultados del sorteo de ¿Voy a tener suerte?, todos con la misma probabilidad. */
export type Suerte = "suaviza" | "duplica" | "anula" | "pasa" | "mesa";
export const SUERTES: Suerte[] = ["suaviza", "duplica", "anula", "pasa", "mesa"];
export const TEXTO_SUERTE: Record<Suerte, string> = {
  suaviza: "¡Se suaviza! Se hace a la mitad.",
  duplica: "¡Se duplica! Se hace dos veces y vale el doble.",
  anula: "¡Se anula! Pasas sin cumplir ni tomar.",
  pasa: "¡Pasa a otra persona!",
  mesa: "¡Lo hace toda la mesa!",
};

export const esComodinPartida = (id: unknown): id is IdComodinPartida => typeof id === "string" && (COMODINES_PARTIDA as string[]).includes(id);
