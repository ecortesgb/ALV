// La partida como máquina de estados pura: aplicar(estado, acción) → estado nuevo.
// Nada aquí toca pantallas ni red. Cada acción trae un id único: si llega repetida (mala señal), se ignora.
import { crearAzar } from "./azar";
import { cartasPermitidas } from "./filtros";
import { yaSalio } from "./yaSalieron";
import { xpDePartida } from "./economia";
import { CARTAS_PODER, DADOS, TEMAS_TRIVIA } from "../content/catalogo";
import { RISA, type JuegoRisa } from "../content/risa";
import { CON_OBJETIVO, CONTRA_OTRO, MOTORES_CON_COMODINES, MOTORES_DE_TURNO, PRORROGA_S, SUERTES, esComodinPartida, type IdComodinPartida, type Suerte } from "../content/comodinesPartida";
import { CONTENIDO } from "../content";
import { aldeanos } from "./aldeanos";
import type { Carta, Configuracion, DefinicionJuego, Jugador, Motor, OpcionesTrivia, TemaImpostor } from "./types";

export type Fase = "contestando" | "revelada" | "terminada";

export interface EventoMotor { n: number; tipo: string; jugador?: string; datos?: unknown }

export interface EstadoPartida {
  version: number;
  juegoId: string;
  motor: Motor;
  /** Mazo del juego (lista, palabra, castigo…) y segundos del temporizador. */
  mazo?: string;
  segundos?: number;
  semilla: number;
  cfg: Configuracion;
  totalRondas: number;
  ronda: number; // empieza en 1
  fase: Fase;
  /** Jugador en turno (turnos-cartas). */
  turnoDe?: string;
  /** Lo que ve todo el mundo de la ronda: la carta, el tema o la pregunta. */
  carta?: { id: string; texto: string; opcionB?: string; tipo?: string };
  /** Lo que el azar eligió en la ronda y todos pueden ver: manecillas del reloj, ruleta, dados. */
  seleccion?: Record<string, unknown>;
  /** Datos privados por jugador: palabra del impostor, de quién es la pregunta… Nunca salen en la vista pública. */
  privado: Record<string, unknown>;
  /** Respuestas secretas. Solo se publican al revelar. */
  respuestas: Record<string, unknown>;
  /** Resultado de la ronda, público después de revelar. */
  revelado?: unknown;
  puntos: Record<string, number>;
  retos: Record<string, number>;
  /** Cartas de poder en la mano de cada jugador (máximo 3). Privadas: la vista pública solo dice cuántas. */
  manos: Record<string, string[]>;
  /** Cuántas veces se cambió la carta en esta ronda (para sacar otra con la misma semilla). */
  cambios: number;
  /** Última carta de poder usada, pública: «Ana usó Escudo». `n` cambia con cada uso (la TV lo anima una vez); `suerte`, lo que salió en ¿Voy a tener suerte?. */
  cartaUsada?: { jugador: string; carta: string; ronda: number; n?: number; suerte?: Suerte; /** A quién iba (comodines dirigidos). */ a?: string };
  /** Comodines de la colección usados en esta ronda (Maestro v1.72). Público: la TV y los celulares lo muestran. Se limpia en cada ronda. */
  efectos?: EfectosRonda;
  /** El anfitrión detuvo la partida: nadie puede contestar hasta reanudar. */
  pausada?: boolean;
  /** El impostor: la pista que cada quien dijo en la ronda (pública, máximo 40 letras). */
  pistas?: Record<string, string>;
  /** XP por reto en vivo que dio quien tiene el control (la acredita el servidor al dársela). */
  xpReto?: Record<string, number>;
  /** Ruleta de castigos del anfitrión: a quién le tocó y qué. `n` sube con cada giro. Comodines (v1.74): `ronda` en que salió
   * (solo ese castigo se puede cancelar o pasar), `anulado` (Salvavidas o Escudo), `doble` (Doble castigo), `de` (Relevo:
   * a quién le tocaba) y `contacto` (no se pasa a otra persona). */
  ruletaExtra?: { jugador: string; texto: string; n: number; ronda?: number; anulado?: boolean; doble?: boolean; de?: string; contacto?: boolean };
  /** Comodines que duran más de una ronda (Maestro v1.74): mesero, trampas que esperan y candados. Público. */
  duraderos?: Duraderos;
  /** A quién apuntó cada quien antes de pagar un comodín dirigido (fila `carta` gratis). El comodín lo usa al llegar. */
  apuntado?: Record<string, string>;
  /** Cuenta que tiene el control (anfitrión). Solo ella pausa, salta, revela y pasa de ronda. */
  control?: string;
  /** Quienes no contestaron y la ronda se cerró sin ellos («Seguir sin él»). No puntúan esa ronda. Se limpia al empezar la siguiente. */
  ausentes?: string[];
  /** Cuántas veces el anfitrión eligió «Esperar» en esta ronda (rearma el aviso de espera). */
  esperas?: number;
  /** El impostor con eliminación (cfg.impostor): quienes ya salieron por votación, en orden. */
  eliminados?: string[];
  /** Segunda vuelta: una votación del día empató entre `candidatos` y se vota otra vez solo entre ellos (ellos no votan).
   * `primera` es el conteo de la primera votación. Se limpia al empezar la ronda siguiente. */
  desempate?: Desempate;
  /** Verdad o reto nuevo (cfg.verdadReto): lo que se eligió en la ronda (verdad o reto, y si la pregunta la da la app o se dice en voz alta). */
  vr?: { eleccion?: "verdad" | "reto"; fuente?: "app" | "voz" };
  /** Verdad o reto nuevo: quienes ya usaron su única Verdad. */
  verdadUsada?: string[];
  /** Temperatura + Voltaje (cfg.ejes): cartas que ya salieron en la partida, para no repetirlas. Privado: no va en las vistas. */
  usadas?: string[];
  /** Pantalla de carga (cfg.explicar): el anfitrión ya tocó «¡Iniciar!». Antes de eso no corre ningún reloj. */
  comenzada?: boolean;
  /** Papeles en la mesa (cfg.impostor.papeles): «papeles» = repartidos, cada quien ve el suyo antes de la discusión.
   * Sin valor, la vuelta de palabras de siempre. */
  naveEtapa?: "papeles" | "discusion";
  /** Papeles: quienes ya tocaron «Ya lo vi». */
  vistos?: string[];
  /** Papeles: las palabras que dijo cada quien en las vueltas ya cerradas, en orden. */
  palabrasVueltas?: Record<string, string[]>;
  /** La verdadera, ya en la votación: quién escribió cada opción (`autores[i]`, vacío en la verdadera) y cuál es la verdadera.
   *  Nunca sale en la vista pública ni en la de un jugador: solo se publica al revelar. */
  falsas?: { autores: string[][]; real: number };
  accionesVistas: string[];
  bitacora: EventoMotor[];
}

/** ¿La partida sigue en su pantalla de carga? (pidió explicar, nadie ha hecho nada y el anfitrión no ha tocado «¡Iniciar!»). */
/** Lo que dejaron los comodines en la ronda. */
export interface EfectosRonda {
  /** Quienes ya usaron un comodín en esta ronda (uno por persona y por turno). */
  usados: string[];
  /** Rebaja (o la suerte lo suavizó): el reto se hace a la mitad. */
  rebaja?: boolean;
  /** La suerte lo duplicó: se hace dos veces y, si se cumple, vale el doble. */
  duplica?: boolean;
  /** La suerte: lo hace toda la mesa (los puntos siguen siendo de quien tiene el turno). */
  mesa?: boolean;
  /** Prórroga: segundos extra del turno. */
  extra?: number;
  /** Segundo intento: «listo» = armado; «usado» = ya se repitió una vez. */
  segundo?: "listo" | "usado";
  /** Dos caminos: las dos cartas para elegir. Mientras estén aquí, nadie califica. */
  caminos?: NonNullable<EstadoPartida["carta"]>[];
  /** ¿Voy a tener suerte?: lo que salió. */
  suerte?: Suerte;
  /** La suerte lo pasó a esta persona. */
  pasoA?: string;
  /** Mano amiga: quien ayuda en el reto. */
  ayuda?: string;
  /** Duelo de dados: quién retó, a quién, lo que sacó cada quien y quién perdió (ese cumple la carta). */
  duelo?: { reta: string; rival: string; dados: [number, number]; pierde: string };
  /** Contrarreloj: el temporizador de este turno corre con la mitad del tiempo (`segundosTurno`). */
  contrarreloj?: boolean;
  /** Candado: el comodín que paró (quién lo lanzó, contra quién y cuál). */
  bloqueo?: { de: string; a: string; carta: string };
}

/** Comodines que siguen vivos entre rondas (Maestro v1.74). `n` es el número de la bitácora al usarse (para saber el último). */
export interface Duraderos {
  /** Cambio de mesero: quién sirve de beber a todos hasta que acabe este juego, y quién le dio el delantal. */
  mesero?: { jugador: string; de: string; n: number };
  /** Doble castigo y Contrarreloj que esperan el siguiente castigo o turno de la persona `a`. */
  trampas?: { carta: "doble-castigo" | "contrarreloj"; a: string; de: string; n: number }[];
  /** Candados puestos: valen en su ronda contra el siguiente comodín que les lancen. */
  candados?: { jugador: string; ronda: number }[];
}

/** Castigo final de la nave, por perdedor. Los comodines lo cancelan, lo pasan o lo duplican. */
export interface CastigoNave { texto: string; trago: boolean; contacto?: boolean; anulado?: boolean; doble?: boolean; de?: string }

export const enCarga = (e: EstadoPartida) =>
  !!e.cfg.explicar && !e.comenzada && e.ronda === 1 && e.fase === "contestando" && Object.keys(e.respuestas).length === 0 && Object.keys(e.pistas ?? {}).length === 0 && !e.vr;

export type Accion =
  | { id: string; tipo: "contestar"; jugador: string; valor: unknown }
  | { id: string; tipo: "revelar" }
  | { id: string; tipo: "siguiente" }
  | { id: string; tipo: "terminar" }
  /** El anfitrión entrega una carta ya pagada (la compra la valida el servidor). */
  | { id: string; tipo: "dar-carta"; jugador: string; carta: string }
  /** `cuenta`: comodín de la colección, ya descontado o cobrado por el servidor (fila `comodin`). Sin él, la mano vieja de la partida. */
  | { id: string; tipo: "usar-carta"; jugador: string; carta: string; cuenta?: boolean }
  /** Dos caminos: quien lo usó elige la carta 0 o la 1. */
  | { id: string; tipo: "camino"; jugador: string; i: 0 | 1 }
  /** Comodín dirigido: a quién va, justo antes de pagarlo (no cuesta nada ni se ve). */
  | { id: string; tipo: "apuntar"; jugador: string; a: string }
  | { id: string; tipo: "pausar" }
  | { id: string; tipo: "reanudar" }
  /** Salta la ronda sin puntos (se acabó el tiempo o alguien no contesta). */
  | { id: string; tipo: "saltar" }
  /** El anfitrión elige seguir sin quien no contesta: se revela con lo que hay y los ausentes no puntúan la ronda. */
  | { id: string; tipo: "seguir-sin" }
  /** El anfitrión elige seguir esperando: la ronda sigue abierta y el aviso se rearma. */
  | { id: string; tipo: "esperar" }
  | { id: string; tipo: "pista"; jugador: string; texto: string }
  | { id: string; tipo: "xp-reto"; jugador: string; xp: number }
  | { id: string; tipo: "ruleta" }
  | { id: string; tipo: "pasar-control"; jugador: string }
  /** Se acabó el tiempo del turno (temporizador): el turno pasa al siguiente. Lo manda quien corre el motor. */
  | { id: string; tipo: "tiempo" }
  /** El anfitrión cerró la pantalla de carga: empieza la partida (y sus relojes) para todos. */
  | { id: string; tipo: "comenzar" }
  /** Papeles: un jugador ya vio su papel («Ya lo vi»). */
  | { id: string; tipo: "visto"; jugador: string }
  /** Papeles: el anfitrión abre la discusión (empieza la vuelta de palabras). */
  | { id: string; tipo: "discutir" };

export const MAX_PISTA = 40;

export const MAX_EN_MANO = 3;
const IDS_PODER = CARTAS_PODER.map(c => c.id) as string[];

/** Una acción antes de ponerle su id único. */
export type AccionSinId = Accion extends infer A ? (A extends Accion ? Omit<A, "id"> : never) : never;

export interface Contenido { cartas: Carta[]; temas: TemaImpostor[] }

// ---------- Mecánicas ----------

export interface Preparacion { carta?: EstadoPartida["carta"]; privado: Record<string, unknown>; turnoDe?: string; seleccion?: Record<string, unknown>; naveEtapa?: "discusion" }
/** `privado`: si viene, reemplaza el privado de la partida (Aldeanos: lo que investigó el detective, a quién protegió el doctor). */
export interface Puntuacion { puntos: Record<string, number>; retos?: Record<string, number>; revelado: unknown; eliminados?: string[]; privado?: Record<string, unknown> }

/** Una votación empatada entre varias personas que pasa a una segunda vuelta. */
export interface Desempate { candidatos: string[]; primera: Record<string, number> }

export interface Mecanica {
  preparar(e: EstadoPartida, c: Contenido): Preparacion;
  /** Si la votación que acaba de cerrarse empató entre personas y hay quién desempate, los empatados; si no, null. Solo se pide una vez por ronda. */
  desempate?(e: EstadoPartida): Desempate | null;
  /** Quién debe contestar en esta ronda. */
  quienes(e: EstadoPartida): string[];
  valida(e: EstadoPartida, jugador: string, valor: unknown): boolean;
  /** `c` solo lo usan las mecánicas que sacan cartas al revelar (castigos de la nave). */
  puntuar(e: EstadoPartida, c?: Contenido): Puntuacion;
}

export const ids = (e: EstadoPartida) => e.cfg.jugadores.map(j => j.id);
const nombre = (e: EstadoPartida, id?: string) => e.cfg.jugadores.find(j => j.id === id)?.nombre ?? "";
export const azarDeRonda = (e: EstadoPartida) => crearAzar(e.semilla * 1000 + e.ronda + e.cambios * 7919);

function personalizar(texto: string, e: EstadoPartida, para: Jugador | undefined, otro: Jugador | undefined) {
  return texto
    .replaceAll("{pareja}", nombre(e, para?.parejaDe) || "tu pareja")
    .replaceAll("{alguien}", otro?.nombre ?? "alguien");
}

function sacarCarta(e: EstadoPartida, c: Contenido, mazos: string[]): Carta | undefined {
  let pool = cartasPermitidas(e.cfg, c.cartas, mazos);
  if (pool.length === 0) return undefined;
  // Temperatura + Voltaje: sin repetir carta en la partida. Si ya salieron todas, se vuelve a usar el mazo completo.
  if ((e.cfg.ejes || e.motor === "trivia" || e.motor === "verdadera" || e.motor === "mejor") && e.usadas?.length) {
    const nuevas = pool.filter(x => !e.usadas!.includes(x.id));
    if (nuevas.length) pool = nuevas;
  }
  // Sin repetir entre noches: primero las que no han salido en este aparato. Si ya salieron todas, el mazo completo.
  if (e.cfg.yaSalieron) {
    const nuevas = pool.filter(x => !yaSalio(e.cfg.yaSalieron, x.id));
    if (nuevas.length) pool = nuevas;
  }
  return azarDeRonda(e).elegir(pool);
}

/** Temperatura + Voltaje: anota la carta nueva que quedó en la mesa. Las partidas sin ejes no cambian. */
function anotarCarta(antes: EstadoPartida | undefined, n: EstadoPartida): EstadoPartida {
  const id = n.carta?.id;
  if (!(n.cfg.ejes || n.motor === "trivia" || n.motor === "verdadera" || n.motor === "mejor") || !id || id === antes?.carta?.id || (n.usadas ?? []).includes(id)) return n;
  return { ...n, usadas: [...(n.usadas ?? []), id] };
}

