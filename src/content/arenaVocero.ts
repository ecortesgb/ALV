// Don ALVur por los altavoces de la isla (Arena) y los nombres de quien no trae uno. Sin DOM ni 3D: quien lleva la partida
// decide qué se dice y manda el momento, el número de frase y los nombres; así todas las pantallas leen lo mismo.

export const FRASES = {
  nave: [
    "Bienvenidos a bordo. No hay cinturones, no hay reembolsos y no hay regreso.",
    "Les habla su capitán Don ALVur: la puerta se abre sola. Ustedes, pues también.",
    "Favor de guardar su mesa y su dignidad. Las van a necesitar allá abajo.",
    "Esta nave no aterriza. El que se quede a bordo lava los baños.",
    "Miren por la ventanilla: ese puntito de ahí va a ser su problema.",
    "Antes de saltar, abrácense. En un ratito ya no se van a querer.",
  ],
  empieza: [
    "¡Arranca la Arena! Que gane el mejor, o ya de perdido el más escondido.",
    "Quedan oficialmente rotas todas las amistades.",
    "Suerte a todos. A unos más que a otros, no voy a mentir.",
    "¡A jugar! Los cofres no se abren solos, aunque se lo pidan bonito.",
    "Empieza la función. Yo pongo los comentarios, ustedes las caídas.",
    "Recuerden: esconderse es estrategia, hasta que alguien los ve.",
  ],
  avisoCierre: [
    "La zona se va a cerrar. No es sugerencia, es mudanza.",
    "Diez segundos para juntar sus cosas. Las que quepan.",
    "Atención: el círculo se va a poner a dieta.",
    "Quien esté lejos, vaya corriendo. Quien esté cerca, ni presuma.",
    "Última llamada antes de que el paisaje se ponga incómodo.",
    "Se va a cerrar la zona. Revisen su mapa, no su celular. Bueno, ese mapa.",
  ],
  cierra: [
    "¡La zona se está cerrando! Píquenle.",
    "Ahí viene la orilla. No saluda, nomás empuja.",
    "Se cierra el changarro. Todos para adentro.",
    "El que se quede afuera, se queda afuera. Así de poético.",
    "La isla se hace chiquita y los problemas, grandotes.",
    "Corran. Después discutimos de quién fue la culpa.",
  ],
  eliminado: [
    "{a} desarmó a {b}. Venían todas las piezas, se las juro.",
    "{b} ya es un rompecabezas. Cortesía de {a}.",
    "{a} mandó a {b} a ver el resto de la partida desde la tribuna.",
    "{b}, no era por ahí. {a} te lo quiso explicar.",
    "Se reporta a {b} en varias partes a la vez. Sospechoso: {a}.",
    "{a} y {b} tuvieron una diferencia de opiniones. Ganó {a}.",
    "{b} confió en la vida. {a} no.",
  ],
  zona: [
    "{b} quiso conocer la orilla. La orilla también quiso conocer a {b}.",
    "La zona no usa armas y aun así le ganó a {b}.",
    "{b} se quedó a ver el paisaje. Bonito, pero carísimo.",
    "A {b} le cerraron la puerta en las narices.",
    "{b} pensó que sí alcanzaba. No alcanzaba.",
    "Punto para la zona. {b}, para la próxima con reloj.",
  ],
  racha: [
    "{a} anda con hambre. Escondan el refri.",
    "{a} ya lleva racha. Alguien dígale que esto es un juego.",
    "Otra de {a}. Ya ni pide permiso.",
    "{a} está desarmando gente por docena. Precio de mayoreo.",
    "Ojo con {a}: viene inspirado, viene peligroso y viene para acá.",
    "{a} trae la tarde de su vida. Los demás, no tanto.",
  ],
  suministros: [
    "Caen suministros. Corran todos al mismo lugar, ¿qué puede salir mal?",
    "Llegó el paquete. No hay que firmar, hay que pelearlo.",
    "Regalo del cielo. Trae moño y trae pleito.",
    "Suministros en camino. Sean civilizados. Es broma.",
    "Ya viene la despensa. Miren el mapa.",
    "Cayó algo bueno. El primero que llegue no siempre es el que se lo lleva.",
  ],
  boveda: [
    "{a} abrió la bóveda. Adentro no había ahorros de nadie, tranquilos.",
    "Se abrió la bóveda. {a} trae juguete nuevo y cara de travesura.",
    "{a} entró a la bóveda como a su casa.",
    "Atención: {a} acaba de mejorar su situación económica.",
    "La bóveda ya es historia. Pregúntenle a {a}. De lejitos.",
    "{a} forzó la bóveda. Bueno, se paró ahí con mucha paciencia.",
  ],
  tres: [
    "Quedan tres. Esto ya es reunión familiar incómoda.",
    "Tres en pie. Dos van a hacer equipo y uno va a llorar.",
    "Solo tres. El de en medio nunca la pasa bien.",
    "Quedan tres valientes. O dos valientes y uno muy bien escondido.",
    "Ya son tres. Alcanza para un podio y ni uno más.",
    "Tres finalistas. Respiren, pero quedito, que se oye.",
  ],
  duelo: [
    "¡Duelo final! Solo caben un ganador y muchas excusas.",
    "Quedan dos. Mírense feo, que se note.",
    "Mano a mano. Sin árbitro y sin lloriqueos.",
    "Final de final. Yo ya le aposté a uno y no digo a cuál.",
    "Dos en la isla. Con una sobra.",
    "Que suene la música de duelo. No hay presupuesto: tararéenla.",
  ],
  ganador: [
    "¡Ganó {a}! Aplaudan, aunque les duela.",
    "{a} se queda con la isla. Los impuestos también.",
    "Gana {a}. Los demás, gracias por participar y por desarmarse tan bonito.",
    "{a}, campeón de la Arena. Ya no va a haber quien lo aguante.",
    "Y la corona es para {a}. Es de plástico, pero con mucho cariño.",
    "{a} fue el último en pie. Los otros estaban en piezas.",
  ],
  autoRobado: [
    "{a} se llevó un auto que no era suyo. Lo va a regresar, seguro.",
    "Reporte vial: {a} cambió de dueño un coche.",
    "{a} pidió un aventón muy a su manera.",
    "Alguien se quedó a pie. Saludos de parte de {a}.",
    "{a} no trae licencia, pero trae actitud.",
    "Se busca un auto. Lo maneja {a}, fíjense bien.",
  ],
  autoExplota: [
    "Ese auto ya no pasa la verificación.",
    "Explotó un auto. El seguro no cubre Arena.",
    "Se vende coche, poco uso, muchas piezas.",
    "¡Pum! Alguien va a tener que caminar.",
    "Ese motor pidió vacaciones permanentes.",
    "Quedó el volante. El volante quedó bien.",
  ],
  centinela: [
    "Viene un robot de dieciséis metros. Yo nomás aviso.",
    "Ese grandote no viene a saludar. Denle en las piernas.",
    "Centinela en la ciudad. Hoy sí se ocupan amigos.",
    "Si lo tiran, le brilla el pecho. Ahí le duele.",
    "Trae rayo en los ojos. No le sostengan la mirada.",
    "Juntos, pero no amontonados. Pisa parejo.",
  ],
  salvados: [
    "¡Salvaron la ciudad! El estacionamiento no, pero la ciudad sí.",
    "Cayó el Centinela. ¿Quién barre?",
    "Un robot menos. Vendo refacciones, buen precio.",
    "Lo desarmaron entre todos. Qué bonita familia.",
    "Ganaron los chiquitos. Me sudaron los ojos.",
    "Se acabó el grandote. Ya pueden presumir toda la semana.",
  ],
  perdidos: [
    "Ganó el robot. Y eso que avisé.",
    "No quedó nadie en pie. Nomás el Centinela, y está de buenas.",
    "La ciudad ya tiene dueño. Mide dieciséis metros.",
    "Los pisaron parejito. Otra, que ya le vieron las piernas.",
    "Perdieron en equipo. También cuenta como convivencia.",
    "El Centinela pide rival. A ver si ahora sí.",
  ],
} as const;
export type Momento = keyof typeof FRASES;
/** Frases que ya tienen grabación en public/audio/don-alvur (arena-<momento>-<número>.mp3). Lo demás solo se lee. */
export const GRABADAS: ReadonlySet<string> = new Set<string>();
export const claveVoz = (m: Momento, i: number) => `arena-${m}-${i + 1}`;

