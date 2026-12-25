// Catálogo de la plataforma: escenarios, lugares, secciones, mecánicas, juegos, siglas y cartas de poder.
// Solo datos. Agregar o cambiar algo aquí no toca el motor.
import type { DefinicionJuego, Eje, Escenario, Lugar, MecanicaId, NivelEje, SeccionId } from "../engine/types";

/** Temperatura + Voltaje (Maestro v1.52): qué eje mide el nivel de cada mazo. Los mazos que no están aquí no tienen eje. */
export const EJE_DE_MAZO: Record<string, Eje> = {
  "verdad": "temperatura", "yo-nunca": "temperatura", "mas-probable": "temperatura", "que-prefieres": "temperatura", "conoces": "temperatura",
  "reto": "voltaje", "reto-escenario": "voltaje",
  // No te rías: Frío absurdos, Caliente sarcásticos, Extremo doble sentido.
  "risa-no-te-rias": "temperatura",
  // Castigos sin eje: son el precio de no cumplir y salen en cualquier nivel (si no, en Sobrecarga la ruleta se queda sin cartas).
};

/** Nombre de cada nivel por eje (Maestro v1.52). */
export const NIVELES_EJE: Record<Eje, Record<NivelEje, string>> = {
  temperatura: { 1: "Frío", 2: "Caliente", 3: "Extremo" },
  voltaje: { 1: "Bajo voltaje", 2: "Alto voltaje", 3: "Sobrecarga" },
};

export const ESCENARIOS: Escenario[] = [
  { id: "alverca", nombre: "ALVerca", sigla: "ALV", lugar: "alberca", emoji: "🏊", color: "#22E1FF", activo: true,
    ambientacion: "Juegos acuáticos, retos, competencias y diversión." },
  { id: "fogata", nombre: "FBI: Fogata Bajo Investigación", sigla: "FBI", lugar: "fogata", emoji: "🔥", color: "#FFC23D", activo: true,
    ambientacion: "Historias, secretos, confesiones y sospechas." },
  { id: "parque", nombre: "GPS: Gran Parque Salvaje", sigla: "GPS", lugar: "bosque", emoji: "🌲", color: "#C6FF3D", activo: true,
    ambientacion: "Exploración, misiones, pistas y aventuras." },
  // Se activan después, uno por uno, cuando tengan su mazo de retos.
  { id: "campamento", nombre: "OMG: Oh, Mi Grupo", sigla: "OMG", lugar: "campo", emoji: "🏕️", color: "#FF7A2E", activo: false,
    ambientacion: "Convivencia, anécdotas y retos grupales." },
  { id: "bar", nombre: "FAP: Fiesta, Amigos y Pecados", sigla: "FAP", lugar: "interior", emoji: "🍻", color: "#FF2E88", activo: false, adulto: true,
    ambientacion: "Dinámicas atrevidas y contenido adulto." },
  { id: "casa", nombre: "AFK: Aquí Fuera de Kontrol", sigla: "AFK", lugar: "interior", emoji: "🏠", color: "#A77BFF", activo: false,
    ambientacion: "Retos caseros, juegos de sala y locuras." },
  { id: "terraza", nombre: "POV: Punto de Vista", sigla: "POV", lugar: "terraza", emoji: "🌅", color: "#FFCF4A", activo: false,
    ambientacion: "Confesiones, debates y preguntas incómodas." },
  { id: "fiesta", nombre: "HBD: Hoy Bebemos Diversión", sigla: "HBD", lugar: "interior", emoji: "🎉", color: "#FF2E88", activo: false,
    ambientacion: "Música, baile, retos y celebración." },
  { id: "arena", nombre: "PVP: Player Versus Player", sigla: "PVP", lugar: "campo", emoji: "⚔️", color: "#FF7A2E", activo: false,
    ambientacion: "Duelos, competencias y enfrentamientos." },
  { id: "sala-juegos", nombre: "NPI: Ni Puta Idea", sigla: "NPI", lugar: "interior", emoji: "🧠", color: "#22E1FF", activo: false,
    ambientacion: "Preguntas, acertijos y desafíos mentales." },
  { id: "eliminacion", nombre: "RIP: Rest In Peace", sigla: "RIP", lugar: "cualquiera", emoji: "💀", color: "#AA9CC8", activo: false,
    ambientacion: "Eliminaciones, castigos cómicos y supervivencia." },
  { id: "cuarto-secreto", nombre: "FBI: Farsantes Bajo Investigación", sigla: "FBI", lugar: "interior", emoji: "🕵️", color: "#C6FF3D", activo: false,
    ambientacion: "Impostores, engaños y deducción." },
  { id: "habitacion", nombre: "BFF: Best Friends Forever", sigla: "BFF", lugar: "interior", emoji: "💘", color: "#FF2E88", activo: false,
    ambientacion: "Parejas, amistad, intimidad y complicidad." },
  { id: "emergencia", nombre: "SOS: Sálvese O Sufra", sigla: "SOS", lugar: "cualquiera", emoji: "🚨", color: "#FF7A2E", activo: false,
    ambientacion: "Retos de presión y decisiones rápidas." },
  { id: "escenario-principal", nombre: "WTF: What The Fuck", sigla: "WTF", lugar: "cualquiera", emoji: "🎭", color: "#A77BFF", activo: false,
    ambientacion: "Sorpresas, situaciones inesperadas y caos." },
];