/** Normaliza una respuesta escrita para comparar: sin acentos, minúsculas, sin espacios de más. */
export function normalizar(t: string): string {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

// ---------- Verdad o reto con herramientas (Maestro 6A.6 B y 6A.11 C4, C9, C13) ----------
// Una herramienta (en orden, ruleta, reloj, dados o cartas de póker) decide quién pregunta y quién responde.
// Quien responde elige Verdad o Reto (Verdad solo una vez por jugador). Quien pregunta decide si la app da la carta
// o la dice en voz alta, y después califica: cumplió o tomó. Con un comodín, quien responde pasa sin tomar.

export type HerramientaVR = "orden" | "ruleta" | "reloj" | "dados" | "poker";
export const HERRAMIENTAS_VR: HerramientaVR[] = ["orden", "ruleta", "reloj", "dados", "poker"];
/** Puntos de cada resultado. «Tomar» da 1 punto, menos que cumplir un reto (decisión de Elías, Maestro 6A.11 C4). */
export const VR_PUNTOS = { verdad: 1, reto: 2, tomar: 1 } as const;
export const conVerdadReto = (e: Pick<EstadoPartida, "motor" | "cfg">) => e.motor === "turnos-cartas" && !!e.cfg.verdadReto;
export interface SeleccionVR {
  herramienta: HerramientaVR; pregunta: string; responde: string;
  /** Dados: lo que sacó cada quien. */ dados?: Record<string, number>;
  /** Póker: carta de cada quien (valor 2 a 14, palo 0 a 3). */ cartas?: Record<string, { v: number; p: number }>;
}
export const seleccionVR = (e: EstadoPartida) => e.seleccion as unknown as SeleccionVR;
/** Etapa de la ronda: elegir (quien responde), fuente (quien pregunta), calificar (quien pregunta) o listo (pasó con comodín). */
export function etapaVR(e: EstadoPartida): "elegir" | "fuente" | "calificar" | "listo" {
  const s = seleccionVR(e);
  if (e.respuestas[s.responde] === "paso" || e.respuestas[s.responde] === "tiempo") return "listo";
  if (!e.vr?.eleccion) return "elegir";
  if (!e.vr.fuente) return "fuente";
  return "calificar";
}

/** Carta de la app para lo que se eligió (respeta nivel, lugar y demás filtros). */
function cartaVR(e: EstadoPartida, c: Contenido, tipo: "verdad" | "reto", cambios: number): EstadoPartida["carta"] {
  const s = seleccionVR(e);
  const carta = sacarCarta({ ...e, cambios }, c, [tipo]);
  const para = e.cfg.jugadores.find(j => j.id === s.responde), otro = e.cfg.jugadores.find(j => j.id === s.pregunta);
  return carta ? { id: carta.id, texto: personalizar(carta.texto, e, para, otro), tipo } : undefined;
}

const verdadRetoNuevo: Mecanica = {
  preparar(e) {
    const azar = azarDeRonda(e), js = ids(e), n = js.length;
    const herramienta = e.cfg.verdadReto?.herramienta ?? "orden";
    let pregunta: string, responde: string;
    const extra: Partial<SeleccionVR> = {};
    if (herramienta === "orden") {
      const k = (e.ronda - 1) % n;
      responde = js[k]!; pregunta = js[(k - 1 + n) % n]!;
    } else if (herramienta === "ruleta") {
      responde = azar.elegir(js); pregunta = azar.elegir(js.filter(j => j !== responde));
    } else if (herramienta === "reloj") {
      // Manecilla chica: quién pregunta. Manecilla grande: quién responde. Pueden caer en vecinos.
      [pregunta, responde] = azar.mezclar(js) as [string, string];
    } else if (herramienta === "dados") {
      // Cada quien tira un dado: el más alto pregunta y el más bajo responde (empates: los desempata el azar).
      const dados: Record<string, number> = {}, desempate: Record<string, number> = {};
      for (const j of js) { dados[j] = azar.entero(6) + 1; desempate[j] = azar.siguiente(); }
      const orden = [...js].sort((a, b) => dados[b]! - dados[a]! || desempate[b]! - desempate[a]!);
      pregunta = orden[0]!; responde = orden[n - 1]!; extra.dados = dados;
    } else {
      // Póker: una carta a cada quien de una baraja; la más alta pregunta y la más baja responde (el palo desempata).
      const baraja = azar.mezclar(Array.from({ length: 52 }, (_, i) => ({ v: 2 + Math.floor(i / 4), p: i % 4 })));
      const cartas: Record<string, { v: number; p: number }> = {};
      js.forEach((j, i) => { cartas[j] = baraja[i]!; });
      const valor = (j: string) => cartas[j]!.v * 4 + cartas[j]!.p;
      const orden = [...js].sort((a, b) => valor(b) - valor(a));
      pregunta = orden[0]!; responde = orden[n - 1]!; extra.cartas = cartas;
    }
    const seleccion: SeleccionVR = { herramienta, pregunta, responde, ...extra };
    return { privado: {}, turnoDe: responde, seleccion: seleccion as unknown as Record<string, unknown> };
  },
  quienes(e) {
    const s = seleccionVR(e), et = etapaVR(e);
    return et === "fuente" || et === "calificar" ? [s.pregunta] : [s.responde];
  },
  valida: (e, _j, v) => etapaVR(e) === "calificar" && (v === "cumplio" || v === "tomo"),
  puntuar(e) {
    const s = seleccionVR(e);
    const propia = e.respuestas[s.responde];
    const resultado = propia === "paso" || propia === "tiempo" ? propia : (e.respuestas[s.pregunta] as "cumplio" | "tomo" | undefined) ?? "paso";
    const esReto = e.vr?.eleccion === "reto";
    const p = resultado === "cumplio" ? (esReto ? VR_PUNTOS.reto : VR_PUNTOS.verdad) : resultado === "tomo" ? VR_PUNTOS.tomar : 0;
    return {
      puntos: { [s.responde]: p },
      retos: { [s.responde]: resultado === "cumplio" && esReto ? 1 : 0 },
      revelado: { jugador: s.responde, pregunta: s.pregunta, eleccion: e.vr?.eleccion ?? null, resultado, cumplio: resultado === "cumplio" },
    };
  },
};

/** Verdad o reto: el jugador en turno cumple (+1 verdad, +2 reto) o pasa (0, sin castigo). */
const turnosCartas: Mecanica = {
  preparar(e, c) {
    // En orden, o la ruleta elige a alguien al azar (la pantalla la gira con `seleccion.indice`).
    const conRuleta = e.cfg.turno === "ruleta";
    const indice = conRuleta ? azarDeRonda(e).entero(e.cfg.jugadores.length) : (e.ronda - 1) % e.cfg.jugadores.length;
    const turno = e.cfg.jugadores[indice];
    const carta = sacarCarta(e, c, ["verdad", "reto"]);
    const otros = e.cfg.jugadores.filter(j => j.id !== turno?.id);
    const otro = otros.length ? azarDeRonda(e).elegir(otros) : undefined;
    return {
      turnoDe: turno?.id,
      privado: {},
      ...(conRuleta ? { seleccion: { indice } } : {}),
      carta: carta && { id: carta.id, texto: personalizar(carta.texto, e, turno, otro), tipo: carta.mazo },
    };
  },
  quienes: e => (e.turnoDe ? [e.turnoDe] : []),
  valida: (_e, _j, v) => v === "cumplio" || v === "paso",
  puntuar(e) {
    const j = e.turnoDe!;
    const cumplio = e.respuestas[j] === "cumplio";
    const esReto = e.carta?.tipo === "reto";
    return {
      puntos: { [j]: cumplio ? (esReto ? 2 : 1) : 0 },
      retos: { [j]: cumplio && esReto ? 1 : 0 },
      revelado: { jugador: j, cumplio },
    };
  },
};

/** ¿Qué prefieres?: todos eligen en secreto. Con 3+, la mayoría suma 1. Con 2, cada uno predice al otro. */
const votacion: Mecanica = {
  preparar(e, c) {
    const carta = sacarCarta(e, c, ["que-prefieres"]);
    return { privado: {}, carta: carta && { id: carta.id, texto: carta.texto, opcionB: carta.opcionB } };
  },
  quienes: ids,
  valida(e, _j, v) {
    const ok = (x: unknown) => x === "a" || x === "b";
    if (e.cfg.jugadores.length === 2) {
      const r = v as { eleccion?: unknown; prediccion?: unknown } | null;
      return !!r && ok(r.eleccion) && ok(r.prediccion);
    }
    return ok(v);
  },
  puntuar(e) {
    const js = ids(e);
    const puntos: Record<string, number> = {};
    if (js.length === 2) {
      const [a, b] = js as [string, string];
      const ra = e.respuestas[a] as { eleccion: string; prediccion: string } | undefined;
      const rb = e.respuestas[b] as { eleccion: string; prediccion: string } | undefined;
      // Si falta uno, la predicción del otro no se puede comprobar: nadie suma.
      puntos[a] = ra && rb && ra.prediccion === rb.eleccion ? 1 : 0;
      puntos[b] = ra && rb && rb.prediccion === ra.eleccion ? 1 : 0;
      return { puntos, revelado: { respuestas: e.respuestas } };
    }
    const cuenta = { a: 0, b: 0 };
    for (const j of js) if (j in e.respuestas) cuenta[e.respuestas[j] as "a" | "b"]++;
    const mayoria = cuenta.a === cuenta.b ? null : cuenta.a > cuenta.b ? "a" : "b";
    for (const j of js) puntos[j] = mayoria && e.respuestas[j] === mayoria ? 1 : 0;
    // La minoría bebe algo (Elías, 27 nov, 1B): opción apagada de inicio. Lo que quiera, agua vale; no da puntos.
    const beben = e.cfg.minoriaBebe && mayoria ? js.filter(j => j in e.respuestas && e.respuestas[j] !== mayoria) : undefined;
    return { puntos, revelado: { cuenta, mayoria, respuestas: e.respuestas, ...(beben ? { beben } : {}) } };
  },
};

// ---------- El impostor con eliminación (Maestro v1.44) ----------
// Una vuelta = cada quien que sigue en juego dice o escribe su palabra en orden; luego todos votan.
// El más votado sale (empate: nadie sale). Si atrapan a todos los impostores, ganan los civiles; si los
// impostores igualan a los civiles (o se acaban las vueltas), ganan los impostores. La palabra no cambia
// entre vueltas y solo se revela al final.

/** ¿Esta partida es El impostor con eliminación? */
export const conEliminacion = (e: Pick<EstadoPartida, "motor" | "cfg">) => e.motor === "rol-secreto" && !!e.cfg.impostor;
/** Máximo de impostores para `n` jugadores: siempre menos que los civiles. */
export const maxImpostores = (n: number) => Math.max(1, Math.floor((n - 1) / 2));
/** Quienes siguen en juego. */
export const vivos = (e: EstadoPartida) => ids(e).filter(j => !(e.eliminados ?? []).includes(j));
const ordenVuelta = (e: EstadoPartida) => ((e.seleccion?.orden ?? []) as string[]);
/** «pistas» mientras alguien del orden no ha dicho su palabra; luego «votar». */
export type EtapaImpostor = "papeles" | "pistas" | "votar";
export const etapaImpostor = (e: EstadoPartida): EtapaImpostor => e.naveEtapa === "papeles" ? "papeles" : (ordenVuelta(e).some(j => !(j in (e.pistas ?? {}))) ? "pistas" : "votar");
const siguienteEnHablar = (e: EstadoPartida, pistas: Record<string, string>) => ordenVuelta(e).find(j => !(j in pistas));
const esImpostor = (e: EstadoPartida, j: string) => (e.privado[j] as { rol?: string } | undefined)?.rol === "impostor";
const esBufon = (e: EstadoPartida, j: string) => (e.privado[j] as { rol?: string } | undefined)?.rol === "bufon";
/** Con menos jugadores no hay sitio para el Bufón. */
export const MIN_BUFON = 4;
type Fin = "civiles" | "impostores" | "bufon";
/** ¿`j` es del bando que ganó? El Bufón va solo: ni es civil ni impostor a la hora de cobrar. */
const gana = (e: EstadoPartida, j: string, fin: Fin) => fin === "bufon" ? esBufon(e, j) : !esBufon(e, j) && (fin === "impostores") === esImpostor(e, j);

/** Palabras que pueden salir de un tema: las de siempre y, con más Temperatura, las de ese nivel y los de abajo. */
export function palabrasDeTema(t: TemaImpostor, temperatura: number): string[] {
  if (temperatura < 2 || !t.porNivel) return t.palabras;
  return [...t.palabras, ...(t.porNivel[2] ?? []), ...(temperatura >= 3 ? t.porNivel[3] ?? [] : [])];
}

/** Elige el tema según las opciones: uno fijo, el del escenario o al azar entre los permitidos. */
function temaElegido(e: EstadoPartida, c: Contenido, azar: ReturnType<typeof crearAzar>): TemaImpostor {
  // Las categorías de la nave solo las sortean las partidas con papeles; las demás, nunca (partidas guardadas iguales).
  const nave = !!e.cfg.impostor?.papeles;
  // En la nave lo adulto lo abre solo la Temperatura en Extremo (el Voltaje es para los castigos; Elías, 25 nov).
  const adulto = nave && e.cfg.ejes ? e.cfg.ejes.temperatura === 3 : e.cfg.adulto;
  const permitido = (t: TemaImpostor) => (!t.adulto || adulto) && !!t.soloNave === nave;
  const pedido = e.cfg.impostor?.tema;
  const fijo = pedido === "escenario" ? c.temas.find(t => t.escenario === e.cfg.escenario && permitido(t)) : c.temas.find(t => t.id === pedido && permitido(t));
  if (fijo) return fijo;
  const pool = c.temas.filter(t => permitido(t) && (t.escenario === null || t.escenario === e.cfg.escenario));
  return azar.elegir(pool.length ? pool : c.temas.filter(t => !t.adulto && !!t.soloNave === nave));
}

/** Cuenta una votación de día: votos por persona y cuántos fueron a «Nadie». Solo cuentan quienes votaron. */
export function conteoDeVotos(respuestas: Record<string, unknown>, votantes: string[]) {
  const votos: Record<string, number> = {};
  let saltos = 0;
  for (const j of votantes) {
    const v = respuestas[j] as string | undefined;
    if (v === SALTAR_VOTO) saltos++;
    else if (v) votos[v] = (votos[v] ?? 0) + 1;
  }
  return { votos, saltos };
}
/** ¿Esta votación empató entre personas (y no gana «Nadie»)? Devuelve los empatados si, además, queda quién los desempate. */
export function empateDeVotos(e: EstadoPartida, votantes: string[], vivosAhora: string[]): Desempate | null {
  if (e.desempate) return null; // una sola segunda vuelta por ronda
  const { votos, saltos } = conteoDeVotos(e.respuestas, votantes);
  const max = Math.max(0, ...Object.values(votos));
  const empatados = Object.keys(votos).filter(k => votos[k] === max);
  if (max === 0 || empatados.length < 2 || max <= saltos) return null;
  if (vivosAhora.filter(j => !empatados.includes(j)).length < 1) return null; // todos los que siguen están empatados: nadie vota
  return { candidatos: empatados, primera: votos };
}
/** Quienes votan ahora: en la segunda vuelta, los que no están empatados. */
export const votantesDe = (e: EstadoPartida, quedan: string[]) => e.desempate ? quedan.filter(j => !e.desempate!.candidatos.includes(j)) : quedan;

const impostorEliminacion: Mecanica = {
  preparar(e, c) {
    const azar = azarDeRonda(e);
    let privado = e.privado, carta = e.carta;
    if (e.ronda === 1 || Object.keys(privado).length === 0) {
      // El secreto se reparte una sola vez: misma palabra y mismos impostores toda la partida.
      const tema = temaElegido(e, c, azar);
      const palabra = azar.elegir(palabrasDeTema(tema, e.cfg.ejes?.temperatura ?? 1));
      const cuantos = Math.min(Math.max(1, Math.floor(e.cfg.impostor?.cantidad ?? 1)), maxImpostores(ids(e).length));
      const revueltos = azar.mezclar(ids(e)), impostores = revueltos.slice(0, cuantos);
      // El Bufón sale del mismo sorteo: es el siguiente de la fila, así que con o sin él los impostores son los mismos.
      const bufon = e.cfg.impostor?.bufon && revueltos.length >= MIN_BUFON ? revueltos[cuantos] : undefined;
      privado = {};
      for (const j of ids(e)) {
        const pista = e.cfg.impostor?.pista ? tema.pistas?.[palabra] : undefined;
        privado[j] = impostores.includes(j)
          ? { rol: "impostor", tema: tema.nombre, companeros: impostores.filter(x => x !== j), ...(pista ? { pista } : {}) }
          : { rol: j === bufon ? "bufon" : "civil", tema: tema.nombre, palabra };
      }
      carta = { id: `tema-${tema.id}`, texto: tema.nombre };
    }
    // Orden de la vuelta: empieza alguien al azar y sigue el orden de la sala, solo quienes siguen en juego.
    const quedan = vivos(e);
    const inicio = quedan.length ? azar.entero(quedan.length) : 0;
    const orden = [...quedan.slice(inicio), ...quedan.slice(0, inicio)];
    return { privado, carta, turnoDe: orden[0], seleccion: { orden } };
  },
  quienes: e => (e.naveEtapa ? [] : etapaImpostor(e) === "pistas" ? (e.turnoDe ? [e.turnoDe] : []) : votantesDe(e, vivos(e))),
  valida: (e, j, v) => etapaImpostor(e) === "votar" && typeof v === "string"
    && ((enNave(e) && v === SALTAR_VOTO) || (v !== j && (e.desempate ? e.desempate.candidatos : vivos(e)).includes(v))),
  desempate: e => etapaImpostor(e) === "votar" ? empateDeVotos(e, votantesDe(e, vivos(e)), vivos(e)) : null,
  puntuar(e, c) {
    const quedan = vivos(e), nave = enNave(e);
    const votos: Record<string, number> = {};
    let saltos = 0;
    for (const j of quedan) {
      const v = e.respuestas[j] as string | undefined;
      if (v === SALTAR_VOTO && nave) saltos++;
      else if (v) votos[v] = (votos[v] ?? 0) + 1;
    }
    const max = Math.max(0, ...Object.values(votos));
    const masVotados = Object.keys(votos).filter(k => votos[k] === max);
    // Empate entre personas, o «Nadie» con tantos votos o más que el más votado: nadie sale.
    const eliminado = max > 0 && masVotados.length === 1 && max > saltos ? masVotados[0]! : null;
    const eliminados = eliminado ? [...(e.eliminados ?? []), eliminado] : [...(e.eliminados ?? [])];
    const siguen = ids(e).filter(j => !eliminados.includes(j));
    const impostoresVivos = siguen.filter(j => esImpostor(e, j)).length;
    const civilesVivos = siguen.length - impostoresVivos;
    // Sacar al Bufón acaba la partida ahí mismo: gana él, pase lo que pase con los demás.
    const fin: Fin | null = eliminado && esBufon(e, eliminado) ? "bufon" : impostoresVivos === 0 ? "civiles" : impostoresVivos >= civilesVivos || e.ronda >= e.totalRondas ? "impostores" : null;
    const puntos: Record<string, number> = {};
    for (const j of quedan) {
      const voto = e.respuestas[j] as string | undefined;
      let p = 0;
      if (esImpostor(e, j)) { if (j !== eliminado) p += 1; } // sobrevivir a la votación
      else if (voto && esImpostor(e, voto)) p += 1; // votar por un impostor
      puntos[j] = p;
    }
    // Premio final: en la nave +5 a cada impostor o +3 a cada civil (Elías, 24 nov); antes +3 / +2.
    // Última oportunidad: si acaban de atrapar al último impostor, antes de cerrar elige la palabra entre varias.
    if (fin === "civiles" && e.cfg.impostor?.adivina && eliminado && c) {
      const opciones = opcionesAdivina(e, c);
      if (opciones) return { puntos, eliminados, revelado: { votos, saltos, eliminado, empate: false, fin: null, eraImpostor: true, quedan: 0, adivina: { jugador: eliminado, opciones } } };
    }
    const premio = premioFinal(fin, nave);
    if (fin) for (const j of ids(e)) if (gana(e, j, fin)) puntos[j] = (puntos[j] ?? 0) + premio;
    const bufon = ids(e).find(j => esBufon(e, j));
    const final = fin ? { palabra: palabraSecreta(e), impostores: ids(e).filter(j => esImpostor(e, j)), ...(bufon ? { bufon } : {}) } : {};
    if (!nave) {
      return {
        puntos, eliminados,
        revelado: { votos, eliminado, eraImpostor: eliminado ? esImpostor(e, eliminado) : false, empate: masVotados.length > 1, quedan: impostoresVivos, fin, ...(e.desempate ? { desempate: e.desempate } : {}), ...final },
      };
    }
    // «No revelar hasta descubrir a todos»: mientras la partida sigue, no se dice si el expulsado era impostor ni cuántos quedan.
    const secreto = e.cfg.impostor?.revelar === false && !fin;
    const castigos = fin && e.cfg.impostor?.castigo && c ? castigosNave(e, c, fin) : undefined;
    return {
      puntos, eliminados,
      revelado: {
        votos, saltos, eliminado, empate: masVotados.length > 1 || (max > 0 && saltos >= max), fin,
        ...(e.desempate ? { desempate: e.desempate } : {}),
        ...(secreto ? { secreto: true } : { eraImpostor: eliminado ? esImpostor(e, eliminado) : false, quedan: impostoresVivos }),
        ...final, ...(castigos ? { castigos } : {}),
      },
    };
  },
};

const premioFinal = (fin: Fin | null, nave: boolean) => (fin === "civiles" || fin === null ? (nave ? 3 : 2) : (nave ? 5 : 3));
const palabraSecreta = (e: EstadoPartida) => (e.privado[ids(e).find(j => !esImpostor(e, j)) ?? ""] as { palabra?: string } | undefined)?.palabra ?? "";

/** La palabra y hasta 5 más de su categoría, revueltas con la semilla de la partida. null si la categoría no da para elegir. */
function opcionesAdivina(e: EstadoPartida, c: Contenido): string[] | null {
  const tema = c.temas.find(t => `tema-${t.id}` === e.carta?.id), palabra = palabraSecreta(e);
  if (!tema || !palabra) return null;
  const azar = crearAzar(e.semilla * 71 + 977);
  const otras = azar.mezclar([...new Set(palabrasDeTema(tema, e.cfg.ejes?.temperatura ?? 1))].filter(p => p !== palabra)).slice(0, 5);
  return otras.length ? azar.mezclar([palabra, ...otras]) : null;
}

export interface Adivina { jugador: string; opciones: string[]; eleccion?: string; acierto?: boolean }
/** El impostor atrapado que todavía no elige la palabra. Mientras exista, la ronda no se puede cerrar. */
export function adivinaPendiente(e: EstadoPartida): Adivina | null {
  const r = e.revelado as { fin?: unknown; adivina?: Adivina } | undefined;
  return e.fase === "revelada" && r?.adivina && !r.fin ? r.adivina : null;
}

/** Cierra la última oportunidad: con la palabra gana el impostor; si no (o si no contestó, null), los civiles. */
function resolverAdivina(e: EstadoPartida, c: Contenido, eleccion: string | null): EstadoPartida {
  const pendiente = adivinaPendiente(e)!, palabra = palabraSecreta(e), acierto = eleccion === palabra;
  const fin = acierto ? "impostores" as const : "civiles" as const;
  const puntos = { ...e.puntos }, premio = premioFinal(fin, enNave(e));
  for (const j of ids(e)) if (gana(e, j, fin) && !e.ausentes?.includes(j)) puntos[j] = (puntos[j] ?? 0) + premio;
  const castigos = e.cfg.impostor?.castigo ? castigosNave(e, c, fin) : undefined;
  const cerrado = {
    ...(e.revelado as object), fin, palabra, impostores: ids(e).filter(j => esImpostor(e, j)),
    ...(ids(e).some(j => esBufon(e, j)) ? { bufon: ids(e).find(j => esBufon(e, j)) } : {}),
    adivina: { ...pendiente, ...(eleccion ? { eleccion } : {}), acierto }, ...(castigos ? { castigos } : {}),
  };
  const { revelado, duraderos } = dobleEnNave(e, cerrado);
  return { ...e, puntos, revelado, ...(duraderos !== e.duraderos ? { duraderos } : {}), bitacora: registrar(e, "adivina", pendiente.jugador, { acierto }) };
}

/** Valor del voto «Nadie» (saltar el voto) en la nave. */
export const SALTAR_VOTO = "saltar";
/** ¿Esta partida juega El impostor con las reglas de la nave? */
export const enNave = (e: Pick<EstadoPartida, "motor" | "cfg">) => conEliminacion(e) && !!e.cfg.impostor?.nave;
/** ¿Esta partida de la nave reparte papeles en la mesa antes de la primera vuelta? */
export const conPapeles = (e: Pick<EstadoPartida, "motor" | "cfg">) => enNave(e) && !!e.cfg.impostor?.papeles;

/** Acciones que valen mientras cada quien ve su papel. */
const EN_PAPELES = new Set(["visto", "discutir", "comenzar", "terminar", "pausar", "reanudar", "xp-reto", "pasar-control"]);
/** Aldeanos, discusión del día: nadie vota; solo el anfitrión (o el tiempo) la cierra. */
const EN_DISCUSION = new Set(["discutir", "saltar", "tiempo", "comenzar", "terminar", "pausar", "reanudar", "xp-reto", "pasar-control"]);

/** Castigo de la nave: a todos los que no ganaron (el Bufón pierde con cualquiera de los dos bandos). Con Drunk, cartas de trago
 * (siempre «de lo que tengas»); sin Drunk, castigos leves. Sale con la semilla de la partida: se reconstruye igual. */
function castigosNave(e: EstadoPartida, c: Contenido, fin: Fin): Record<string, CastigoNave> {
  return castigosPara(e, c, ids(e).filter(j => !gana(e, j, fin)));
}

/** Castigos para la lista de perdedores (La nave y Aldeanos): mismas cartas, mismo reparto con la semilla de la partida. */
export function castigosPara(e: EstadoPartida, c: Contenido, perdedores: string[], mazos = ["castigo-nave"]): Record<string, CastigoNave> {
  const permitidas = cartasPermitidas(e.cfg, c.cartas, mazos);
  // Voltaje (Elías, 25 nov): cada nivel saca sus castigos; si no hay de ese nivel, los del nivel de abajo.
  const voltaje = e.cfg.ejes?.voltaje ?? 1;
  const nivelDe = (x: { nivel?: number }) => x.nivel ?? 1;
  const hay = (n: number) => permitidas.some(x => nivelDe(x) === n && x.drunk === !!e.cfg.drunk);
  const nivel = [voltaje, 2, 1].find(n => n <= voltaje && hay(n)) ?? 1;
  const delTipo = permitidas.filter(x => x.drunk === !!e.cfg.drunk && nivelDe(x) === nivel);
  const pool = crearAzar(e.semilla * 53 + 4099).mezclar(delTipo.length ? delTipo : permitidas.filter(x => !x.drunk));
  const out: Record<string, CastigoNave> = {};
  if (!pool.length) return out;
  perdedores.forEach((j, i) => { const x = pool[i % pool.length]!; out[j] = { texto: x.texto, trago: x.drunk, ...(x.contacto ? { contacto: true } : {}) }; });
  return out;
}

/** El impostor: todos ven la palabra menos uno. Votan a quién creen impostor. */
const rolSecretoClasico: Mecanica = {
  preparar(e, c) {
    const azar = azarDeRonda(e);
    const clasicos = c.temas.filter(t => !t.soloConfig && !t.soloNave);
    const temas = clasicos.filter(t => (!t.adulto || e.cfg.adulto) && (t.escenario === null || t.escenario === e.cfg.escenario));
    const tema = azar.elegir(temas.length ? temas : clasicos.filter(t => !t.adulto));
    const palabra = azar.elegir(tema.palabras);
    const impostor = azar.elegir(ids(e));
    const privado: Record<string, unknown> = {};
    for (const j of ids(e)) privado[j] = j === impostor ? { rol: "impostor", tema: tema.nombre } : { rol: "civil", tema: tema.nombre, palabra };
    return { privado, carta: { id: `tema-${tema.id}`, texto: tema.nombre } };
  },
  quienes: ids,
  valida: (e, j, v) => typeof v === "string" && v !== j && ids(e).includes(v),
  puntuar(e) {
    const impostor = ids(e).find(j => (e.privado[j] as { rol: string }).rol === "impostor")!;
    const votos: Record<string, number> = {};
    for (const j of ids(e)) { const v = e.respuestas[j] as string | undefined; if (v) votos[v] = (votos[v] ?? 0) + 1; }
    const max = Math.max(...Object.values(votos));
    const masVotados = Object.keys(votos).filter(k => votos[k] === max);
    const atrapado = masVotados.length === 1 && masVotados[0] === impostor; // empate = el impostor escapa
    const puntos: Record<string, number> = {};
    for (const j of ids(e)) {
      if (j === impostor) puntos[j] = atrapado ? 0 : 3;
      else puntos[j] = e.respuestas[j] === impostor ? 1 : 0;
    }
    const palabra = (e.privado[ids(e).find(j => j !== impostor)!] as { palabra: string }).palabra;
    return { puntos, revelado: { impostor, palabra, votos, atrapado } };
  },
};

/** ¿Cuánto conoces a tu pareja?: en cada pareja, uno contesta sobre sí y el otro adivina. Luego los dos ven ambas
 * respuestas y marcan «¿Coinciden?». Si los dos dicen que sí, +2 a cada uno; si no se ponen de acuerdo, decide el
 * anfitrión (Elías, 27 nov). Lo escrito pasa a `seleccion.textos` (público) al empezar la etapa de calificar. */
function parejasDe(e: EstadoPartida): [string, string][] {
  const vistos = new Set<string>(), res: [string, string][] = [];
  for (const j of e.cfg.jugadores) {
    if (!j.parejaDe || vistos.has(j.id) || !e.cfg.jugadores.some(o => o.id === j.parejaDe)) continue;
    vistos.add(j.id); vistos.add(j.parejaDe);
    res.push([j.id, j.parejaDe]);
  }
  return res;
}
export const etapaPareja = (e: Pick<EstadoPartida, "seleccion">): "escribir" | "calificar" => (e.seleccion?.textos ? "calificar" : "escribir");
const textosPareja = (e: EstadoPartida) => (e.seleccion?.textos ?? {}) as Record<string, string>;
const decisionesPareja = (e: EstadoPartida) => (e.seleccion?.decide ?? {}) as Record<string, boolean>;
/** Parejas que escribieron las dos respuestas (solo esas califican). */
export const parejasCompletas = (e: EstadoPartida): [string, string][] => parejasDe(e).filter(([a, b]) => typeof textosPareja(e)[a] === "string" && typeof textosPareja(e)[b] === "string");
/** Parejas que ya marcaron y no se pusieron de acuerdo, sin decisión del anfitrión (se nombran por su primer integrante). */
export function parejasPorDecidir(e: EstadoPartida): string[] {
  if (e.motor !== "pareja" || etapaPareja(e) !== "calificar") return [];
  return parejasCompletas(e).filter(([a, b]) => (a in e.respuestas) && (b in e.respuestas) && e.respuestas[a] !== e.respuestas[b] && !(a in decisionesPareja(e))).map(([a]) => a);
}
/** Quien decide los desacuerdos: el que tiene el control o, si no hay, el primero de la lista. */
export const anfitrionDe = (e: EstadoPartida) => e.control ?? e.cfg.jugadores[0]?.id ?? "";
/** Pasa a calificar: lo escrito queda público y se vuelve a contestar (Sí o No). */
const aCalificar = (e: EstadoPartida): EstadoPartida => ({ ...e, seleccion: { ...(e.seleccion ?? {}), textos: { ...e.respuestas } }, respuestas: {}, bitacora: registrar(e, "calificar") });

const pareja: Mecanica = {
  preparar(e, c) {
    const carta = sacarCarta(e, c, ["conoces"]);
    const privado: Record<string, unknown> = {};
    for (const [a, b] of parejasDe(e)) {
      const sujeto = e.ronda % 2 === 1 ? a : b, adivina = sujeto === a ? b : a;
      const pregunta = (carta?.texto ?? "").replaceAll("{pareja}", nombre(e, sujeto));
      // Quien contesta ve la pregunta con su propio nombre: cambiarlo por «ti» dejaba frases rotas («según ti», «le gusta a ti»).
      privado[sujeto] = { papel: "contesta", pregunta, pareja: adivina };
      privado[adivina] = { papel: "adivina", pregunta, pareja: sujeto };
    }
    return { privado, carta: carta && { id: carta.id, texto: "Cada pareja contesta en secreto" } };
  },
  quienes: e => (etapaPareja(e) === "calificar" ? parejasCompletas(e).flat() : parejasDe(e).flat()),
  valida: (e, _j, v) => (etapaPareja(e) === "calificar" ? v === "si" || v === "no" : typeof v === "string" && v.trim().length > 0 && v.length <= 120),
  puntuar(e) {
    const puntos: Record<string, number> = {};
    const resultados: { pareja: [string, string]; coinciden: boolean; decidio?: boolean }[] = [];
    const textos = textosPareja(e), decide = decisionesPareja(e), calificada = etapaPareja(e) === "calificar";
    for (const [a, b] of parejasDe(e)) {
      let coinciden: boolean, decidio = false;
      if (!calificada) {
        // Partidas guardadas antes de la etapa de calificar: se comparan los textos.
        const ra = e.respuestas[a], rb = e.respuestas[b];
        coinciden = typeof ra === "string" && typeof rb === "string" && normalizar(ra) === normalizar(rb);
      } else if (typeof textos[a] !== "string" || typeof textos[b] !== "string") coinciden = false;
      else {
        const va = e.respuestas[a], vb = e.respuestas[b];
        if (va !== undefined && vb !== undefined && va !== vb) { coinciden = decide[a] === true; decidio = a in decide; }
        else coinciden = (va ?? vb) === "si";
      }
      puntos[a] = puntos[b] = coinciden ? 2 : 0;
      resultados.push({ pareja: [a, b], coinciden, ...(decidio ? { decidio: true } : {}) });
    }
    return { puntos, revelado: { resultados, respuestas: calificada ? textos : e.respuestas } };
  },
};

/** El reloj: la manecilla corta elige quién pregunta y la larga quién responde. */
const botella: Mecanica = {
  preparar(e, c) {
    const azar = azarDeRonda(e);
    const [pregunta, responde] = azar.mezclar(e.cfg.jugadores) as [Jugador, Jugador];
    const carta = sacarCarta(e, c, ["verdad"]);
    return {
      turnoDe: responde.id, privado: {},
      seleccion: { pregunta: pregunta.id, responde: responde.id },
      carta: carta && { id: carta.id, texto: personalizar(carta.texto, e, responde, pregunta), tipo: "verdad" },
    };
  },
  quienes: e => (e.turnoDe ? [e.turnoDe] : []),
  valida: (_e, _j, v) => v === "cumplio" || v === "paso",
  puntuar(e) {
    const j = e.turnoDe!, cumplio = e.respuestas[j] === "cumplio";
    return { puntos: { [j]: cumplio ? 1 : 0 }, revelado: { jugador: j, cumplio } };
  },
};

/** Ruleta de castigos: gira y elige a quién y qué castigo. Cumplirlo suma 1. */
const ruleta: Mecanica = {
  preparar(e, c) {
    const azar = azarDeRonda(e);
    const i = azar.entero(e.cfg.jugadores.length);
    const j = e.cfg.jugadores[i]!;
    const otros = e.cfg.jugadores.filter(x => x.id !== j.id);
    const carta = sacarCarta(e, c, ["castigo", "castigo-iva"]);
    return {
      turnoDe: j.id, privado: {}, seleccion: { indice: i, giro: azar.siguiente() },
      carta: carta && { id: carta.id, texto: personalizar(carta.texto, e, j, otros.length ? azar.elegir(otros) : undefined), tipo: "castigo" },
    };
  },
  quienes: e => (e.turnoDe ? [e.turnoDe] : []),
  valida: (_e, _j, v) => v === "cumplio" || v === "paso",
  puntuar(e) {
    const j = e.turnoDe!, cumplio = e.respuestas[j] === "cumplio";
    return { puntos: { [j]: cumplio ? 1 : 0 }, revelado: { jugador: j, cumplio } };
  },
};

/** Dados HOT: por turnos, cada quien con su pareja. Solo con contenido adulto (lo filtra el catálogo). */
const dados: Mecanica = {
  preparar(e) {
    const azar = azarDeRonda(e);
    const conPareja = e.cfg.jugadores.filter(j => j.parejaDe && e.cfg.jugadores.some(o => o.id === j.parejaDe));
    const de = conPareja[(e.ronda - 1) % Math.max(conPareja.length, 1)];
    const accion = azar.elegir(DADOS.accion), zona = azar.elegir(DADOS.zona), segundos = azar.elegir(DADOS.segundos);
    return {
      turnoDe: de?.id, privado: {},
      seleccion: { de: de?.id, a: de?.parejaDe, accion, zona, segundos },
      carta: { id: `dados-${e.ronda}-${e.cambios}`, texto: `${accion} ${zona} de ${nombre(e, de?.parejaDe)} durante ${segundos} segundos`, tipo: "dados" },
    };
  },
  quienes: e => (e.turnoDe ? [e.turnoDe] : []),
  // Pasar ya no es gratis (Elías, 27 nov, Maestro v1.72; sustituye 6A.14 5B y sigue v1.53): sin Drunk, decir que no
  // resta el punto que valía; con Drunk, en vez de eso toma algo (lo que quiera, agua vale) y queda en 0. Gratis solo con comodín.
  valida: (e, _j, v) => v === "cumplio" || v === "paso" || (v === "tomo" && !!e.cfg.drunk),
  puntuar(e) {
    const j = e.turnoDe!, r = e.respuestas[j], cumplio = r === "cumplio";
    // «paso» por un comodín (Pasa turno, Escudo o la suerte lo anuló) no resta: el comodín ya se pagó.
    const conComodin = !!e.efectos?.usados.includes(j) && (e.cartaUsada?.carta === "turno" || e.cartaUsada?.carta === "escudo" || e.efectos?.suerte === "anula");
    const p = cumplio ? 1 : r === "paso" && !conComodin ? -1 : 0;
    return { puntos: { [j]: p }, revelado: { jugador: j, cumplio, resultado: cumplio ? "cumplio" : r === "tomo" ? "tomo" : conComodin ? "comodin" : "no" } };
  },
};

/** Contra reloj: lista relámpago, bienvenida, mímica y palabra prohibida. Se cuenta cuántas logró. */
/** Mímica y Descríbelo: quién adivinó cada palabra lograda (en orden) y cuántas se perdieron por decir una tachada. */
export interface Aciertos { adivinos: string[]; tachadas?: number }
function esAciertos(e: EstadoPartida, actor: string, v: object, tope: number): boolean {
  const { adivinos, tachadas = 0 } = v as { adivinos?: unknown; tachadas?: unknown };
  if (!Array.isArray(adivinos) || !Number.isInteger(tachadas) || (tachadas as number) < 0) return false;
  if (adivinos.length + (tachadas as number) > tope) return false;
  return adivinos.every(a => typeof a === "string" && a !== actor && ids(e).includes(a));
}
const MAX_CONTEO = 40, PALABRAS_POR_TURNO = 8;
const conteo: Mecanica = {
  preparar(e, c) {
    const turno = e.cfg.jugadores[(e.ronda - 1) % e.cfg.jugadores.length]!;
    if (e.mazo === "palabra") {
      // Mímica y palabra prohibida: solo quien describe ve las palabras.
      const pool = cartasPermitidas({ ...e.cfg, escenario: e.cfg.escenario }, c.cartas, ["palabra"]);
      const palabras = azarDeRonda(e).mezclar(pool).slice(0, PALABRAS_POR_TURNO).map(x => ({ palabra: x.texto, prohibidas: e.juegoId === "prohibida" ? x.prohibidas ?? [] : [] }));
      return { turnoDe: turno.id, privado: { [turno.id]: { palabras } }, carta: { id: `palabras-${e.ronda}-${e.cambios}`, texto: `${turno.nombre} describe; los demás adivinan`, tipo: "palabra" } };
    }
    const carta = sacarCarta(e, c, [e.mazo ?? "lista"]);
    return { turnoDe: turno.id, privado: {}, carta: carta && { id: carta.id, texto: carta.texto, tipo: "lista" } };
  },
  quienes: e => (e.turnoDe ? [e.turnoDe] : []),
  valida(e, j, v) {
    const tope = e.mazo === "palabra" ? ((e.privado[j] as { palabras?: unknown[] })?.palabras?.length ?? 0) : MAX_CONTEO;
    // Mímica y Descríbelo (Elías, 27 nov, 3A): quien actúa manda quién adivinó cada palabra y cuántas tachadas dijo.
    if (e.mazo === "palabra" && v && typeof v === "object") return esAciertos(e, j, v, tope);
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0) return false;
    return v <= tope;
  },
  puntuar(e) {
    const j = e.turnoDe!, r = e.respuestas[j];
    if (r && typeof r === "object") {
      // +1 a quien actúa y +1 a quien adivinó, por palabra.
      const { adivinos, tachadas = 0 } = r as Aciertos;
      const puntos: Record<string, number> = { [j]: adivinos.length };
      for (const a of adivinos) puntos[a] = (puntos[a] ?? 0) + 1;
      return { puntos, revelado: { jugador: j, logro: adivinos.length, adivinos, tachadas } };
    }
    const n = r as number;
    return { puntos: { [j]: n }, revelado: { jugador: j, logro: n } };
  },
};

