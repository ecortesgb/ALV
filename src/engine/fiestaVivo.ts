// Retos en persona (vasos, globos, pelotas). Cada reto se juega con una forma clara (Elías, 25 dic 2026: «enfrentaba a varios
// sin sentido ni lógica»): duelos con eliminatoria, por turnos con marca, dos equipos o todos a la vez.
export interface JugadorFiesta { id: string; nombre: string }
export type FaseFiesta = "preparar" | "cuenta" | "jugar" | "pausa" | "resultado" | "podio" | "final";
export type FormaReto = "duelo" | "turnos" | "equipos" | "todos";
/** Cómo se compara una marca: menos segundos, más puntos o menos intentos. */
export type MideReto = "tiempo" | "mas" | "menos";
export interface RetoCatalogo { id: string; segundos: number; formas: readonly FormaReto[]; mide: MideReto }
export interface Tanda {
  forma: FormaReto;
  /** Lados de esta vuelta. Duelo: de dos en dos; turnos: uno por uno; equipos: los dos; todos: uno solo con todos. */
  lados: string[][];
  /** Cuál va: el duelo o el turno de la vuelta. */
  i: number;
  /** Duelo: qué vuelta de la eliminatoria es, quiénes ya pasaron y en qué vuelta salió cada quien. */
  vuelta: number; pasan: string[][]; fuera: { id: string; vuelta: number }[];
  /** Turnos: la marca de cada quien (null: no lo logró). */
  marcas: Record<string, number | null>;
  /** Segundos que usó el último intento, si se detuvo antes de acabarse el tiempo. */
  usado: number | null;
}
export interface Fiesta {
  jugadores: JugadorFiesta[]; retos: string[]; duraciones: Record<string, number>; ronda: number; fase: FaseFiesta; hasta: number; restante: number;
  /** Por cada reto terminado, los lugares: quiénes quedaron primero, segundo y tercero. */
  resultados: string[][][];
  /** Puntos que el anfitrión sumó o quitó a mano. */
  ajustes: Record<string, number>;
  puntos: Record<string, number>;
  tanda: Tanda;
}
type Azar = () => number;

export function sortearFiesta<T>(jugadores: readonly T[], aleatorio: Azar = Math.random): T[] {
  const lista = [...jugadores]; for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(aleatorio() * (i + 1)); [lista[i], lista[j]] = [lista[j]!, lista[i]!]; } return lista;
}
export function nuevaTanda(ids: readonly string[], forma: FormaReto): Tanda {
  const lados = forma === "equipos" ? [ids.filter((_, i) => i % 2 === 0), ids.filter((_, i) => i % 2 === 1)] : forma === "todos" ? [[...ids]] : ids.map(id => [id]);
  return { forma, lados, i: 0, vuelta: 1, pasan: [], fuera: [], marcas: {}, usado: null };
}
export function crearFiesta(nombres: string[], retos: string[], catalogo: readonly RetoCatalogo[]): Fiesta {
  const limpia = nombres.map(n => n.trim().slice(0, 24)).filter(Boolean);
  if (limpia.length < 2 || limpia.length > 14 || new Set(limpia.map(n => n.toLowerCase())).size !== limpia.length) throw Error("Escribe de 2 a 14 nombres distintos.");
  const lista = [...new Set(retos)].filter(id => catalogo.some(r => r.id === id && Number.isFinite(r.segundos) && r.segundos > 0));
  if (!lista.length) throw Error("Selecciona al menos un reto.");
  const jugadores = limpia.map((nombre, i) => ({ id: String(i + 1), nombre })), ids = jugadores.map(j => j.id);
  return { jugadores, retos: lista, duraciones: Object.fromEntries(catalogo.filter(r => lista.includes(r.id)).map(r => [r.id, r.segundos])), ronda: 0, fase: "preparar", hasta: 0, restante: 0,
    resultados: [], ajustes: {}, puntos: Object.fromEntries(ids.map(id => [id, 0])), tanda: nuevaTanda(ids, catalogo.find(r => r.id === lista[0])!.formas[0]!) };
}
/** 3, 2 y 1 por lugar, más lo que el anfitrión ajustó. */
export function puntosFiesta(f: Pick<Fiesta, "jugadores" | "resultados" | "ajustes">): Record<string, number> {
  const p: Record<string, number> = Object.fromEntries(f.jugadores.map(j => [j.id, f.ajustes[j.id] ?? 0]));
  for (const lugares of f.resultados) lugares.forEach((g, i) => g.forEach(id => { p[id] = (p[id] ?? 0) + 3 - i; }));
  return p;
}
export const segundosFiesta = (f: Fiesta, ahora: number) => Math.max(0, Math.ceil((f.fase === "pausa" ? f.restante : f.hasta - ahora) / 1000));
export const iniciarFiesta = (f: Fiesta, ahora: number): Fiesta => f.fase === "preparar" ? { ...f, fase: "cuenta", hasta: ahora + 3000, tanda: { ...f.tanda, usado: null } } : f;
export function avanzarReloj(f: Fiesta, ahora: number): Fiesta {
  if (f.fase === "cuenta" && ahora >= f.hasta) {
    const hasta = f.hasta + f.duraciones[f.retos[f.ronda]!]! * 1000;
    return { ...f, fase: ahora >= hasta ? "resultado" : "jugar", hasta };
  }
  return f.fase === "jugar" && ahora >= f.hasta ? { ...f, fase: "resultado" } : f;
}
export function pausarFiesta(f: Fiesta, ahora: number): Fiesta {
  if (f.fase === "jugar") return { ...f, fase: "pausa", restante: Math.max(0, f.hasta - ahora) };
  if (f.fase === "pausa") return { ...f, fase: "jugar", hasta: ahora + f.restante };
  return f;
}
/** Se detuvo antes de acabarse el tiempo: queda guardado cuánto tardó, con décimas. */
export function terminarRonda(f: Fiesta, ahora: number): Fiesta {
  if (f.fase !== "jugar" && f.fase !== "pausa") return f;
  const queda = f.fase === "pausa" ? f.restante : Math.max(0, f.hasta - ahora);
  return { ...f, fase: "resultado", tanda: { ...f.tanda, usado: Math.round((f.duraciones[f.retos[f.ronda]!]! * 1000 - queda) / 100) / 10 } };
}

