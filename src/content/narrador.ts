// Lo que dice Don ALVur en los minijuegos (Documento Maestro 1.3.1: albur con respeto y sin humillar). Solo textos y reglas.
// Comenta hechos del marcador. Nunca habla del cuerpo ni invita a tomar. «p» marca las del tono pícaro.
// Se escriben sin género para {nombre}: puede ser cualquiera.

export type MomentoFin = "gana" | "ultimo" | "empate" | "nadieDigno" | "copa";
export type MomentoRonda = "remontada" | "punta" | "parejos" | "trampa" | "adelantado" | "nadieDispara" | "todosCaen" | "estrella";
export type JuegoTv = "bala" | "desenfunda" | "martillazo" | "alto" | "paracaidas" | "cuarto" | "piso";
/** Los que hablan de alguien: jugando solo, si ese alguien es quien juega, se le habla de tú. */
export type MomentoTu = "remontada" | "punta" | "trampa" | "adelantado" | "estrella" | "gana" | "ultimo" | "copa";
export type Momento = MomentoFin | MomentoRonda | `${MomentoTu}-tu` | `regla-${JuegoTv}`;
export interface Frase { t: string; p?: true }
const f = (...t: string[]): Frase[] => t.map(x => ({ t: x }));
const p = (...t: string[]): Frase[] => t.map(x => ({ t: x, p: true as const }));