/** Yo nunca: cada quien dice si sí lo ha hecho, y quien sí, bebe algo (lo que quiera). Sin puntos ni podio (Elías, 27 nov):
 * así a nadie le conviene mentir. La XP y las monedas salen de las rondas jugadas. */
const confesion: Mecanica = {
  preparar(e, c) {
    const carta = sacarCarta(e, c, [e.mazo ?? "yo-nunca"]);
    return { privado: {}, carta: carta && { id: carta.id, texto: carta.texto, tipo: "yo-nunca" } };
  },
  quienes: ids,
  valida: (_e, _j, v) => v === "si" || v === "no",
  puntuar(e) {
    const puntos: Record<string, number> = {};
    const confesaron = ids(e).filter(j => e.respuestas[j] === "si");
    for (const j of ids(e)) puntos[j] = 0;
    return { puntos, revelado: { confesaron } };
  },
};

/** ¿Quién es más probable?: todos señalan en secreto. Quien coincide con la mayoría suma 1. */
const senalar: Mecanica = {
  preparar(e, c) {
    const carta = sacarCarta(e, c, [e.mazo ?? "mas-probable"]);
    return { privado: {}, carta: carta && { id: carta.id, texto: carta.texto, tipo: "mas-probable" } };
  },
  quienes: ids,
  valida: (e, _j, v) => typeof v === "string" && ids(e).includes(v),
  puntuar(e) {
    const votos: Record<string, number> = {};
    for (const j of ids(e)) { const v = e.respuestas[j] as string | undefined; if (v) votos[v] = (votos[v] ?? 0) + 1; }
    const max = Math.max(...Object.values(votos));
    const ganadores = Object.keys(votos).filter(k => votos[k] === max);
    const puntos: Record<string, number> = {};
    for (const j of ids(e)) puntos[j] = ganadores.includes(e.respuestas[j] as string) ? 1 : 0;
    return { puntos, revelado: { votos, elegidos: ganadores } };
  },
};

