// Jeopardy navideño (Navidad en familia, 22 dic 2026). Tablero de 5 categorías × 100–500. Lo lleva el anfitrión: toca la
// casilla que pide quien tiene el turno, la familia contesta en voz alta y él marca quién acertó (+valor y elige la
// siguiente), quién falló (los demás pueden robar; si fallan todos, nadie) o «Nadie» (sin puntos; el turno pasa al
// siguiente). Sin puntos negativos: hay niños.
// Puro. El estado es público: las respuestas NO viven aquí (el adaptador las pone donde toca).
import { crearAzar, type Azar } from "../azar";

export const VALORES = [100, 200, 300, 400, 500] as const;
export type ValorJeopardy = (typeof VALORES)[number];

export interface PreguntaJeopardy { id: string; categoria: string; valor: ValorJeopardy; pregunta: string; respuesta: string; /** Tres respuestas falsas, para cuando piden opciones. */ otras?: string[] }
export interface CasillaJ { id: string; categoria: string; valor: ValorJeopardy; pregunta: string; usada: boolean; acerto?: string | null }
export type EtapaJeopardy =
  | { e: "elegir" }
  /** `fallaron`: quienes ya contestaron mal esta pregunta; los demás pueden robar. */
  | { e: "pregunta"; casilla: number; fallaron?: string[];
      /** A quién le toca contestar. null: quedan varios que se la pueden robar y gana quien pida la palabra primero. */ responde?: string | null;
      /** Pidieron opciones: las cuatro, revueltas; la pregunta vale la mitad. `marcas`: la que eligió cada quien. */ opciones?: string[]; marcas?: Record<string, number>;
      /** Quien lleva el juego la enseñó a todos: solo falta decir quién acertó. */ revelada?: string }
  /** Ya se contestó: `respuesta` la pone el adaptador para la TV. */
  | { e: "visto"; casilla: number; acerto: string | null; respuesta?: string; /** Puntos que se llevó. */ gano?: number; /** Con opciones pueden atinarle varios. */ varios?: string[]; opciones?: string[]; marcas?: Record<string, number>; buena?: number }
  | { e: "final" };
export interface EstadoJeopardy {
  juego: "jeopardy";
  categorias: string[];
  casillas: CasillaJ[];
  participantes: { id: string; nombre: string }[];
  puntos: Record<string, number>;
  /** Índice en `participantes` de quien elige. */
  turno: number;
  etapa: EtapaJeopardy;
}
export type ControlJeopardy = "elegir" | "acerto" | "fallo" | "nadie" | "seguir" | "opciones" | "marcar" | "revelar" | "responde";

/** Lo que vale la pregunta abierta: con opciones, la mitad. */
export const valeJeopardy = (valor: number, conOpciones: boolean) => (conOpciones ? valor / 2 : valor);
/** La respuesta como opción: sin la aclaración entre paréntesis, que la delataría. */
const corta = (r: string) => r.replace(/\s*\(.*\)$/, "");
/** Las cuatro opciones de una pregunta, siempre en el mismo orden. Vacío si no tiene falsas. */
export function opcionesDe(preguntas: PreguntaJeopardy[], id: string): string[] {
  const p = preguntas.find(x => x.id === id);
  if (!p?.otras || p.otras.length < 3) return [];
  return crearAzar([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)).mezclar([corta(p.respuesta), ...p.otras.slice(0, 3)]);
}
export const esCorrecta = (preguntas: PreguntaJeopardy[], id: string, opcion: string | undefined) => !!opcion && opcion === corta(respuestaDe(preguntas, id));
/** Id con la forma de las cartas («jp-vil-007»), para recordar cuáles ya salieron (yaSalieron.ts). */
export function claveJeopardy(id: string): string {
  const m = /^(jp-[a-z]+)-([1-5])00([a-d])$/.exec(id);
  return m ? `${m[1]}-${String((Number(m[2]) - 1) * 4 + "abcd".indexOf(m[3]!) + 1).padStart(3, "0")}` : "";
}