export const LUGARES: Lugar[] = [
  { id: "alberca", nombre: "Alberca", esfuerzoMax: "bajo", bloqueaTrasTomar: true,
    nuncaSePermite: ["Empujar", "Correr en la orilla", "Aguantar la respiración", "Saltar o clavados", "Vidrio", "Retos en el agua después de tomar"] },
  { id: "fogata", nombre: "Fogata", esfuerzoMax: "bajo", bloqueaTrasTomar: false,
    nuncaSePermite: ["Acercarse a menos de 1 m del fuego (asar bombones con vara larga sí se vale)", "Lanzar cosas", "Alcohol cerca de las llamas"] },
  { id: "asador", nombre: "Asador", esfuerzoMax: "bajo", bloqueaTrasTomar: false,
    nuncaSePermite: ["Tocar la parrilla o el carbón", "Retos con los ojos cerrados cerca del fuego"] },
  { id: "bosque", nombre: "Bosque", esfuerzoMax: "bajo", bloqueaTrasTomar: false,
    nuncaSePermite: ["Separarse del grupo", "Alejarse de noche", "Comer plantas"] },
  { id: "campo", nombre: "Campo", esfuerzoMax: "bajo", bloqueaTrasTomar: false,
    nuncaSePermite: ["Separarse del grupo", "Alejarse de noche"] },
  { id: "terraza", nombre: "Terraza", esfuerzoMax: "bajo", bloqueaTrasTomar: false,
    nuncaSePermite: ["Subirse al barandal", "Retos en la orilla"] },
  { id: "interior", nombre: "Interior", esfuerzoMax: "alto", bloqueaTrasTomar: false,
    nuncaSePermite: ["Retos que rompan cosas o molesten a vecinos"] },
  { id: "cualquiera", nombre: "Cualquier lugar", esfuerzoMax: "bajo", bloqueaTrasTomar: false,
    nuncaSePermite: ["Retos que rompan cosas o molesten a vecinos"] },
];

export const SECCIONES: Record<SeccionId, { sigla: string; nombre: string; trata: string }> = {
  mix: { sigla: "ALV MIX", nombre: "Sorpréndeme", trata: "Mezcla al azar de juegos compatibles" },
  ptm: { sigla: "PTM", nombre: "Preguntas, Trampas y Mentiras", trata: "Preguntas y verdades" },
  hdspm: { sigla: "HDSPM", nombre: "Hazlo, Demuéstralo, Sorprende, Pierde o Miente", trata: "Retos" },
  qpm: { sigla: "QPM", nombre: "¿Qué Palabra Me…?", trata: "Adivinar palabras" },
  ntp: { sigla: "NTP", nombre: "Nadie Tiene Piedad", trata: "Misterio y roles secretos" },
  parejas: { sigla: "ALV Parejas", nombre: "Amores, Líos y Verdades", trata: "Juegos para parejas" },
  pvt: { sigla: "PVT", nombre: "Preguntas, Vicios y Travesuras", trata: "Fiesta" },
  gdlv: { sigla: "GDLV", nombre: "Guerra de los Verdaderos", trata: "Competencias y duelos" },
};