// ---------- A quién le toca ----------
/** Los lados que juegan ahora: dos en un duelo o por equipos, uno en un turno, todos juntos. */
export function enTurno(f: Fiesta): string[][] {
  const { forma, lados, i } = f.tanda;
  return forma === "duelo" ? lados.slice(i * 2, i * 2 + 2) : forma === "turnos" ? lados.slice(i, i + 1) : lados;
}
/** Quiénes van después, o null si esta es la última de la vuelta. */
export function siguenEnTurno(f: Fiesta): string[][] | null {
  const { forma, lados, i } = f.tanda;
  const s = forma === "duelo" ? lados.slice(i * 2 + 2, i * 2 + 4) : forma === "turnos" ? lados.slice(i + 1, i + 2) : [];
  return s.length === (forma === "duelo" ? 2 : 1) ? s : null;
}
/** «Duelo 3 de 12», «Turno 2 de 5». En una eliminatoria de n personas siempre hay n − 1 duelos. */
export function avanceTanda(f: Fiesta): { va: number; de: number } {
  const t = f.tanda;
  if (t.forma === "duelo") return { va: Math.min(t.fuera.length + 1, f.jugadores.length - 1), de: f.jugadores.length - 1 };
  return t.forma === "turnos" ? { va: Math.min(t.i + 1, t.lados.length), de: t.lados.length } : { va: 1, de: 1 };
}
/** Todavía no se juega nada de este reto: se puede cambiar la forma o el orden. */
export const sinEmpezar = (f: Fiesta) => f.fase === "preparar" && f.tanda.i === 0 && f.tanda.vuelta === 1 && !f.tanda.fuera.length;
export const cambiarForma = (f: Fiesta, forma: FormaReto): Fiesta => sinEmpezar(f) ? { ...f, tanda: nuevaTanda(f.tanda.lados.flat(), forma) } : f;
export const sortearTanda = (f: Fiesta, aleatorio: Azar = Math.random): Fiesta => sinEmpezar(f) ? { ...f, tanda: nuevaTanda(sortearFiesta(f.jugadores.map(j => j.id), aleatorio), f.tanda.forma) } : f;