export interface Voz { k: "voz"; j: string; m: Momento; i: number; a: string; b: string }
/** El texto de lo que llegó de la red; vacío si no es una frase nuestra. */
export function textoVoz(v: { m?: unknown; i?: unknown; a?: unknown; b?: unknown }): string {
  if (typeof v.m !== "string" || !Object.hasOwn(FRASES, v.m) || typeof v.i !== "number") return "";
  const n = (x: unknown) => (typeof x === "string" ? x.slice(0, 40) : "");
  return (FRASES[v.m as Momento][v.i] ?? "").replace(/\{([ab])\}/g, (_, k) => n(k === "a" ? v.a : v.b));
}

const PRIORIDAD: Record<Momento, number> = { ganador: 9, salvados: 9, perdidos: 9, duelo: 8, tres: 7, nave: 6, empieza: 6, centinela: 6, cierra: 5, avisoCierre: 5, boveda: 4, suministros: 4, autoExplota: 3, autoRobado: 3, racha: 2, zona: 1, eliminado: 1 };
/** Los de relleno no se encolan: salen si hace rato que no habla, y si no, se pierden. */
const RELLENO = new Set<Momento>(["eliminado", "zona", "racha"]);
export const DURA_MS = 4500, ENTRE_MS = 6000;
const VIGENCIA_MS = 9000, AVISO_MS = 10000;