export const FRASES: Record<Momento, Frase[]> = {
  // ---------- Reglas: qué hacer, en una línea ----------
  "regla-bala": [...f("Viene la bala, saltas y ya. Lo difícil es no saltar por los nervios.", "Salta cuando llegue la bala. Antes es susto y después es tarde.", "La bala no perdona ni pide permiso. Salta a tiempo."), ...p("Brinca cuando la veas llegar. Ya que pasó, ni para qué.")],
  "regla-desenfunda": [...f("Quietos hasta el ¡YA! Quien se adelanta, se queda fuera de la ronda.", "Aquí gana la paciencia, y luego la prisa. En ese orden.", "Voy a tratar de engañarlos. Solo cuenta cuando diga ¡YA!"), ...p("Sin adelantarse, que terminar antes de tiempo aquí se castiga.")],
  "regla-martillazo": [...f("Sale el botón, se cierra el aro y ahí le das. Ni antes ni después.", "El martillo solo le hace caso a quien le atina al botón.", "Botón correcto en el momento justo. Fácil de decir, ya verán."), ...p("Agárrenlo con ganas y suéltenlo a tiempo. Hablo del botón.")],
  "regla-alto": [...f("En verde corres. En rojo, ni respires fuerte.", "Suelta en cuanto se ponga rojo. El vigilante no usa lentes.", "Con el rojo, quietos como foto de credencial."), ...p("En verde le das con todo. En rojo te aguantas, aunque quieras seguir.")],
  "regla-paracaidas": [...f("Abre lo más abajo que te atrevas. El piso no se va a mover.", "Mientras más cerca del piso, más puntos. Pero ábrelo.", "Jala el cordón a tiempo. Yo desde aquí los veo muy bien."), ...p("Mientras más bajo llegues, mejor. Nomás no se te olvide abrir.")],
  "regla-cuarto": [...f("Quien se quede arriba, gana. Empujar está permitido y hasta se aplaude.", "Cuiden la orilla, que la orilla no los cuida.", "Hoy se vale empujar en la fila."), ...p("Pégense, empújense, pero nadie se me caiga antes de tiempo.")],
  "regla-piso": [...f("Sale un color y corres a una losa igual. Las demás se van.", "Fíjate en el color y luego corre. Al revés no funciona.", "El piso avisa una vez. Después ya no hay piso."), ...p("Encuentra tu lugar rápido, que si dudas te lo ganan.")],

  // ---------- Entre rondas: cortas, se leen de un vistazo ----------
  remontada: f("¡{nombre} venía hasta atrás y ya va adelante!", "¿Vieron eso? {nombre} se despertó.", "{nombre} le quitó la punta a {otro}.", "{otro}, voltea: ya te rebasó {nombre}.", "Lo de {nombre} ya es remontada.", "{nombre} pidió la palabra y la punta."),
  punta: [...f("{nombre} va adelante. Por ahora.", "{nombre} agarró la punta. ¿Quién se la quita?", "Todos contra {nombre}, digo yo.", "{nombre} ya se siente en la final.", "Va ganando {nombre}. Que no se confíe.", "Apunten: {nombre} vino a jugar."), ...p("{nombre} trae ritmo. Que le dure.", "{nombre} ya le agarró el modo.")],
  parejos: [...f("Van parejos. Así me gusta.", "Nadie se despega. Esto se pone bueno.", "Empate arriba. Alguien va a sudar.", "Tan parejos que ni yo sé."), ...p("Van pegaditos. Que corra el aire.")],
  trampa: [...f("¡Era trampa! Y ahí fue {nombre}, muy en su papel.", "Estaba tachado, {nombre}. Tachado.", "{nombre} cayó en la trampa. Yo la puse, perdón.", "Lección de hoy: tachado es no, {nombre}.", "{nombre} vio el letrero de no tocar y tocó."), ...p("{nombre} no pudo aguantarse las ganas de tocar.")],
  adelantado: [...f("Todavía no, {nombre}. Todavía no.", "{nombre} salió antes que mi voz.", "Con calma, {nombre}, que nadie nos corre.", "{nombre} ya se quería ir a su casa.", "{nombre} oyó un ¡YA! que nadie dijo."), ...p("{nombre} acabó antes de empezar. Pasa.")],
  nadieDispara: f("¿Hola? ¿Sigue alguien ahí?", "Dije ¡YA! Lo dije clarito.", "Tanta calma me preocupa.", "Se quedaron en la foto."),
  todosCaen: f("Se fueron todos. Me quedé hablando solo.", "Nadie arriba. Punto para la gravedad.", "Todos abajo. Qué unión.", "Ganó la orilla."),
  estrella: [...f("{nombre}, el cordón era para jalarlo.", "Aterrizaje de {nombre}: directo.", "{nombre} llegó primero al piso. No contaba así.", "{nombre} sí confió. En el piso, pero confió."), ...p("{nombre} esperó tanto que ya para qué abría.")],

  // ---------- Al terminar ----------
  gana: [...f("¡{nombre}! Ya puede cargar las bolsas del súper en un solo viaje.", "¡Buenas! Ganó {nombre}, con tabla llena.", "Gana {nombre}. Que alguien le avise a su mamá.", "{nombre} se lleva esta. El peluche se lo debo.", "Victoria de {nombre}. Yo ya sabía, pero no me gusta presumir.", "{nombre} ganó y va a contarlo toda la semana.",
    "Apunten la fecha: hoy ganó {nombre}.", "{nombre} gana. Los demás pusieron el ambiente.", "Señoras y señores, {nombre}. Los aplausos son gratis.", "¡{nombre}! Eso no se ensaya. O sí, y no nos quiso decir."),
    ...p("{nombre} llegó, metió segunda y no soltó la palanca.", "Ganó {nombre}. Los demás se quedaron con las ganas.", "{nombre} se la llevó completa y sin quejarse.", "Así se hace, {nombre}: con maña y sin prisa.")],
  ultimo: [...f("{nombre} se reserva para la siguiente. Estrategia, le dicen.", "{nombre} cuidó la retaguardia. Alguien tenía que hacerlo.", "Un aplauso para {nombre}, que nos esperó hasta el final.", "{nombre} estaba calentando. Ahora sí viene lo bueno.", "{nombre} pide revancha, y yo se la doy.", "{nombre} dejó ganar a los demás. Qué educación.",
    "De {nombre} no se burlen: la siguiente es suya.", "{nombre} vino a hacer amigos.", "Tranquilidad, {nombre}. La feria dura toda la noche.", "{nombre} terminó en un lugar muy tranquilo, sin filas."),
    ...p("{nombre} llegó al final, pero llegó con gusto.", "{nombre} se fue despacito, que así se disfruta más.")],
  empate: [...f("Tablas. Alguien va a tener que sacrificarse, y no voy a ser yo.", "¡Empate! Saquen la moneda.", "Empataron. Mitad de aplauso para cada quien.", "Dos coronas no traje. Van a tener que compartir.", "Empate. Esto pide otra, ¿verdad?", "Nadie gana, nadie pierde y todos discuten. Perfecto.", "Quedaron iguales. Qué bonita amistad, a ver cuánto dura.", "Empate técnico. Yo soy el técnico."),
    ...p("Terminaron al mismo tiempo. Eso no se ve seguido.", "Empate. Arréglenlo entre ustedes, con cariño.")],
  nadieDigno: f("El martillo sigue en su lugar. Voy por una grúa.", "Nadie lo levantó. Ahora es adorno.", "Ni se movió. Le voy a poner una maceta.", "Nadie fue digno. El martillo dice que lo intenten otro día."),
  copa: [...f("¡La Copa es de {nombre}! Ya puede presumir con papeles.", "{nombre} levanta la Copa. Cuidado, que es prestada.", "¡Copa para {nombre}! Aquí se acaba la feria. O empieza otra.", "Tanto juego para que ganara {nombre}. Bien ganado."), ...p("{nombre} aguantó hasta el último juego. Eso se respeta.")],

  // ---------- De tú, jugando solo ----------
  "remontada-tu": f("¡Venías hasta atrás y ya vas adelante!", "¿Quién te despertó? Sigue así.", "Eso ya es remontada. Te vi.", "Ya los rebasaste. No voltees."),
  "punta-tu": [...f("Vas adelante. No te confíes.", "La punta es tuya. Por ahora.", "Todos contra ti, digo yo.", "Hoy sí viniste a jugar."), ...p("Ya le agarraste el modo. Que te dure.")],
  "trampa-tu": f("¡Era trampa! La puse yo, perdón.", "Estaba tachado. Tachado es no.", "Viste el letrero de no tocar y tocaste.", "Te lo tacharon y ahí fuiste."),
  "adelantado-tu": [...f("Todavía no. Todavía no.", "Saliste antes que mi voz.", "Con calma, que nadie nos corre.", "Oíste un ¡YA! que nadie dijo."), ...p("Acabaste antes de empezar. Pasa.")],
  "estrella-tu": f("El cordón era para jalarlo.", "Aterrizaje directo. No contaba así.", "Llegaste primero al piso. Hasta abajo.", "Confiaste. En el piso, pero confiaste."),
  "gana-tu": [...f("¡Ganaste! Ya puedes cargar las bolsas del súper en un solo viaje.", "¡Buenas! Ganaste con tabla llena.", "Ganaste. Avísale a tu mamá.", "Te llevas esta. El peluche te lo debo.", "Ganaste. Yo ya sabía, pero no me gusta presumir.", "Eso no se ensaya. O sí, y no nos quisiste decir."), ...p("Así se hace: con maña y sin prisa.")],
  "ultimo-tu": [...f("Te reservas para la siguiente. Estrategia, le dicen.", "Estabas calentando. Ahora sí viene lo bueno.", "Pide revancha, que yo te la doy.", "Les diste ventaja. Qué educación.", "Tranquilidad, la feria dura toda la noche.", "La siguiente es tuya. Yo apuesto por ti."), ...p("Llegaste al final, pero con gusto.")],
  "copa-tu": f("¡La Copa es tuya! Ya puedes presumir con papeles.", "Levanta la Copa. Con cuidado, que es prestada.", "Tanto juego para que ganaras tú. Bien ganado."),
};

