// Juegos de risa para ALV FÍSICO (Elías, 27 nov): dinámicas de programas de comedia en vivo adaptadas para jugar en
// persona, con nombre propio y castigos seguros (sin toques, golpes, comida asquerosa ni caídas).
// Todos corren en el motor «fisico»: el administrador da los puntos y la app pone en pantalla el turno, la palabra,
// la categoría o la frase y el cronómetro. Solo datos; el contenido de cada juego está en packs/risa.json.
import type { LugarId } from "../engine/types";

/** Cómo sale la carta de la ronda. */
export type MuestraRisa =
  | "tapada" // solo la ve quien tiene el turno, en su celular; se revela al terminar la ronda
  | "pantalla" // secreta hasta que se toca «Mostrar en la pantalla»: quien adivina ya está de espaldas (Elías, 24 dic)
  | "publica" // en la TV y en todos los celulares
  | "reves" // la TV la muestra al revés; la respuesta se destapa después
  | "mitad" // la TV muestra la primera mitad; la segunda se destapa después
  | "reloj" // un tiempo objetivo: cada quien para su cronómetro a ciegas
  | "prohibida"; // la saga en la TV y en todos; la palabra prohibida solo en el celular del administrador hasta destaparla

export interface JuegoRisa {
  /** Qué sale en la carta («Palabra», «Tema», «Categoría»…). */
  etiqueta: string;
  muestra: MuestraRisa;
  /** Hay una persona en turno (rota cada ronda) y, si aplica, quién la acompaña (la persona que sigue). */
  turno?: { rol: string; segundo?: string };
  /** Segundos del cronómetro de este juego. */
  segundos: number;
  /** Lo que ocupa la pantalla: los personajes haciendo el reto en una mesa, o la hoja donde se dibuja. */
  escena?: "mesa" | "dibujo";
  /** La carta trae varias líneas separadas por «|» (una lista). */
  lista?: boolean;
  pasos: string[];
  puntos: string[];
  /** Castigo de quien pierde. `contacto`: aplica solo al de exterior; otra persona actúa sobre ti (globo, harina, espuma). Exterior: alberca, bosque, campo o terraza. Lo demás (interior, fogata, asador): interior. */
  castigo: { exterior: string; interior: string; contacto?: boolean };
  material: string[];
}

export const MAZO_RISA = (id: string) => `risa-${id}`;

/** Lugares donde salen los castigos con agua, harina o slime. Junto al fuego nunca (la harina en el aire se inflama). */
export const LUGARES_MOJADOS: LugarId[] = ["alberca", "bosque", "campo", "terraza"];
export const castigoRisa = (j: JuegoRisa, lugar: LugarId) => (LUGARES_MOJADOS.includes(lugar) ? j.castigo.exterior : j.castigo.interior);

/** Si el castigo en este lugar es de contacto (otra persona actúa sobre quien lo recibe). El de interior nunca lo es. */
export const contactoRisa = (j: JuegoRisa, lugar: LugarId) => !!j.castigo.contacto && LUGARES_MOJADOS.includes(lugar);

const BEBE = "o bebe algo (lo que quiera)";

