import type { YaSalieron } from "./yaSalieron";
import type { OpcionesTablero } from "./tablero/tablero";
// Tipos del motor. El motor no sabe de pantallas: Anfitrión, Jugador y Pantalla solo leen lo que devuelve.

export type Intensidad = 1 | 2 | 3 | 4; // Tranquilo · Picante · Sin filtro · Salvaje
export type Dificultad = 1 | 2 | 3 | 4; // Fácil · Media · Difícil · Experto
export type Esfuerzo = "ninguno" | "bajo" | "alto";
/** Temperatura + Voltaje (Maestro v1.52): dos ejes de 3 niveles. Temperatura para preguntas, Voltaje para retos. */
export type Eje = "temperatura" | "voltaje";
export type NivelEje = 1 | 2 | 3; // Temperatura: Frío · Caliente · Extremo. Voltaje: Bajo voltaje · Alto voltaje · Sobrecarga

export type EscenarioId =
  | "alverca" | "fogata" | "parque" // activos
  | "campamento" | "bar" | "casa" | "terraza" | "fiesta" | "arena"
  | "sala-juegos" | "eliminacion" | "cuarto-secreto" | "habitacion" | "emergencia" | "escenario-principal";
export type LugarId = "alberca" | "fogata" | "asador" | "bosque" | "campo" | "terraza" | "interior" | "cualquiera";
export type SeccionId = "mix" | "ptm" | "hdspm" | "qpm" | "ntp" | "parejas" | "pvt" | "gdlv";
export type MecanicaId =
  | "botella" | "ruleta" | "dados" | "cartas" | "turnos" | "votacion"
  | "rol-secreto" | "duelo" | "temporizador" | "tablero" | "azar";

export interface OpcionesTrivia {
  /** Ids de mazo (`TEMAS_TRIVIA`). Sin lista, salen todos. */
  temas?: string[];
  castigo?: boolean;
  sinRapidez?: boolean;
}

export interface Carta {
  id: string;
  mazo: string;
  escenario: EscenarioId | null; // null = sirve en cualquier escenario
  intensidad: Intensidad;
  dificultad: Dificultad;
  texto: string;
  adulto: boolean;
  drunk: boolean;
  esfuerzo: Esfuerzo;
  pidePareja: boolean;
  minJugadores: number;
  /** Nivel 1 a 3 en el eje de su mazo (`EJE_DE_MAZO`). Los mazos sin eje (palabras, listas…) van en 1. */
  nivel: NivelEje;
  /** Tiene contacto físico con otra persona (consentimiento en los Términos; siempre se puede decir que no). */
  contacto?: boolean;
  /** Reto que admite pareja: con Mano amiga, otra persona lo puede hacer contigo (Maestro v1.74). Sin el campo se deduce:
   * retos sin contacto que no piden pareja ni nombran a otra persona. `false` lo cierra a una sola persona. */
  admitePareja?: boolean;
  /** Carta nueva de Temperatura + Voltaje: el filtro de 4 niveles la ignora, así las partidas guardadas salen igual. */
  soloEjes?: boolean;
  opcionB?: string;
  prohibidas?: string[];
  descripcion?: string;
  /** Trivia ALV: cuatro respuestas; la primera es la correcta (el motor las revuelve). */
  opciones?: string[];
  formato?: "ind" | "par";
}

export interface TemaImpostor {
  id: string;
  nombre: string;
  adulto: boolean;
  escenario: EscenarioId | null;
  palabras: string[];
  /** Tema agregado para el configurador (Maestro v1.44): el modo clásico no lo sortea, así las partidas guardadas se reconstruyen igual. */
  soloConfig?: boolean;
  /** Categoría de la nave (Elías, 24 nov): solo la sortean las partidas con `cfg.impostor.papeles`. */
  soloNave?: boolean;
  /** Pista de una palabra por cada palabra (palabra → pista), para el impostor si la sala la enciende. */
  pistas?: Record<string, string>;
  /** Palabras que se suman con más Temperatura (Elías, 25 nov): «2» desde Caliente, «3» en Extremo. Sus pistas van en `pistas`. */
  porNivel?: { 2?: string[]; 3?: string[] };
}

