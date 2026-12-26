// Lo que dice Don ALVur en los minijuegos (Documento Maestro 1.3.1: albur con respeto y sin humillar). Solo textos y reglas.
// Comenta hechos del marcador. Nunca habla del cuerpo ni invita a tomar. «p» marca las del tono pícaro y «n» las de temporada navideña.
// Se escriben sin género para {nombre}: puede ser cualquiera.

import { GRABADAS } from "./narradorVoz";
import { frasesJuego, type MomentoFraseJuego } from "./narradorJuegos";

export type MomentoFin = "gana" | "ultimo" | "empate" | "nadieDigno" | "copa";
export type MomentoRonda = "remontada" | "punta" | "parejos" | "trampa" | "adelantado" | "nadieDispara" | "todosCaen" | "estrella";
export type JuegoTv = "bala" | "desenfunda" | "martillazo" | "alto" | "paracaidas" | "cuarto" | "piso";
/** Los que hablan de alguien: jugando solo, si ese alguien es quien juega, se le habla de tú. */
export type MomentoTu = "remontada" | "punta" | "trampa" | "adelantado" | "estrella" | "gana" | "ultimo" | "copa";
/** Mientras se juega: por un golpe, por una caída, o de relleno. */
export type MomentoVivo = "vivo-golpe" | "vivo-cae" | "vivo-dato" | "vivo-canto" | "vivo-charla";
/** Juegos navideños en persona: lo que pasa en la ronda, y lo propio de cada juego mientras se juega. Todavía sin grabar. */
export type MomentoNavidad = "nav-ronda" | "nav-arranca" | "nav-ultimos" | "nav-tiempo" | "nav-punto" | `nav-${"regalos" | "mimica-navidad" | "dibujalo" | "globos-vasos" | "tararea" | "congelados" | "momia-navidena" | "galleta-frente"}`;
/** Los demás juegos de mesa y físicos en la pantalla de todos: lo que pasa en la ronda y lo propio de cada mecánica. Sin grabar. */
export type MomentoMesa = `mesa-${"ronda" | "arranca" | "ultimos" | "tiempo" | "todos" | "revela" | "punto" | "puntos" | "varios" | "relleno" | "impostor" | "aldeanos" | "trivia" | "verdad" | "fisico" | "tablero"}`;
export type Momento = MomentoFin | MomentoRonda | MomentoVivo | MomentoNavidad | MomentoMesa | `${MomentoTu}-tu` | `regla-${JuegoTv}` | "saludo";
/** v y d: su audio y lo que dura en segundos, si está grabada. */
export interface Frase { t: string; p?: true; n?: true; v?: string; d?: number }
const f = (...t: string[]): Frase[] => t.map(x => ({ t: x }));
const p = (...t: string[]): Frase[] => t.map(x => ({ t: x, p: true as const }));
const n = (...t: string[]): Frase[] => t.map(x => ({ t: x, n: true as const }));

