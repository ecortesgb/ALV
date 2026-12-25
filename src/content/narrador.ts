// Lo que dice Don ALVur en los minijuegos (Documento Maestro 1.3.1: albur con respeto y sin humillar). Solo textos y reglas.
// Comenta hechos del marcador. Nunca habla del cuerpo ni invita a tomar. «p» marca las del tono pícaro y «n» las de temporada navideña.
// Se escriben sin género para {nombre}: puede ser cualquiera.

import { GRABADAS } from "./narradorVoz";

export type MomentoFin = "gana" | "ultimo" | "empate" | "nadieDigno" | "copa";
export type MomentoRonda = "remontada" | "punta" | "parejos" | "trampa" | "adelantado" | "nadieDispara" | "todosCaen" | "estrella";
export type JuegoTv = "bala" | "desenfunda" | "martillazo" | "alto" | "paracaidas" | "cuarto" | "piso";
/** Los que hablan de alguien: jugando solo, si ese alguien es quien juega, se le habla de tú. */
export type MomentoTu = "remontada" | "punta" | "trampa" | "adelantado" | "estrella" | "gana" | "ultimo" | "copa";
/** Mientras se juega: por un golpe, por una caída, o de relleno. */
export type MomentoVivo = "vivo-golpe" | "vivo-cae" | "vivo-dato" | "vivo-canto" | "vivo-charla";
export type Momento = MomentoFin | MomentoRonda | MomentoVivo | `${MomentoTu}-tu` | `regla-${JuegoTv}` | "saludo";
/** v y d: su audio y lo que dura en segundos, si está grabada. */
export interface Frase { t: string; p?: true; n?: true; v?: string; d?: number }
const f = (...t: string[]): Frase[] => t.map(x => ({ t: x }));
const p = (...t: string[]): Frase[] => t.map(x => ({ t: x, p: true as const }));
const n = (...t: string[]): Frase[] => t.map(x => ({ t: x, n: true as const }));

export const FRASES: Record<Momento, Frase[]> = {
  "vivo-golpe": [], "vivo-cae": [], "vivo-dato": [], "vivo-canto": [], "vivo-charla": [], // todas grabadas (narradorVoz.ts)
  saludo: [],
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