/** La versión de tú de un momento, si la tiene. */
export const deTu = (m: Momento): Momento => (`${m}-tu` in FRASES ? `${m}-tu` as Momento : m);

export type Usadas = Record<string, number[]>;
/** Saca una frase sin repetir hasta que salgan todas las de ese momento. null si faltan datos para decirla. */
export function sacarFrase(momento: Momento, tono: "familiar" | "picaro", datos: { nombre?: string; otro?: string }, usadas: Usadas, azar: () => number = Math.random): { texto: string; usadas: Usadas } | null {
  const sirve = FRASES[momento].map((x, i) => ({ ...x, i })).filter(x => (tono === "picaro" || !x.p) && (datos.nombre || !x.t.includes("{nombre}")) && (datos.otro || !x.t.includes("{otro}")));
  if (!sirve.length) return null;
  const antes = usadas[momento] ?? [], quedan = sirve.filter(x => !antes.includes(x.i));
  // Se acabaron: vuelve a empezar, pero no con la última que dijo.
  const ultima = antes[antes.length - 1], de = quedan.length ? quedan : sirve.length > 1 ? sirve.filter(x => x.i !== ultima) : sirve;
  const x = de[Math.min(de.length - 1, Math.floor(azar() * de.length))]!;
  const dato = { nombre: datos.nombre ?? "", otro: datos.otro ?? "" };
  return { texto: x.t.replace(/\{(nombre|otro)\}/g, (_, k: "nombre" | "otro") => dato[k]), usadas: { ...usadas, [momento]: quedan.length ? [...antes, x.i] : [x.i] } };
}

/** Lo guardado entre un juego y otro no es confiable: solo pasan listas de números de momentos que existen. */
export function leerUsadas(crudo: string | null): Usadas {
  try {
    const o = JSON.parse(crudo ?? "null") as Record<string, unknown> | null, sale: Usadas = {};
    if (o && typeof o === "object") for (const k of Object.keys(FRASES)) { const l = o[k]; if (Array.isArray(l)) sale[k] = l.filter((n): n is number => Number.isInteger(n) && n >= 0).slice(-40); }
    return sale;
  } catch { return {}; }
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