const capturaCompetencia = (e: EstadoPartida) => (ids(e).includes(anfitrionDe(e)) ? anfitrionDe(e) : e.cfg.jugadores[0]?.id);

/** Reto del lugar: una competencia real; el anfitrión marca quién ganó (+3), un empate (+1 a cada quien empató) o «Nadie». */
const competencia: Mecanica = {
  preparar(e, c) {
    const carta = sacarCarta(e, c, ["competencia"]);
    return { privado: {}, turnoDe: e.cfg.jugadores[0]?.id, carta: carta && { id: carta.id, texto: carta.texto, tipo: carta.descripcion ?? "" } };
  },
  // Lo captura el dispositivo del anfitrión (quien tiene el control; si no juega, el primer jugador del grupo).
  // Auditoría 28 nov: antes era siempre el primero de la lista, aunque el anfitrión fuera otro.
  quienes: e => { const a = capturaCompetencia(e); return a ? [a] : []; },
  valida: (e, _j, v) => v === "nadie" || (typeof v === "string" && ids(e).includes(v))
    || (Array.isArray(v) && v.length >= 2 && new Set(v).size === v.length && v.every(x => typeof x === "string" && ids(e).includes(x))),
  puntuar(e) {
    const r = e.respuestas[capturaCompetencia(e) ?? ""];
    if (r === "nadie") return { puntos: {}, revelado: { nadie: true } };
    if (Array.isArray(r)) return { puntos: Object.fromEntries((r as string[]).map(j => [j, 1])), revelado: { empate: r } };
    const ganador = r as string;
    return { puntos: { [ganador]: 3 }, revelado: { ganador } };
  },
};

// ---------- Juego físico (ALV_PLAN_MODOS_DE_JUEGO.md §5, D5 y D6) ----------
// Los retos se hacen en persona. Cada ronda sale un reto sugerido (mazo de competencias del lugar) que el administrador
// puede cambiar. El administrador da o quita puntos a cualquiera (se ven al momento) y usa herramientas: dados, ruleta,
// una carta, un orden al azar o un cronómetro. Lo que sale es público. Al tocar «Terminar ronda» se revela el resumen.
// Todo llega como «contestar» del administrador: { puntos }, { herramienta }, { otro } o "listo".

// ALV FÍSICO (Elías, 27 nov): el modo es un complemento para jugar en persona. Además de dados, ruleta, carta, orden y
// cronómetro, salen una palabra (mazo «palabra», con sus prohibidas) y una pregunta (mazo «verdad») para alguien al azar.
// Las dos respetan los mismos filtros del motor (lugar, escenario, Temperatura, Drunk, parejas). Nadie gana puntos por
// usar una herramienta: los puntos solo los da el administrador.
export type HerramientaFisico = "dados" | "ruleta" | "carta" | "orden" | "cronometro" | "palabra" | "pregunta";
export const HERRAMIENTAS_FISICO: HerramientaFisico[] = ["dados", "ruleta", "carta", "orden", "cronometro", "palabra", "pregunta"];
/** Lo público de la ronda física: puntos dados en la ronda y la última herramienta usada (`n` sube con cada uso). */
export interface SeleccionFisico {
  deltas: Record<string, number>;
  herr?: {
    tipo: HerramientaFisico; n: number; dados?: [number, number]; jugador?: string; carta?: { v: number; p: number }; orden?: string[]; segundos?: number;
    /** Palabra o pregunta que salió (id de la carta, texto ya personalizado y, en la palabra, sus prohibidas). */
    texto?: { id: string; texto: string; prohibidas?: string[] };
  };
  /** Juegos de risa: la respuesta o el texto secreto, ya destapado por el administrador o quien tiene el turno. */
  mostrar?: string;
  /** Para el reloj: milisegundos en que cada quien paró su cronómetro a ciegas. */
  reloj?: Record<string, number>;
  /** Cuántas cartas van en la ronda (sube con «Siguiente»). */
  vuelta?: number;
}
/** Tope del cronómetro a ciegas de «Para el reloj». */
export const MAX_RELOJ_MS = 120_000;
export const MAX_DELTA_FISICO = 5;
export const conFisico = (e: Pick<EstadoPartida, "motor">) => e.motor === "fisico";
export const seleccionFisico = (e: Pick<EstadoPartida, "seleccion">) => (e.seleccion ?? { deltas: {} }) as unknown as SeleccionFisico;
/** Quien da los puntos: el que tiene el control (el anfitrión) o, si no hay, el primero de la lista. */
export const adminFisico = (e: EstadoPartida) => e.control ?? e.cfg.jugadores[0]?.id ?? "";

// Juegos de risa (content/risa.ts): corren aquí mismo. Cada ronda le toca a alguien (rota en orden) y la carta sale según el
// juego: tapada (solo la ve quien tiene el turno; va en su privado), pública, al revés o a la mitad (la respuesta va en el
// privado del administrador hasta que la destapa). Quien tiene el turno puede pedir la siguiente carta y arrancar el
// cronómetro; en «Para el reloj» cada quien manda su tiempo a ciegas una vez por ronda.
export const risaDe = (e: Pick<EstadoPartida, "juegoId">): JuegoRisa | undefined => RISA[e.juegoId];
/** Quien acompaña a quien tiene el turno (dibuja, maneja…): la persona que sigue. */
export const segundoDe = (e: Pick<EstadoPartida, "cfg" | "turnoDe">) => {
  const js = e.cfg.jugadores, i = js.findIndex(j => j.id === e.turnoDe);
  return i < 0 || js.length < 2 ? undefined : js[(i + 1) % js.length]!.id;
};
/** Id con que se guarda la partida en el servidor: los juegos de risa cuentan como «fisico» (la 054 solo acepta esos ids;
 *  agregarlos pide una migración que no se ha hecho). */
