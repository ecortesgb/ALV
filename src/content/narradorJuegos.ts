// Lo que Don ALVur dice de cada juego, escrito uno por uno (Elías, 26 dic 2026): nada de plantillas, cada frase habla de lo que
// se hace ahí. Sin grabar: salen solo como texto. Un juego nuevo necesita sus cuatro. «*» al principio: solo en tono pícaro.
export interface FraseJuego { texto: string; p?: true; n?: true }
export interface GrupoFrasesJuego { arranque: readonly FraseJuego[]; relleno: readonly FraseJuego[]; cierre: readonly FraseJuego[] }

/** [al arrancar, durante, durante, al cerrar] */
const JUEGOS: Record<string, readonly [string, string, string, string]> = {
  "catalogo:bienvenida": ["Treinta segundos y una lista. Hablen como si debieran dinero.", "Repetir no vale. Aquí no es junta de vecinos.", "Si se les acabó la lista, inventen con seguridad. A ver si pasa.", "Ya se conocieron. Ahora sí pueden pelearse con confianza."],
  "catalogo:verdad-reto": ["Verdad o reto. Las dos duelen, nomás en distinto lado.", "El que escoge siempre verdad algo trae. Y el que escoge reto, también.", "Digan la verdad, que de todos modos ya sabemos.", "Lo que se dijo aquí, mañana lo sabe toda la colonia."],
  "catalogo:conoces": ["A ver cuánto conocen a su pareja. Los nervios son normales.", "Escriban sin voltear a ver. Esa mirada ya la conozco.", "Si no coinciden, respiren. Hay sillón.", "Hoy alguien va a dormir abrazado, y alguien va a lavar los trastes."],
  "catalogo:mimica": ["Sin hablar. Va a ser lo más difícil que hagan hoy.", "Eso que está haciendo… ¿es un pollo o le dio un calambre?", "Con las manos, con las cejas, con lo que Dios le dio.", "Qué actuación. Ya le hablé a la novela de las nueve."],
  "catalogo:prohibida": ["Descríbanlo sin decir las tachadas. Como cuando rompen algo y no quieren decir qué.", "Con rodeos, que para eso son buenos.", "Cuidado, que la palabra se sale solita.", "Hablaron un minuto y no dijeron nada. Les veo futuro en la política."],
  "catalogo:trivia": ["Cuatro opciones y una buena. Peores apuestas he visto.", "El que contesta primero gana más. El que contesta mal, ni modo.", "Si no la saben, pongan cara de que sí.", "Unos leyeron. Otros nada más vieron la portada."],
  "catalogo:verdadera": ["Inventen una mentira con cara de verdad. Ya sé quién va a ganar.", "La mentira buena es la aburrida. Consejo de la casa.", "Desconfíen del que se está riendo solito.", "Qué bonito mienten. Me dan orgullo y miedo."],
  "catalogo:mejor-respuesta": ["No hay respuesta correcta, pero sí hay feas.", "Escriban algo que les dé pena leer en voz alta.", "Voten por la mejor, no por la suya. Los estoy viendo.", "Ganó el ingenio. Los demás ganaron experiencia."],
  "catalogo:impostor": ["Alguien no sabe la palabra y está sudando.", "Esa pista estuvo tan general que servía hasta pa' una licuadora.", "El que acusa primero, algo trae.", "Y yo que confiaba en todos ustedes. Mentira, en ninguno."],
  "catalogo:aldeanos": ["Cae la noche. Cierren los ojos, y el que haga trampa ronca.", "En este pueblo hay un asesino, y un montón de metiches.", "Muy callados algunos. A los callados los entierran primero.", "Se salvó el pueblo o se acabó. De todos modos hay velorio y café."],
  "catalogo:tablero": ["El dado manda. Yo nomás cobro.", "Las monedas van y vienen. Más bien van.", "Una corona no se compra con carita. Bueno, con veinte monedas sí.", "Qué paseo. Cansa más que ir por las tortillas."],
  "catalogo:regalos": ["Al dado, y que Dios reparta parejo.", "No se encariñen con el regalo, que aquí todo se presta.", "Ese paquete pesa bien poquito. Yo digo que son calcetines.", "Ya quedó cada quien con lo suyo. Lloriqueos, afuera."],
  "catalogo:jeopardy": ["Escojan categoría. La que sea, igual van a sudar.", "Las de quinientos no muerden, pero sí humillan.", "Pidan opciones si hace falta. Preguntar no es de cobardes.", "Se acabó el tablero. Mañana lo repasan, ¿eh?"],
  "catalogo:mimica-navidad": ["Mímica, y sin ruiditos. Lo oí, eh.", "¿Eso es un pulpo o un señor con reuma?", "Muévase con ganas, que nadie de aquí lo va a contratar.", "Punto pa' la actuación y dos pa' la vergüenza."],
  "catalogo:dibujalo": ["Tomen el lápiz. No es examen, pero sí da pena.", "Eso o es una casa o es una vaca muy cuadrada.", "Letras no, números no. Talento, si se puede.", "Lo voy a colgar en el refri. Del vecino."],
  "catalogo:globos-vasos": ["Vasos listos, globos listos. Pulmones, ahí veremos.", "Con calma, que el vaso siente el miedo.", "Ya sopló tres veces y nomás se despeinó.", "Recojan los vasos, que aquí no hay servicio."],
  "catalogo:tararea": ["Puro na na na. La letra ni aunque se la sepan.", "Esa canción no la conoce ni el que la compuso.", "Afinar no es obligatorio, y se nota.", "Se cantó bonito. Allá en la otra casa."],
  "catalogo:congelados": ["Bailen con ganas, que al rato se arrepienten.", "Se le movió un cachete. Yo lo vi.", "Tiesos, como cuando pasa la señora de la renta.", "Unos quedaron de estatua y otros de gelatina."],
  "catalogo:momia-navidena": ["A envolver, que el papel hoy está pa' desperdiciarse.", "Con cariño, que adentro viene gente.", "Le dejaron un brazo afuera. Esa momia va a pedir raid.", "Quedó tan bien envuelta que da pena desenvolverla."],
  "catalogo:galleta-frente": ["Galleta en la frente y a mover la cara. Sin manos.", "Con las cejas, con las cejas. ¡Usted puede!", "Qué gestos. Tómenle foto, que ya no se repite.", "La galleta llegó a donde tenía que llegar: al piso."],
  "catalogo:reto-lugar": ["Primero vean dónde están parados. Luego hagan el ridículo.", "Quiten el florero. Se los digo por experiencia.", "Con cuidado, que el seguro no cubre tonterías.", "Salieron enteros. Eso ya es ganar."],
  "catalogo:fisico": ["A mover el cuerpo, que pa' algo lo alimentan.", "Estiren antes. Yo una vez no estiré, y mírenme.", "Respire, no se me ponga morado.", "Mañana van a caminar como yo."],
  "catalogo:pinzas": ["Cada palabra prohibida es una pinza. Van a terminar de tendedero.", "Piense antes de hablar. Ya sé que no es costumbre.", "Esa ya le andaba saliendo. Se la tragó a tiempo.", "Cuántas pinzas. Ya nomás falta colgarle la ropa."],
  "catalogo:sin-decirla": ["Cuarenta y cinco segundos de puro rollo. Está hecho pa' ustedes.", "Va bien. No sé de qué habla, pero va bien.", "Ya se quedó sin palabras. Y eso que cobran por hora.", "Habló mucho y no la dijo. Así son los buenos."],
  "catalogo:ni-si-ni-no": ["Ni sí ni no. Como cuando uno pregunta quién se acabó el queso.", "Contéstele con otra pregunta. Truco de casados.", "Mover la cabeza también se nota, eh.", "Cayó. Todos caen con la pregunta más tonta."],
  "catalogo:para-el-reloj": ["Cierren los ojos y cuenten. Sin dedos, que se ve feo.", "Unos cuentan segundos y otros, borregos.", "Falta poquito. O ya se pasó. No le voy a decir.", "Tiene un reloj por dentro. Le urge cuerda, pero lo tiene."],
  "catalogo:dame-tres": ["Tres cosas en cinco segundos. Ni pa' estornudar alcanza.", "Llevó dos y se le fue el alma en la tercera.", "Diga lo que sea, pero dígalo rápido.", "La tercia salió de panzazo. Vale igual."],
  "catalogo:al-reves": ["Está escrito al revés. Como mis recetas del doctor.", "Volteen la cabeza si quieren. No ayuda, pero se ve chistoso.", "Esa la leí yo de corrido. Mentira.", "Quedaron con los ojos bizcos, pero contentos."],
  "catalogo:termina-frase": ["Yo digo la mitad y ustedes la otra. Como matrimonio viejo.", "Ese refrán lo decía mi abuela, con chancla en mano.", "Así no va, pero me gustó más.", "Árbol que nace torcido… ya ni le muevan."],
  "catalogo:al-contrario": ["Hagan lo contrario. Traen años de práctica.", "Le dije sentado y se sentó. Se me fue por obediente.", "No piensen tanto. O sea, piensen.", "Ganó quien menos hace caso. No me sorprende."],
  "catalogo:chisme": ["Pásenlo bajito, como los buenos chismes.", "Va en el tercero y ya cambió de nombre, de sexo y de pueblo.", "No le agreguen. Bueno, tantito.", "Así empezó el pleito de mi compadre."],
  "catalogo:rima-o-paga": ["Rimen rápido o paguen. Yo cobro gustoso.", "Esa rima está más forzada que mi pantalón.", "*Rimen con confianza. Pero con «cinco» no, que los conozco.", "Rimó. Mal, pero rimó. La poesía ya no es lo que era."],
  "catalogo:retrato-hablado": ["Uno describe y el otro dibuja a ciegas. Pobre del retratado.", "Le puso tres ojos. A lo mejor así es.", "Más pa' la derecha. La otra derecha.", "Con ese retrato no agarran ni al que fue."],
  "catalogo:el-taxi": ["Súbase, que el viaje no cobra. El ridículo sí.", "Imítele bien, hasta la tosecita.", "Ese pasajero ya se subió raro.", "Llegamos. Son cincuenta pesos y una disculpa."],
  "catalogo:sombras": ["Apaguen la luz y saquen las manos. Pa' las sombras, dije.", "Eso es un perro. O un perro atropellado.", "Acérquese a la luz, que se ve borroso el conejo.", "Qué función. Y sin pagar recibo de luz."],
  "catalogo:sopla-y-tira": ["A soplarle al popote. Con ritmo, no con coraje.", "Le sopló tan fuerte que ya vio estrellas.", "*Hay quien sopla bonito y hay quien nomás avienta aire.", "Tiraron los vasos. Apunten al vecino la próxima."],
  "catalogo:pasala": ["El agua va en el vaso. Hasta ahorita.", "Despacito, como si trajera caldo hirviendo.", "Va dejando caminito, como caracol.", "Llegó con la mitad. Con eso riego la maceta."],
  "catalogo:el-mantel": ["De un tirón y sin miedo. Los vasos no son míos.", "Si lo piensa mucho, se cae. Como todo en la vida.", "Ese mantel era de la abuela. Nomás digo.", "Quedaron de pie los vasos. Yo no lo creía."],
  "catalogo:palabra-prohibida": ["Hay una palabra que no se dice. Y no se las voy a decir.", "Hablen con confianza. Ahí es donde caen.", "Ya casi la dice. ¡Échenle plática!", "Se le salió. Siempre se sale cuando uno anda a gusto."],
  "catalogo:no-te-rias": ["El que se ría, pierde. Pónganse serios, como en foto de credencial.", "Esos cachetes ya están temblando.", "Cuente el malo, que ese es el que mata.", "Se rió por la nariz. Cuenta."],
  "catalogo:lista": ["Treinta segundos nombrando cosas. Sin respirar, de preferencia.", "Esa ya la dijo. Y la otra también.", "Vaya por la cocina, que ahí hay muchas.", "Larga la lista. La mía del súper ni se compara."],
  "catalogo:reloj": ["La corta pregunta y la larga contesta. No me vean así, es el reloj.", "Le tocó. El reloj no tiene la culpa.", "Conteste antes de que dé otra vuelta.", "El tiempo pone a cada quien en su lugar."],
  "catalogo:yo-nunca": ["Digan «yo nunca» con la cara bien seria.", "¡Uy! Ese silencio ya confesó.", "Cuente, cuente, que aquí nadie juzga. En voz alta.", "Yo nunca había sabido tanto de ustedes. Gracias."],
  "catalogo:mas-probable": ["Señalen sin miedo. Pa' eso son los amigos.", "Todos voltearon pal mismo lado. Qué raro.", "Si le tocan tres seguidas, ya es fama.", "El grupo habló. Y habló feo."],
  "catalogo:que-prefieres": ["Dos opciones y las dos incómodas. Escojan.", "El que tarda mucho es que le gustaron las dos.", "Con la mayoría se gana, pero con la minoría se platica.", "Ya sé qué prefieren. Ojalá no supiera."],
  "catalogo:ruleta": ["Gira, gira, y al que le toque, le toca.", "Ya va bajando. No le soplen.", "La ruleta no perdona ni al dueño de la casa.", "Le cayó la buena. Buena pa' los demás."],
  "catalogo:dados-hot": ["Son dados pa' dos. Yo me volteo pa' la pared.", "Si algo no les late, se cambia y ya.", "*Con esa tirada, mejor ni comento.", "Los dejo solos. Apaguen la luz, que sale cara."],
  "party:desenfunda": ["Quietecitos. El que se adelanta se queda viendo.", "Los dedos nerviosos pierden más duelos que las balas.", "Este pueblo es muy chico pa' tanto vaquero.", "Se guardan los fierros y se paga la cuenta."],
  "party:bala": ["Ahí viene. No la saluden, sáltenla.", "Brinque a tiempo, no cuando se acuerde.", "Cada vez viene más recio, como el aguinaldo cuando se va.", "Quedó uno en pie. Los demás quedaron de tapete."],
  "party:martillazo": ["A ver quién es Digno. Yo ya sé quién no.", "Apriete el que sale, no el que le guste.", "Pesa menos si uno no hace gestos.", "El martillo ya escogió. No se aceptan quejas."],
  "party:paracaidas": ["Abran cerquita del piso. No en el piso.", "Qué bonita vista. No se me distraiga.", "Ese abrió desde el avión. Va a llegar mañana.", "Aterrizaron. Unos con más estilo que otros."],
  "party:alto": ["Verde corre, rojo se aguanta. Como en el tope.", "Se movió poquito. Pa' mí, poquito es mucho.", "Frene antes, que las patas no hacen caso luego luego.", "Llegó a la meta. Los demás llegaron al regaño."],
  "party:plataforma": ["Aquí el piso se acaba y la amistad también.", "Agarren al distraído. Con cariño, pero aviéntenlo.", "No se paren en la orilla a ver el paisaje.", "El último arriba gana. Los de abajo, saluden."],
  "party:piso": ["Vean el color y corran. En ese orden.", "Esa losa ya truena. Yo no me quedaría.", "No sigan al de adelante, que también anda perdido.", "Se acabó el piso. Quedó puro aire y un ganador."],
  "fiesta:derriba": ["El vaso no se toca. Se le echa aire con el globo.", "Apriete el globo poquito a poquito, que se acaba.", "Ese vaso tiene raíces. Dele otra.", "Cayeron todos. Hasta me dio lástima el último."],
  "fiesta:recoge": ["El globo se infla adentro del vaso. Ahí está el chiste.", "Si suelta el aire, suelta el vaso. Como en la vida.", "Ya lo levantó. No respire. Bueno, sí.", "Qué torre. Y sin meter las manos."],
  "fiesta:piramide": ["Se arma, se tumba y se junta. Rápido, que corre el reloj.", "De abajo pa' arriba. Al revés no sale, ya probé.", "Manos frías, vasos quietos.", "Los egipcios tardaron más. Y no tenían vasos."],
  "fiesta:infiltrado": ["Hay un vaso distinto y lo queremos de regreso arriba.", "Uno por uno, sin saltarse. Los conté.", "¡Más rápido, que el otro equipo ya va por él!", "Dio la vuelta completa. Como mi compadre buscando estacionamiento."],
  "fiesta:gravedad": ["El globo no toca el piso. La torre no se cae. Usted no se queje.", "Un ojo al globo y otro a los vasos. Si queda bizco, luego se quita.", "¡Se va el globo! ¡Se va!", "Diez vasos y un globo flotando. Eso sí es trabajar."],
  "fiesta:acuatica": ["A soplar, que la pelota no sabe nadar sola.", "Más suave, que está bañando al público.", "Ya brincó al otro vaso. ¡Sígale!", "Cruzó la pelota. Trapeen, por favor."],
  "fiesta:pong": ["Cinco pelotas y puro pulso. A ver ese brazo.", "Con bote o sin bote, pero adentro.", "Casi. Casi no da puntos, pero anima.", "Encestó. Que conste que yo no soplé."],
  "fiesta:boliche": ["Ruédela, no la aviente. Es pelota, no piedra.", "Más despacito llega más lejos. Dicen.", "Se fue por la orilla. Esa mesa está chueca, seguro.", "Sumen bien, que aquí hay contadores de dedos."],
  "fiesta:plinko": ["Suéltela y rece. Lo demás es física.", "Pa' allá no… pa' allá no… se fue pa' allá.", "La pelota hace lo que quiere. Igual que mis chivas.", "Tres pelotas, tres sorpresas. Sumen."],
  "fiesta:sacude": ["Caja puesta y a menear, que solitas no se salen.", "*Con cadera, con ganas. No le tenga miedo al movimiento.", "Queda una necia. Siempre queda una.", "Caja vacía y dignidad también."],
  "fiesta:rollo": ["Lance el rollo y que caiga donde deba.", "Con suavidad, que no es jabalina.", "Se desenrolló bonito. Al baño ya no regresa.", "Donde cayó, cayó. Cobren."],
  "fiesta:rescata": ["Enrolle despacito. El papel no perdona la prisa.", "Se está rompiendo… no, falsa alarma.", "Paciencia. Así conquisté yo a mi señora.", "El vaso llegó entero. El papel, de milagro."],
  "fiesta:arbol": ["Escojan vaso. Todos traen algo, unos más que otros.", "No lo agite. Bueno, tantito.", "Ese no. Ese tampoco. Ya, escoja.", "Salió premio. Compartan, no sean así."],
  "fiesta:monos": ["Ojos tapados, espátula en mano. ¿Qué podría salir mal?", "Más a la izquierda. No, era broma.", "Trae tres moños y un calcetín.", "Quítese la venda y vea su desastre."],
  "fiesta:misterio": ["Un vaso, una sorpresa. No garantizo que sea buena.", "El de en medio nunca es. O siempre. No sé.", "Levántelo con fe.", "Se acabó el misterio. Quedaron los vasos."],
  "fiesta:reflejos": ["Cabeza, hombros… no se adelante, que lo vi.", "Cuando diga vaso, agarre el vaso. No la mano ajena.", "Tan rápido que ni él se dio cuenta.", "Ganó el más despierto. Al otro, un café."],
  "fiesta:gato": ["Gato, pero con vasos. El gato de verdad no quiso.", "Tape esa línea. ¡Esa! Ay, no la tapó.", "Volteó bien el vaso. Mal lugar, pero lo volteó bien.", "Tres en línea. Maúllen."],
  "fiesta:colores": ["Hay un orden secreto. Yo ya lo vi, y no digo.", "Dos bien. No le digo cuáles.", "Cambie uno nomás, no los revuelva todos.", "Lo sacó con cabeza. O con suerte. Vale igual."],
  "fiesta:equipo": ["Todos jalan parejo o no sale. Como las mudanzas.", "El de la cuerda roja, despierte.", "Hablen, coordínense. Sin gritos… bueno, con gritos.", "Quedó la torre. Y siguen hablándose."],
  "fiesta:carta": ["Saque la carta sin despertar al vaso.", "De un jaloncito, sin pensarlo.", "Tembló la torre. Yo también.", "Limpiecito. Ese pulso no lo tiene ni mi dentista."],
};

const frase = (t: string): FraseJuego => (t.startsWith("*") ? { texto: t.slice(1), p: true } : { texto: t });
export const JUEGOS_NARRADOR: Record<string, GrupoFrasesJuego> = Object.fromEntries(
  Object.entries(JUEGOS).map(([id, [a, b, c, d]]) => [id, { arranque: [frase(a)], relleno: [frase(b), frase(c)], cierre: [frase(d)] }]),
);

export type MomentoFraseJuego = keyof GrupoFrasesJuego;
export function frasesJuego(id: string, momento?: MomentoFraseJuego): readonly FraseJuego[] {
  const juego = JUEGOS_NARRADOR[id];
  return juego ? (momento ? juego[momento] : [...juego.arranque, ...juego.relleno, ...juego.cierre]) : [];
}