export const RISA: Record<string, JuegoRisa> = {
  pinzas: {
    etiqueta: "Palabra", muestra: "tapada", turno: { rol: "Describe" }, segundos: 60,
    pasos: [
      "Al que le toca ve la palabra en su celular y la describe sin decirla, sin señas y sin decir en qué letra empieza.",
      "El grupo grita la respuesta. Si la adivinan, toca «Siguiente palabra» y sigue hasta que se acabe el tiempo.",
      "Cada palabra que pase o que se le escape: se pone una pinza en la ropa (nunca en la piel).",
    ],
    puntos: ["+1 a quien describe por cada palabra adivinada", "+1 a quien la adivinó", "Gana quien acabe la noche con más puntos y menos pinzas"],
    castigo: { contacto: true, exterior: `El que junte más pinzas se las quita sin usar las manos, o le revientan un globo con agua en la espalda`, interior: `El que junte más pinzas se las quita sin usar las manos ${BEBE}` },
    material: ["30 pinzas de ropa de madera"],
  },
  "sin-decirla": {
    etiqueta: "Tema", muestra: "publica", turno: { rol: "Habla" }, segundos: 45,
    pasos: [
      "Al que le toca habla sin parar del tema que sale en la pantalla.",
      "No puede decir ninguna de las 3 palabras prohibidas, quedarse callado más de 3 segundos ni repetir la misma idea.",
      "Si se le escapa, el grupo grita «¡Bip!» y pierde.",
    ],
    puntos: ["Aguantar el tiempo sin «Bip»: +3", "Quien cachó el error: +1"],
    castigo: { exterior: "Mete la cara en un plato con harina y saca un dulce con la boca (ojos cerrados)", interior: `Saca un dulce de un plato con harina usando solo la boca ${BEBE}` },
    material: ["Plato hondo con harina", "Dulces envueltos"],
  },
  "ni-si-ni-no": {
    etiqueta: "Preguntas para el grupo", muestra: "publica", lista: true, turno: { rol: "Contesta" }, segundos: 45,
    pasos: [
      "Al que le toca contesta todo lo que el grupo le pregunte, rapidísimo.",
      "No puede decir «sí» ni «no» (tampoco «ajá», «nel» ni mover la cabeza).",
      "El grupo usa las preguntas de la pantalla y las que se le ocurran. El administrador marca si se le escapó.",
    ],
    puntos: ["Aguantar el tiempo: +3", "Quien lo hizo caer: +1"],
    castigo: { contacto: true, exterior: "Le revientan un globo con agua sobre la cabeza", interior: `Un post-it en la cara por cada vez que lo dijo ${BEBE}` },
    material: ["Globos con agua (exterior)", "Post-its"],
  },
  "para-el-reloj": {
    etiqueta: "Tiempo", muestra: "reloj", segundos: 60,
    pasos: [
      "Todos ven el tiempo en la pantalla. Cada quien toca «Empezar» en su celular y cierra los ojos.",
      "Cuenta en silencio y toca «¡Ya!» cuando crea que llegó al tiempo exacto. El celular no enseña el reloj mientras cuentas.",
      "Cuando todos terminan, la pantalla enseña quién quedó más cerca y quién más lejos.",
    ],
    puntos: ["El más cercano: +2", "El segundo: +1"],
    castigo: { contacto: true, exterior: "El más lejos recibe un chorro de espuma o slime en la palma y aplaude", interior: `El más lejos se pone un post-it en la frente ${BEBE}` },
    material: ["Espuma de afeitar o slime (exterior)", "Post-its"],
  },
  "dame-tres": {
    etiqueta: "Categoría", muestra: "publica", turno: { rol: "Contesta" }, segundos: 5,
    pasos: [
      "Al que le toca ve la categoría en la pantalla y tiene 5 segundos para decir tres cosas.",
      "Toca «Siguiente» para la que sigue: el cronómetro vuelve a empezar solo.",
      "No vale repetir algo que ya se dijo en la noche.",
    ],
    puntos: ["Cada categoría completa: +1"],
    castigo: { contacto: true, exterior: "Un post-it en la cara por cada falla; con 3 post-its, globo con agua", interior: `Un post-it en la cara por cada falla ${BEBE}` },
    material: ["Post-its", "Globos con agua (exterior)"],
  },
  "al-reves": {
    etiqueta: "Frase al revés", muestra: "reves", segundos: 20,
    pasos: [
      "La pantalla enseña una frase escrita al revés.",
      "El primero que la diga bien, al derecho, gana la ronda.",
      "El administrador toca «Mostrar respuesta» para que todos la vean.",
    ],
    puntos: ["El primero en decirla bien: +2"],
    castigo: { contacto: true, exterior: "El último en descifrarla recibe un globo con agua en la espalda", interior: `El último en descifrarla ${BEBE.slice(2)}` },
    material: ["Globos con agua (exterior)"],
  },
  "termina-frase": {
    etiqueta: "Frase", muestra: "mitad", segundos: 10,
    pasos: [
      "La pantalla enseña la mitad de un refrán o un dicho.",
      "El primero que la termine bien gana. Vale gritar.",
      "El administrador toca «Mostrar respuesta» para que todos la vean.",
    ],
    puntos: ["El primero en terminarla: +2", "Si nadie la sabe: 0"],
    castigo: { contacto: true, exterior: "Si alguien la dice mal, le toca un globo con agua", interior: `Si alguien la dice mal, se pone un post-it ${BEBE}` },
    material: ["Globos con agua (exterior)", "Post-its"],
  },
  "al-contrario": {
    etiqueta: "Orden", muestra: "publica", segundos: 60,
    pasos: [
      "El administrador lee la orden de la pantalla en voz alta (o todos la leen).",
      "Todos tienen que hacer lo contrario: si dice «levanten la mano», la bajan; si dice «siéntense», se paran.",
      "El que se equivoque o tarde sale de la ronda. El administrador toca «Siguiente orden» hasta que quede uno.",
    ],
    puntos: ["El último en pie: +3", "El penúltimo: +1"],
    castigo: { contacto: true, exterior: "Los que salieron primero reciben una pizca de harina en la cabeza", interior: `Los que salieron primero se ponen un post-it ${BEBE}` },
    material: ["Harina (exterior)", "Post-its"],
  },
  chisme: {
    etiqueta: "Chisme", muestra: "tapada", turno: { rol: "Empieza el chisme" }, segundos: 60,
    pasos: [
      "Al que le toca lee el chisme en su celular y se lo dice al oído al de al lado, una sola vez.",
      "Cada quien se lo pasa al siguiente sin repetirlo. El último lo dice en voz alta.",
      "Se toca «Mostrar respuesta» y la pantalla enseña cómo era el chisme original.",
    ],
    puntos: ["Si llega casi igual: +2 a todos", "Si llega cambiado: el grupo vota quién lo cambió (−1)"],
    castigo: { contacto: true, exterior: "El que lo cambió más recibe un globo con agua", interior: `El que lo cambió más ${BEBE.slice(2)}` },
    material: ["Nada", "Globos con agua (exterior)"],
  },
  "rima-o-paga": {
    etiqueta: "Palabra para rimar", muestra: "publica", turno: { rol: "Rima" }, segundos: 5,
    pasos: [
      "Sale una palabra en la pantalla. Al que le toca dice otra que rime antes de 5 segundos.",
      "El turno pasa en círculo y cada quien rima la misma palabra, sin repetir.",
      "El que se tarde o repita, paga. Toca «Siguiente» para otra palabra.",
    ],
    puntos: ["Cada rima buena: +1"],
    castigo: { contacto: true, exterior: "Un post-it en la cara por cada falla; con 3, globo con agua", interior: `Un post-it en la cara por cada falla ${BEBE}` },
    material: ["Post-its", "Globos con agua (exterior)"],
  },
  "retrato-hablado": {
    etiqueta: "Personaje", muestra: "tapada", turno: { rol: "Describe", segundo: "Dibuja con los ojos tapados" }, segundos: 60,
    pasos: [
      "Al que le toca ve un personaje en su celular y describe su cara y su ropa sin decir quién es.",
      "La persona que sigue lo dibuja con los ojos tapados.",
      "Al terminar el tiempo, el grupo adivina quién es por el dibujo.",
    ],
    puntos: ["Si el grupo adivina: +2 a quien describe y +2 a quien dibujó", "Quien adivinó: +1"],
    castigo: { exterior: "Si nadie adivina, el dibujante se pone el dibujo en la espalda toda la ronda siguiente", interior: `Si nadie adivina, el dibujante ${BEBE.slice(2)}` },
    material: ["Hojas y plumones", "Una venda o antifaz"],
  },
  "el-taxi": {
    etiqueta: "Pasajero", muestra: "tapada", turno: { rol: "Pasajero", segundo: "Chofer" }, segundos: 60,
    pasos: [
      "Dos sillas son un taxi. El chofer maneja y el pasajero se sube.",
      "El pasajero ve en su celular quién es y lo actúa sin decirlo. El chofer tiene que imitarlo y seguirle la plática.",
      "Al terminar el tiempo, el grupo adivina el personaje.",
    ],
    puntos: ["Si el grupo adivina: +2 al pasajero y +1 al chofer", "El grupo vota al chofer que mejor imitó: +1 extra"],
    castigo: { contacto: true, exterior: "Si nadie adivina, el pasajero baja del taxi cantando y le revientan un globo con agua", interior: `Si nadie adivina, el pasajero ${BEBE.slice(2)}` },
    material: ["2 sillas"],
  },
  sombras: {
    etiqueta: "Figura", muestra: "tapada", turno: { rol: "Hace la sombra" }, segundos: 30,
    pasos: [
      "Se juega de noche o con poca luz. Alguien prende la linterna de su celular contra una pared.",
      "Al que le toca ve la figura en su celular y la hace con las manos frente a la luz.",
      "El grupo adivina antes de que se acabe el tiempo.",
    ],
    puntos: ["Si la adivinan: +1 a quien hizo la sombra y +1 a quien adivinó"],
    castigo: { exterior: "Si nadie adivina, quien hizo la sombra imita a la figura (sonido incluido)", interior: `Si nadie adivina, quien hizo la sombra imita a la figura ${BEBE}` },
    material: ["Linterna de un celular", "Una pared lisa"],
  },
  "sopla-y-tira": {
    etiqueta: "Reto", muestra: "publica", turno: { rol: "Sopla" }, segundos: 30,
    pasos: [
      "Al que le toca se para frente a la mesa con un popote.",
      "Soplando por el popote (sin tocar nada) tiene que tirar de la mesa lo que dice la pantalla.",
      "Se cuenta lo que tiró cuando se acaba el tiempo.",
    ],
    puntos: ["+1 por cada cosa que tiró", "Tirar todo antes del tiempo: +2 extra"],
    castigo: { contacto: true, exterior: "El que menos tiró de la ronda recibe un globo con agua", interior: `El que menos tiró ${BEBE.slice(2)}` },
    material: ["10 vasos de plástico", "6 pelotas de ping pong", "Popotes"],
  },
  pasala: {
    etiqueta: "Reto", muestra: "publica", turno: { rol: "Va primero" }, segundos: 60,
    pasos: [
      "Se juega en equipos o todos contra el reloj, con vasos llenos de agua.",
      "Lean el reto de la pantalla: hay que llevar o pasar el agua como dice, sin tirarla.",
      "Al acabarse el tiempo, se mide cuánta agua quedó en el vaso.",
    ],
    puntos: ["El equipo o la persona con más agua: +3", "Segundo lugar: +1"],
    castigo: { exterior: "Quien tiró más agua se echa encima lo que quedó en su vaso", interior: `Quien tiró más agua seca el piso ${BEBE}` },
    material: ["Vasos de plástico", "Agua", "Toalla", "Platos desechables"],
  },
  "el-mantel": {
    etiqueta: "Reto", muestra: "publica", turno: { rol: "Jala" }, segundos: 15,
    pasos: [
      "Pongan sobre la mesa un mantel liso y encima lo que dice la pantalla (solo vasos o cosas de plástico).",
      "Al que le toca jala el mantel de un tirón, sin que se caiga nada.",
      "Si algo se cae al suelo, falló.",
    ],
    puntos: ["Sin que se caiga nada: +2", "Si quedó todo parado: +1 extra"],
    castigo: { contacto: true, exterior: "Si se cayó algo, recoge todo y le revientan un globo con agua", interior: `Si se cayó algo, recoge todo ${BEBE}` },
    material: ["Mantel liso o tela sin costuras", "Vasos de plástico"],
  },
  // Elías, 29 nov: «no deben decir una palabra de una saga, por ejemplo Scooby Doo y si alguien dice Shaggy pierde».
  "palabra-prohibida": {
    etiqueta: "Saga", muestra: "prohibida", segundos: 120,
    pasos: [
      "La pantalla enseña una saga, una serie o un tema. Todos platican de eso: personajes, escenas, chismes.",
      "El administrador ve en su celular la palabra prohibida, la más obvia de esa saga. Nadie más la sabe y él solo arbitra.",
      "Quien diga la palabra prohibida pierde: el administrador grita «¡La dijiste!» y toca «Mostrar respuesta».",
      "Si nadie la dice antes de que acabe el cronómetro, se destapa y gana la mesa.",
    ],
    puntos: ["Quien la dijo: −2", "Si nadie la dijo en el tiempo: +1 a todos los que platicaron"],
    castigo: { contacto: true, exterior: "Quien la dijo recibe un globo con agua en la espalda", interior: `Quien la dijo habla como el personaje de la palabra hasta la siguiente ronda ${BEBE}` },
    material: ["Globos con agua (exterior)"],
  },
  // Elías, 29 nov: «varios se sientan y el que se ría de los chistes pierde; doble sentido, sarcásticos, etc. según el nivel».
  // El nivel es la Temperatura (mazo ligado en EJE_DE_MAZO): Frío absurdos, Caliente sarcásticos, Extremo doble sentido.
  "no-te-rias": {
    etiqueta: "Chiste", muestra: "mitad", segundos: 30,
    pasos: [
      "Todos se sientan en círculo, mirándose a la cara. El administrador cuenta el chiste que sale en la pantalla.",
      "El remate solo lo ve él en su celular: lo dice con cara seria y luego toca «Mostrar respuesta».",
      "Nadie puede reírse, sonreír ni enseñar los dientes. Quien se ría pierde la ronda.",
      "Siguiente chiste, hasta que solo quede uno sin reírse.",
    ],
    puntos: ["Quien se ríe: −1", "Quien aguanta toda la ronda sin reírse: +1"],
    castigo: { contacto: true, exterior: "Quien se rió recibe un globo con agua en la espalda", interior: `Quien se rió cuenta un chiste propio; si nadie se ríe, ${BEBE.slice(2)}` },
    material: ["Globos con agua (exterior)"],
  },
  // Navidad en familia (22 dic 2026): aptos para niños. Sin trago ni contacto en el castigo; solo salen en temporada.
  "mimica-navidad": {
    etiqueta: "Mímica", muestra: "pantalla", turno: { rol: "Actúa", segundo: "Adivina de espaldas" }, segundos: 60,
    pasos: [
      "Quien adivina se para de espaldas a la pantalla. En equipos, los dos son del mismo equipo.",
      "Toquen «Mostrar en la pantalla»: sale la película, el personaje o la acción completa, y quien actúa la hace sin hablar ni hacer sonidos.",
      "Quien adivina ya puede voltear a ver a quien actúa, nunca a la pantalla. Si le atina, toquen «Siguiente mímica» hasta que se acabe el tiempo.",
    ],
    puntos: ["+1 al equipo (o a los dos) por cada una adivinada"],
    castigo: { exterior: "Si nadie lo adivinó, canta un pedazo de villancico", interior: "Si nadie lo adivinó, canta un pedazo de villancico" },
    material: [],
  },
  // Dibujar y adivinar, con nombre propio (Elías, 24 dic 2026).
  dibujalo: {
    etiqueta: "Dibujo", muestra: "tapada", escena: "dibujo", turno: { rol: "Dibuja" }, segundos: 60,
    pasos: [
      "A quien le toca ve en secreto una palabra o una acción de Navidad.",
      "La dibuja en la pantalla (o en una hoja), sin letras, sin números y sin hablar.",
      "Su equipo la adivina antes de que se acabe el tiempo. Sin equipos, adivina quien sea.",
    ],
    puntos: ["+1 al equipo por cada dibujo adivinado", "Sin equipos: +1 a quien dibujó y +1 a quien adivinó"],
    castigo: { exterior: "Si nadie lo adivinó, firma su obra y la presume como en un museo", interior: "Si nadie lo adivinó, firma su obra y la presume como en un museo" },
    material: ["Hoja y plumón, si prefieren dibujar en papel"],
  },
  // Los retos de Fiesta en Vivo, actuados por los personajes (content/fiestaVivo.ts); se hacen en la mesa de verdad.
  "globos-vasos": {
    etiqueta: "Reto", muestra: "publica", escena: "mesa", segundos: 60,
    pasos: [
      "Los personajes enseñan el reto en la pantalla. Pongan los vasos, los globos o las pelotas en su mesa.",
      "Pasa una persona por equipo. Cuando estén listos, arranquen el cronómetro.",
      "Gana quien termine primero o quien lleve más al acabar el tiempo.",
    ],
    puntos: ["+1 al equipo o a la persona que gana el reto"],
    castigo: { exterior: "Quien pierde recoge los vasos para el siguiente reto", interior: "Quien pierde recoge los vasos para el siguiente reto" },
    material: ["Vasos de plástico", "Globos", "Pelotas de ping-pong"],
  },
  tararea: {
    etiqueta: "Villancico", muestra: "tapada", turno: { rol: "Tararea" }, segundos: 45,
    pasos: [
      "Al que le toca ve en su celular el nombre de una canción de Navidad.",
      "La tararea («na na na», «mmm») sin decir ni una palabra de la letra. Los demás adivinan cuál es.",
    ],
    puntos: ["+1 a quien tararea si la adivinan", "+1 a quien la adivinó"],
    castigo: { exterior: "Si nadie la adivinó, baila como reno 10 segundos", interior: "Si nadie la adivinó, baila como reno 10 segundos" },
    material: [],
  },
  congelados: {
    etiqueta: "Pose", muestra: "publica", segundos: 30,
    pasos: [
      "Pon música navideña. Todos bailan mientras suena.",
      "El anfitrión para la música: todos se congelan en la pose que sale en la pantalla.",
      "Quien se mueva o se ría sale de esa ronda. Vuelve la música y sale otra pose.",
    ],
    puntos: ["+1 a quien aguanta toda la ronda congelado", "+1 extra a la mejor pose (la elige el anfitrión)"],
    castigo: { exterior: "El primero en moverse dice «jo, jo, jo» con voz de Santa", interior: "El primero en moverse dice «jo, jo, jo» con voz de Santa" },
    material: ["Música navideña"],
  },
  "momia-navidena": {
    etiqueta: "Reto", muestra: "publica", segundos: 90,
    pasos: [
      "Hagan equipos (con dos personas, uno envuelve y el otro es la momia; luego cambian). Es momia quien SE OFREZCA, nadie va a la fuerza.",
      "Al empezar el tiempo, su equipo lo envuelve en papel de baño como dice la pantalla: sobre la ropa y nunca en la cara.",
      "Al acabarse el tiempo, todos sueltan el papel. Los demás votan cuál quedó mejor.",
    ],
    puntos: ["+2 al equipo con la momia más votada", "+1 al equipo que no rompió el papel"],
    castigo: { exterior: "El equipo que perdió recoge todo el papel", interior: "El equipo que perdió recoge todo el papel" },
    material: ["Un rollo de papel de baño por equipo"],
  },
  "galleta-frente": {
    etiqueta: "Reto", muestra: "publica", segundos: 60,
    pasos: [
      "Cada quien se pone una galleta (o un malvavisco) en la frente, con la cabeza hacia atrás.",
      "Sin usar las manos, solo moviendo la cara, la tiene que llevar hasta la boca, como dice la pantalla.",
      "Si se cae, la vuelve a poner en la frente y sigue.",
    ],
    puntos: ["+2 al primero que se la come", "+1 a todos los que lo logran antes de que acabe el tiempo"],
    castigo: { exterior: "El último hace una cara chistosa para la foto", interior: "El último hace una cara chistosa para la foto" },
    material: ["Galletas o malvaviscos (uno por persona y unos de repuesto)"],
  },
};

export const IDS_RISA = Object.keys(RISA);
export const esRisa = (juegoId: string | undefined) => !!juegoId && juegoId in RISA;