export const juegoParaGuardar = (e: Pick<EstadoPartida, "juegoId">) => (RISA[e.juegoId] ? "fisico" : e.juegoId);
const turnoRisa = (e: EstadoPartida) => (risaDe(e)?.turno ? e.cfg.jugadores[(e.ronda - 1) % e.cfg.jugadores.length]?.id : undefined);
/** Lo que se pone en la mesa para un juego de risa: la carta pública y lo privado (texto tapado o respuesta). */
function mesaRisa(e: EstadoPartida, r: JuegoRisa, carta: Carta | undefined, turnoDe: string | undefined): Pick<Preparacion, "carta" | "privado"> {
  if (!carta) return { privado: {}, carta: undefined };
  if (r.muestra === "tapada") {
    const quien = turnoDe ?? adminFisico(e);
    return { privado: { [quien]: { secreto: carta.texto } }, carta: { id: carta.id, texto: `${r.etiqueta} secreta`, tipo: "tapada" } };
  }
  const respuesta = r.muestra === "mitad" || r.muestra === "prohibida" ? carta.opcionB : r.muestra === "reves" ? carta.texto : undefined;
  return {
    privado: respuesta ? { [adminFisico(e)]: { respuesta } } : {},
    carta: { id: carta.id, texto: carta.texto, tipo: carta.descripcion ?? (carta.prohibidas?.length ? carta.prohibidas.join("|") : "") },
  };
}
/** Lo que se destapa con «Mostrar respuesta»: el texto secreto o la respuesta. */
const ocultoRisa = (e: EstadoPartida) => {
  for (const p of Object.values(e.privado ?? {})) {
    const x = p as { secreto?: string; respuesta?: string };
    if (x?.secreto || x?.respuesta) return x.secreto ?? x.respuesta;
  }
  return undefined;
};

const fisico: Mecanica = {
  preparar(e, c) {
    const r = risaDe(e);
    const carta = sacarCarta(e, c, [e.mazo ?? "competencia"]);
    if (!r) return { privado: {}, seleccion: { deltas: {} }, carta: carta && { id: carta.id, texto: carta.texto, tipo: carta.descripcion ?? "" } };
    const turnoDe = turnoRisa(e);
    return { ...mesaRisa(e, r, carta, turnoDe), turnoDe, seleccion: { deltas: {}, vuelta: 1 } };
  },
  quienes: e => [adminFisico(e)],
  valida: (_e, _j, v) => v === "listo",
  puntuar(e) {
    const d = seleccionFisico(e).deltas;
    // Los puntos ya se sumaron al darlos. Quien terminó la ronda arriba cuenta como reto cumplido.
    const oculto = risaDe(e) ? ocultoRisa(e) : undefined;
    return { puntos: {}, retos: Object.fromEntries(Object.entries(d).map(([j, x]) => [j, x > 0 ? 1 : 0])), revelado: { deltas: { ...d }, ...(oculto ? { oculto } : {}) } };
  },
};

/** Aplica lo que manda el administrador en el juego físico. Devuelve null si no es una jugada física. */
function jugadaFisico(e: EstadoPartida, jugador: string, valor: unknown, c: Contenido): EstadoPartida | null {
  if (!conFisico(e) || e.fase !== "contestando" || e.pausada || typeof valor !== "object" || !valor) return null;
  let v = valor as { puntos?: { jugador?: unknown; delta?: unknown }; herramienta?: unknown; segundos?: unknown; otro?: unknown; mostrar?: unknown; reloj?: unknown };
  const s = seleccionFisico(e);
  const r = risaDe(e);
  // Para el reloj: cada quien (el administrador también) manda su tiempo a ciegas, una sola vez por ronda.
  if (r && v.reloj !== undefined) {
    if (r.muestra !== "reloj" || !ids(e).includes(jugador) || !Number.isInteger(v.reloj) || (v.reloj as number) < 0 || (v.reloj as number) > MAX_RELOJ_MS
      || s.reloj?.[jugador] !== undefined) return e;
    return { ...e, seleccion: { ...s, reloj: { ...(s.reloj ?? {}), [jugador]: v.reloj as number } } as unknown as Record<string, unknown>,
      bitacora: registrar(e, "reloj", jugador, { ms: v.reloj }) };
  }
  const esAdmin = jugador === adminFisico(e);
  // Quien tiene el turno en un juego de risa solo pide la siguiente carta, arranca el cronómetro o destapa la respuesta.
  const esTurno = !!r?.turno && jugador === e.turnoDe;
  if (!esAdmin && !(esTurno && (v.otro === true || v.herramienta === "cronometro" || v.mostrar === true))) return null;
  // Sin puntos ni otras herramientas para quien no es el administrador.
  if (!esAdmin) v = v.mostrar === true ? { mostrar: true } : v.otro === true ? { otro: true } : { herramienta: "cronometro", segundos: v.segundos };
  if (r && v.mostrar === true) {
    const oculto = ocultoRisa(e);
    if (!oculto || s.mostrar === oculto) return e;
    return { ...e, seleccion: { ...s, mostrar: oculto } as unknown as Record<string, unknown>, bitacora: registrar(e, "mostrar", jugador) };
  }
  if (v.puntos) {
    const j = v.puntos.jugador, d = v.puntos.delta;
    if (typeof j !== "string" || !ids(e).includes(j) || !Number.isInteger(d) || d === 0 || Math.abs(d as number) > MAX_DELTA_FISICO) return e;
    const deltas = { ...s.deltas, [j]: (s.deltas[j] ?? 0) + (d as number) };
    return { ...e, puntos: { ...e.puntos, [j]: (e.puntos[j] ?? 0) + (d as number) }, seleccion: { ...s, deltas } as unknown as Record<string, unknown>,
      bitacora: registrar(e, "puntos", j, { delta: d }) };
  }
  if (typeof v.herramienta === "string") {
    const tipo = v.herramienta as HerramientaFisico;
    if (!HERRAMIENTAS_FISICO.includes(tipo)) return e;
    const n = (s.herr?.n ?? 0) + 1;
    const azar = crearAzar(e.semilla * 53 + e.ronda * 977 + n * 7919);
    const js = ids(e);
    const herr: SeleccionFisico["herr"] = { tipo, n };
    if (tipo === "dados") herr.dados = [azar.entero(6) + 1, azar.entero(6) + 1];
    else if (tipo === "ruleta") herr.jugador = azar.elegir(js);
    else if (tipo === "carta") herr.carta = { v: 2 + azar.entero(13), p: azar.entero(4) };
    else if (tipo === "orden") herr.orden = azar.mezclar(js);
    else if (tipo === "palabra" || tipo === "pregunta") {
      const mazo = tipo === "palabra" ? "palabra" : "verdad";
      const antes = s.herr?.tipo === tipo ? s.herr.texto?.id : undefined;
      // Otra semilla por uso; hasta 6 intentos para que no repita la que está en la mesa.
      let carta: Carta | undefined;
      for (let t = 0; t < 6 && (!carta || carta.id === antes); t++) carta = sacarCarta({ ...e, cambios: e.cambios + n * 131 + t * 17 }, c, [mazo]);
      if (!carta) return e;
      if (tipo === "pregunta") {
        herr.jugador = azar.elegir(js);
        const para = e.cfg.jugadores.find(j => j.id === herr.jugador);
        const otro = azar.elegir(e.cfg.jugadores.filter(j => j.id !== herr.jugador));
        herr.texto = { id: carta.id, texto: personalizar(carta.texto, e, para, otro) };
      } else herr.texto = { id: carta.id, texto: carta.texto, ...(carta.prohibidas?.length ? { prohibidas: carta.prohibidas.slice(0, 5) } : {}) };
    } else {
      const seg = v.segundos;
      if (!Number.isInteger(seg) || (seg as number) < 5 || (seg as number) > 300) return e;
      herr.segundos = seg as number;
    }
    return { ...e, seleccion: { ...s, herr } as unknown as Record<string, unknown>, bitacora: registrar(e, "herramienta", jugador, { tipo }) };
  }
  if (v.otro === true) {
    // Otro reto sugerido: se vuelve a sacar con otra semilla; los puntos y la herramienta de la ronda se quedan.
    // Se intenta hasta 6 veces que salga una distinta a la de la mesa (si el mazo del lugar es chico, puede repetirse).
    const mazo = [e.mazo ?? "competencia"];
    let cambios = e.cambios + 1, carta = sacarCarta({ ...e, cambios }, c, mazo);
    for (let t = 0; t < 5 && carta && carta.id === e.carta?.id; t++) carta = sacarCarta({ ...e, cambios: ++cambios }, c, mazo);
    if (!r) return { ...e, cambios, carta: carta && { id: carta.id, texto: carta.texto, tipo: carta.descripcion ?? "" }, bitacora: registrar(e, "otro-reto", jugador) };
    // Juego de risa: la siguiente carta (y su parte privada); se tapa otra vez lo destapado. Con cronómetro de turno corto
    // (Dame tres, Rima o paga) el cronómetro vuelve a empezar solo.
    const mesa = mesaRisa(e, r, carta, e.turnoDe);
    const n = (s.herr?.n ?? 0) + 1;
    const herr = r.segundos <= 10 && r.turno ? { tipo: "cronometro" as const, n, segundos: Math.max(5, r.segundos) } : s.herr;
    const { mostrar: _m, ...resto } = s;
    return { ...e, cambios, ...mesa, seleccion: { ...resto, herr, vuelta: (s.vuelta ?? 1) + 1 } as unknown as Record<string, unknown>, bitacora: registrar(e, "otro-reto", jugador) };
  }
  return e;
}

// ---------- Trivia ALV (Maestro 6A.6 C; reglas de Elías, 16 dic) ----------

export const SEGUNDOS_TRIVIA = 15;
/** Trivia junta los castigos de fiesta con los de la nave y quita los que solo tienen sentido en otro juego. */
const DE_OTRO_JUEGO = /nave|espacial|gravedad|astronaut|tripula|alien|planeta|robot|aterriz|piloto|expuls|impostor|sospech|descubrieron|turno|ronda|te retó|la pregunta|parrill|fogata|leña/i;

/** Lo que manda el configurador (no confiable): temas que existen y dos interruptores. */
export function limpiarTrivia(v: OpcionesTrivia | undefined): OpcionesTrivia {
  const temas = Array.isArray(v?.temas) ? TEMAS_TRIVIA.map(t => t.id).filter(id => v.temas!.includes(id)) : [];
  return {
    ...(temas.length && temas.length < TEMAS_TRIVIA.length ? { temas } : {}),
    ...(v?.castigo === true ? { castigo: true } : {}),
    ...(v?.sinRapidez === true ? { sinRapidez: true } : {}),
  };
}

/** En la última pregunta: castigo a quienes quedan al último (nadie, si todos van iguales). */
function castigosTrivia(e: EstadoPartida, c: Contenido, ronda: Record<string, number>): Record<string, CastigoNave> | undefined {
  if (!e.cfg.trivia?.castigo || e.ronda < e.totalRondas) return undefined;
  const total = (j: string) => (e.puntos[j] ?? 0) + (ronda[j] ?? 0);
  const menor = Math.min(...ids(e).map(total));
  const ultimos = ids(e).filter(j => total(j) === menor);
  if (ultimos.length === ids(e).length) return undefined;
  return castigosPara(e, { ...c, cartas: c.cartas.filter(x => !DE_OTRO_JUEGO.test(x.texto)) }, ultimos, ["castigo", "castigo-nave"]);
}

const trivia: Mecanica = {
  preparar(e, c) {
    const carta = sacarCarta(e, c, e.cfg.trivia?.temas ?? (e.mazo ?? "").split("+"));
    if (!carta?.opciones) return { privado: {}, carta: undefined };
    const opciones = crearAzar(e.semilla * 977 + e.ronda + e.cambios * 7919).mezclar(carta.opciones);
    return { privado: {}, carta: { id: carta.id, texto: carta.texto, tipo: carta.mazo }, seleccion: { opciones } };
  },
  quienes: ids,
  valida: (_e, _j, v) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 3,
  puntuar(e, c) {
    const texto = c?.cartas.find(x => x.id === e.carta?.id)?.opciones?.[0] ?? "";
    const correcta = ((e.seleccion?.opciones ?? []) as string[]).indexOf(texto);
    // Las respuestas quedan en el orden en que llegaron (la partida se reconstruye acción por acción).
    const aciertos = Object.keys(e.respuestas).filter(j => e.respuestas[j] === correcta);
    const primero = e.cfg.trivia?.sinRapidez ? undefined : aciertos[0];
    const puntos = Object.fromEntries(ids(e).map(j => [j, aciertos.includes(j) ? (j === primero ? 3 : 2) : 0]));
    const castigos = c ? castigosTrivia(e, c, puntos) : undefined;
    return { puntos, revelado: { correcta, texto, aciertos, ...(primero ? { primero } : {}), ...(castigos ? { castigos } : {}) } };
  },
};

// ---------- La verdadera ----------

/** Escribir la respuesta falsa o votar cuál es la verdadera (en cuanto se arma la votación, `falsas` existe). */
export const etapaVerdadera = (e: Pick<EstadoPartida, "falsas">): "escribir" | "votar" => (e.falsas ? "votar" : "escribir");

/** Pasa a votar: la verdadera y las falsas revueltas. Las falsas iguales entre sí son una sola opción (todas sus autoras cobran)
 *  y una igual a la verdadera se descarta: su autor vota como los demás. Quién escribió qué queda solo en `falsas`. */
function aVotar(e: EstadoPartida, c: Contenido): EstadoPartida {
  const real = c.cartas.find(x => x.id === e.carta?.id)?.opciones?.[0] ?? "";
  const grupos: { texto: string; autores: string[] }[] = [{ texto: real, autores: [] }];
  for (const [j, t] of Object.entries(e.respuestas)) {
    if (typeof t !== "string") continue;
    const limpio = t.replace(/\s+/g, " ").trim();
    const g = grupos.find(x => normalizar(x.texto) === normalizar(limpio));
    if (!g) grupos.push({ texto: limpio, autores: [j] });
    else if (g !== grupos[0]) g.autores.push(j);
  }
  const orden = crearAzar(e.semilla * 977 + e.ronda + e.cambios * 7919).mezclar(grupos);
  const privado = { ...e.privado };
  orden.forEach((g, i) => g.autores.forEach(j => { privado[j] = { propia: i }; }));
  return {
    ...e, privado, respuestas: {}, seleccion: { ...(e.seleccion ?? {}), opciones: orden.map(g => g.texto) },
    falsas: { autores: orden.map(g => [...g.autores]), real: orden.indexOf(grupos[0]!) }, bitacora: registrar(e, "votar"),
  };
}

/** Los juegos de escribir en secreto y votar (La verdadera y La mejor respuesta). */
export const conVotacionEscrita = (e: Pick<EstadoPartida, "motor">) => e.motor === "verdadera" || e.motor === "mejor";

/** La mejor respuesta: pasa a votar entre todas las respuestas (iguales = una sola opción). No hay una «real»: `real` es -1. */
function aVotarMejor(e: EstadoPartida): EstadoPartida {
  const grupos: { texto: string; autores: string[] }[] = [];
  for (const [j, t] of Object.entries(e.respuestas)) {
    if (typeof t !== "string") continue;
    const limpio = t.replace(/\s+/g, " ").trim();
    const g = grupos.find(x => normalizar(x.texto) === normalizar(limpio));
    if (g) g.autores.push(j); else grupos.push({ texto: limpio, autores: [j] });
  }
  const orden = crearAzar(e.semilla * 977 + e.ronda + e.cambios * 7919).mezclar(grupos);
  const privado = { ...e.privado };
  orden.forEach((g, i) => g.autores.forEach(j => { privado[j] = { propia: i }; }));
  return { ...e, privado, respuestas: {}, seleccion: { ...(e.seleccion ?? {}), opciones: orden.map(g => g.texto) }, falsas: { autores: orden.map(g => [...g.autores]), real: -1 }, bitacora: registrar(e, "votar") };
}

const mejor: Mecanica = {
  preparar(e, c) {
    const carta = sacarCarta(e, c, (e.mazo ?? "").split("+"));
    return { privado: {}, carta: carta && { id: carta.id, texto: carta.texto, tipo: carta.mazo } };
  },
  quienes: ids,
  valida: (e, j, v) => verdadera.valida(e, j, v),
  puntuar(e) {
    const f = e.falsas, opciones = (e.seleccion?.opciones ?? []) as string[];
    const puntos = Object.fromEntries(ids(e).map(j => [j, 0]));
    if (!f) return { puntos, revelado: { opciones: [], ganadoras: [] } };
    const votos = opciones.map(() => [] as string[]);
    for (const [j, v] of Object.entries(e.respuestas)) if (typeof v === "number") votos[v]?.push(j);
    // 1 punto por voto y 1 más a la más votada (en empate, a todas); sin votos no hay extra.
    const tope = Math.max(0, ...votos.map(x => x.length));
    const ganadoras = tope > 0 ? votos.flatMap((x, i) => (x.length === tope ? [i] : [])) : [];
    f.autores.forEach((autores, i) => { for (const a of autores) puntos[a]! += votos[i]!.length + (ganadoras.includes(i) ? 1 : 0); });
    return { puntos, revelado: { ganadoras, opciones: opciones.map((texto, i) => ({ texto, autores: [...f.autores[i]!], votos: votos[i]! })) } };
  },
};