export const FRASES: Record<Momento, Frase[]> = {
  "vivo-golpe": [], "vivo-cae": [],
  "vivo-dato": f("Las nutrias duermen agarradas de la mano. Ustedes ni se pasan la sal.", "Los cuervos no olvidan una cara. Mi cuñada tampoco.", "La jirafa tiene en el cuello los mismos huesos que usted. Nomás que mejor aprovechados.", "El pulpo tiene tres corazones y ni así contesta los mensajes.", "El colibrí vuela pa' atrás. Mi camioneta también, pero sin querer.", "La miel no se echa a perder. El que se echa a perder es uno.", "No hay dos cebras con las mismas rayas. Se fijan más que en los uniformes de la escuela.", "La vaca tiene un estómago con cuatro partes. Igual que mi compadre en las bodas.", "El caracol puede dormir como tres años. Ya sé a quién me recuerda.", "Las abejas bailan pa' decir dónde está la comida. Aquí nomás gritan.", "La luna se va alejando poquito a poquito, como los que deben.", "El avestruz tiene el ojo más grande que el cerebro. Sin indirectas."),
  "vivo-canto": [...f("De la sierra vengo, señores, cansado de tanto andar; me dijeron que había juego, ¡pónganse a jugar!", "Pasé ayer por tu casa y me aventaste un limón. Me cayó dentro del caldo, ¡y qué bueno está el sazón!", "Que perder no duele nada, eso dice el que ganó; al que le duele hasta el hueso es a este que perdió.", "Mi caballo ya no corre, mi gallo ya no cantó; pregúntenles a los viejos cuál de los dos era yo.", "Arriba de aquel cerrito tengo un puesto de elote; al que pierda esta partida le tocan puros olotes.", "Al que nace pa' tamal del cielo le caen hojas; al que nace pa' jugar ni la suerte se le enoja.", "Una vieja y un viejito se cayeron en un pozo; y la viejita decía: «¡qué viejito tan sabroso!»", "Échenle leña a la lumbre y chile al chicharrón, que esta partida se gana con maña y con corazón.", "Tengo una vaca lechera, pero no es vaca cualquiera: cuando pierde la partida me patea la escalera.", "Ya se va el último burro, ya se fue por el camino; el que llegue de último, que se traiga al vecino.", "Una rana en el pantano le decía a su comadre: «no me enseñe a brincar, que brinco como mi madre»."), ...p("En la puerta de mi casa tengo un palo de limón; el que se arrima a la sombra ya no sale, patrón.")],
  "vivo-charla": [...f("Yo una vez gané un torneo. De comer. Pero lo gané.", "Me pidieron que fuera imparcial. Me salió caro el favor.", "Mi compadre dice que el secreto es respirar. Por eso ronca.", "Si van perdiendo, pónganse contentos. Es más barato que enojarse.", "Traigo este sombrero porque adentro guardo los chistes buenos.", "A mí me contrataron por la voz. Por la cara no iba a ser.", "Tengo un gallo que juega mejor, pero no lo dejan entrar.", "En mis tiempos jugábamos con un bote y una piedra. Y la piedra hacía trampa.", "¿Alguien pidió pizza? No, nomás pregunto. Con hambre.", "Los veo muy unidos. ¿Quién debe dinero?", "No es que yo sepa mucho. Es que ustedes saben poquito.", "Mi señora dice que hablo de más. Llevo media hora contestándole."), ...p("Tranquilos, que lo bueno entra despacito. La confianza, digo.", "Agárrenlo bien, con las dos manos. El control, ¿qué pensaron?")],
  saludo: [],
  // ---------- Juegos navideños en persona ----------
  "nav-ronda": f("¿Quién sigue? No se hagan, que los estoy viendo.", "Otra ronda. El que se esconda en el baño también juega.", "Acomódense, que esto se va a poner bueno.", "Pásenle, pásenle, que no muerde.", "Siguiente ronda. Suelten el ponche tantito."),
  "nav-arranca": f("¡Ya corre el tiempo, y corre más que yo!", "¡Arrancan! Con ganas, que es Navidad.", "¡Échenle, que el reloj no espera a nadie!", "¡Fuera! Digo… ¡empiecen!", "¡Se soltó el reloj! Muévanse."),
  "nav-ultimos": f("¡Diez segundos! ¡Córranle!", "¡Ya se acaba, ya se acaba!", "¡Últimos segundos! ¡Con todo!", "¡Apúrenle, que se enfría la cena!"),
  "nav-tiempo": f("¡Tiempo! Suelten todo.", "¡Se acabó! Manos arriba.", "¡Tiempo! El que siga, lava los trastes.", "¡Alto ahí! Ya no cuenta."),
  "nav-punto": f("¡Punto! Anótenlo antes de que lo discutan.", "¡Eso! Hasta el pavo aplaudió.", "Punto bien ganado. O bien robado, no vi.", "¡Va para arriba el marcador!", "¡Punto! Y todavía falta el postre."),
  "nav-regalos": f("Agarren bien su regalo, que aquí hay mucha mano larga.", "Ese regalo ya tiene más dueños que mi camioneta.", "No se encariñen, que todavía se los roban.", "Si suena a calcetines, son calcetines."),
  "nav-mimica-navidad": f("¿Eso es un reno o un calambre?", "Sin hablar. Los ruiditos también cuentan.", "Con más ganas, que parece que espera el camión.", "¡Díganle algo, aunque sea mentira!", "Yo ya supe qué es. No les voy a decir."),
  "nav-dibujalo": f("¿Es un reno o una mesa con cuernos?", "Picasso empezó igual. Bueno, no.", "Más grande, que la abuelita trae lentes.", "Se vale borrar. Se vale llorar.", "¿Eso qué es? ¡Griten lo que sea!"),
  "nav-globos-vasos": f("Pulso de cirujano, no de licuadora.", "¡Con calma, que los vasos se huelen el miedo!", "Si se cae, se levanta. Como en la vida.", "Respire. El globo no muerde.", "Esa torre está más chueca que mi compadre."),
  "nav-tararea": f("¡Qué voz! Ya lloró el perro del vecino.", "Sin letra, que esa sí me la sé.", "Esa suena en todos los mercados.", "Afina o desafina, pero no pares."),
  "nav-congelados": f("¡Bailen, que ahorita los congelo!", "Más duros que tamal de ayer.", "Vi una pestaña moverse. Una.", "Ni respiren. Bueno, poquito."),
  "nav-momia-navidena": f("Más papel, que se le ve el suéter.", "En la cara no, que luego no sale en la foto.", "Quedó como tamal bien amarrado.", "¡Denle vueltas, no besos!"),
  "nav-galleta-frente": f("La galleta tiene su propia opinión.", "Haga caras, que nadie lo va a olvidar.", "Va por el ojo. Mala ruta.", "Con la nariz también se empuja."),
  // ---------- Los demás juegos, en la pantalla de todos ----------
  "mesa-ronda": f("Otra ronda. Acomódense, que apenas voy calentando.", "¿Listos? No importa, ya empezó.", "Va de nuevo. Lo de antes ya se olvidó. Yo no.", "Siguiente ronda. Se aceptan milagros.", "Va otra. Pónganse abusados."),
  "mesa-arranca": f("¡Ya corre el tiempo! No me vean a mí.", "¡Arrancan! Con ganas, que no es trámite.", "¡Empiecen, que el reloj cobra por minuto!", "¡Se soltó el reloj! Agárrenlo."),
  "mesa-ultimos": f("¡Diez segundos! ¡Muévanse!", "¡Se acaba el tiempo y la paciencia!", "¡Últimos segundos! Ahora sí, en serio.", "¡Córranle, que cierro la tienda!"),
  "mesa-tiempo": f("¡Tiempo! Lo hecho, hecho está.", "¡Se acabó! Manos donde las vea.", "¡Tiempo! Ya no se vale ni respirar.", "¡Hasta ahí! No insistan."),
  "mesa-todos": f("Ya están todos. Ahora vienen las consecuencias.", "Contestaron todos. Qué obedientes, sospechoso.", "Completos. Vamos a ver quién la regó.", "Ya quedó. No se arrepientan tan pronto."),
  "mesa-revela": f("A ver, a ver… ¿qué tenemos aquí?", "Se destapó la olla.", "Miren nada más. Yo no digo nombres.", "Ahí está la verdad. Discútanla con calma."),
  "mesa-punto": f("¡Punto para {nombre}! Apúntenlo.", "Un punto para {nombre}. Se lo ganó sudando.", "{nombre} suma uno. Vigílenle las manos.", "¡Uno más para {nombre}! Ya va agarrando vuelo."),
  "mesa-puntos": f("¡{otro} puntos para {nombre}! Qué abuso.", "{nombre} se lleva {otro} puntos y ni saluda.", "¡{otro} puntos! {nombre} no vino a jugar, vino a cobrar.", "Van {otro} para {nombre}. Yo nada más cuento."),
  "mesa-varios": f("Hay puntos para varios. Hoy ando generoso.", "Suman varios. Repartidos, como buen pan.", "Se mueve el marcador. No parpadeen.", "Puntos para más de uno. No se peleen."),
  "mesa-relleno": f("Piénsenle, pero que se note.", "Silencio… huele a cerebro quemándose.", "Con calma. Bueno, no tanta.", "Yo ya me sé el final. Está bueno.", "Alguien aquí está haciendo cara de que sabe.", "Sin presión. Nada más los vemos todos."),
  "mesa-impostor": f("Alguien aquí está mintiendo. Y sonríe muy bonito.", "Miren las manos. Las manos no saben mentir.", "Quien habla mucho, algo esconde. Yo hablo mucho.", "Desconfíen. Hasta del que trajo la botana.", "Esa cara de inocente no se la cree ni su mamá."),
  "mesa-aldeanos": f("El pueblo está muy callado. Mala señal.", "En este pueblo hasta el gato tiene coartada.", "Cierren bien la puerta. Y la ventana.", "Alguien aquí durmió muy poco anoche.", "Acusen con educación, que somos vecinos."),
  "mesa-trivia": f("Esa me la sé. Bueno, me la soplaron.", "La primera que se te ocurra. O la otra.", "En mi rancho esa la contestan los niños.", "Si no la sabes, contesta con seguridad.", "No se vale preguntarle al celular."),
  "mesa-verdad": f("La verdad libera. El reto, avergüenza.", "Aquí se dicen cosas que no salen de la sala.", "Piénsale bien, que tengo buena memoria.", "Se vale reír. Se vale arrepentirse, no.", "Eso que vas a contar, ya lo sospechábamos."),
  "mesa-fisico": f("Con cuidado, que los muebles no juegan.", "Más ganas, que parece junta de lunes.", "Así mero. Con estilo y sin seguro.", "Hagan espacio, que viene lo bueno.", "Si se cae alguien, primero la foto."),
  "mesa-tablero": f("Tira con fe, que el dado huele el miedo.", "En este tablero nadie está a salvo.", "Avanza con cuidado. O sin cuidado, es más divertido.", "Una casilla cambia todo. Pregúntenle a mi primo.", "Las monedas van y vienen. Más se van."),
  // ---------- Reglas: qué hacer, en una línea ----------
  "regla-bala": [...f("Salta cuando llegue la bala. Ni antes ni después, que no es camión para alcanzarla.", "Viene la bala y tú saltas. Como cuando ves la chancla volar.", "Brinca a tiempo. La bala no trae frenos ni seguro."), ...p("Brinca cuando la veas llegar. Ya que pasó, ni para qué."), ...n("Salta la bala como quien esquiva la pregunta: «¿y para cuándo la boda?»")],
  "regla-desenfunda": [...f("Dispara con el ¡YA! Si te adelantas, quedas fuera, como quien aplaude antes de tiempo.", "Quietos hasta el ¡YA! Sí, tú también. Ya te vi el dedo.", "Voy a decir puras mentiras hasta que diga ¡YA!"), ...p("Aguántense hasta el ¡YA! Terminar antes de tiempo aquí se castiga."), ...n("Quietos hasta el ¡YA!, como con la cena: nadie toca nada todavía.")],
  "regla-martillazo": [...f("Dale al botón cuando se cierre el aro. El tachado no se toca, como la sala de las visitas.", "Botón correcto, momento exacto. Si le das a todos, el martillo se ofende.", "El martillo elige a quien le atina. A mí me dijo que luego me llamaba."), ...p("Agárrenlo con ganas y suéltenlo a tiempo. Hablo del botón."), ...n("Atínale al aro y levantas el martillo. Pesa menos que el recalentado.")],
  "regla-alto": [...f("En verde corres. En rojo, estatua, como cuando preguntan quién lava los trastes.", "Suelta en rojo. El vigilante ve más que tía en ventana.", "Verde, corre. Rojo, ni parpadees. Amarillo no hay, no somos semáforo."), ...p("En verde le das con todo. En rojo te aguantas, aunque quieras seguir."), ...n("En rojo, quietos como pastorcito de nacimiento.")],
  "regla-paracaidas": [...f("Abre lo más abajo que te atrevas. El piso siempre llega puntual.", "Más cerca del piso, más puntos. En el piso, cero puntos y un chichón.", "Jala el cordón a tiempo. No hay modelo con reversa."), ...p("Mientras más bajo llegues, mejor. Nomás no se te olvide abrir."), ...n("Cae como Santa: con estilo y sin romper el techo.")],
  "regla-cuarto": [...f("Quien se quede arriba gana. Se vale empujar, como en el metro a las siete.", "Empujen con confianza, que aquí nadie levanta actas.", "Cuiden la orilla. Ya saben cómo se pone."), ...p("Pégense, empújense, pero nadie se me caiga antes de tiempo."), ...n("Empujen como si repartieran el último tamal.")],
  "regla-piso": [...f("Sale un color y corres a una losa igual. Las demás se van sin despedirse.", "Busca tu color y corre. Es como apartar lugar, pero con caída.", "El piso avisa una vez y ya. No insiste."), ...p("Encuentra tu lugar rápido, que si dudas te lo ganan."), ...n("Corre a tu color, que esto se cae como esfera con gato en casa.")],

  // ---------- Entre rondas: cortas, se leen de un vistazo ----------
  remontada: [...f("¡{nombre} resucitó! Y nosotros ya con las flores.", "{otro}, cuidado: {nombre} viene sin frenos.", "{nombre} se quitó las pesas de los pies.", "{otro}, ya te bajaron del trono. Fue {nombre}.", "¿{nombre} de líder? Revisen el control.", "{nombre} iba de adorno y ya es líder."), ...n("¡Milagro de Navidad! {nombre} va adelante.")],
  punta: [...f("{nombre} va ganando y ya se puso insoportable.", "{nombre} va adelante. Desconéctenle el control.", "Va ganando {nombre}. Alguien estornúdele.", "{nombre} va ganando. Yo tampoco lo entiendo.", "{nombre} ya está ensayando el discurso.", "Todos contra {nombre}. Yo no dije nada."), ...p("{nombre} trae ritmo. Que le dure.", "{nombre} ya le agarró el modo."), ...n("{nombre} va ganando. Alguien escóndale el ponche.")],
  parejos: [...f("Van tan parejos que parecen fila de tortillas.", "Empate. Qué bonito, qué tenso.", "Parejos arriba. Huele a pleito familiar.", "Van iguales. Alguien finja un calambre."), ...p("Van pegaditos. Que corra el aire."), ...n("Van parejos, como tíos por el último romerito.")],
  trampa: [...f("Decía que no, {nombre}. Con tache y todo.", "{nombre} también abre los correos raros.", "Era trampa. {nombre} firmó sin leer.", "{nombre} vio «no tocar» y lo tomó personal.", "Gracias, {nombre}. Alguien tenía que caer."), ...p("{nombre} no pudo aguantarse las ganas de tocar."), ...n("{nombre} también sacude los regalos ajenos.")],
  adelantado: [...f("{nombre}, eso fue un estornudo, no un ¡YA!", "{nombre} se va antes de que pongan el semáforo.", "Con calma, {nombre}. No regalan nada.", "{nombre} aplaude entre canciones, seguro.", "{nombre} oye voces. Y le dicen ¡YA!"), ...p("{nombre} acabó antes de empezar. Pasa."), ...n("{nombre} ya abrió su regalo, ¿verdad?")],
  nadieDispara: [...f("¿Hola? ¿Se cayó el internet?", "Dije ¡YA! ¿Se los mando por carta?", "Parecen foto de generación.", "Qué duelo tan respetuoso."), ...n("Quietos todos. Ya les ganó la cena.")],
  todosCaen: [...f("Se fueron todos. ¿Dije algo?", "Ganó el vacío. Muy buen jugador.", "Todos abajo, como mis acciones.", "¡Qué unidos! Hasta para caerse."), ...n("Cayeron todos, como piñata con hambre.")],
  estrella: [...f("{nombre}, el paracaídas venía incluido.", "{nombre} revisó el piso. Sí está duro.", "{nombre} aterrizó con toda la cara.", "{nombre} dejó un hoyo. Lo descontamos.", "El piso pregunta por {nombre}. Se conocieron."), ...p("{nombre} esperó tanto que ya para qué abría."), ...n("{nombre} cayó como Santa sin reno.")],

  // ---------- Al terminar ----------
  gana: [...f("¡Ganó {nombre}! Prepárense, lo va a contar hasta en la fila del banco.", "¡{nombre}! Que alguien le quite el control antes de que pida estatua.", "Ganó {nombre}. El premio es presumir. No hay presupuesto para más.", "¡{nombre}! Hoy juega así y mañana no encuentra las llaves.", "Gana {nombre}. Los demás participaron, que también es bonito.", "¡{nombre}! Que revisen el VAR, porque ni yo me la creo.",
    "Ganó {nombre}. Ya era justo, tantos años practicando en la baraja del tío.", "{nombre} gana y se retira en la cima. Mentira, viene otra.", "¡{nombre}! Con esto ya puede poner «gamer» en su currículum.", "Victoria de {nombre}. Los demás, a revisar si su control tenía pilas."),
    ...p("{nombre} llegó, metió segunda y no soltó la palanca.", "Ganó {nombre}. Los demás se quedaron con las ganas.", "{nombre} se la llevó completa y sin quejarse.", "Así se hace, {nombre}: con maña y sin prisa."),
    ...n("¡Ganó {nombre}! Le toca primera ronda de recalentado.", "¡{nombre}! Su regalo es ganar, así que ya no le compren nada.", "Ganó {nombre}. Los demás lavan los trastes. Yo no hice las reglas. Bueno, sí.")],
  ultimo: [...f("{nombre} quedó al final, pero con una dignidad preciosa.", "{nombre} jugó con los ojos cerrados, ¿verdad? Díganme que sí.", "Un aplauso para {nombre}, que nos hizo sentir buenos a todos.", "{nombre} dice que su control no servía. Su control dice otra cosa.", "{nombre} viene llegando. Guárdenle un lugar.", "{nombre} ganó… empezando a contar desde abajo.",
    "{nombre} no perdió: está coleccionando experiencias.", "A {nombre} le tocó el control de prestado, el que no está conectado.", "{nombre} pide revancha. Y un vaso de agua, por el susto.", "Tranquilidad, {nombre}: peor me fue a mí, que vivo en una tele."),
    ...p("{nombre} llegó al final, pero llegó con gusto.", "{nombre} se fue despacito, que así se disfruta más."),
    ...n("{nombre} va al final. Compensen con doble postre.", "{nombre}, tranquilidad: los trastes no se van a lavar solos.")],
  empate: [...f("Empate. Se arregla como en casa: gritando.", "¡Empate! Corten la corona a la mitad. ¿Quién trae segueta?", "Empataron. Desempaten con piedra, papel o tijera, como la gente seria.", "Empate. Tanto brinco para quedar igual.", "Empate. A partir de aquí ya no son familia, son rivales.", "Quedaron iguales. Yo ya me quería ir, pero ni modo: otra.", "¡Empate! El trofeo se queda conmigo, por seguridad.", "Empate técnico. El técnico soy yo y no sé qué hacer."),
    ...p("Terminaron al mismo tiempo. Eso no se ve seguido.", "Empate. Arréglenlo entre ustedes, con cariño."),
    ...n("Empate. Quien parta mejor el pavo, desempata.")],
  nadieDigno: [...f("Nadie pudo. El martillo pide vacaciones.", "Nadie fue digno. Lo voy a usar de tope para la puerta.", "Ni se movió. ¿Alguien probó pidiéndoselo por favor?", "Cero dignos. Llamen a la señora de los tamales, ella sí carga."), ...n("Nadie lo movió. Le pongo una esfera y pasa por adorno.")],
  copa: [...f("¡La Copa es de {nombre}! Se aceptan reverencias y préstamos.", "¡{nombre} gana la Copa! Ya no va a caber por la puerta de tanto orgullo.", "¡Copa para {nombre}! Es prestada, y sí le conté las piedritas.", "¡{nombre}! Tanto juego y tanto grito, y los vecinos ya saben su nombre."), ...p("{nombre} aguantó hasta el último juego. Eso se respeta."), ...n("¡La Copa es de {nombre}! Sirve para el ponche, no me pregunten cómo sé.")],

  // ---------- De tú, jugando solo ----------
  "remontada-tu": f("¡Resucitaste! Yo ya traía las flores.", "¿Tú, de líder? Ya vi todo.", "Ibas de adorno y ya vas ganando.", "Los rebasaste sin direccional."),
  "punta-tu": [...f("Vas ganando. No lo arruines, que te conozco.", "Vas adelante. Actúa normal.", "Vas ganando. Yo tampoco lo entiendo.", "Ya te vi ensayando el discurso."), ...p("Ya le agarraste el modo. Que te dure.")],
  "trampa-tu": f("Decía que no. Con tache y todo.", "Tú también abres los correos raros.", "Firmaste sin leer, ¿verdad?", "Viste «no tocar» y aceptaste el reto."),
  "adelantado-tu": [...f("Eso fue un estornudo, no un ¡YA!", "Con calma. No regalan nada.", "¿Oyes voces? ¿Te dicen ¡YA!?", "Tú aplaudes entre canciones, seguro."), ...p("Acabaste antes de empezar. Pasa.")],
  "estrella-tu": f("El paracaídas venía incluido, ¿eh?", "¿Y el piso? ¿Durito?", "Dejaste un hoyo. Te lo descuento.", "Aterrizaste con toda la cara."),
  "gana-tu": [...f("¡Ganaste! Y sin testigos. Nadie te lo va a creer.", "¡Ganaste! Le ganaste a la máquina. Hoy sí se tiende la cama sola.", "¡Ganaste! El premio es presumir. No hay presupuesto para más.", "Ganaste. Mañana no vas a encontrar las llaves, pero hoy ganaste.", "¡Ganaste! Ya puedes poner «gamer» en tu currículum.", "Ganaste. Los rivales piden que les revise los cables."), ...p("Así se hace: con maña y sin prisa.")],
  "ultimo-tu": [...f("Último lugar, pero con una dignidad preciosa.", "¿Jugaste con los ojos cerrados? Dime que sí.", "Revisé tu control. Funciona. Lo siento.", "Ganaste… empezando a contar desde abajo.", "Nadie te vio perder. Bueno, yo, y soy bien comunicativo.", "Tranquilidad: peor me fue a mí, que vivo en una pantalla."), ...p("Llegaste al final, pero con gusto.")],
  "copa-tu": f("¡La Copa es tuya! Se aceptan reverencias.", "¡Ganaste la Copa! Ya no vas a caber por la puerta.", "¡Copa para ti! Es prestada, y sí le conté las piedritas."),
};

