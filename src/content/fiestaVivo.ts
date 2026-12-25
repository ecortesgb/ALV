import type { FormaReto, MideReto } from "../engine/fiestaVivo";
export type CategoriaFiesta = "vasos" | "pelotas" | "premios" | "reaccion";
export interface RetoFiesta {
  id: string; nombre: string; categoria: CategoriaFiesta; segundos: number;
  materiales: string[]; pasos: string[]; gana: string; seguridad: string;
  voltaje: 1 | 2 | 3; esfuerzo: "bajo" | "medio"; trago: false;
  /** Cómo se puede jugar (la primera es la sugerida) y qué se anota cuando va por turnos. */
  formas: readonly FormaReto[]; mide: MideReto; unidad: string;
  escenario: "interior"; demo: "torre" | "pelota" | "globo" | "rollo" | "regalo" | "reaccion";
}
const TODAS: readonly FormaReto[] = ["duelo", "turnos", "equipos", "todos"], TURNOS: readonly FormaReto[] = ["turnos", "duelo", "equipos", "todos"];
/** Lo que no es carrera contra el reloj. Los demás: duelo, y por turnos se anotan los segundos. */
const JUEGO: Record<string, Pick<RetoFiesta, "formas" | "mide" | "unidad">> = {
  pong: { formas: TURNOS, mide: "mas", unidad: "encestes" }, boliche: { formas: TURNOS, mide: "mas", unidad: "puntos" }, plinko: { formas: TURNOS, mide: "mas", unidad: "puntos" },
  rollo: { formas: TURNOS, mide: "mas", unidad: "puntos" }, arbol: { formas: TURNOS, mide: "mas", unidad: "puntos" }, misterio: { formas: TURNOS, mide: "mas", unidad: "puntos" },
  monos: { formas: TURNOS, mide: "mas", unidad: "moños" }, colores: { formas: TURNOS, mide: "menos", unidad: "intentos" },
  reflejos: { formas: ["duelo"], mide: "mas", unidad: "aciertos" }, gato: { formas: ["duelo"], mide: "mas", unidad: "líneas" }, equipo: { formas: ["equipos"], mide: "tiempo", unidad: "segundos" },
};
const reto = (id: string, nombre: string, categoria: CategoriaFiesta, segundos: number, materiales: string[], pasos: string[], gana: string, demo: RetoFiesta["demo"], seguridad = "Dejen espacio libre y utilicen objetos ligeros."): RetoFiesta => ({
  id, nombre, categoria, segundos, materiales, pasos, gana, demo, seguridad,
  voltaje: 2, esfuerzo: id === "sacude" || id === "gravedad" ? "medio" : "bajo", trago: false, escenario: "interior",
  ...(JUEGO[id] ?? { formas: TODAS, mide: "tiempo" as const, unidad: "segundos" })
});
const globos = "Solo participantes mayores capaces de inflarlos; mantener globos y fragmentos lejos de niños pequeños.";
const pelotas = "Usen pelotas grandes de tela para niños pequeños; mantengan las de ping-pong fuera de su alcance.";
export const RETOS_FIESTA: readonly RetoFiesta[] = [
  reto("derriba","Derriba los vasos","vasos",60,["10 vasos por jugador","1 globo por jugador"],["Alinea los vasos en la mesa.","Infla el globo y dirige su aire a los vasos sin tocarlos."],"Primero en derribar todos, o más vasos al terminar el tiempo.","globo",globos),
  reto("recoge","Recoge vasos con globo","vasos",60,["10 vasos por jugador","1 globo por jugador"],["Infla el globo dentro de un vaso para levantarlo.","Apila todos sin agarrarlos con las manos."],"Primero en completar la pila.","globo",globos),
  reto("piramide","Pirámide contrarreloj","vasos",60,["10 vasos por jugador"],["Construye una pirámide 4-3-2-1.","Desarma la torre y forma una sola pila."],"Menor tiempo; si nadie termina, mayor avance.","torre"),
  reto("infiltrado","El vaso infiltrado","vasos",60,["20 vasos iguales y 1 distinto por jugador"],["Coloca el vaso distinto debajo de la pila.","Mueve un vaso de arriba hacia abajo cada vez hasta que el distinto dé una vuelta completa."],"Primero en completar la vuelta.","torre"),
  reto("gravedad","Globo contra gravedad","vasos",60,["10 vasos por jugador","1 globo por jugador"],["Mantén el globo en el aire mientras apilas vasos.","Si cae, reinicia la pila."],"Primero en apilar los diez.","globo",globos),
  reto("acuatica","Carrera acuática","pelotas",60,["6 vasos por jugador","Agua","Pelotas de ping-pong"],["Llena los vasos y colócalos en fila.","Sopla la pelota de un vaso al siguiente sin tocarla."],"Primero en llegar al último vaso.","pelota",pelotas + " Cada jugador usa su propia pelota y vasos."),
  reto("pong","Christmas Pong","pelotas",60,["10 vasos","Pelotas de ping-pong","Premios opcionales"],["Forma un árbol de vasos y marca una línea de tiro.","Cada persona tiene cinco lanzamientos; no se bebe del vaso."],"Más encestes; premios opcionales según el vaso.","pelota",pelotas),
  reto("boliche","Boliche de ping-pong","pelotas",60,["6 vasos","Cinta adhesiva","5 pelotas"],["Pega vasos al borde de la mesa y numéralos.","Rueda cinco pelotas hacia ellos."],"Mayor suma de los números alcanzados.","pelota",pelotas),
  reto("plinko","Plinko casero","pelotas",60,["Latas vacías","Vasos","Pelotas","Mesa estable"],["Dispón latas como obstáculos sobre una superficie ligeramente inclinada.","Suelta tres pelotas; marca puntos o premios en cada vaso."],"Mayor puntuación de los tres intentos.","pelota",pelotas + " No inclinen una mesa inestable."),
  reto("sacude","Sacude las pelotas","pelotas",60,["Caja de pañuelos","Cinta ancha","Pelotas ligeras"],["Sujeta cómodamente una caja a la cintura con una cinta de fácil liberación.","Muévete para vaciarla sin usar manos."],"Primero en vaciar la caja.","pelota",pelotas + " No apretar la cinta; sin saltos junto a muebles."),
  reto("rollo","El rollo de la fortuna","premios",60,["Rollos de papel higiénico","Cinta","Regalos"],["Marca zonas de puntuación o premios sobre la mesa.","Lanza un rollo para desenrollarlo; si cae fuera, no puntúa."],"La zona donde se detenga determina el premio; más puntos gana la ronda.","rollo"),
  reto("rescata","Rescata el vaso","premios",60,["Papel higiénico","Vasos con poca agua"],["Extiende el papel y coloca un vaso en el extremo.","Enrolla el papel lentamente hasta acercar el vaso."],"Primero en acercarlo sin romper el papel.","rollo"),
  reto("arbol","Árbol de premios","premios",45,["Vasos","Cartón","Papel china","Regalos"],["Fija los vasos al cartón formando un árbol y oculta premios.","Cada persona elige un vaso y rompe suavemente su cubierta."],"Todos reciben su sorpresa; si compiten, marca puntos en las sorpresas.","regalo","Un adulto prepara el tablero y retira objetos pequeños."),
  reto("monos","Recolector de moños","premios",30,["Moños","Espátula","Recipiente","Antifaz"],["Sentado frente a la mesa, cubre tus ojos.","Recoge moños con la espátula y deposítalos en el recipiente."],"Mayor número de moños en el recipiente.","regalo","Jugar sentado, con supervisión y sin desplazarse con los ojos cubiertos."),
  reto("misterio","Vasos misteriosos","premios",45,["20 vasos","Premios o tarjetas de puntos"],["Esconde sorpresas bajo los vasos.","Cada persona elige un vaso por turno."],"Mayor puntuación de las tarjetas; todos pueden recibir sorpresa.","regalo"),
  reto("reflejos","¡Cabeza, hombros, vaso!","reaccion",30,["1 vaso por pareja"],["Enfrenta dos participantes con un vaso en medio.","El anfitrión menciona partes del cuerpo; al decir «vaso», toman el vaso."],"Primero en tres aciertos. Si se adelanta, cede el punto.","reaccion","Sin empujones ni golpes; mantengan las manos separadas."),
  reto("gato","Gato de vasos","reaccion",90,["6 vasos de dos colores","Cinta para tablero"],["Marca un tablero 3×3.","Voltea un vaso correctamente para colocar una ficha de tu color."],"Primero en lograr tres en línea; si se llena, empate.","reaccion"),
  reto("colores","Adivina los colores","reaccion",60,["Dos grupos de 5 vasos de colores","Caja"],["Oculta una secuencia de vasos detrás de la caja.","Cada intento recibe solo el número de posiciones acertadas."],"Menos intentos para acertar la secuencia.","torre"),
  reto("equipo","Torre en equipo","reaccion",60,["10 vasos","Liga","4 cuerdas"],["Ata las cuerdas a una liga; cada integrante sostiene una cuerda.","Coordinen la apertura de la liga para agarrar y apilar los vasos."],"Equipo más rápido; más vasos si se acaba el tiempo.","torre","Usen liga suave; no estiren hacia caras ni enrollen cuerdas en el cuerpo."),
  reto("carta","Retira la carta","reaccion",60,["5 vasos","4 cartas de baraja"],["Construye una torre alternando vasos y cartas.","Retira las cartas una por una con rapidez."],"Primero en apilar todos sin derribar el conjunto.","torre")
];
export const COPA_NAVIDENA = ["reflejos","derriba","piramide","acuatica","gato","monos","pong","rollo"] as const;
export const retoFiesta = (id: string) => RETOS_FIESTA.find(r => r.id === id);