const verdadera: Mecanica = {
  preparar(e, c) {
    const carta = sacarCarta(e, c, (e.mazo ?? "").split("+"));
    if (!carta?.opciones?.length) return { privado: {}, carta: undefined };
    return { privado: {}, carta: { id: carta.id, texto: carta.texto, tipo: carta.mazo } };
  },
  quienes: ids,
  valida(e, j, v) {
    if (etapaVerdadera(e) === "escribir") return typeof v === "string" && v.trim().length > 0 && v.length <= MAX_PISTA;
    const f = e.falsas!;
    return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < f.autores.length && !f.autores[v]!.includes(j);
  },
  puntuar(e) {
    const f = e.falsas, opciones = (e.seleccion?.opciones ?? []) as string[];
    const puntos = Object.fromEntries(ids(e).map(j => [j, 0]));
    if (!f) return { puntos, revelado: { texto: "", correcta: -1, opciones: [], aciertos: [] } };
    const votos = opciones.map(() => [] as string[]);
    for (const [j, v] of Object.entries(e.respuestas)) if (typeof v === "number") votos[v]?.push(j);
    const aciertos = votos[f.real] ?? [];
    for (const j of aciertos) puntos[j]! += 2;
    f.autores.forEach((autores, i) => { if (i !== f.real) for (const a of autores) puntos[a]! += votos[i]!.length; });
    return {
      puntos,
      revelado: { texto: opciones[f.real] ?? "", correcta: f.real, aciertos, opciones: opciones.map((texto, i) => ({ texto, autores: [...f.autores[i]!], votos: votos[i]! })) },
    };
  },
};

const MECANICAS: Record<Exclude<Motor, "aldeanos">, Mecanica> = {
  "turnos-cartas": turnosCartas, votacion, "rol-secreto": rolSecretoClasico, pareja,
  botella, ruleta, dados, conteo, confesion, senalar, competencia, fisico, trivia, verdadera, mejor,
};
/** La mecánica que corre esta partida (El impostor tiene dos: clásico y con eliminación). */
const mecanica = (e: EstadoPartida): Mecanica => (e.motor === "aldeanos" ? aldeanos : conEliminacion(e) ? impostorEliminacion : conVerdadReto(e) ? verdadRetoNuevo : MECANICAS[e.motor]);

/** Quién debe contestar en la ronda actual. */
export const quienesContestan = (e: EstadoPartida): string[] => mecanica(e).quienes(e);

// ---------- Máquina de estados ----------

function prepararRonda(e: EstadoPartida, c: Contenido): EstadoPartida {
  const p = mecanica(e).preparar(e, c);
  // Aldeanos: el día empieza con su discusión y las demás rondas sin etapa. Los demás juegos no tocan `naveEtapa`.
  const etapa = e.motor === "aldeanos" ? { naveEtapa: p.naveEtapa } : {};
  return conContrarreloj({ ...e, ...etapa, fase: "contestando", carta: p.carta, privado: p.privado, turnoDe: p.turnoDe, seleccion: p.seleccion, respuestas: {}, revelado: undefined, pistas: {}, ausentes: undefined, esperas: 0, vr: undefined, efectos: undefined, desempate: undefined, falsas: undefined });
}

/** Da una carta de poder si hay lugar en la mano. */
function conCarta(manos: Record<string, string[]>, jugador: string, carta: string): Record<string, string[]> {
  const mano = manos[jugador] ?? [];
  if (mano.length >= MAX_EN_MANO) return manos;
  return { ...manos, [jugador]: [...mano, carta] };
}

function registrar(e: EstadoPartida, tipo: string, jugador?: string, datos?: unknown): EventoMotor[] {
  return [...e.bitacora, { n: e.bitacora.length + 1, tipo, jugador, datos }];
}

export function crearPartida(juego: DefinicionJuego, cfg: Configuracion, semilla: number, contenido: Contenido, totalRondas = 8): EstadoPartida {
  if (!juego.motor) throw new Error(`El juego ${juego.id} todavía no corre en el motor`);
  const cero = Object.fromEntries(cfg.jugadores.map(j => [j.id, 0]));
  const base: EstadoPartida = {
    version: 1, juegoId: juego.id, motor: juego.motor, mazo: juego.mazo, segundos: juego.segundos, semilla, cfg, totalRondas, ronda: 1, fase: "contestando",
    privado: {}, respuestas: {}, puntos: { ...cero }, retos: { ...cero },
    manos: Object.fromEntries(cfg.jugadores.map(j => [j.id, [] as string[]])), cambios: 0, accionesVistas: [],
    bitacora: [{ n: 1, tipo: "partida-creada", datos: { juego: juego.id, semilla } }],
  };
  // Papeles en la mesa: nace con los papeles repartidos; «discutir» abre la primera vuelta.
  if (cfg.impostor?.papeles && juego.motor === "rol-secreto") return { ...prepararRonda(base, contenido), naveEtapa: "papeles", vistos: [], palabrasVueltas: {} };
  // Aldeanos: igual, papeles repartidos; al salir de ahí empieza la primera noche.
  if (juego.motor === "aldeanos") return { ...prepararRonda(base, contenido), naveEtapa: "papeles", vistos: [], eliminados: [] };
  return anotarCarta(undefined, prepararRonda(base, contenido));
}

/** Pasa la ronda a «revelada». Los `ausentes` (si hay) no contestaron: no puntúan ni ganan retos esa ronda. */
function revelarRonda(e: EstadoPartida, ausentes: string[], contenido?: Contenido): EstadoPartida {
  // Segunda vuelta: si la votación empató entre personas, no se revela; se vota otra vez solo entre las empatadas.
  const desempate = mecanica(e).desempate?.(e);
  if (desempate) return { ...e, respuestas: {}, desempate, ausentes: undefined, esperas: 0, bitacora: registrar(e, "desempate", undefined, desempate) };
  const p = mecanica(e).puntuar(e, contenido);
  const puntos = { ...e.puntos }, retos = { ...e.retos };
  // ¿Voy a tener suerte? lo duplicó: si se cumplió, quien tiene el turno se lleva el doble.
  const doble = e.efectos?.duplica && (p.revelado as { cumplio?: unknown } | undefined)?.cumplio === true ? objetivoComodin(e) : undefined;
  for (const [j, v] of Object.entries(p.puntos)) if (!ausentes.includes(j)) puntos[j] = (puntos[j] ?? 0) + (j === doble ? v * 2 : v);
  // Los comodines ya no se ganan jugando (Elías, 27 nov, Maestro v1.72): solo salen de sobres o de la colección.
  for (const [j, v] of Object.entries(p.retos ?? {})) if (!ausentes.includes(j)) retos[j] = (retos[j] ?? 0) + v;
  const { revelado, duraderos } = dobleEnNave(e, p.revelado);
  return { ...e, fase: "revelada", puntos, retos, revelado, ...(duraderos !== e.duraderos ? { duraderos } : {}), ...(p.eliminados ? { eliminados: p.eliminados } : {}), ...(p.privado ? { privado: p.privado } : {}), ...(ausentes.length ? { ausentes } : {}), bitacora: registrar(e, "revelada", undefined, ausentes.length ? { ...(revelado as object), ausentes } : revelado) };
}