/** Tipo de partida: solo cambia cómo se suman los puntos y quién gana (una persona, una pareja o un equipo). */
export type Modalidad = "individual" | "parejas" | "equipos" | "sexos";

/** Opciones de El impostor (Maestro v1.44): cuántos impostores y de qué tema son las palabras. */
export interface OpcionesImpostor {
  cantidad: number;
  /** Id del tema, «escenario» (el tema del escenario elegido) o null (al azar). */
  tema: string | null;
  /** El impostor en la nave (Elías, 24 nov): se puede saltar el voto, al final +5 a impostores o +3 a civiles y las opciones de abajo.
   * Sin esto, las reglas de v1.44 tal cual (partidas guardadas iguales). */
  nave?: boolean;
  /** Solo con `nave` y 4 o más jugadores: el Bufón gana solo si lo votan; ocupa el lugar de un civil. */
  bufon?: boolean;
  /** Solo con `nave`. «visibles»: se ve en vivo quién vota a quién; «secretos»: solo cuántos votos tuvo cada quien. */
  votos?: "visibles" | "secretos";
  /** Solo con `nave`. false: al expulsar no se dice si era impostor hasta que acaba la partida. */
  revelar?: boolean;
  /** Papeles en la mesa (Elías, 24 nov): la partida nace con los papeles repartidos; cada quien ve el suyo con la huella
   * y el anfitrión abre la discusión. Usa las categorías de la nave. Implica `nave`. */
  papeles?: boolean;
  /** Solo con `papeles`: el impostor ve una pista de una palabra además de la categoría. */
  pista?: boolean;
  /** Solo con `nave`. Castigo al final: a todos los civiles si ganan los impostores, o a los impostores si pierden. */
  castigo?: boolean;
  /** Solo con `nave`. Última oportunidad (Elías, 16 dic): el último impostor atrapado elige la palabra; si acierta, gana. */
  adivina?: boolean;
}

/** Opciones de Aldeanos: si al salir alguien se dice su papel, si los votos se ven, si hay castigo y si hay papeles especiales. */
export interface OpcionesAldeanos {
  revelar: boolean;
  votos: "visibles" | "secretos";
  castigo: boolean;
  especiales: boolean;
}