export const MECANICAS: Record<MecanicaId, { nombre: string; min: number }> = {
  botella: { nombre: "Botella", min: 3 },
  ruleta: { nombre: "Ruleta", min: 2 },
  dados: { nombre: "Dados", min: 2 },
  cartas: { nombre: "Cartas", min: 2 },
  turnos: { nombre: "Turnos", min: 2 },
  votacion: { nombre: "Votación", min: 2 },
  "rol-secreto": { nombre: "Rol secreto", min: 3 },
  duelo: { nombre: "Duelo", min: 2 },
  temporizador: { nombre: "Temporizador", min: 2 },
  tablero: { nombre: "Tablero", min: 2 },
  azar: { nombre: "Azar", min: 2 },
};

/** La verdadera (16 dic): los temas de sus datos. El id es el nombre del mazo. */
export const TEMAS_VERDADERA: { id: string; nombre: string; emoji: string }[] = [
  { id: "verdadera-animales", nombre: "Animales", emoji: "🦘" },
  { id: "verdadera-comida", nombre: "Comida", emoji: "🍔" },
  { id: "verdadera-cuerpo", nombre: "Cuerpo humano", emoji: "🧬" },
  { id: "verdadera-historia", nombre: "Historia", emoji: "🏛️" },
  { id: "verdadera-mundo", nombre: "Mundo", emoji: "🌎" },
  { id: "verdadera-inventos", nombre: "Inventos y ciencia", emoji: "💡" },
];

/** La mejor respuesta (16 dic): los temas de sus preguntas. El id es el nombre del mazo. */
export const TEMAS_MEJOR: { id: string; nombre: string; emoji: string }[] = [
  { id: "mejor-diaria", nombre: "Vida diaria", emoji: "🏠" },
  { id: "mejor-fiesta", nombre: "Fiestas", emoji: "🎉" },
  { id: "mejor-trabajo", nombre: "Trabajo y escuela", emoji: "💼" },
  { id: "mejor-disparates", nombre: "Disparates", emoji: "🤪" },
];

/** Trivia ALV: los temas del Maestro (6A.6 C). El id es el nombre del mazo. */
export const TEMAS_TRIVIA: { id: string; nombre: string; emoji: string }[] = [
  { id: "trivia-cultura", nombre: "Cultura general", emoji: "🧠" },
  { id: "trivia-peliculas", nombre: "Películas", emoji: "🎬" },
  { id: "trivia-series", nombre: "Series", emoji: "📺" },
  { id: "trivia-celebridades", nombre: "Celebridades", emoji: "🌟" },
  { id: "trivia-musica", nombre: "Música", emoji: "🎵" },
  { id: "trivia-deportes", nombre: "Deportes", emoji: "⚽" },
  { id: "trivia-videojuegos", nombre: "Videojuegos", emoji: "🎮" },
  { id: "trivia-historia", nombre: "Historia y geografía", emoji: "🗺️" },
];

/** Casi todos sirven desde dos (Elías, 24 dic 2026). Piden más los que con dos no
 *  tienen sentido: El impostor, La mejor respuesta y el Chisme (3), y Aldeanos (5). */