for (const { m, ...x } of GRABADAS) FRASES[m as Momento].push(x);

/** La versión de tú de un momento, si la tiene. */
export const deTu = (m: Momento): Momento => (`${m}-tu` in FRASES ? `${m}-tu` as Momento : m);

export type Usadas = Record<string, number[]>;
/** Memoria compartida por la app y las páginas de minijuegos. */
export interface MemoriaNarrador {
  version: 1;
  grupos: Record<string, string[]>;
  recientes: { id: string; at: number }[];
}
export const CLAVE_MEMORIA_NARRADOR = "alv-narrador-memoria-v1";
const VENTANA_RECIENTE_MS = 20 * 60 * 1000;
const memoriaVacia = (): MemoriaNarrador => ({ version: 1, grupos: {}, recientes: [] });

/** Lee memoria local compartida; valida tipos, fechas y topes antes de usarla. */
export function leerMemoriaNarrador(crudo: string | null, ahora = Date.now()): MemoriaNarrador {
  try {
    const x = JSON.parse(crudo ?? "null") as Partial<MemoriaNarrador> | null;
    if (!x || x.version !== 1 || !x.grupos || typeof x.grupos !== "object" || !Array.isArray(x.recientes)) return memoriaVacia();
    const grupos: Record<string, string[]> = {};
    for (const [grupo, ids] of Object.entries(x.grupos).slice(-100)) {
      if (grupo.length > 100 || !Array.isArray(ids)) continue;
      grupos[grupo] = [...new Set(ids.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 180))].slice(-100);
    }
    const recientes = x.recientes.filter((r): r is { id: string; at: number } => !!r && typeof r.id === "string" && r.id.length <= 180 && Number.isFinite(r.at) && r.at <= ahora && ahora - r.at < VENTANA_RECIENTE_MS).slice(-300);
    return { version: 1, grupos, recientes };
  } catch { return memoriaVacia(); }
}

