// Los movimientos de cada personaje en las cuatro flechas (Elías, 27 dic 2026): arriba festejo, derecha saludo, abajo derrota
// e izquierda baile; dentro de cada una, hasta cuatro, en el orden que más va con su carácter. Solo datos y reglas: lo usan
// el círculo de la app (categorias.ts) y el de los minijuegos (rueda-mj.js).
import { claveClip } from "../content/claveClip";
import { PERFIL_PERSONAJE, type PerfilPersonaje } from "./caracter";
import { SETS_TODOS, setsDe } from "./sets";
import type { Id } from "./tipos";

export type Flecha = "arr" | "der" | "aba" | "izq";
/** El orden en que se llenan los lugares: el primero es el que más lo distingue. */
export const FLECHAS_ACCION: readonly Flecha[] = ["arr", "der", "izq", "aba"];
export const NOMBRE_FLECHA: Record<Flecha, string> = { arr: "Festejo", der: "Saludo", aba: "Derrota", izq: "Baile" };
export type GestoPropio = "festejo" | "saludo" | "derrota" | "especial";
/** `g`: gesto de su ficha; `id`: movimiento de sus sets («base-bailar»). */
export type AccionFlecha = { g: GestoPropio; id?: undefined; nombre: string } | { g?: undefined; id: string; nombre: string };
export type Acciones = Record<Flecha, AccionFlecha[]>;

/** El movimiento que presenta a cada set: el sable, el conjuro, el flechazo… */
const FIRMA: Readonly<Record<string, string>> = { espada: "espada-desenvainar", magia: "magia-conjuro", pistola: "pistola-sacar", dospistolas: "dospistolas-sacar", rifle: "rifle-combo",
  arco: "arco-disparar", garras: "garras-voltereta", vuelo: "vuelo-despegar", fuerza: "fuerza-levantar", mente: "mente-levitar", acrobacia: "acrobacia-barra", tecno: "tecno-gadget" };
type Gustos = Record<Flecha, string>;
/** «firma» es la de su primer set. Lo que su figura no tenga se salta y se completa con lo de los demás. */
const GUSTOS: Record<PerfilPersonaje, Gustos> = {
  heroico: { arr: "gestos-festejo firma gestos-festejo2", der: "especial base-burla2 gestos-sigilo", aba: "reacciones-aturdido reacciones-golpeado2 reacciones-al-suelo", izq: "base-bailar2 base-bailar3 base-voltereta base-bailar" },
  alegre: { arr: "gestos-festejo2 gestos-festejo firma", der: "especial base-burla base-burla2", aba: "reacciones-al-suelo base-nervios reacciones-aturdido", izq: "base-bailar base-bailar2 base-bailar3 base-voltereta" },
  comico: { arr: "gestos-festejo2 gestos-deslizarse firma", der: "base-burla especial gestos-sigilo", aba: "reacciones-aplastado reacciones-aturdido reacciones-al-suelo", izq: "base-bailar2 base-bailar base-bailar3 base-voltereta" },
  agresivo: { arr: "firma gestos-festejo gestos-festejo2", der: "base-burla3 especial base-burla", aba: "reacciones-golpeado2 reacciones-golpeado reacciones-al-suelo", izq: "base-bailar base-voltereta base-bailar2 base-bailar3" },
  elegante: { arr: "firma gestos-festejo gestos-festejo2", der: "base-burla2 especial base-burla3", aba: "reacciones-aturdido base-nervios reacciones-golpeado2", izq: "base-bailar3 base-bailar2 base-bailar base-voltereta" },
  timido: { arr: "gestos-festejo firma gestos-festejo2", der: "gestos-sigilo especial base-burla2", aba: "base-nervios reacciones-al-suelo reacciones-aturdido", izq: "base-bailar2 base-bailar3 base-bailar base-voltereta" },
};
/** Los arácnidos bailan primero el de Peter Parker. */
const ARACNIDO = /^(spider-|iron-spider|superior-spider|peter-parker|miles-|gwen-)/;
const PRIMERO: Record<Flecha, GestoPropio | null> = { arr: "festejo", der: "saludo", aba: "derrota", izq: null };
const NOMBRE_GESTO: Record<GestoPropio, string> = { festejo: "Festejo", saludo: "Saludo", derrota: "Derrota", especial: "Especial" };

/**
 * Lo que hace cada flecha. `movs`: los movimientos que su figura sí tiene. `clips`: de qué archivo sale cada gesto, para no
 * repetir el mismo movimiento con dos nombres (null: su figura no lo tiene). Sin bailes, la izquierda hace su especial.
 */
export function accionesDe(personaje: Id, movs: readonly { id: string; nombre: string; recurso?: string }[], clips?: Partial<Record<GestoPropio, string | null>>): Acciones {
  const tiene = new Map(movs.map(m => [m.id, m])), perfil = PERFIL_PERSONAJE[personaje] ?? "alegre", vistos = new Set<string>();
  const propio = setsDe(personaje).find(s => !(SETS_TODOS as readonly string[]).includes(s) && tiene.has(FIRMA[s] ?? "")), firma = propio ? FIRMA[propio]! : "";
  const sale: Acciones = { arr: [], der: [], aba: [], izq: [] };
  const poner = (f: Flecha, que: string) => {
    const id = que === "firma" ? firma : que, g = Object.hasOwn(NOMBRE_GESTO, id) ? id as GestoPropio : null, m = g ? null : tiene.get(id);
    if (sale[f].length > 3 || !g && !m || g && clips?.[g] === null) return;
    const recurso = g ? clips?.[g] : m!.recurso, clave = recurso ? claveClip(recurso) : id;
    if (vistos.has(clave)) return;
    vistos.add(clave); sale[f].push(g ? { g, nombre: NOMBRE_GESTO[g] } : { id, nombre: m!.nombre });
  };
  const flechas = Object.keys(sale) as Flecha[], bailes = GUSTOS[perfil].izq.split(" ");
  for (const f of flechas) if (PRIMERO[f]) poner(f, PRIMERO[f]!);
  if (!bailes.some(b => tiene.has(b))) poner("izq", "especial");
  if (ARACNIDO.test(personaje)) poner("izq", "base-bailar3");
  for (const de of [perfil, ...Object.keys(GUSTOS) as PerfilPersonaje[]]) for (const f of flechas) for (const que of GUSTOS[de][f].split(" ")) if (que !== "firma" || de === perfil) poner(f, que);
  return sale;
}
/** Lo que llega por la red: solo lo que tiene la forma correcta. */
export function leerAcciones(x: unknown): Acciones {
  const de = (f: Flecha): AccionFlecha[] => {
    const l = x && typeof x === "object" ? (x as Record<string, unknown>)[f] : null;
    return (Array.isArray(l) ? l : []).slice(0, 4).flatMap((a): AccionFlecha[] => {
      if (!a || typeof a.nombre !== "string") return [];
      const nombre = a.nombre.slice(0, 24);
      if (typeof a.g === "string" && Object.hasOwn(NOMBRE_GESTO, a.g)) return [{ g: a.g, nombre }];
      return typeof a.id === "string" && /^[a-z0-9]+-[a-z0-9-]{1,30}$/.test(a.id) ? [{ id: a.id, nombre }] : [];
    });
  };
  return { arr: de("arr"), der: de("der"), aba: de("aba"), izq: de("izq") };
}