/** Lo que devuelve el configurador de partida, además del juego, las rondas y el nivel. */
export interface OpcionesPartida {
  modalidad?: Modalidad;
  /** Equipos y guerra de sexos: id del jugador → id de su grupo. Parejas: p1, p2… si el anfitrión las eligió; sin esto, por orden de llegada. */
  grupos?: Record<string, string>;
  /** Nombre que el anfitrión le puso a cada grupo (id del grupo → nombre, 1 a 20 letras). Sin él, el nombre de siempre. */
  nombres?: Record<string, string>;
  escenario?: EscenarioId;
  turno?: "orden" | "ruleta";
  /** Verdad o reto: herramienta que decide quién pregunta y quién responde (orden, ruleta, reloj, dados o póker). */
  herramienta?: string;
  /** Temporizador (herramienta opcional, Maestro 6A.11 C6): segundos por turno. Sin él no hay tiempo por turno. */
  temporizador?: number;
  impostor?: OpcionesImpostor;
  /** Aldeanos: lo que manda el configurador (se valida al armar el arranque; lo que llega del navegador no es confiable). */
  aldeanos?: Partial<OpcionesAldeanos>;
  /** ALV Tablero: largo, casillas sociales y minijuegos permitidos (se revisan en `limpiarOpcionesTablero`). */
  tablero?: Partial<OpcionesTablero>;
  /** «Cómo jugar»: explicar las reglas antes de la primera ronda. */
  explicar?: boolean;
  /** Temperatura + Voltaje (Maestro v1.52): nivel general de la partida y el interruptor Drunk. */
  ejes?: EjesPartida & { drunk: boolean };
  /** Sin repetir entre noches: máscara de las cartas que ya salieron en este aparato (ver engine/yaSalieron.ts). */
  yaSalieron?: YaSalieron;
  /** «Revisar mazo» (Elías, 16 dic): cartas que el anfitrión quitó en su aparato; misma máscara que `yaSalieron`. */
  quitadas?: YaSalieron;
  /** Trivia ALV: temas elegidos, castigo al último y, en un solo teléfono, sin punto por rapidez. */
  trivia?: OpcionesTrivia;
  /** ¿Quién es más probable?: votos secretos (nadie sabe por quién votó cada quien). */
  votoSecreto?: boolean;
  /** ¿Qué prefieres? (Elías, 27 nov, 1B): la minoría bebe algo. Apagado de inicio; nunca exige alcohol ni da puntos. */
  minoriaBebe?: boolean;
  /** Comodines de la colección (Elías, 27 nov, Maestro v1.72): el anfitrión decide si en esta partida se usan. Encendidos de inicio. */
  comodines?: boolean;
  /** Las 26 cartas nuevas (27 dic 2026): solo si la tienda ya las tiene activas. Sin esto la partida no las acepta. */
  cartasNuevas?: boolean;
}

/** Nivel general de la partida en cada eje (Maestro v1.52). */
export interface EjesPartida { temperatura: NivelEje; voltaje: NivelEje }

export interface Lugar {
  id: LugarId;
  nombre: string;
  /** Esfuerzo físico máximo permitido en este lugar. */
  esfuerzoMax: Esfuerzo;
  /** Si después de tomar se bloquean los retos de este lugar. */
  bloqueaTrasTomar: boolean;
  nuncaSePermite: string[];
}

export interface Escenario {
  id: EscenarioId;
  /** Nombre con sigla, por ejemplo «FBI: Fogata Bajo Investigación». */
  nombre: string;
  sigla: string;
  /** Lugar real que decide las reglas de seguridad. */
  lugar: LugarId;
  emoji: string;
  color: string;
  ambientacion: string;
  /** Solo los activos se pueden elegir en el configurador. */
  activo: boolean;
  /** Si pide tener encendido el contenido adulto. */
  adulto?: boolean;
}

export type Motor =
  | "turnos-cartas" | "votacion" | "rol-secreto" | "pareja"
  | "botella" | "ruleta" | "dados" | "conteo" | "confesion" | "senalar" | "competencia"
  /** Juego físico (modos de juego, D5 y D6): retos en persona; el administrador da y quita puntos y usa herramientas. */
  | "fisico"
  /** Trivia ALV: pregunta con cuatro opciones; más puntos al más rápido. */
  | "trivia"
  /** La verdadera: un dato con un hueco; todos inventan una respuesta falsa y se vota cuál es la verdadera. */
  | "verdadera"
  /** La mejor respuesta: una pregunta divertida; todos responden en secreto y se vota la mejor. */
  | "mejor"
  /** Aldeanos (Hombre lobo / Mafia con asesinos): noche, día y disparo del pistolero; motor propio en `aldeanos.ts`. */
  | "aldeanos"
  /** ALV Tablero: dado, casillas en la ciudad, minijuegos de Party y coronas; motor propio en `tablero/`. */
  | "tablero"
  /** Navidad en familia: Robo de regalos y Jeopardy navideño; los lleva el anfitrión (motor propio en `navidad/`). */
  | "regalos" | "jeopardy";