/** Las navideñas. El resto son de cultura general, para que niños y adultos tengan de dónde escoger (Elías, 24 dic). */
export const CATEGORIAS_NAVIDAD: readonly string[] = ["Villancicos", "Películas navideñas", "Tradiciones mexicanas", "Comida de Navidad", "Navidad en el mundo"];
/** Dos navideñas y tres generales al azar; si faltan de un lado, se completa con el otro. */
function elegirCategorias(todas: string[], azar: Azar): string[] {
  const nav = azar.mezclar(todas.filter(c => CATEGORIAS_NAVIDAD.includes(c))), gen = azar.mezclar(todas.filter(c => !CATEGORIAS_NAVIDAD.includes(c)));
  const van = [...nav.slice(0, 2), ...gen.slice(0, 3)];
  return azar.mezclar([...van, ...[...nav, ...gen].filter(c => !van.includes(c))].slice(0, 5));
}

/** Arma el tablero: 5 categorías del paquete y, en cada casilla, una de sus preguntas al azar. */
export function crearJeopardy(participantes: { id: string; nombre: string }[], preguntas: PreguntaJeopardy[], azar: Azar, yaSalio: (id: string) => boolean = () => false): EstadoJeopardy {
  const categorias = elegirCategorias([...new Set(preguntas.map(p => p.categoria))], azar);
  const casillas: CasillaJ[] = [];
  for (const categoria of categorias) for (const valor of VALORES) {
    const todas = preguntas.filter(p => p.categoria === categoria && p.valor === valor), nuevas = todas.filter(p => !yaSalio(p.id));
    if (!todas.length) continue;
    const p = azar.elegir(nuevas.length ? nuevas : todas);
    casillas.push({ id: p.id, categoria, valor, pregunta: p.pregunta, usada: false });
  }
  return { juego: "jeopardy", categorias, casillas, participantes, puntos: Object.fromEntries(participantes.map(x => [x.id, 0])), turno: 0, etapa: { e: "elegir" } };
}

export const respuestaDe = (preguntas: PreguntaJeopardy[], casillaId: string) => preguntas.find(p => p.id === casillaId)?.respuesta ?? "";