export const JUEGOS: DefinicionJuego[] = [
  { id: "bienvenida", seccion: "mix", nombre: "Ronda de bienvenida", descripcion: "30 segundos para decir todo lo que puedas de una lista.",
    mecanicas: ["temporizador", "turnos"], motor: "conteo", segundos: 30, minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "lista" },
  { id: "verdad-reto", seccion: "hdspm", nombre: "Verdad o reto", sigla: "HDSPM", descripcion: "Verdad +1, reto +2, tomar +1. Pasar solo con comodín.",
    mecanicas: ["cartas", "turnos"], motor: "turnos-cartas", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 4, mazo: "verdad+reto" },
  { id: "conoces", seccion: "parejas", nombre: "¿Cuánto conoces a tu pareja?", sigla: "TQM", descripcion: "Los dos escriben su respuesta en secreto y luego marcan si coinciden.",
    mecanicas: ["cartas", "votacion"], motor: "pareja", minJugadores: 2, maxJugadores: 14, soloParejas: true, lugares: [], intensidadMin: 1, intensidadMax: 4, mazo: "conoces" },
  { id: "mimica", seccion: "qpm", nombre: "Mímica", descripcion: "60 segundos sin hablar. Suman quien actúa y quien adivina.",
    mecanicas: ["temporizador", "duelo"], motor: "conteo", segundos: 60, minJugadores: 2, maxJugadores: 14, lugares: ["interior", "terraza", "fogata", "campo"], intensidadMin: 1, intensidadMax: 2, mazo: "palabra" },
  { id: "prohibida", seccion: "qpm", nombre: "Descríbelo sin decirlo", descripcion: "Descríbela sin decir las 3 palabras tachadas.",
    mecanicas: ["temporizador", "cartas"], motor: "conteo", segundos: 60, minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 2, mazo: "palabra" },
  { id: "trivia", seccion: "qpm", nombre: "Trivia ALV", descripcion: "Pregunta con cuatro opciones. Acertar da 2; el primero, 1 más.",
    mecanicas: ["votacion"], motor: "trivia", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: TEMAS_TRIVIA.map(t => t.id).join("+") },
  { id: "verdadera", seccion: "qpm", nombre: "La verdadera", descripcion: "Inventa la respuesta falsa de un dato real. Luego voten cuál es la verdadera.",
    mecanicas: ["votacion"], motor: "verdadera", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: TEMAS_VERDADERA.map(t => t.id).join("+") },
  { id: "mejor-respuesta", seccion: "qpm", nombre: "La mejor respuesta", descripcion: "Todos responden una pregunta divertida. Luego votan la mejor.",
    mecanicas: ["votacion"], motor: "mejor", minJugadores: 3, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: TEMAS_MEJOR.map(t => t.id).join("+") },
  { id: "impostor", seccion: "ntp", nombre: "El impostor", sigla: "FBI", descripcion: "Todos saben la palabra menos uno. Voten quién es.",
    mecanicas: ["rol-secreto", "votacion"], motor: "rol-secreto", minJugadores: 3, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3 },
  { id: "aldeanos", seccion: "ntp", nombre: "Aldeanos", descripcion: "De noche alguien mata. De día el pueblo vota para atrapar al asesino.",
    mecanicas: ["rol-secreto", "votacion"], motor: "aldeanos", minJugadores: 5, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3 },
  { id: "tablero", seccion: "ntp", nombre: "ALV Tablero", descripcion: "Tira el dado por la ciudad, junta monedas y compra coronas. Al cerrar cada ronda, un minijuego.",
    mecanicas: ["turnos"], motor: "tablero", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3 },
  // Navidad en familia (22 dic 2026): solo se ofrecen en temporada (catálogo y configurador); aptos para niños.
  { id: "regalos", seccion: "ntp", nombre: "Robo de regalos", descripcion: "Tira el dado: par, toma un regalo del centro o de alguien más; impar, te quedas igual. Son tres vueltas.",
    mecanicas: ["turnos"], motor: "regalos", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1 },
  { id: "jeopardy", seccion: "ntp", nombre: "Jeopardy navideño", descripcion: "Navidad, futbol, música, internet, historia y más: preguntas de 100 a 500; individual o por equipos.",
    mecanicas: ["turnos"], motor: "jeopardy", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1 },
  { id: "mimica-navidad", seccion: "gdlv", nombre: "Mímica navideña", descripcion: "La palabra sale en la pantalla: uno la actúa y el otro adivina de espaldas.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1, mazo: "risa-mimica-navidad" },
  { id: "dibujalo", seccion: "gdlv", nombre: "Dibújalo navideño", descripcion: "Dibuja una palabra o una acción de Navidad; tu equipo la adivina.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1, mazo: "risa-dibujalo" },
  { id: "globos-vasos", seccion: "gdlv", nombre: "Globos y vasos", descripcion: "Los personajes enseñan el reto en la mesa y ustedes lo hacen de verdad.",
    mecanicas: ["temporizador"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1, mazo: "risa-globos-vasos" },
  { id: "tararea", seccion: "gdlv", nombre: "Tararea el villancico", descripcion: "Tararea una canción navideña sin decir la letra; los demás adivinan.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1, mazo: "risa-tararea" },
  { id: "congelados", seccion: "gdlv", nombre: "Congelados navideños", descripcion: "Bailen; cuando para la música, todos se congelan en la pose de la pantalla.",
    mecanicas: ["temporizador"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1, mazo: "risa-congelados" },
  { id: "momia-navidena", seccion: "gdlv", nombre: "Momia navideña", descripcion: "Cada equipo envuelve en papel de baño a quien se ofrezca.",
    mecanicas: ["temporizador"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1, mazo: "risa-momia-navidena" },
  { id: "galleta-frente", seccion: "gdlv", nombre: "Galleta a la boca", descripcion: "Lleva la galleta de la frente a la boca sin usar las manos.",
    mecanicas: ["temporizador"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 1, mazo: "risa-galleta-frente" },
  { id: "reto-lugar", seccion: "gdlv", nombre: "Reto del lugar", sigla: "PVP", descripcion: "Una competencia real según dónde estén.",
    mecanicas: ["duelo", "tablero"], motor: "competencia", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 2, mazo: "competencia" },
  // Modo Físico (ALV_PLAN_MODOS_DE_JUEGO.md §5): sin cartas que contestar; el administrador da y quita puntos.
  { id: "fisico", seccion: "gdlv", nombre: "Juego físico", sigla: "PVP", descripcion: "Retos en persona. Tú das y quitas puntos y usas dados, ruleta, carta, orden, palabra, pregunta o cronómetro.",
    mecanicas: ["duelo", "dados", "ruleta", "temporizador"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 2, mazo: "competencia" },
  // Juegos de risa de ALV FÍSICO (Elías, 27 nov; content/risa.ts). Corren en el motor físico: el administrador da los puntos.
  { id: "pinzas", seccion: "gdlv", nombre: "Pinzas", descripcion: "Describe palabras sin decirlas. Cada una que se te escape: una pinza en la ropa.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-pinzas" },
  { id: "sin-decirla", seccion: "gdlv", nombre: "Sin decirla", descripcion: "Habla 45 segundos de un tema sin decir las 3 palabras prohibidas.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-sin-decirla" },
  { id: "ni-si-ni-no", seccion: "gdlv", nombre: "Ni sí ni no", descripcion: "Contesta todo lo que te pregunten sin decir «sí» ni «no».",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-ni-si-ni-no" },
  { id: "para-el-reloj", seccion: "gdlv", nombre: "Para el reloj", descripcion: "Con los ojos cerrados, para el cronómetro en el tiempo exacto.",
    mecanicas: ["temporizador"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-para-el-reloj" },
  { id: "dame-tres", seccion: "gdlv", nombre: "Dame tres", descripcion: "Tres cosas de una categoría en 5 segundos.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-dame-tres" },
  { id: "al-reves", seccion: "gdlv", nombre: "Al revés", descripcion: "Lee la frase al revés antes que nadie.",
    mecanicas: ["duelo"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-al-reves" },
  { id: "termina-frase", seccion: "gdlv", nombre: "Termina el dicho", descripcion: "Completa el refrán antes que los demás.",
    mecanicas: ["duelo"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-termina-frase" },
  { id: "al-contrario", seccion: "gdlv", nombre: "Al contrario", descripcion: "Haz lo contrario de lo que dice la orden. El que falla, sale.",
    mecanicas: ["duelo"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-al-contrario" },
  { id: "chisme", seccion: "gdlv", nombre: "Chisme descompuesto", descripcion: "Pasa el chisme de oído en oído y compáralo con el original.",
    mecanicas: ["turnos"], motor: "fisico", minJugadores: 3, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-chisme" },
  { id: "rima-o-paga", seccion: "gdlv", nombre: "Rima o paga", descripcion: "Rima la palabra en 5 segundos o paga.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-rima-o-paga" },
  { id: "retrato-hablado", seccion: "gdlv", nombre: "Retrato hablado", descripcion: "Uno describe a un personaje y otro lo dibuja con los ojos tapados.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-retrato-hablado" },
  { id: "el-taxi", seccion: "gdlv", nombre: "El taxi", descripcion: "El pasajero actúa un personaje y el chofer lo imita.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-el-taxi" },
  { id: "sombras", seccion: "gdlv", nombre: "Sombras", descripcion: "Haz figuras con sombras de las manos y que el grupo adivine.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-sombras" },
  { id: "sopla-y-tira", seccion: "gdlv", nombre: "Sopla y tira", descripcion: "Tira vasos y pelotas de la mesa soplando con un popote.",
    mecanicas: ["temporizador", "turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-sopla-y-tira" },
  { id: "pasala", seccion: "gdlv", nombre: "Pásala sin tirarla", descripcion: "Lleva el vaso lleno de agua sin derramarlo.",
    mecanicas: ["temporizador", "duelo"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-pasala" },
  { id: "el-mantel", seccion: "gdlv", nombre: "El mantel", descripcion: "Jala el mantel sin tirar los vasos.",
    mecanicas: ["turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-el-mantel" },
  { id: "palabra-prohibida", seccion: "gdlv", nombre: "Palabra prohibida", descripcion: "Platiquen de una saga sin decir su palabra prohibida. Solo el administrador la sabe.",
    mecanicas: ["temporizador"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-palabra-prohibida" },
  { id: "no-te-rias", seccion: "gdlv", nombre: "No te rías", descripcion: "Cuenta chistes: el que se ría, pierde. Absurdos, sarcásticos o de doble sentido según la Temperatura.",
    mecanicas: ["turnos"], motor: "fisico", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "risa-no-te-rias" },
  { id: "lista", seccion: "pvt", nombre: "Lista relámpago", sigla: "LOL", descripcion: "30 segundos por persona. Gana quien diga más.",
    mecanicas: ["temporizador", "turnos"], motor: "conteo", segundos: 30, minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 3, mazo: "lista" },
  { id: "reloj", seccion: "pvt", nombre: "El reloj", descripcion: "Manecilla corta pregunta, manecilla larga responde.",
    mecanicas: ["botella"], motor: "botella", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 4, mazo: "verdad" },
  { id: "yo-nunca", seccion: "ptm", nombre: "Yo nunca", sigla: "NMMS", descripcion: "Quien sí lo haya hecho, confiesa y bebe algo. Sin puntos.",
    mecanicas: ["cartas", "votacion"], motor: "confesion", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 4, mazo: "yo-nunca" },
  { id: "mas-probable", seccion: "ptm", nombre: "¿Quién es más probable?", sigla: "POV", descripcion: "Todos votan en secreto a la vez.",
    mecanicas: ["votacion"], motor: "senalar", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 4, mazo: "mas-probable" },
  { id: "que-prefieres", seccion: "ptm", nombre: "¿Qué prefieres?", sigla: "POV", descripcion: "Elige en secreto. Suma quien coincide con la mayoría.",
    mecanicas: ["votacion"], motor: "votacion", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 4, mazo: "que-prefieres",
    modoCorto: "Con 2 es predicción: cada uno adivina qué eligió el otro." },
  { id: "ruleta", seccion: "pvt", nombre: "Ruleta de castigos", descripcion: "Para cobrar deudas y desempatar.",
    mecanicas: ["ruleta"], motor: "ruleta", minJugadores: 2, maxJugadores: 14, lugares: [], intensidadMin: 1, intensidadMax: 4, mazo: "castigo" },
  { id: "dados-hot", seccion: "parejas", nombre: "Dados HOT", sigla: "FAP", descripcion: "Acción, zona y tiempo al azar. Solo con tu pareja.",
    mecanicas: ["dados"], motor: "dados", minJugadores: 2, maxJugadores: 14, soloParejas: true, adulto: true, lugares: ["interior", "fogata", "bosque", "campo", "terraza"], intensidadMin: 4, intensidadMax: 4 },
];

/** Dados HOT: acción, zona y tiempo (solo parejas y con contenido adulto). */
export const DADOS = {
  accion: ["Besa", "Muerde suave", "Acaricia", "Sopla", "Masajea", "Recorre con los labios", "Roza con la nariz", "Besa lento"],
  zona: ["el cuello", "la oreja", "los labios", "la espalda", "el abdomen", "los muslos", "los hombros", "la nuca"],
  segundos: [10, 15, 20, 30],
};

/** Siglas de ALV: significado base y dónde se usa. El significado puede cambiar según la sección. */
export const SIGLAS: { sigla: string; significado: string; uso: string }[] = [
  { sigla: "NPI", significado: "Ni Puta Idea", uso: "Juego de preguntas imposibles" },
  { sigla: "FBI", significado: "Farsantes Bajo Investigación", uso: "El impostor (NTP)" },
  { sigla: "PVP", significado: "Pareja Versus Pareja", uso: "Duelos y competencias" },
  { sigla: "GTA", significado: "Grandes Travesuras de Amigos", uso: "Misiones secretas" },
  { sigla: "FAP", significado: "Fantasías, Atrevimientos y Pecados", uso: "Contenido adulto, solo con su interruptor" },
  { sigla: "POV", significado: "Punto de Opinión Verdadero", uso: "Votaciones y debates" },
  { sigla: "BFF", significado: "Best Fieras Forever", uso: "Complicidad, alianzas y traiciones" },
  { sigla: "RIP", significado: "Reposa, Inocente Perdedor", uso: "Pantalla de eliminación" },
  { sigla: "SOS", significado: "Sálvame O Sufriré", uso: "Carta de poder para escapar de un castigo" },
  { sigla: "ATM", significado: "Atrévete, Tira y Muévete", uso: "Azar: ruleta, dados y sorteos" },
  { sigla: "HBD", significado: "Hoy Bebemos Diversión", uso: "Etiqueta del modo Drunk" },
  { sigla: "IVA", significado: "Impuesto a las Verdades Ajenas", uso: "Castigo: contar una verdad de otro, con su permiso" },
  { sigla: "ONU", significado: "Organización de No Unidos", uso: "Votación entre equipos" },
  { sigla: "USB", significado: "Unidos Somos… (por definir)", uso: "Pendiente" },
  { sigla: "HP", significado: "Puntos de vida", uso: "Vidas en juegos de eliminación" },
  { sigla: "GOAT", significado: "Mejor jugador", uso: "Premio de la ceremonia" },
  { sigla: "MVP", significado: "Más Valiente Posible", uso: "Premio de la ceremonia" },
  { sigla: "OMG", significado: "¡Oh, Mi Grupo!", uso: "Premio al momento del evento" },
  { sigla: "WTF", significado: "¿Qué Fue Eso?", uso: "Reacción en la TV y premio al momento más raro" },
  { sigla: "LOL", significado: "Risas y humor", uso: "Lista relámpago" },
  { sigla: "GG", significado: "Fin de partida", uso: "Pantalla de resultados" },
  { sigla: "VIP", significado: "Participante especial", uso: "Rol temporal" },
  { sigla: "CEO", significado: "Jefe de la dinámica", uso: "Rol temporal: decide una regla de la ronda" },
  { sigla: "OP", significado: "Poder dominante", uso: "La carta de poder más fuerte" },
  { sigla: "AFK", significado: "Fuera de juego", uso: "Jugador desconectado o en pausa" },
  { sigla: "NPC", significado: "Personaje despistado", uso: "Apodo de broma, solo si el jugador acepta" },
  { sigla: "K.O.", significado: "Eliminación", uso: "Derrota en un duelo" },
  { sigla: "DLC", significado: "Paquetes adicionales", uso: "Paquetes de contenido nuevos" },
];

/** Cartas de poder. Ninguna da puntos directos; solo salvan de castigos o cambian el turno. */
export const CARTAS_PODER = [
  { id: "escudo", nombre: "Escudo", sigla: "SOS", efecto: "Sáltate un reto, pregunta o castigo." },
  { id: "salvavidas", nombre: "Salvavidas", efecto: "Salva a alguien de su castigo o de ser mesero." },
  { id: "relevo", nombre: "Relevo", efecto: "Elige a otra persona para que cumpla tu castigo." },
  { id: "doble-castigo", nombre: "Doble castigo", efecto: "El siguiente castigo de alguien se cumple dos veces." },
  { id: "cambio", nombre: "Cambio de pregunta", efecto: "Cambia la carta que te tocó por otra." },
  { id: "turno", nombre: "Pasa turno", efecto: "Tu turno pasa al siguiente jugador." },
  { id: "mesero", nombre: "Cambio de mesero", efecto: "Pásale el delantal de mesero a quien quieras." },
] as const;