/** Aplica una acción. Si es repetida o no es válida en este momento, devuelve el mismo estado sin cambios. */
export function aplicar(e: EstadoPartida, a: Accion, contenido: Contenido): EstadoPartida {
  if (e.accionesVistas.includes(a.id) || e.fase === "terminada") return e;
  const m = mecanica(e);
  const visto = [...e.accionesVistas, a.id];
  const sube = (n: EstadoPartida): EstadoPartida => anotarCarta(e, { ...n, version: e.version + 1, accionesVistas: visto });
  // Papeles: solo pasan sus propias acciones y las del anfitrión que no tocan la ronda.
  if (e.naveEtapa && !(e.naveEtapa === "discusion" ? EN_DISCUSION : EN_PAPELES).has(a.tipo)) return e;

  switch (a.tipo) {
    case "contestar": {
      // Última oportunidad del impostor: la elección llega con la ronda ya revelada.
      const ultima = adivinaPendiente(e);
      if (ultima) {
        if (e.pausada || a.jugador !== ultima.jugador || typeof a.valor !== "string" || !ultima.opciones.includes(a.valor)) return e;
        return sube(resolverAdivina(e, contenido, a.valor));
      }
      // Verdad o reto nuevo: las dos primeras etapas (elegir y fuente) se mandan como «contestar» y no son la respuesta final.
      if (conVerdadReto(e) && !e.pausada && e.fase === "contestando") {
        const et = etapaVR(e), s = seleccionVR(e), v = (a.valor ?? {}) as { elige?: unknown; fuente?: unknown };
        if (et === "elegir") {
          if (a.jugador !== s.responde || (v.elige !== "verdad" && v.elige !== "reto")) return e;
          if (v.elige === "verdad" && (e.verdadUsada ?? []).includes(a.jugador)) return e; // solo una Verdad por jugador
          const verdadUsada = v.elige === "verdad" ? [...(e.verdadUsada ?? []), a.jugador] : e.verdadUsada;
          return sube({ ...e, vr: { eleccion: v.elige }, ...(verdadUsada ? { verdadUsada } : {}), bitacora: registrar(e, "elige", a.jugador, { opcion: v.elige }) });
        }
        if (et === "fuente") {
          if (a.jugador !== s.pregunta || (v.fuente !== "app" && v.fuente !== "voz")) return e;
          const carta = v.fuente === "app" ? cartaVR(e, contenido, e.vr!.eleccion!, e.cambios) : undefined;
          return sube({ ...e, vr: { ...e.vr, fuente: v.fuente }, carta, bitacora: registrar(e, "fuente", a.jugador, { fuente: v.fuente }) });
        }
      }
      // Juego físico: puntos, herramientas y otro reto no son la respuesta final («listo» sí).
      if (conFisico(e) && a.valor !== "listo") {
        const n = jugadaFisico(e, a.jugador, a.valor, contenido);
        return !n || n === e ? e : sube(n);
      }
      if (e.pausada) return e;
      // ¿Cuánto conoces a tu pareja?: el anfitrión decide cuando una pareja no se pone de acuerdo.
      const dec = a.valor as { decide?: unknown; coinciden?: unknown } | null;
      if (e.motor === "pareja" && e.fase === "contestando" && dec && typeof dec === "object" && "decide" in dec) {
        if (a.jugador !== anfitrionDe(e) || typeof dec.coinciden !== "boolean" || !parejasPorDecidir(e).includes(dec.decide as string)) return e;
        return sube({ ...e, seleccion: { ...(e.seleccion ?? {}), decide: { ...decisionesPareja(e), [dec.decide as string]: dec.coinciden } }, bitacora: registrar(e, "decide", a.jugador, { pareja: dec.decide }) });
      }
      if (e.fase !== "contestando" || !m.quienes(e).includes(a.jugador) || a.jugador in e.respuestas) return e;
      if (e.efectos?.caminos) return e; // Dos caminos: primero se elige la carta.
      if (!m.valida(e, a.jugador, a.valor)) return e;
      // Segundo intento: el primer «no lo cumplió» no cuenta; el reto se intenta otra vez.
      if (e.efectos?.segundo === "listo" && (conVerdadReto(e) ? a.valor === "tomo" : a.valor === "paso")) {
        return sube({ ...e, efectos: { ...e.efectos, segundo: "usado" }, bitacora: registrar(e, "segundo-intento", objetivoComodin(e)) });
      }
      const n = { ...e, respuestas: { ...e.respuestas, [a.jugador]: a.valor }, bitacora: registrar(e, "contesto", a.jugador) };
      // Ya escribieron todos: pasan a marcar si coinciden.
      if (e.motor === "pareja" && etapaPareja(e) === "escribir" && m.quienes(n).every(j => j in n.respuestas)) return sube(aCalificar(n));
      // La verdadera: ya escribieron todos, se arma la votación.
      if (conVotacionEscrita(e) && etapaVerdadera(e) === "escribir" && m.quienes(n).every(j => j in n.respuestas)) return sube(e.motor === "mejor" ? aVotarMejor(n) : aVotar(n, contenido));
      return sube(n);
    }
    case "revelar": {
      if (e.fase !== "contestando" || !m.quienes(e).every(j => j in e.respuestas) || parejasPorDecidir(e).length) return e;
      if (conVotacionEscrita(e) && etapaVerdadera(e) === "escribir") return e;
      return sube(revelarRonda(e, [], contenido));
    }
    case "seguir-sin": {
      const quienes = m.quienes(e), faltan = quienes.filter(j => !(j in e.respuestas));
      // Solo con al menos una respuesta y al menos una falta. Si nadie contestó, la salida es «saltar».
      if (e.fase !== "contestando" || faltan.length === 0 || faltan.length === quienes.length) return e;
      // Pareja: si falta alguien al escribir, se pasa a calificar con las parejas completas.
      if (e.motor === "pareja" && etapaPareja(e) === "escribir") return sube(aCalificar(e));
      // La verdadera: si falta alguien al escribir, se vota con las falsas que ya hay.
      if (conVotacionEscrita(e) && etapaVerdadera(e) === "escribir") return sube(e.motor === "mejor" ? aVotarMejor(e) : aVotar(e, contenido));
      return sube(revelarRonda(e, faltan, contenido));
    }
    case "esperar": {
      if (e.fase !== "contestando") return e;
      return sube({ ...e, esperas: (e.esperas ?? 0) + 1, bitacora: registrar(e, "espera") });
    }
    case "siguiente": {
      if (e.fase !== "revelada" || adivinaPendiente(e)) return e;
      const acaba = conEliminacion(e) || e.motor === "aldeanos" ? !!(e.revelado as { fin?: unknown } | undefined)?.fin || e.ronda >= e.totalRondas : e.ronda >= e.totalRondas;
      if (acaba) return sube({ ...e, fase: "terminada", bitacora: registrar(e, "terminada") });
      // Papeles: las palabras de la vuelta que se cierra quedan en el tablero.
      const palabrasVueltas = conPapeles(e) ? Object.fromEntries(ids(e).map(j => [j, [...(e.palabrasVueltas?.[j] ?? []), ...(e.pistas?.[j] ? [e.pistas[j]!] : [])]])) : undefined;
      const n = prepararRonda({ ...e, ronda: e.ronda + 1, cambios: 0, ...(palabrasVueltas ? { palabrasVueltas } : {}) }, contenido);
      return sube({ ...n, bitacora: registrar(e, "ronda", undefined, { ronda: e.ronda + 1 }) });
    }
    case "terminar": {
      // Terminar con la última oportunidad abierta la cuenta como fallada: el final no se queda a medias.
      const n = adivinaPendiente(e) ? resolverAdivina(e, contenido, null) : e;
      return sube({ ...n, fase: "terminada", bitacora: registrar(n, "terminada") });
    }
    case "dar-carta": {
      if (!IDS_PODER.includes(a.carta) || !(a.jugador in e.manos) || (e.manos[a.jugador]?.length ?? 0) >= MAX_EN_MANO) return e;
      return sube({ ...e, manos: conCarta(e.manos, a.jugador, a.carta), bitacora: registrar(e, "carta-recibida", a.jugador, { carta: a.carta }) });
    }
    case "pausar":
      return e.pausada ? e : sube({ ...e, pausada: true, bitacora: registrar(e, "pausada") });
    case "reanudar":
      return e.pausada ? sube({ ...e, pausada: false, bitacora: registrar(e, "reanudada") }) : e;
    case "saltar": {
      if (adivinaPendiente(e)) return sube(resolverAdivina(e, contenido, null));
      if (e.fase !== "contestando") return e;
      // Aldeanos: saltar la ronda la cierra sin que pase nada (nadie muere ni sale, nadie puntúa); un pistolero que no dispara, igual.
      // En la discusión del día, saltar abre la votación (si no, sin temporizador la partida se quedaría sin salida).
      if (e.motor === "aldeanos" && e.naveEtapa === "discusion") return sube({ ...e, naveEtapa: undefined, bitacora: registrar(e, "votacion") });
      if (e.motor === "aldeanos") return sube(revelarRonda({ ...e, respuestas: {} }, m.quienes(e), contenido));
      // El impostor con eliminación: saltar en la vuelta de palabras salta solo a quien le toca hablar.
      if (conEliminacion(e) && etapaImpostor(e) === "pistas" && e.turnoDe) {
        const pistas = { ...(e.pistas ?? {}), [e.turnoDe]: "…" };
        return sube({ ...e, pistas, turnoDe: siguienteEnHablar(e, pistas), bitacora: registrar(e, "turno-saltado", e.turnoDe) });
      }
      return sube({ ...e, fase: "revelada", revelado: { saltada: true }, bitacora: registrar(e, "saltada") });
    }
    case "pista": {
      const texto = typeof a.texto === "string" ? a.texto.replace(/\s+/g, " ").trim().slice(0, MAX_PISTA) : "";
      if (e.motor !== "rol-secreto" || e.fase !== "contestando" || !ids(e).includes(a.jugador) || !texto) return e;
      if (e.pausada && conEliminacion(e)) return e;
      if (conEliminacion(e)) {
        // Solo habla quien tiene el turno; al terminar pasa al siguiente y, cuando todos hablaron, se vota.
        if (etapaImpostor(e) !== "pistas" || a.jugador !== e.turnoDe) return e;
        const pistas = { ...(e.pistas ?? {}), [a.jugador]: texto };
        return sube({ ...e, pistas, turnoDe: siguienteEnHablar(e, pistas), bitacora: registrar(e, "pista", a.jugador) });
      }
      return sube({ ...e, pistas: { ...(e.pistas ?? {}), [a.jugador]: texto }, bitacora: registrar(e, "pista", a.jugador) });
    }
    case "xp-reto": {
      if (!ids(e).includes(a.jugador) || !Number.isInteger(a.xp) || a.xp < 1 || a.xp > 200) return e;
      const xpReto = { ...(e.xpReto ?? {}), [a.jugador]: (e.xpReto?.[a.jugador] ?? 0) + a.xp };
      return sube({ ...e, xpReto, bitacora: registrar(e, "xp-reto", a.jugador, { xp: a.xp }) });
    }
    case "ruleta": {
      const n = (e.ruletaExtra?.n ?? 0) + 1;
      const azar = crearAzar(e.semilla * 31 + e.ronda * 101 + n * 7907);
      const j = azar.elegir(e.cfg.jugadores);
      const pool = cartasPermitidas(e.cfg, contenido.cartas, ["castigo", "castigo-iva"]);
      if (!pool.length) return e;
      const otros = e.cfg.jugadores.filter(x => x.id !== j.id);
      const carta = azar.elegir(pool);
      const texto = personalizar(carta.texto, e, j, otros.length ? azar.elegir(otros) : undefined);
      // Doble castigo que esperaba a esta persona: este castigo se cumple dos veces (y la trampa se gasta).
      const trampa = e.cfg.comodines ? trampaContra(e, "doble-castigo", j.id) : undefined;
      const ruletaExtra = { jugador: j.id, texto, n, ...(e.cfg.comodines ? { ronda: e.ronda } : {}), ...(carta.contacto ? { contacto: true } : {}), ...(trampa ? { doble: true } : {}) };
      return sube({ ...e, ruletaExtra, ...(trampa ? { duraderos: sinTrampa(e.duraderos, trampa) } : {}), bitacora: registrar(e, "ruleta", j.id) });
    }
    case "tiempo": {
      // Temporizador: se acabó el tiempo del turno. El impostor salta a quien no dijo su palabra; en Verdad o reto,
      // si nadie decidió la fuente sale la carta de ALV, y si quien responde no eligió o no cumplió, pierde el turno (0).
      if (!e.cfg.temporizador || e.fase !== "contestando" || e.pausada || enCarga(e)) return e;
      // Aldeanos: el temporizador es el de la discusión del día; al acabarse se abre la votación.
      // Trivia: se acabaron los 15 s; se revela con lo que haya (quien no contestó no suma).
      if (e.motor === "trivia") return sube(revelarRonda(e, m.quienes(e).filter(j => !(j in e.respuestas)), contenido));
      if (e.motor === "aldeanos") return e.naveEtapa === "discusion" ? sube({ ...e, naveEtapa: undefined, bitacora: registrar(e, "tiempo") }) : e;
      if (conEliminacion(e) && etapaImpostor(e) === "pistas" && e.turnoDe) {
        const pistas = { ...(e.pistas ?? {}), [e.turnoDe]: "…" };
        return sube({ ...e, pistas, turnoDe: siguienteEnHablar(e, pistas), bitacora: registrar(e, "tiempo", e.turnoDe) });
      }
      if (conVerdadReto(e)) {
        const et = etapaVR(e), s = seleccionVR(e);
        if (et === "listo") return e;
        if (et === "fuente") return sube({ ...e, vr: { ...e.vr, fuente: "app" }, carta: cartaVR(e, contenido, e.vr!.eleccion!, e.cambios), bitacora: registrar(e, "tiempo", s.pregunta) });
        return sube({ ...e, respuestas: { ...e.respuestas, [s.responde]: "tiempo" }, bitacora: registrar(e, "tiempo", s.responde) });
      }
      return e;
    }
    case "visto": {
      if (e.naveEtapa !== "papeles" || !ids(e).includes(a.jugador) || (e.vistos ?? []).includes(a.jugador)) return e;
      return sube({ ...e, vistos: [...(e.vistos ?? []), a.jugador], bitacora: registrar(e, "visto", a.jugador) });
    }
    case "discutir": {
      // Aldeanos: «discutir» también cierra la discusión del día y abre la votación.
      if (e.naveEtapa === "discusion") return sube({ ...e, naveEtapa: undefined, bitacora: registrar(e, "votacion") });
      if (e.naveEtapa !== "papeles") return e;
      return sube({ ...e, naveEtapa: undefined, bitacora: registrar(e, "discusion") });
    }
    case "comenzar":
      return !e.cfg.explicar || e.comenzada ? e : sube({ ...e, comenzada: true, bitacora: registrar(e, "comenzada") });
    case "pasar-control": {
      if (!ids(e).includes(a.jugador) || a.jugador === e.control) return e;
      return sube({ ...e, control: a.jugador, bitacora: registrar(e, "control", a.jugador) });
    }
    case "camino": {
      const ef = e.efectos;
      if (!ef?.caminos || e.fase !== "contestando" || e.pausada || a.jugador !== objetivoComodin(e)) return e;
      const carta = ef.caminos[a.i];
      if (!carta) return e;
      return sube({ ...e, carta, efectos: { ...ef, caminos: undefined }, bitacora: registrar(e, "camino", a.jugador, { carta: carta.id }) });
    }
    case "apuntar": {
      if (!e.cfg.comodines || !ids(e).includes(a.jugador) || !ids(e).includes(a.a) || a.a === a.jugador) return e;
      return sube({ ...e, apuntado: { ...(e.apuntado ?? {}), [a.jugador]: a.a } });
    }
    case "usar-carta": {
      if (e.pausada) return e;
      if (a.cuenta) {
        if (!esComodinPartida(a.carta) || !comodinesUsables(e, a.jugador, contenido).includes(a.carta)) return e;
        // Dirigido: necesita a quién va (y que esa persona todavía se pueda elegir). Si no, el anfitrión lo devuelve.
        const a2 = e.apuntado?.[a.jugador];
        if (CON_OBJETIVO.includes(a.carta) && (!a2 || !objetivosComodin(e, a.jugador, a.carta, contenido).includes(a2))) return e;
        return sube(efectoComodin(e, a.id, a.jugador, a.carta, contenido));
      }
      const mano = e.manos[a.jugador] ?? [];
      const i = mano.indexOf(a.carta);
      if (i < 0 || e.fase !== "contestando") return e;
      const esTurno = ["turnos-cartas", "botella", "ruleta", "dados"].includes(e.motor) && a.jugador === e.turnoDe && !(a.jugador in e.respuestas);
      // Escudo, Pasa turno y Cambio solo los usa quien está en turno; las demás son sociales y el anfitrión las hace cumplir.
      if (["escudo", "turno", "cambio"].includes(a.carta) && !esTurno) return e;
      const manos = { ...e.manos, [a.jugador]: mano.filter((_, k) => k !== i) };
      let n: EstadoPartida = { ...e, manos, cartaUsada: { jugador: a.jugador, carta: a.carta, ronda: e.ronda }, bitacora: registrar(e, "carta-usada", a.jugador, { carta: a.carta }) };
      if (a.carta === "escudo" || a.carta === "turno") n = { ...n, respuestas: { ...n.respuestas, [a.jugador]: "paso" } };
      if (a.carta === "cambio") {
        // Verdad o reto nuevo: cambia solo la carta que dio la app (si la pregunta se dice en voz alta, no hay carta que cambiar).
        if (conVerdadReto(e)) {
          if (!e.carta || !e.vr?.eleccion) return e;
          n = { ...n, cambios: e.cambios + 1, carta: cartaVR(e, contenido, e.vr.eleccion, e.cambios + 1) };
        } else n = prepararRonda({ ...n, cambios: e.cambios + 1 }, contenido);
      }
      return sube(n);
    }
  }
}

/** Ranking final y XP por jugador (la XP real la confirma el servidor con la misma regla). */
/** Juegos donde todos contestan cada ronda: ahí el grupo suma el promedio de sus integrantes (Elías, 27 nov, 6A),
 * para que un equipo de 4 no le gane a uno de 2 solo por ser más. En los juegos por turno se suma el total. */
export const MOTORES_PROMEDIO: Motor[] = ["votacion", "senalar", "confesion", "rol-secreto"];
export const conPromedio = (e: Pick<EstadoPartida, "motor">) => MOTORES_PROMEDIO.includes(e.motor);

/** Puntos por equipo (suma o promedio de sus integrantes, con un decimal), de mayor a menor. Vacío si nadie tiene equipo. */
export function puntosPorEquipo(e: EstadoPartida): { equipo: string; puntos: number; jugadores: string[] }[] {
  const mapa = new Map<string, { puntos: number; jugadores: string[] }>();
  for (const j of e.cfg.jugadores) {
    if (!j.equipo) continue;
    const t = mapa.get(j.equipo) ?? { puntos: 0, jugadores: [] };
    t.puntos += e.puntos[j.id] ?? 0;
    t.jugadores.push(j.id);
    mapa.set(j.equipo, t);
  }
  const prom = conPromedio(e);
  return [...mapa].map(([equipo, t]) => ({ equipo, ...t, puntos: prom ? Math.round((t.puntos / t.jugadores.length) * 10) / 10 : t.puntos }))
    .sort((a, b) => b.puntos - a.puntos || a.equipo.localeCompare(b.equipo));
}

/** ¿La partida se gana por grupo (parejas, equipos o guerra de sexos)? */
export const porGrupos = (e: Pick<EstadoPartida, "cfg">) => !!e.cfg.modalidad && e.cfg.modalidad !== "individual" && e.cfg.jugadores.some(j => j.equipo);

export function resultados(e: EstadoPartida) {
  const rondasJugadas = e.bitacora.filter(b => b.tipo === "revelada").length;
  // En parejas, equipos o guerra de sexos el lugar sale de los puntos del grupo: gana el grupo entero.
  const delGrupo = porGrupos(e) ? new Map(puntosPorEquipo(e).flatMap(g => g.jugadores.map(j => [j, g.puntos] as const))) : null;
  const valor = (id: string) => delGrupo?.get(id) ?? e.puntos[id] ?? 0;
  const orden = [...e.cfg.jugadores].sort((x, y) => valor(y.id) - valor(x.id));
  let lugar = 0, previo: number | null = null;
  // Yo nunca no tiene podio (Elías, 27 nov): todos quedan en el último lugar, así nadie recibe el extra de 1.º a 3.º.
  const sinPodio = e.motor === "confesion";
  return orden.map((j, i) => {
    const p = e.puntos[j.id] ?? 0;
    const v = valor(j.id);
    if (sinPodio) lugar = e.cfg.jugadores.length;
    else if (v !== previo) { lugar = i + 1; previo = v; }
    const xp = xpDePartida({ rondas: rondasJugadas, retosCumplidos: e.retos[j.id] ?? 0, lugar }, e.cfg.jugadores.length);
    // rondas y retos van al servidor, que vuelve a calcular la XP con la misma fórmula.
    return { jugador: j.id, nombre: j.nombre, puntos: p, lugar, xp, rondas: rondasJugadas, retos: e.retos[j.id] ?? 0 };
  });
}

// ---------- Comodines de la colección (Elías, 27 nov, Maestro v1.72) ----------

/** Quién hace el reto ahora: quien responde en Verdad o reto, o quien tiene el turno. */
export function objetivoComodin(e: EstadoPartida): string | undefined {
  return conVerdadReto(e) ? seleccionVR(e).responde : e.turnoDe;
}

/** Quienes pueden usar comodines o recibirlos: los que siguen en juego. Al castigo final de la nave entran todos (también
 * los expulsados, que son los que lo cumplen). */
const enMesa = (e: EstadoPartida) => (castigosNaveDe(e) ? ids(e) : vivos(e));
const enJuego = (e: EstadoPartida, j: string) => enMesa(e).includes(j);
const otrosDe = (e: EstadoPartida, j: string) => enMesa(e).filter(x => x !== j);
const cartaDeMesa = (e: EstadoPartida, c: Contenido) => (e.carta ? c.cartas.find(x => x.id === e.carta!.id) : undefined);
/** Retos de contacto: nunca pasan a otra persona, ni a toda la mesa, ni llevan ayuda (consentimiento). Dados HOT es todo contacto. */
const esContacto = (e: EstadoPartida, c: Contenido) => e.motor === "dados" || !!cartaDeMesa(e, c)?.contacto;

/** ¿El reto admite que otra persona lo haga contigo (Mano amiga)? La marca de la carta manda; sin ella, retos sin contacto
 * que no piden pareja ni nombran a otra persona. */
export function admitePareja(x: Carta): boolean {
  return x.admitePareja ?? (x.mazo === "reto" && !x.contacto && !x.pidePareja && !/\{(pareja|alguien)\}/.test(x.texto));
}

const castigosNaveDe = (e: EstadoPartida) => (e.fase === "revelada" ? (e.revelado as { castigos?: Record<string, CastigoNave> } | undefined)?.castigos : undefined);
/** El castigo vivo de esta persona: el de la ruleta del anfitrión en esta ronda, o el final de la nave. */
export function castigoDe(e: EstadoPartida, j: string): "ruleta" | "nave" | null {
  const r = e.ruletaExtra;
  if (r && r.jugador === j && r.ronda === e.ronda && !r.anulado) return "ruleta";
  const c = castigosNaveDe(e)?.[j];
  return c && !c.anulado ? "nave" : null;
}
const castigoContacto = (e: EstadoPartida, j: string) => (castigoDe(e, j) === "ruleta" ? !!e.ruletaExtra?.contacto : !!castigosNaveDe(e)?.[j]?.contacto);

function trampaContra(e: EstadoPartida, carta: "doble-castigo" | "contrarreloj", a: string) {
  return e.duraderos?.trampas?.find(t => t.carta === carta && t.a === a);
}
const sinTrampa = (d: Duraderos | undefined, t: NonNullable<Duraderos["trampas"]>[number]): Duraderos => ({ ...(d ?? {}), trampas: (d?.trampas ?? []).filter(x => x !== t) });
const candadoDe = (e: EstadoPartida, j: string) => e.duraderos?.candados?.find(c => c.jugador === j && c.ronda === e.ronda);

/** Lo último que alguien te lanzó y sigue vivo (para el Rebote): una trampa que espera o el delantal de mesero. */
function contraMi(e: EstadoPartida, j: string): { trampa: NonNullable<Duraderos["trampas"]>[number] } | { mesero: NonNullable<Duraderos["mesero"]> } | null {
  const t = [...(e.duraderos?.trampas ?? [])].filter(x => x.a === j && x.de !== j && enJuego(e, x.de)).sort((a, b) => b.n - a.n)[0];
  const m = e.duraderos?.mesero;
  const mes = m && m.jugador === j && m.de !== j && enJuego(e, m.de) ? m : undefined;
  if (mes && (!t || mes.n > t.n)) return { mesero: mes };
  return t ? { trampa: t } : null;
}