/** Aplica lo que decidió el anfitrión. Si no vale en este momento, devuelve el mismo objeto. */
export function controlJeopardy(t: EstadoJeopardy, que: ControlJeopardy, datos: Record<string, unknown>): EstadoJeopardy {
  const et = t.etapa;
  if (que === "elegir") {
    const i = datos.casilla;
    if (et.e !== "elegir" || typeof i !== "number" || !Number.isInteger(i) || !t.casillas[i] || t.casillas[i]!.usada) return t;
    return { ...t, etapa: { e: "pregunta", casilla: i, responde: t.participantes[t.turno]?.id ?? null } };
  }
  if (que === "responde") {
    // Pidió la palabra para robarla, o el anfitrión se la dio. Solo cuando nadie la tiene.
    const quien = datos.quien;
    if (et.e !== "pregunta" || et.responde || et.opciones || et.revelada || typeof quien !== "string" || et.fallaron?.includes(quien) || !t.participantes.some(p => p.id === quien)) return t;
    return { ...t, etapa: { ...et, responde: quien } };
  }
  if (que === "opciones") {
    const lista = datos.lista;
    if (et.e !== "pregunta" || et.opciones || et.revelada || !Array.isArray(lista) || lista.length !== 4) return t;
    return { ...t, etapa: { ...et, opciones: lista as string[] } };
  }
  if (que === "marcar") {
    const { quien, opcion } = datos;
    if (et.e !== "pregunta" || !et.opciones || typeof opcion !== "number" || !Number.isInteger(opcion) || !et.opciones[opcion]
      || typeof quien !== "string" || et.fallaron?.includes(quien) || !t.participantes.some(p => p.id === quien)) return t;
    // Se puede cambiar hasta que se revele.
    return et.marcas?.[quien] === opcion ? t : { ...t, etapa: { ...et, marcas: { ...et.marcas, [quien]: opcion } } };
  }
  if (que === "revelar") {
    if (et.e !== "pregunta" || et.revelada || typeof datos.respuesta !== "string" || !datos.respuesta) return t;
    if (!et.opciones) return { ...t, etapa: { ...et, revelada: datos.respuesta } };
    // Con opciones ya está marcado qué eligió cada quien: se reparten los puntos de una vez, a todos los que atinaron.
    const marcas = et.marcas ?? {}, buena = datos.buena as number, bien = t.participantes.filter(p => marcas[p.id] === buena).map(p => p.id);
    const gano = valeJeopardy(t.casillas[et.casilla]!.valor, true), eligio = t.participantes[t.turno]?.id ?? "", primero = bien.includes(eligio) ? eligio : bien[0] ?? null;
    return {
      ...t, casillas: t.casillas.map((c, i) => (i === et.casilla ? { ...c, usada: true, acerto: primero } : c)),
      puntos: { ...t.puntos, ...Object.fromEntries(bien.map(id => [id, (t.puntos[id] ?? 0) + gano])) },
      turno: primero ? t.participantes.findIndex(p => p.id === primero) : (t.turno + 1) % t.participantes.length,
      etapa: { e: "visto", casilla: et.casilla, acerto: primero, ...(bien.length > 1 ? { varios: bien } : {}), ...(primero ? { gano } : {}), opciones: et.opciones, marcas, buena },
    };
  }
  if (que === "fallo") {
    if (et.e !== "pregunta" || et.revelada) return t;
    const quien = datos.quien ?? et.responde, ya = et.fallaron ?? [];
    if (typeof quien !== "string" || ya.includes(quien) || !t.participantes.some(p => p.id === quien)) return t;
    const fallaron = [...ya, quien];
    const quedan = t.participantes.filter(p => !fallaron.includes(p.id));
    // Si solo queda uno, le toca a él; si quedan varios, la palabra es de quien la pida primero.
    return quedan.length ? { ...t, etapa: { ...et, fallaron, responde: quedan.length === 1 ? quedan[0]!.id : null } } : controlJeopardy(t, "nadie", {});
  }
  if (que === "acerto" || que === "nadie") {
    if (et.e !== "pregunta") return t;
    const pedido = datos.quien ?? et.responde, quien = que === "acerto" && typeof pedido === "string" ? pedido : null;
    const idx = quien === null ? -1 : t.participantes.findIndex(p => p.id === quien);
    if (que === "acerto" && (idx < 0 || et.fallaron?.includes(quien!))) return t;
    const gano = valeJeopardy(t.casillas[et.casilla]!.valor, !!et.opciones);
    const casillas = t.casillas.map((c, i) => (i === et.casilla ? { ...c, usada: true, acerto: quien } : c));
    const puntos = quien ? { ...t.puntos, [quien]: (t.puntos[quien] ?? 0) + gano } : t.puntos;
    const turno = quien ? idx : (t.turno + 1) % t.participantes.length;
    return { ...t, casillas, puntos, turno, etapa: { e: "visto", casilla: et.casilla, acerto: quien, ...(quien ? { gano } : {}) } };
  }
  if (que === "seguir") {
    if (et.e !== "visto") return t;
    return { ...t, etapa: t.casillas.every(c => c.usada) ? { e: "final" } : { e: "elegir" } };
  }
  return t;
}

/** Lo que un jugador manda desde su celular: escoger casilla en su turno, pedir la palabra para robar o elegir una opción. */
export function jugadaJeopardy(t: EstadoJeopardy, de: string, valor: unknown): EstadoJeopardy {
  if (!valor || typeof valor !== "object" || !t.participantes.some(p => p.id === de)) return t;
  const v = valor as { casilla?: unknown; pido?: unknown; opcion?: unknown };
  if (v.casilla !== undefined) return t.participantes[t.turno]?.id === de ? controlJeopardy(t, "elegir", { casilla: v.casilla }) : t;
  if (v.pido === true) return controlJeopardy(t, "responde", { quien: de });
  if (v.opcion !== undefined) return controlJeopardy(t, "marcar", { quien: de, opcion: v.opcion });
  return t;
}

