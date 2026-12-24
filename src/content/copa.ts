// Copa ALV (aprobada por Elías, 24 dic 2026): 3, 5 o todos los minijuegos seguidos, con puntos y tabla entre uno y otro.
// Solo reglas: la TV las usa en tools/personajes/minijuegos/copa.js. Cada juego da su XP de siempre; la Copa no da más.
import { MINIJUEGOS, miniDe, type IdMini } from "./party";

/** Puntos por lugar. El último juego vale doble para que nadie quede fuera antes de tiempo. */
export const PUNTOS_COPA = [10, 6, 4, 2];
export const tamanosCopa = (): number[] => [3, 5, MINIJUEGOS.length];
export const puntosDe = (lugar: number, doble: boolean): number => (PUNTOS_COPA[lugar - 1] ?? 0) * (doble ? 2 : 1);

/** Juegos al azar sin repetir. Se reparten las categorías y se evita poner dos iguales seguidas. */
export function elegirCopa(cuantos: number, azar: () => number = Math.random): IdMini[] {
  const al = <T>(l: T[]): T => l[Math.min(l.length - 1, Math.floor(azar() * l.length))]!;
  const quedan = [...MINIJUEGOS], usos = new Map<string, number>(), sale: typeof quedan = [];
  const veces = (c: string) => usos.get(c) ?? 0;
  while (sale.length < cuantos && quedan.length) {
    const min = Math.min(...quedan.map(m => veces(m.categoria)));
    const m = al(quedan.filter(x => veces(x.categoria) === min));
    quedan.splice(quedan.indexOf(m), 1); usos.set(m.categoria, veces(m.categoria) + 1); sale.push(m);
  }
  // Acomodo: siempre sigue la categoría que más repite, para que las iguales no queden juntas.
  const orden: typeof sale = [];
  while (sale.length) {
    const antes = orden[orden.length - 1]?.categoria, cuenta = (c: string) => sale.filter(m => m.categoria === c).length;
    const libres = sale.filter(m => m.categoria !== antes), de = libres.length ? libres : sale;
    const max = Math.max(...de.map(m => cuenta(m.categoria)));
    const m = al(de.filter(x => cuenta(x.categoria) === max));
    sale.splice(sale.indexOf(m), 1); orden.push(m);
  }
  return orden.map(m => m.id);
}

export interface PersonaCopa { id: string; nombre: string; personaje: string; /** Su lugar en la fila: de ahí sale su color. */ n: number; bot: boolean }
export interface EstadoCopa { juegos: IdMini[]; /** Uno por juego terminado: puntos de cada quien. */ puntos: Record<string, number>[]; gente: Record<string, PersonaCopa> }
export interface FilaCopa extends PersonaCopa { total: number; /** Lo que ganó en el último juego. */ gano: number; lugar: number }

export const copaNueva = (juegos: IdMini[]): EstadoCopa => ({ juegos, puntos: [], gente: {} });

/** Suma el resultado del juego `paso` (0 en adelante). Repetirlo no cambia nada. */
export function anotarCopa(c: EstadoCopa, paso: number, gente: PersonaCopa[], ranking: { id: string; lugar: number }[]): EstadoCopa {
  if (paso !== c.puntos.length || paso >= c.juegos.length) return c;
  const doble = paso === c.juegos.length - 1;
  return { juegos: c.juegos, puntos: [...c.puntos, Object.fromEntries(ranking.map(r => [r.id, puntosDe(r.lugar, doble)]))],
    gente: { ...c.gente, ...Object.fromEntries(gente.map(p => [p.id, { id: p.id, nombre: p.nombre, personaje: p.personaje, n: p.n, bot: p.bot }])) } };
}

/** Tabla de la Copa. Desempate: más primeros lugares y después el juego más reciente; si siguen iguales, comparten lugar. */
export function tablaCopa(c: EstadoCopa): FilaCopa[] {
  const ultimo = c.puntos[c.puntos.length - 1] ?? {};
  const filas = Object.values(c.gente).map(p => ({ ...p, total: c.puntos.reduce((s, j) => s + (j[p.id] ?? 0), 0), gano: ultimo[p.id] ?? 0, lugar: 1,
    primeros: c.puntos.filter((j, i) => (j[p.id] ?? 0) === puntosDe(1, i === c.juegos.length - 1)).length }));
  const cmp = (a: (typeof filas)[0], b: (typeof filas)[0]) => b.total - a.total || b.primeros - a.primeros || b.gano - a.gano;
  filas.sort((a, b) => cmp(a, b) || a.n - b.n);
  filas.forEach((f, i) => { const antes = filas[i - 1]; f.lugar = antes && cmp(antes, f) === 0 ? antes.lugar : i + 1; });
  return filas.map(({ primeros: _, ...f }) => f);
}

/** Lo guardado en el navegador: null si está dañado o es de otra Copa. */
export function leerCopa(texto: string | null, juegos: IdMini[]): EstadoCopa | null {
  let x: EstadoCopa;
  try { x = JSON.parse(texto || "") as EstadoCopa; } catch { return null; }
  const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
  if (!obj(x) || !Array.isArray(x.juegos) || x.juegos.join() !== juegos.join() || !juegos.every(miniDe)) return null;
  if (!Array.isArray(x.puntos) || x.puntos.length > juegos.length || !obj(x.gente)) return null;
  const tope = PUNTOS_COPA[0]! * 2;
  if (!x.puntos.every(p => obj(p) && Object.values(p).every(v => typeof v === "number" && v >= 0 && v <= tope))) return null;
  if (!Object.values(x.gente).every(p => obj(p) && typeof p.id === "string" && typeof p.nombre === "string" && typeof p.personaje === "string" && typeof p.n === "number")) return null;
  return x;
}

/** La tarjeta de antes de cada juego: lo que se tarda en leerla y lo más que se espera a quien no regresa. */
export const LEER_MS = 5000;
export const ESPERA_MAX_MS = 25000;
export function listoParaEmpezar(e: { ms: number; esperados: number; listos: number; cargando: number; saltar: boolean }): boolean {
  if (e.listos < 2) return false;
  if (e.ms >= ESPERA_MAX_MS) return true;
  return e.cargando === 0 && e.listos >= e.esperados && (e.saltar || e.ms >= LEER_MS);
}