/** Contrarreloj: si el turno nuevo es de alguien con la trampa puesta, empieza con la mitad del tiempo. */
function conContrarreloj(n: EstadoPartida): EstadoPartida {
  if (!n.cfg.comodines || !n.cfg.temporizador || !n.duraderos?.trampas?.length) return n;
  const obj = objetivoComodin(n);
  const t = obj ? trampaContra(n, "contrarreloj", obj) : undefined;
  if (!t) return n;
  return { ...n, duraderos: sinTrampa(n.duraderos, t), efectos: { usados: [], contrarreloj: true } };
}

/** Segundos del temporizador para el turno que empieza: la mitad si le pusieron Contrarreloj. */
export const segundosTurno = (e: EstadoPartida) => (e.efectos?.contrarreloj ? Math.ceil((e.cfg.temporizador ?? 0) / 2) : e.cfg.temporizador ?? 0);

/** Doble castigo en la nave: los castigos finales de quien tenía la trampa se cumplen dos veces. */
function dobleEnNave(e: EstadoPartida, revelado: unknown): { revelado: unknown; duraderos?: Duraderos } {
  const cs = (revelado as { castigos?: Record<string, CastigoNave> } | undefined)?.castigos;
  if (!e.cfg.comodines || !cs || !e.duraderos?.trampas?.length) return { revelado, duraderos: e.duraderos };
  let d = e.duraderos;
  const nuevos = { ...cs };
  for (const j of Object.keys(cs)) {
    const t = d.trampas?.find(x => x.carta === "doble-castigo" && x.a === j);
    if (t) { nuevos[j] = { ...cs[j]!, doble: true }; d = sinTrampa(d, t); }
  }
  return d === e.duraderos ? { revelado, duraderos: d } : { revelado: { ...(revelado as object), castigos: nuevos }, duraderos: d };
}

/** Qué comodines puede usar este jugador en este momento. Uno por persona y por ronda. Los de turno solo quien hace el reto;
 * los de castigo, mesero y trampa, cualquiera que siga en juego (Maestro v1.74). */
export function comodinesUsables(e: EstadoPartida, jugador: string, c: Contenido = CONTENIDO): IdComodinPartida[] {
  if (!e.cfg.comodines || !MOTORES_CON_COMODINES.includes(e.motor) || e.fase === "terminada" || e.pausada || enCarga(e) || e.naveEtapa) return [];
  const ef = e.efectos;
  if (!enJuego(e, jugador) || ef?.usados.includes(jugador) || ef?.caminos) return [];
  const lista = deTurno(e, jugador, c);
  for (const x of sociales(e, jugador, c)) if (!lista.includes(x)) lista.push(x);
  return lista;
}

/** Los 8 de la primera tanda, más Mano amiga y Duelo de dados: solo quien hace el reto, en los juegos por turno. */
function deTurno(e: EstadoPartida, jugador: string, c: Contenido): IdComodinPartida[] {
  if (!MOTORES_DE_TURNO.includes(e.motor) || e.fase !== "contestando" || jugador !== objetivoComodin(e)) return [];
  const ef = e.efectos;
  const lista: IdComodinPartida[] = [];
  const temporizador = !!e.cfg.temporizador;
  // Mano amiga y Duelo: con la carta de la app a la vista y nunca en retos de contacto.
  const extras = (cartaVisible: boolean, esReto: boolean) => {
    if (!cartaVisible || esContacto(e, c)) return;
    const carta = cartaDeMesa(e, c);
    if (esReto && carta && admitePareja(carta) && !ef?.ayuda && objetivosComodin(e, jugador, "mano-amiga", c).length) lista.push("mano-amiga");
    if (!ef?.duelo && objetivosComodin(e, jugador, "duelo-dados", c).length) lista.push("duelo-dados");
  };
  if (conVerdadReto(e)) {
    const et = etapaVR(e);
    if (et === "listo") return [];
    const conCartaApp = et === "calificar" && e.vr?.fuente === "app" && !!e.carta;
    const esReto = e.vr?.eleccion === "reto";
    lista.push("turno", "escudo");
    if (conCartaApp) lista.push("cambio", "dos-caminos");
    if (esReto && !ef?.rebaja) lista.push("rebaja");
    if (esReto && !ef?.segundo) lista.push("segundo-intento");
    if (temporizador) lista.push("prorroga");
    if (e.vr?.eleccion && !ef?.suerte) lista.push("suerte");
    extras(conCartaApp, esReto);
    return lista;
  }
  if (jugador in e.respuestas) return [];
  lista.push("turno", "escudo");
  if (e.carta) lista.push("cambio", "dos-caminos");
  if (e.carta && !ef?.rebaja) lista.push("rebaja");
  if (!ef?.segundo) lista.push("segundo-intento");
  if (temporizador) lista.push("prorroga");
  if (e.carta && !ef?.suerte) lista.push("suerte");
  extras(!!e.carta, e.carta?.tipo === "reto");
  return lista;
}

/** Castigos, mesero, trampas y pista: cualquiera que siga en juego, en cualquier juego. */
function sociales(e: EstadoPartida, jugador: string, c: Contenido): IdComodinPartida[] {
  const lista: IdComodinPartida[] = [];
  if (!otrosDe(e, jugador).length) return lista;
  if (castigoDe(e, jugador)) lista.push("escudo");
  for (const x of ["salvavidas", "relevo", "mesero", "doble-castigo"] as const) if (objetivosComodin(e, jugador, x, c).length) lista.push(x);
  if (e.cfg.temporizador && MOTORES_DE_TURNO.includes(e.motor) && objetivosComodin(e, jugador, "contrarreloj", c).length) lista.push("contrarreloj");
  if (contraMi(e, jugador)) lista.push("rebote");
  if (!candadoDe(e, jugador)) lista.push("candado");
  if (conEliminacion(e) && e.fase === "contestando" && etapaImpostor(e) === "pistas" && !(e.privado[jugador] as { pistaExtra?: boolean } | undefined)?.pistaExtra) lista.push("pista-extra");
  return lista;
}

/** A quién puede ir un comodín dirigido. Vacío si no tiene a quién. */
export function objetivosComodin(e: EstadoPartida, jugador: string, carta: IdComodinPartida, _c: Contenido = CONTENIDO): string[] {
  const otros = otrosDe(e, jugador), d = e.duraderos;
  switch (carta) {
    case "mesero": return otros.filter(x => x !== d?.mesero?.jugador);
    case "salvavidas": return otros.filter(x => !!castigoDe(e, x) || d?.mesero?.jugador === x);
    case "relevo": return castigoDe(e, jugador) && !castigoContacto(e, jugador) ? otros.filter(x => !castigoDe(e, x)) : [];
    case "doble-castigo": case "contrarreloj": return otros.filter(x => !d?.trampas?.some(t => t.carta === carta && t.a === x));
    case "mano-amiga": case "duelo-dados": {
      const pregunta = conVerdadReto(e) ? seleccionVR(e).pregunta : undefined;
      return otros.filter(x => x !== pregunta);
    }
    default: return [];
  }
}

/** Otra carta para la misma ronda (Cambio y Dos caminos). En los juegos por turno solo cambia la carta, no el turno. */
function otraCarta(e: EstadoPartida, c: Contenido, cambios: number): EstadoPartida["carta"] {
  if (conVerdadReto(e)) return e.vr?.eleccion ? cartaVR(e, c, e.vr.eleccion, cambios) : undefined;
  return mecanica(e).preparar({ ...e, cambios }, c).carta;
}

/** Número estable a partir del id de la acción: el sorteo sale igual cada vez que se reconstruye la partida. */
function numeroDe(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** El turno pasa a otra persona (la suerte o el duelo): en Verdad o reto, también quien responde. */
const turnoA = (n: EstadoPartida, otro: string): EstadoPartida =>
  conVerdadReto(n) ? { ...n, turnoDe: otro, seleccion: { ...(n.seleccion ?? {}), responde: otro } } : { ...n, turnoDe: otro };

/** Salvavidas o Escudo: el castigo vivo de esta persona queda cancelado. */
function anularCastigo(n: EstadoPartida, j: string): EstadoPartida {
  const tipo = castigoDe(n, j);
  if (tipo === "ruleta") return { ...n, ruletaExtra: { ...n.ruletaExtra!, anulado: true } };
  if (tipo === "nave") {
    const cs = castigosNaveDe(n)!;
    return { ...n, revelado: { ...(n.revelado as object), castigos: { ...cs, [j]: { ...cs[j]!, anulado: true } } } };
  }
  return n;
}

/** Relevo: el castigo de `de` lo cumple `a`. */
function pasarCastigo(n: EstadoPartida, de: string, a: string): EstadoPartida {
  const tipo = castigoDe(n, de);
  if (tipo === "ruleta") return { ...n, ruletaExtra: { ...n.ruletaExtra!, jugador: a, de } };
  if (tipo === "nave") {
    const { [de]: suyo, ...resto } = castigosNaveDe(n)!;
    return { ...n, revelado: { ...(n.revelado as object), castigos: { ...resto, [a]: { ...suyo!, de } } } };
  }
  return n;
}

function efectoComodin(e: EstadoPartida, idAccion: string, jugador: string, carta: IdComodinPartida, c: Contenido): EstadoPartida {
  let ef: EfectosRonda = { ...(e.efectos ?? { usados: [] }), usados: [...(e.efectos?.usados ?? []), jugador] };
  const num = e.bitacora.length + 1;
  const obj = CON_OBJETIVO.includes(carta) ? e.apuntado?.[jugador] : undefined;
  const { [jugador]: _apunto, ...apuntado } = e.apuntado ?? {};
  let n: EstadoPartida = { ...e, ...(e.apuntado ? { apuntado } : {}), cartaUsada: { jugador, carta, ronda: e.ronda, n: num, ...(obj ? { a: obj } : {}) } };
  let dur: Duraderos = { ...(e.duraderos ?? {}) };
  const pasar = () => { n = { ...n, respuestas: { ...n.respuestas, [jugador]: "paso" } }; };
  // Candado: el siguiente comodín que va contra esa persona en esta ronda no hace nada (y el candado se gasta).
  const rebote = carta === "rebote" ? contraMi(e, jugador) : null;
  const contra = carta === "rebote" ? (rebote && ("mesero" in rebote ? rebote.mesero.de : rebote.trampa.de)) : CONTRA_OTRO.includes(carta) ? obj : undefined;
  const candado = contra ? candadoDe(e, contra) : undefined;
  if (contra && candado) {
    dur = { ...dur, candados: (dur.candados ?? []).filter(x => x !== candado) };
    ef = { ...ef, bloqueo: { de: jugador, a: contra, carta } };
    return { ...n, efectos: ef, duraderos: dur, bitacora: registrar(e, "carta-usada", jugador, { carta, cuenta: true, bloqueada: contra }) };
  }
  switch (carta) {
    case "turno": pasar(); break;
    case "escudo":
      // En su turno, pasa sin cumplir; fuera de su turno, cancela su castigo.
      if (deTurno(e, jugador, c).includes("escudo")) pasar(); else n = anularCastigo(n, jugador);
      break;
    case "cambio": {
      const nueva = otraCarta(e, c, e.cambios + 1);
      n = { ...n, cambios: e.cambios + 1, ...(nueva ? { carta: nueva } : {}) };
      break;
    }
    case "dos-caminos": {
      const otra = otraCarta(e, c, e.cambios + 1);
      n = { ...n, cambios: e.cambios + 1 };
      if (e.carta && otra && otra.id !== e.carta.id) ef = { ...ef, caminos: [e.carta, otra] };
      break;
    }
    case "rebaja": ef = { ...ef, rebaja: true }; break;
    case "segundo-intento": ef = { ...ef, segundo: "listo" }; break;
    case "prorroga": ef = { ...ef, extra: (ef.extra ?? 0) + PRORROGA_S }; break;
    case "suerte": {
      const azar = crearAzar(e.semilla ^ numeroDe(idAccion));
      const pregunta = conVerdadReto(e) ? seleccionVR(e).pregunta : undefined;
      const otros = ids(e).filter(j => j !== jugador && j !== pregunta && !(e.eliminados ?? []).includes(j));
      // Retos de contacto: nunca pasan a otra persona ni a toda la mesa (consentimiento). «Toda la mesa» solo con la carta a la vista.
      const contacto = esContacto(e, c);
      const cartaVisible = conVerdadReto(e) ? e.vr?.fuente === "app" && !!e.carta : !!e.carta;
      const posibles = SUERTES.filter(x => (x !== "pasa" || (otros.length > 0 && !contacto)) && (x !== "mesa" || (cartaVisible && !contacto)));
      const sale = azar.elegir(posibles);
      ef = { ...ef, suerte: sale };
      if (sale === "suaviza") ef = { ...ef, rebaja: true };
      else if (sale === "duplica") ef = { ...ef, duplica: true };
      else if (sale === "mesa") ef = { ...ef, mesa: true };
      else if (sale === "anula") pasar();
      else {
        const otro = azar.elegir(otros);
        ef = { ...ef, pasoA: otro };
        n = turnoA(n, otro);
      }
      n = { ...n, cartaUsada: { ...n.cartaUsada!, suerte: sale } };
      break;
    }
    case "salvavidas":
      if (castigoDe(e, obj!)) n = anularCastigo(n, obj!);
      else { const { mesero: _m, ...resto } = dur; dur = resto; }
      break;
    case "relevo": n = pasarCastigo(n, jugador, obj!); break;
    case "mesero": dur = { ...dur, mesero: { jugador: obj!, de: jugador, n: num } }; break;
    case "doble-castigo": case "contrarreloj":
      dur = { ...dur, trampas: [...(dur.trampas ?? []), { carta, a: obj!, de: jugador, n: num }] };
      break;
    case "rebote":
      if (rebote && "mesero" in rebote) dur = { ...dur, mesero: { jugador: rebote.mesero.de, de: jugador, n: num } };
      else if (rebote) dur = { ...dur, trampas: (dur.trampas ?? []).map(t => (t === rebote.trampa ? { ...t, a: t.de, de: jugador, n: num } : t)) };
      if (contra) n = { ...n, cartaUsada: { ...n.cartaUsada!, a: contra } };
      break;
    case "candado": dur = { ...dur, candados: [...(dur.candados ?? []).filter(x => x.ronda === e.ronda), { jugador, ronda: e.ronda }] }; break;
    case "mano-amiga": ef = { ...ef, ayuda: obj! }; break;
    case "duelo-dados": {
      // Cada quien tira un dado; empate, se vuelve a tirar. Quien saque menos cumple la carta (y se lleva sus puntos si la cumple).
      const azar = crearAzar(e.semilla ^ numeroDe(idAccion));
      let a = 0, b = 0;
      for (let t = 0; t < 20 && a === b; t++) { a = azar.entero(6) + 1; b = azar.entero(6) + 1; }
      const pierde = a > b ? obj! : jugador;
      ef = { ...ef, duelo: { reta: jugador, rival: obj!, dados: [a, b], pierde } };
      if (pierde !== jugador) n = turnoA(n, pierde);
      break;
    }
    case "pista-extra": {
      // Solo el impostor recibe algo: la pista de la palabra o, si ya la tenía, con qué letra empieza. A los civiles no les
      // da nada, pero en la TV sale como comodín secreto: así nadie sabe quién lo usó de verdad.
      const p = (e.privado[jugador] ?? {}) as { rol?: string; pista?: string };
      let mio: Record<string, unknown> = { ...p, pistaExtra: true };
      if (p.rol === "impostor") {
        const civil = ids(e).find(x => !esImpostor(e, x));
        const palabra = (e.privado[civil ?? ""] as { palabra?: string } | undefined)?.palabra ?? "";
        const tema = c.temas.find(t => "tema-" + t.id === e.carta?.id);
        const deTema = tema?.pistas?.[palabra];
        const letra = palabra ? `Empieza con «${palabra.charAt(0).toUpperCase()}»` : "";
        const pista = !p.pista && deTema ? deTema : [p.pista, letra].filter(Boolean).join(" · ");
        if (pista) mio = { ...mio, pista };
      }
      n = { ...n, privado: { ...n.privado, [jugador]: mio }, cartaUsada: { ...n.cartaUsada!, carta: "secreto" } };
      break;
    }
  }
  const conDur = Object.keys(dur).length || e.duraderos ? { duraderos: dur } : {};
  return { ...n, ...conDur, efectos: ef, bitacora: registrar(e, "carta-usada", jugador, { carta, cuenta: true, ...(obj ? { a: obj } : {}), ...(ef.suerte && carta === "suerte" ? { suerte: ef.suerte } : {}) }) };
}