/** Lo que ve todo el mundo: antes de revelar se sabe quién ya eligió, pero no qué (−1). */
export const publicoJeopardy = (t: EstadoJeopardy): EstadoJeopardy =>
  t.etapa.e === "pregunta" && t.etapa.marcas ? { ...t, etapa: { ...t.etapa, marcas: Object.fromEntries(Object.keys(t.etapa.marcas).map(k => [k, -1])) } } : t;

/** El anfitrión cambia la pregunta abierta por otra del mismo tema y valor que no esté en el tablero. */
export function cambiarPregunta(t: EstadoJeopardy, preguntas: PreguntaJeopardy[], azar: Azar): EstadoJeopardy {
  const et = t.etapa;
  if (et.e !== "pregunta") return t;
  const cas = t.casillas[et.casilla]!, otras = preguntas.filter(p => p.categoria === cas.categoria && p.valor === cas.valor && p.id !== cas.id);
  if (!otras.length) return t;
  const p = azar.elegir(otras);
  return { ...t, casillas: t.casillas.map(c => (c === cas ? { ...c, id: p.id, pregunta: p.pregunta } : c)), etapa: { e: "pregunta", casilla: et.casilla, responde: t.participantes[t.turno]?.id ?? null } };
}

/** El anfitrión suma o saca a un participante a media partida. Nunca quedan menos de dos. */
export const agregarJeopardy = (t: EstadoJeopardy, p: { id: string; nombre: string }): EstadoJeopardy =>
  t.participantes.some(x => x.id === p.id) ? t : { ...t, participantes: [...t.participantes, p], puntos: { ...t.puntos, [p.id]: 0 } };
export function quitarJeopardy(t: EstadoJeopardy, id: string): EstadoJeopardy {
  const i = t.participantes.findIndex(p => p.id === id);
  if (i < 0 || t.participantes.length < 3) return t;
  const participantes = t.participantes.filter(p => p.id !== id), { [id]: _p, ...puntos } = t.puntos;
  const n: EstadoJeopardy = { ...t, participantes, puntos, turno: (i < t.turno ? t.turno - 1 : t.turno) % participantes.length };
  const et = t.etapa;
  if (et.e !== "pregunta") return n;
  const { [id]: _m, ...marcas } = et.marcas ?? {}, fallaron = et.fallaron?.filter(x => x !== id), quedan = participantes.filter(p => !fallaron?.includes(p.id));
  // Se fue el único que faltaba por contestar.
  if (!quedan.length) return controlJeopardy({ ...n, etapa: { ...et, fallaron: [] } }, "nadie", {});
  return { ...n, etapa: { ...et, ...(fallaron ? { fallaron } : {}), ...(et.marcas ? { marcas } : {}), responde: et.responde === id ? (quedan.length === 1 ? quedan[0]!.id : null) : et.responde } };
}

/** Lugares por puntos; los empates comparten lugar. */
export function lugaresJeopardy(t: EstadoJeopardy): { id: string; lugar: number }[] {
  const orden = [...t.participantes].sort((a, b) => (t.puntos[b.id] ?? 0) - (t.puntos[a.id] ?? 0));
  let lugar = 0, previo: number | null = null;
  return orden.map((p, i) => { const v = t.puntos[p.id] ?? 0; if (v !== previo) { lugar = i + 1; previo = v; } return { id: p.id, lugar }; });
}

/** Termina antes: lo que haya. */
export const terminarJeopardy = (t: EstadoJeopardy): EstadoJeopardy => ({ ...t, etapa: { e: "final" } });