/** Selecciona por grupo sin repetirlo hasta agotarlo y evita frases usadas en los últimos 20 min. */
export function elegirIdNarrador(grupo: string, ids: readonly string[], memoria: MemoriaNarrador, ahora = Date.now(), azar: () => number = Math.random): { id: string; memoria: MemoriaNarrador } | null {
  if (!ids.length) return null;
  const anteriores = memoria.grupos[grupo] ?? [];
  const disponibles = ids.filter(id => !anteriores.includes(id));
  const porGrupo = disponibles.length ? disponibles : [...ids];
  const recientes = new Set(memoria.recientes.map(x => x.id));
  const queNoRepiten = porGrupo.filter(id => !recientes.has(id));
  const elegibles = queNoRepiten.length ? queNoRepiten : porGrupo;
  const indice = Math.min(elegibles.length - 1, Math.max(0, Math.floor(azar() * elegibles.length)));
  const id = elegibles[indice]!;
  return {
    id,
    memoria: {
      version: 1,
      grupos: { ...memoria.grupos, [grupo]: disponibles.length ? [...anteriores, id].slice(-100) : [id] },
      recientes: [...memoria.recientes.filter(x => ahora - x.at < VENTANA_RECIENTE_MS), { id, at: ahora }].slice(-300),
    },
  };
}

