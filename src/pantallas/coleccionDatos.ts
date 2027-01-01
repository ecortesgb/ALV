// La colección en una sola lista: tarjetas de personaje, coleccionables y comodines, con cuántas tienes de cada una.
import { CARTAS_ESPECIALES, cartaEspecial, fotoEspecial, type CartaEspecial } from "../content/cartasEspeciales";
import { edicionDe, nivelEdicion, type Edicion } from "../content/cartasV2";
import { rarezaPersonaje } from "../content/personajesTienda";
import type { Rareza } from "../content/rarezas";
import { COMODINES, rarezaComodin, type ComodinTienda } from "../content/tienda";
import { claveCarta, type Carta } from "../engine/sobresTienda";
import { estilosDe, nombreSaga, numeroAlbum, subsagaDe, type Tarjeta } from "../personajes/integracion";
import type { Descarte } from "../servicios/tienda";
import { ESPECIALES } from "./album/especiales";
import { paginaDe } from "./album/sitios";

/** Los comodines no son de ninguna saga: van en la suya. */
export const SAGA_COMODINES = "comodines";
type Base = { clave: string; id: string; nombre: string; /** La del servidor: decide pagos y descartes. */ rareza: Rareza; /** La que se ve en la carta. */ edicion: Edicion; saga: string; cuantas: number;
  /** Se ve descubierta: hay carta o el personaje ya se puede usar (Elías, 31 dic 2026: por ahora todo desbloqueado). */ mia: boolean };
export type CartaAlbum = Base & ({ tipo: "personaje"; tarjeta: Tarjeta } | { tipo: "coleccionable"; especial: CartaEspecial } | { tipo: "comodin"; comodin: ComodinTienda });
export type TipoAlbum = CartaAlbum["tipo"];
export type EstadoAlbum = "todas" | "mias" | "faltan";

/** Lo mejor primero; dentro de cada rareza, coleccionables, personajes y comodines. */
const ORDEN_TIPO: readonly TipoAlbum[] = ["coleccionable", "personaje", "comodin"];
export function armarAlbum(personajes: readonly Tarjeta[], cartas: Readonly<Record<string, number>>, comodines: Readonly<Record<string, number>>, puedeUsar: (id: string) => boolean = () => false): CartaAlbum[] {
  const con = <T extends { cuantas: number; id: string }>(c: T, libre = false) => ({ ...c, mia: c.cuantas > 0 || libre });
  return [
    ...CARTAS_ESPECIALES.filter(c => fotoEspecial(c.id)).map((c): CartaAlbum => con({ tipo: "coleccionable" as const, clave: claveCarta("coleccionable", c.id), id: c.id, nombre: c.titulo, rareza: c.rareza, edicion: c.rareza, saga: c.saga, cuantas: cartas[claveCarta("coleccionable", c.id)] ?? 0, especial: c })),
    ...personajes.map((t): CartaAlbum => con({ tipo: "personaje" as const, clave: claveCarta("personaje", t.id), id: t.id, nombre: t.nombre, rareza: rarezaPersonaje(t.id), edicion: edicionDe(t.id), saga: t.saga, tarjeta: t,
      // Quien tenía la carta de una figura que ahora es estilo (Gwen Stacy) conserva el personaje.
      cuantas: cartas[claveCarta("personaje", t.id)] || (estilosDe(t.id).some(e => cartas[claveCarta("personaje", e)]) ? 1 : 0) }, puedeUsar(t.id))),
    ...COMODINES.map((c): CartaAlbum => con({ tipo: "comodin" as const, clave: "comodin:" + c.id, id: c.id, nombre: c.nombre, rareza: rarezaComodin(c), edicion: rarezaComodin(c), saga: SAGA_COMODINES, cuantas: comodines[c.id] ?? 0, comodin: c })),
  ].sort((a, b) => nivelEdicion(b.edicion) - nivelEdicion(a.edicion) || ORDEN_TIPO.indexOf(a.tipo) - ORDEN_TIPO.indexOf(b.tipo));
}