// ---------- Resultados ----------
function cerrarReto(f: Fiesta, lugares: string[][]): Fiesta {
  const n = { ...f, resultados: [...f.resultados, lugares.filter(g => g.length).slice(0, 3)], fase: f.ronda === f.retos.length - 1 ? "final" as const : "podio" as const };
  return { ...n, puntos: puntosFiesta(n) };
}
/** Ganó el lado `k` (0 o 1) del duelo o de los equipos. */
export function ganaLado(f: Fiesta, k: number): Fiesta {
  const t = f.tanda, lados = enTurno(f), gana = lados[k], pierde = lados[1 - k];
  if (f.fase !== "resultado" || !gana || !pierde) return f;
  if (t.forma === "equipos") return cerrarReto(f, [gana, pierde]);
  if (t.forma !== "duelo") return f;
  const pasan = [...t.pasan, gana], fuera = [...t.fuera, ...pierde.map(id => ({ id, vuelta: t.vuelta }))], i = t.i + 1, quedan = t.lados.slice(i * 2);
  if (quedan.length >= 2) return { ...f, fase: "preparar", tanda: { ...t, i, pasan, fuera, usado: null } };
  // Se acabó la vuelta. Quien no tuvo rival pasa directo y en la siguiente juega primero.
  const lados2 = [...quedan, ...pasan];
  if (lados2.length === 1) return cerrarReto({ ...f, tanda: { ...t, i, pasan, fuera } }, [gana, pierde, fuera.filter(x => x.vuelta === t.vuelta - 1).map(x => x.id)]);
  return { ...f, fase: "preparar", tanda: { ...t, lados: lados2, i: 0, vuelta: t.vuelta + 1, pasan: [], fuera, usado: null } };
}
/** Lugares por marca: los empatados comparten lugar y quien no lo logró no sube. */
export function lugaresPorMarca(marcas: Record<string, number | null>, mide: MideReto): string[][] {
  const con = Object.entries(marcas).filter((x): x is [string, number] => x[1] !== null).sort((a, b) => mide === "mas" ? b[1] - a[1] : a[1] - b[1]);
  const lugares: string[][] = []; let antes: number | null = null;
  for (const [id, v] of con) { if (v === antes) lugares.at(-1)!.push(id); else lugares.push([id]); antes = v; }
  return lugares.slice(0, 3);
}
export function anotarMarca(f: Fiesta, valor: number | null, mide: MideReto): Fiesta {
  const t = f.tanda, id = enTurno(f)[0]?.[0];
  if (f.fase !== "resultado" || t.forma !== "turnos" || !id || valor !== null && (!Number.isFinite(valor) || valor < 0 || valor > 999)) return f;
  const tanda = { ...t, marcas: { ...t.marcas, [id]: valor }, i: t.i + 1, usado: null };
  return tanda.i < t.lados.length ? { ...f, fase: "preparar", tanda } : cerrarReto({ ...f, tanda }, lugaresPorMarca(tanda.marcas, mide));
}
/** Todos a la vez: el anfitrión toca primero, segundo y tercero. */
export function podioTodos(f: Fiesta, podio: string[]): Fiesta {
  if (f.fase !== "resultado" || f.tanda.forma !== "todos" || podio.length > 3 || new Set(podio).size !== podio.length || podio.some(id => !f.jugadores.some(j => j.id === id))) return f;
  return cerrarReto(f, podio.map(id => [id]));
}
/** Empate o error: los mismos lo vuelven a jugar. */
export const repetirTurno = (f: Fiesta): Fiesta => f.fase === "resultado" ? { ...f, fase: "preparar", hasta: 0, restante: 0, tanda: { ...f.tanda, usado: null } } : f;
/** Terminar el reto con lo que va: por turnos cuentan las marcas que hay; en lo demás nadie suma. */
export function terminarReto(f: Fiesta, mide: MideReto): Fiesta {
  return f.fase === "podio" || f.fase === "final" ? f : cerrarReto(f, f.tanda.forma === "turnos" ? lugaresPorMarca(f.tanda.marcas, mide) : []);
}
export function siguienteReto(f: Fiesta, forma: FormaReto): Fiesta {
  return f.fase === "podio" ? { ...f, ronda: f.ronda + 1, fase: "preparar", hasta: 0, restante: 0, tanda: nuevaTanda(f.jugadores.map(j => j.id), forma) } : f;
}
/** El anfitrión corrige el marcador a mano. */
export function ajustarPuntos(f: Fiesta, id: string, suma: number): Fiesta {
  if (!f.jugadores.some(j => j.id === id) || !Number.isInteger(suma)) return f;
  const ajustes = { ...f.ajustes, [id]: Math.max(-99, Math.min(99, (f.ajustes[id] ?? 0) + suma)) };
  return { ...f, ajustes, puntos: puntosFiesta({ ...f, ajustes }) };
}
export const rankingFiesta = (f: Fiesta) => [...f.jugadores].sort((a, b) => (f.puntos[b.id] ?? 0) - (f.puntos[a.id] ?? 0));