export const guardarMemoriaNarrador = (memoria: MemoriaNarrador): string => JSON.stringify(memoria);
/** Elige una frase propia con el mismo historial que usan la app y las páginas de minijuegos. */
export function sacarFraseJuego(id: string, momento: MomentoFraseJuego, tono: "familiar" | "picaro", navidad: boolean, memoria: MemoriaNarrador, ahora = Date.now(), azar: () => number = Math.random): { texto: string; memoria: MemoriaNarrador; fraseId: string } | null {
  const frases = frasesJuego(id, momento).map((frase, indice) => ({ frase, indice })).filter(x => (tono === "picaro" || !x.frase.p) && (navidad || !x.frase.n));
  const ids = frases.map(x => `${id}:${momento}:${x.indice}`);
  const elegida = elegirIdNarrador(`${id}:${momento}`, ids, memoria, ahora, azar);
  if (!elegida) return null;
  const indice = ids.indexOf(elegida.id);
  return { texto: frases[indice]!.frase.texto, memoria: elegida.memoria, fraseId: elegida.id };
}
/** Selección persistente para los grupos generales grabados y de texto. */
export function sacarFrasePersistente(momento: Momento, tono: "familiar" | "picaro", datos: { nombre?: string; otro?: string }, memoria: MemoriaNarrador, navidad = false, voz?: number, ahora = Date.now(), azar: () => number = Math.random): { texto: string; v?: string; memoria: MemoriaNarrador; fraseId: string } | null {
  if (voz !== undefined && momento.endsWith("-tu")) {
    const base = sacarFrasePersistente(momento.slice(0, -3) as Momento, tono, {}, memoria, navidad, voz, ahora, azar);
    if (base?.v) return base;
  }
  const todas = FRASES[momento].map((frase, indice) => ({ frase, indice })).filter(x => (tono === "picaro" || !x.frase.p) && (navidad || !x.frase.n) && (datos.nombre || !x.frase.t.includes("{nombre}")) && (datos.otro || !x.frase.t.includes("{otro}")));
  const conVoz = voz === undefined ? [] : todas.filter(x => x.frase.v && (x.frase.d ?? 0) * 1000 <= voz);
  const texto = voz === undefined ? [] : todas.filter(x => !x.frase.v);
  // Casi siempre con voz; de vez en cuando una escrita, para que las grabadas no se repitan tanto.
  const opciones = conVoz.length && texto.length ? (azar() < 0.3 ? texto : conVoz) : conVoz.length ? conVoz : todas;
  const ids = opciones.map(x => `frase:${momento}:${x.indice}`);
  const elegida = elegirIdNarrador(`frase:${momento}`, ids, memoria, ahora, azar);
  if (!elegida) return null;
  const item = opciones[ids.indexOf(elegida.id)]!.frase;
  const textoBase = item.t.replace(/\{(nombre|otro)\}/g, (_, k: "nombre" | "otro") => datos[k] ?? "");
  return { texto: item.v && datos.nombre ? `${datos.nombre}: ${textoBase}` : textoBase, v: item.v, memoria: elegida.memoria, fraseId: elegida.id };
}
/** Saca una frase sin repetir hasta que salgan todas las de ese momento. null si faltan datos para decirla.
 *  `voz`: con la voz encendida, los milisegundos que hay para hablar; busca primero una grabada que quepa (también al hablar de tú). */