export interface FiltroAlbum { rareza?: Edicion; saga?: string; tipo?: TipoAlbum; estado?: EstadoAlbum; texto?: string }
const plano = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function filtrarAlbum(todas: readonly CartaAlbum[], f: FiltroAlbum): CartaAlbum[] {
  const q = (f.texto ?? "").trim(), n = /^#?\s*\d+$/.test(q) ? Number(q.replace(/\D/g, "")) : null, terminos = plano(q).split(" ").filter(Boolean);
  return todas.filter(c => {
    if (f.rareza && c.edicion !== f.rareza || f.saga && c.saga !== f.saga || f.tipo && c.tipo !== f.tipo) return false;
    if (f.estado === "mias" && !c.mia || f.estado === "faltan" && c.mia) return false;
    if (n !== null) return c.tipo === "personaje" && numeroAlbum(c.id) === n;
    if (!q) return true;
    if (!terminos.length) return false;
    const texto = plano([c.nombre, c.id, nombreSaga(c.saga), c.tipo === "personaje" ? `${c.tarjeta.familia} ${nombreSaga(c.tarjeta.grupo)}` : c.tipo === "coleccionable" ? c.especial.personajes : ""].join(" ")), junto = texto.replace(/ /g, "");
    return terminos.every(t => texto.includes(t) || junto.includes(t));
  });
}

export const avance = (l: readonly CartaAlbum[]) => ({ mias: l.filter(c => c.mia).length, total: l.length });
/** Las repetidas que se pueden cambiar de una vez. Los comodines no entran: varias copias sirven para jugar. */
export const repetidas = (l: readonly CartaAlbum[]): Descarte[] => l.flatMap(c => c.tipo !== "comodin" && c.cuantas > 1 ? [{ tipo: c.tipo, id: c.id, rareza: c.rareza, cuantas: c.cuantas - 1 }] : []);

/** La página de un personaje: la especial si es de su serie, o su sección. */
const paginaPersonaje = (t: Tarjeta) => { const e = ESPECIALES.find(x => x.piezas.some(p => p[0] === t.id)), sub = subsagaDe(t.id, t.saga); return e ? "e." + e.id : `s.${t.saga}${sub ? "." + sub.id : ""}`; };
/** Dónde va una carta ganada: su página del álbum y su clave. */
export interface NuevaCarta { pagina: string; clave: string }
/** La de mejor edición entre las nuevas; null si todas son repetidas o no van en el álbum. */
export function mejorNueva(cartas: readonly Carta[], personajes: ReadonlyMap<string, Tarjeta>): NuevaCarta | null {
  const van = cartas.flatMap(c => { if (c.tipo !== "personaje" && c.tipo !== "coleccionable" || c.cantidad !== 1) return [];
    const t = c.tipo === "personaje" ? personajes.get(c.id) : undefined, pagina = c.tipo === "coleccionable" ? paginaDe({ ...c, saga: cartaEspecial(c.id)?.saga ?? "otros" }) : t && paginaPersonaje(t);
    return pagina ? [{ pagina, clave: claveCarta(c.tipo, c.id), nivel: nivelEdicion(c.tipo === "personaje" ? edicionDe(c.id) : c.rareza) }] : []; });
  const m = van.sort((a, b) => b.nivel - a.nivel)[0]; return m ? { pagina: m.pagina, clave: m.clave } : null;
}

/** Cuántas cartas (5 × 7) caben sin bajar: las más que se puedan sin pasar del ancho mínimo. */
export function acomodo(ancho: number, alto: number, minimo: number, hueco: number): { columnas: number; filas: number; carta: number } {
  let mejor = { columnas: 1, filas: 1, carta: Math.max(40, Math.min(ancho, alto * 5 / 7)) };
  for (let filas = 1; filas <= 6; filas++) {
    const porAlto = (alto - hueco * (filas - 1)) / filas * 5 / 7;
    if (porAlto < minimo && filas > 1) break;
    const columnas = Math.max(1, Math.floor((ancho + hueco) / (Math.max(minimo, Math.min(porAlto, minimo * 1.15)) + hueco)));
    const carta = Math.min(porAlto, (ancho - hueco * (columnas - 1)) / columnas);
    if (columnas * filas > mejor.columnas * mejor.filas) mejor = { columnas, filas, carta };
  }
  return mejor;
}