export interface DefinicionJuego {
  id: string;
  seccion: SeccionId;
  nombre: string;
  sigla?: string;
  descripcion: string;
  mecanicas: MecanicaId[];
  /** Mecánica del motor que lo corre. Si falta, todavía no se puede jugar en la plataforma. */
  motor?: Motor;
  /** Segundos del temporizador, cuando el juego usa uno. */
  segundos?: number;
  minJugadores: number;
  maxJugadores: number;
  soloParejas?: boolean;
  /** Lugares donde se puede jugar. Vacío = cualquiera. */
  lugares: LugarId[];
  intensidadMin: Intensidad;
  intensidadMax: Intensidad;
  adulto?: boolean;
  mazo?: string;
  /** Qué cambia con 2 o 3 jugadores, cuando aplica. */
  modoCorto?: string;
}

export interface Jugador {
  id: string;
  nombre: string;
  parejaDe?: string;
  /** Equipo de la partida (modalidad equipos o guerra de sexos). Los puntos siguen siendo de cada quien. */
  equipo?: string;
}

/** Lo que elige el anfitrión en el configurador. */
export interface Configuracion {
  jugadores: Jugador[];
  lugar: LugarId;
  escenario?: EscenarioId;
  intensidad: Intensidad;
  dificultad: Dificultad;
  adulto: boolean;
  drunk: boolean;
  /** Herramienta para elegir de quién es el turno en los juegos de cartas por turno: en orden o con ruleta. */
  turno?: "orden" | "ruleta";
  /** Tipo de partida. Sin él (o «individual») gana una persona. */
  modalidad?: Modalidad;
  /** Nombre de cada grupo (`Jugador.equipo`) en parejas, equipos o guerra de sexos. */
  equipos?: { id: string; nombre: string }[];
  /** El impostor con eliminación por voto (Maestro v1.44). Sin esto corre el modo clásico de rondas sueltas. */
  impostor?: OpcionesImpostor;
  /** Aldeanos (motor propio): reglas de la partida, ya revisadas. */
  aldeanos?: OpcionesAldeanos;
  /** ALV Tablero (motor propio): opciones ya revisadas. */
  tablero?: OpcionesTablero;
  /** «Cómo jugar» antes de la primera ronda (Maestro v1.44). */
  explicar?: boolean;
  /** Verdad o reto con elección, una sola Verdad, tomar y herramienta (Maestro 6A.6 B). Sin esto corre el modo anterior. */
  verdadReto?: { herramienta: "orden" | "ruleta" | "reloj" | "dados" | "poker" };
  /** Herramienta que elige a quién le toca en los demás juegos de turnos; se cambia a media partida. */
  sorteo?: "orden" | "ruleta" | "reloj" | "dados" | "poker";
  /** Temporizador por turno, en segundos (Maestro 6A.11 C6). */
  temporizador?: number;
  /** Temperatura + Voltaje (Maestro v1.52): con esto se filtra por eje y nivel 1 a 3. Sin esto, el filtro de 4 niveles de siempre. */
  ejes?: EjesPartida;
  /** Sin repetir entre noches (Elías, 27 nov): cartas que ya salieron en este aparato. El motor saca primero las demás. */
  yaSalieron?: YaSalieron;
  /** «Revisar mazo»: cartas que no deben salir en esta partida. */
  quitadas?: YaSalieron;
  /** Trivia ALV. */
  trivia?: OpcionesTrivia;
  /** ¿Quién es más probable? con voto secreto (Elías, 27 nov): al revelar solo sale cuántos votos tuvo cada quien. */
  votoSecreto?: boolean;
  /** ¿Qué prefieres?: la minoría bebe algo (opción apagada de inicio). */
  minoriaBebe?: boolean;
  /** Comodines de la colección (Maestro v1.72): true si el anfitrión los dejó usar. Sin esto, la partida no acepta comodines de la cuenta. */
  comodines?: boolean;
  /** Las 26 cartas nuevas (27 dic 2026): solo si la tienda ya las tiene activas. Sin esto la partida no las acepta. */
  cartasNuevas?: boolean;
}