export function sacarFrase(momento: Momento, tono: "familiar" | "picaro", datos: { nombre?: string; otro?: string }, usadas: Usadas, azar: () => number = Math.random, navidad = false, voz?: number): { texto: string; usadas: Usadas; v?: string } | null {
  if (voz !== undefined && momento.endsWith("-tu")) {
    const r = sacarFrase(momento.slice(0, -3) as Momento, tono, {}, usadas, azar, navidad, voz); if (r?.v) return r;
  }
  const todas = FRASES[momento].map((x, i) => ({ ...x, i })).filter(x => (tono === "picaro" || !x.p) && (navidad || !x.n) && (datos.nombre || !x.t.includes("{nombre}")) && (datos.otro || !x.t.includes("{otro}")));
  const grabadas = voz === undefined ? [] : todas.filter(x => x.v && (x.d ?? 0) * 1000 <= voz), sirve = grabadas.length ? grabadas : todas;
  if (!sirve.length) return null;
  const antes = usadas[momento] ?? [], quedan = sirve.filter(x => !antes.includes(x.i));
  // Se acabaron: vuelve a empezar, pero no con la última que dijo.
  const ultima = antes[antes.length - 1], de = quedan.length ? quedan : sirve.length > 1 ? sirve.filter(x => x.i !== ultima) : sirve;
  const x = de[Math.min(de.length - 1, Math.floor(azar() * de.length))]!;
  const dato = { nombre: datos.nombre ?? "", otro: datos.otro ?? "" };
  const texto = x.t.replace(/\{(nombre|otro)\}/g, (_, k: "nombre" | "otro") => dato[k]);
  return { texto: x.v && datos.nombre ? `${datos.nombre}: ${texto}` : texto, v: x.v, usadas: { ...usadas, [momento]: quedan.length ? [...antes, x.i] : [x.i] } };
}