interface Partida { t: number; fase: string; ganador: string | null; zona: { fase: number; cierra: boolean; hasta: number }; jugadores: readonly { id: string; vivo: boolean; equipo: number; cae?: number }[]; /** Los gigantes, en Defensa. */ amenazas?: readonly { vida: number }[] }
type Suceso = { k: string; j?: string; de?: string | null; que?: string; h?: string };

/** El director: recibe la partida de quien la lleva y devuelve lo que toca decir ahora, o nada. */
export function crearVocero(azar: () => number = Math.random) {
  const usadas = new Map<Momento, number[]>(), dichos = new Set<string>(), bajas = new Map<string, number>();
  let cola: { m: Momento; a: string; b: string; vence: number }[] = [], libre = 0, ultimo = -Infinity;
  const saca = (m: Momento) => {
    const n = FRASES[m].length, ya = usadas.get(m) ?? [], quedan = FRASES[m].map((_, i) => i).filter(i => !ya.includes(i));
    const i = quedan[Math.floor(azar() * quedan.length)]!;
    usadas.set(m, [...ya, i].slice(-(n - 3))); return i;
  };
  return function paso(e: Partida, eventos: readonly Suceso[], nombre: (id: string) => string): Voz | null {
    const pon = (m: Momento, a = "", b = "") => {
      if (RELLENO.has(m) && (cola.length || e.t < ultimo + ENTRE_MS)) return;
      cola.push({ m, a, b, vence: e.t + VIGENCIA_MS });
    };
    const unaVez = (clave: string, m: Momento, a = "") => { if (!dichos.has(clave)) { dichos.add(clave); pon(m, a); } };
    const defensa = !!e.amenazas?.length;
    if (e.jugadores.some(j => j.cae === 1)) unaVez("nave", "nave");
    if (e.fase !== "cuenta") unaVez("empieza", defensa ? "centinela" : "empieza");
    const z = e.zona;
    if (z.fase >= 0 && z.cierra) unaVez("cierra" + z.fase, "cierra");
    else if (z.fase >= 0 && z.hasta - e.t <= AVISO_MS) unaVez("aviso" + z.fase, "avisoCierre");
    for (const ev of eventos) {
      if (ev.k === "aviso") pon(ev.que === "boveda" ? "boveda" : "suministros", ev.j ? nombre(ev.j) : "");
      else if (ev.k === "auto") { if (ev.h === "roba") pon("autoRobado", nombre(ev.j ?? "")); else if (ev.h === "explota") pon("autoExplota"); }
      else if (ev.k === "baja" && ev.j) {
        const n = ev.de ? (bajas.get(ev.de) ?? 0) + 1 : 0;
        if (ev.de) bajas.set(ev.de, n);
        if (ev.de && n >= 3) pon("racha", nombre(ev.de));
        else if (ev.de) pon("eliminado", nombre(ev.de), nombre(ev.j));
        else if (!defensa) pon("zona", "", nombre(ev.j));
      }
    }
    const vivos = e.jugadores.filter(j => j.vivo), bandos = new Set(vivos.map(j => j.equipo)).size;
    if (e.fase === "fin" && defensa) { cola = cola.filter(x => x.m === "salvados" || x.m === "perdidos"); libre = 0; unaVez("final", e.ganador ? "salvados" : "perdidos"); }
    else if (e.fase === "fin") { cola = cola.filter(x => x.m === "ganador"); libre = 0; if (e.ganador) unaVez("ganador", "ganador", nombre(e.ganador)); }
    else if (bandos === 2 && vivos.length === 2 && e.jugadores.length > 2) unaVez("duelo", "duelo");
    else if (bandos > 1 && vivos.length === 3 && e.jugadores.length > 3) unaVez("tres", "tres");

    cola = cola.filter(x => x.vence >= e.t).sort((a, b) => PRIORIDAD[b.m] - PRIORIDAD[a.m]);
    if (e.t < libre || !cola.length) return null;
    const x = cola.shift()!;
    libre = e.t + DURA_MS; ultimo = e.t;
    return { k: "voz", j: "", m: x.m, i: saca(x.m), a: x.a, b: x.b };
  };
}

interface Quien { nombre: string; personaje: string; /** El nombre que se le puso solo; si trae otro, ese lo eligió. */ auto?: string }
/** Quien no eligió nombre (y todo el CPU) se llama como su personaje: Hulk, Hulk2, Hulk3. */
export function ponNombres(gente: Quien[], delPersonaje: (id: string) => string): void {
  const elegido = (g: Quien) => !!g.nombre && g.nombre !== "Jugador" && g.nombre !== g.auto;
  const usados = new Set(gente.filter(elegido).map(g => g.nombre.toLowerCase()));
  for (const g of gente) {
    if (elegido(g)) continue;
    const base = delPersonaje(g.personaje);
    let n = base, k = 2;
    while (usados.has(n.toLowerCase())) n = base + k++;
    usados.add(n.toLowerCase()); g.nombre = g.auto = n;
  }
}