/** Lo guardado entre un juego y otro no es confiable: solo pasan listas de números de momentos que existen. */
export function leerUsadas(crudo: string | null): Usadas {
  try {
    const o = JSON.parse(crudo ?? "null") as Record<string, unknown> | null, sale: Usadas = {};
    if (o && typeof o === "object") for (const k of Object.keys(FRASES)) { const l = o[k]; if (Array.isArray(l)) sale[k] = l.filter((n): n is number => Number.isInteger(n) && n >= 0).slice(-40); }
    return sale;
  } catch { return {}; }
}

/** Cada cuánto habla durante la partida: nunca dos seguidas, y si nadie se pega rellena con un dato, una copla o plática. */
export const VIVO = { descansoMs: 7000, rellenoMs: 13000, golpe: 0.35, cae: 0.75 } as const;
/** ¿Le toca hablar? `hecho`: lo que acaba de pasar, o null si solo pasó el tiempo. `callado`: ms desde que terminó de hablar. */
export function momentoVivo(hecho: "golpe" | "cae" | null, callado: number, azar: () => number = Math.random): MomentoVivo | null {
  if (callado < VIVO.descansoMs) return null;
  if (hecho) return azar() < VIVO[hecho] ? `vivo-${hecho}` : null;
  if (callado < VIVO.rellenoMs) return null;
  const r = azar(); return r < 0.4 ? "vivo-dato" : r < 0.65 ? "vivo-canto" : "vivo-charla";
}

/** Lo que pasa en una ronda navideña en persona, visto de un segundo a otro. `queda`: segundos del cronómetro, o null si no corre. */
export interface PulsoNavidad { ronda: number; crono: number; queda: number | null; puntos: string }
/** El hecho que Don ALVur comenta al pasar de un pulso a otro, o null. */
export function hechoNavidad(antes: PulsoNavidad, ahora: PulsoNavidad): "nav-ronda" | "nav-arranca" | "nav-ultimos" | "nav-tiempo" | "nav-punto" | null {
  if (ahora.puntos !== antes.puntos) return "nav-punto";
  if (ahora.ronda !== antes.ronda) return "nav-ronda";
  if (ahora.queda !== null && ahora.queda > 0 && (ahora.crono !== antes.crono || antes.queda === null)) return "nav-arranca";
  if (antes.queda === null || ahora.queda === null) return null;
  if (antes.queda > 0 && ahora.queda <= 0) return "nav-tiempo";
  return antes.queda > 10 && ahora.queda <= 10 ? "nav-ultimos" : null;
}
/** De relleno habla más seguido con el cronómetro corriendo; alterna lo del juego con datos, coplas y plática. */
export function rellenoNavidad(juego: string, corre: boolean, callado: number, azar: () => number = Math.random): Momento | null {
  if (callado < (corre ? 8000 : 16000)) return null;
  const propio = `nav-${juego}` as Momento, r = azar();
  return propio in FRASES && r < 0.45 ? propio : r < 0.65 ? "vivo-dato" : r < 0.78 ? "vivo-canto" : "vivo-charla";
}

const DE_MOTOR: Record<string, MomentoMesa> = { "rol-secreto": "mesa-impostor", aldeanos: "mesa-aldeanos", trivia: "mesa-trivia", verdadera: "mesa-trivia", mejor: "mesa-trivia", pareja: "mesa-verdad", "verdad-reto": "mesa-verdad", "turnos-cartas": "mesa-verdad", fisico: "mesa-fisico", conteo: "mesa-fisico", competencia: "mesa-fisico", tablero: "mesa-tablero" };
export interface PulsoMesa extends PulsoNavidad { revelada: boolean; faltan: number; esperados: number }
/** Lo que comenta en cualquier otro juego al pasar de un pulso a otro. Los puntos van aparte (`puntosNuevos`). */
export function hechoMesa(antes: PulsoMesa, ahora: PulsoMesa): MomentoMesa | null {
  if (ahora.puntos !== antes.puntos) return "mesa-varios";
  if (ahora.ronda !== antes.ronda) return "mesa-ronda";
  if (ahora.revelada && !antes.revelada) return "mesa-revela";
  if (!ahora.revelada && ahora.esperados > 1 && antes.faltan > 0 && ahora.faltan === 0) return "mesa-todos";
  const h = hechoNavidad(antes, ahora);
  return h === "nav-arranca" ? "mesa-arranca" : h === "nav-ultimos" ? "mesa-ultimos" : h === "nav-tiempo" ? "mesa-tiempo" : null;
}
/** De relleno en los demás juegos: más espaciado, porque se está leyendo o platicando. */
export function rellenoMesa(motor: string, corre: boolean, callado: number, azar: () => number = Math.random): Momento | null {
  if (callado < (corre ? 11000 : 20000)) return null;
  const r = azar(); return r < 0.5 ? DE_MOTOR[motor] ?? "mesa-relleno" : r < 0.7 ? "mesa-relleno" : r < 0.85 ? "vivo-dato" : r < 0.92 ? "vivo-canto" : "vivo-charla";
}
/** Quién sumó entre dos marcadores: uno solo se dice con nombre y cuánto; varios, en general; nadie (o restas), null. */
export function puntosNuevos(antes: Record<string, number>, ahora: Record<string, number>): { momento: "mesa-punto" | "mesa-puntos" | "mesa-varios"; id?: string; cuantos?: number } | null {
  const suben = Object.keys(ahora).map(id => ({ id, d: ahora[id]! - (antes[id] ?? 0) })).filter(x => x.d > 0);
  if (!suben.length) return null;
  if (suben.length > 1) return { momento: "mesa-varios" };
  return { momento: suben[0]!.d === 1 ? "mesa-punto" : "mesa-puntos", id: suben[0]!.id, cuantos: suben[0]!.d };
}

export interface Puesto { id: string; puntos: number }
/** Qué contar entre rondas según el marcador de antes y el de ahora (de mayor a menor). `antes` vacío: primera ronda. */
export function momentoDeRonda(antes: Puesto[], ahora: Puesto[]): { momento: "remontada" | "punta" | "parejos"; id?: string; otro?: string } | null {
  const [a, b] = ahora;
  if (!a || !b || a.puntos <= 0) return null;
  if (a.puntos === b.puntos) return { momento: "parejos" };
  const lider = antes[0], lugar = antes.findIndex(x => x.id === a.id);
  if (lider && lugar > 0 && lider.puntos > antes[lugar]!.puntos && lugar >= Math.max(1, Math.floor(antes.length / 2))) return { momento: "remontada", id: a.id, otro: lider.id };
  return { momento: "punta", id: a.id };
}

/** Qué contar al terminar: quién ganó y, con 3 o más, quién quedó hasta atrás (si fue uno solo). */
export function momentosDelFin(ranking: { id: string; lugar: number }[]): { momento: "gana" | "empate" | "ultimo"; id?: string }[] {
  const uno = ranking.filter(r => r.lugar === 1); if (!uno.length) return [];
  const peor = Math.max(...ranking.map(r => r.lugar)), cola = ranking.filter(r => r.lugar === peor);
  return [uno.length > 1 ? { momento: "empate" } : { momento: "gana", id: uno[0]!.id },
    ...(ranking.length >= 3 && peor > 1 && cola.length === 1 ? [{ momento: "ultimo" as const, id: cola[0]!.id }] : [])];
}

