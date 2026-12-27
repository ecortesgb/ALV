// La computadora o la TV del anfitrión es la pantalla de todos y los celulares solo mandan botones (Elías, 24 dic 2026).
// Aquí vive lo que sabe la pantalla: de qué sala es, si ya la manejan desde celulares y qué está enseñando.
import { useSyncExternalStore } from "react";
import type { BotonMando } from "./mando";
import { limpiarAjustes, type AjustesMando } from "./mandoAjustes";
import { SECCIONES_FORO, type SeccionForo } from "../foro/dibujos";
import { esTele } from "./tele";

/** Qué enseña la pantalla: «menu» (lobby y configurar), «tv» (la partida, sin secretos) o «mesa» (alguien juega en este aparato). */
export type VePantalla = "menu" | "tv" | "mesa";
export interface SalaMando { id: string; codigo: string; anfitrion: string }
export interface EstadoPantallaMando { sala: SalaMando | null; activa: boolean; ve: VePantalla; /** Quién trae celular conectado. */ celulares: string[]; /** A quién le toca elegir en la pantalla sin ser el anfitrión. */ equipo: string[]; /** A quién le prestó el control el anfitrión (él no lo pierde). */ manda: string | null; /** La apagaron a propósito: el celular del anfitrión no la vuelve a encender. */ quieta?: boolean }

const CLAVE = "alv-pantalla-mando";
const VACIO: EstadoPantallaMando = { sala: null, activa: false, ve: "menu", celulares: [], equipo: [], manda: null };
const leer = (): EstadoPantallaMando => {
  try {
    const x = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null") as { sala?: SalaMando; activa?: boolean; manda?: unknown } | null;
    return x?.sala && typeof x.sala.id === "string" && typeof x.sala.codigo === "string" ? { ...VACIO, sala: x.sala, activa: x.activa === true, manda: typeof x.manda === "string" ? x.manda : null } : VACIO;
  } catch { return VACIO; }
};
let estado = leer();
const oyentes = new Set<() => void>();
const poner = (c: Partial<EstadoPantallaMando>) => {
  const n = { ...estado, ...c };
  if (JSON.stringify(n) === JSON.stringify(estado)) return;
  estado = n;
  try { if (n.sala) sessionStorage.setItem(CLAVE, JSON.stringify({ sala: n.sala, activa: n.activa, manda: n.manda })); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  oyentes.forEach(f => f());
};
export const leerPantallaMando = () => estado;
export const usePantallaMando = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => estado, () => VACIO);

/** ¿Este aparato puede ser la pantalla? La tele (se abrió con #/tele) o una computadora: ancha y con ratón. Un celular o tableta no. */
export const sirveDePantalla = () => esTele() || typeof matchMedia !== "undefined" && matchMedia("(min-width: 900px) and (pointer: fine)").matches;

/** El anfitrión abrió su sala en este aparato. */
export const anotarSala = (sala: SalaMando) => { if (estado.sala?.id !== sala.id) poner({ ...VACIO, sala }); };
/** Este aparato deja de ser la pantalla de su sala; los celulares ven el juego completo. */
export const soltarPantalla = () => { activarPantalla(false); poner(VACIO); soltada = true; };
let soltada = false;
/** Aquí se dejó de ser la pantalla a propósito: no se vuelve a conectar sola. */
export const seSolto = () => soltada;
export const olvidarSala = (id: string) => { if (estado.sala?.id === id) poner(VACIO); };
export const activarPantalla = (si: boolean) => { if (si) soltada = false; poner({ activa: si, quieta: !si, ...(si ? {} : { ve: "menu", equipo: [] }) }); };
/** El anfitrión le presta el control a alguien, o lo recoge (null). */
export const prestarMando = (manda: string | null) => poner({ manda });
export const ponerCelulares = (celulares: string[]) => poner({ celulares });
export const ponerVe = (ve: VePantalla, equipo: string[] = []) => poner({ ve, equipo });

/** Qué puede mover ese celular: todo (el anfitrión, o cualquiera si el anfitrión no trae celular), solo lo de su turno, o nada. */
export function alcanceDe(id: string, e: Pick<EstadoPantallaMando, "sala" | "celulares" | "equipo"> & { manda?: string | null }): "todo" | "turno" | "nada" {
  if (!id || !e.sala) return "nada";
  if (id === e.sala.anfitrion || id === e.manda || !e.celulares.includes(e.sala.anfitrion)) return "todo";
  return e.equipo.includes(id) ? "turno" : "nada";
}

const BOTONES: ReadonlySet<string> = new Set<BotonMando>(["x", "o", "c", "t", "l1", "r1", "arr", "aba", "izq", "der", "varr", "vaba", "vizq", "vder", "sel", "start", "sigue"]);
/** Lo que llega de un celular no es confiable: solo pasan los botones que existen. */
export const leerBoton = (x: unknown): BotonMando | null => (typeof x === "string" && BOTONES.has(x) ? (x as BotonMando) : null);

/** Una pestaña del menú, tocada en la tira del celular (Elías, 27 dic 2026): viaja como un botón más. */
export type BotonPestana = `ir:${SeccionForo}`;
export const leerPestana = (x: unknown): SeccionForo | null => SECCIONES_FORO.find(s => x === `ir:${s}`) ?? null;

/** `n` es el número del pedido; `motivo` null: se abrió. */
export interface Respuesta { id: string; n: number; motivo: string | null }
const ids = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === "string").map(i => i.slice(0, 60)).slice(0, 16) : []);
const leerRespuesta = (x: unknown): Respuesta | null => {
  const r = x as Partial<Respuesta> | null | undefined;
  return r && typeof r.id === "string" && typeof r.n === "number" ? { id: r.id.slice(0, 60), n: r.n, motivo: typeof r.motivo === "string" ? r.motivo.slice(0, 120) : null } : null;
};
/** El mismo permiso, visto desde el celular con lo que cuenta la pantalla. */
export const alcanceEn = (id: string, a: AvisoPantalla["alcance"]): "todo" | "turno" | "nada" =>
  (id === a.anfitrion || id === a.manda || !a.conAnfitrion ? "todo" : a.equipo.includes(id) ? "turno" : "nada");

/** Lo que la pantalla les cuenta a los celulares. */
export interface AvisoPantalla { ve: VePantalla; titulo: string; alcance: { anfitrion: string; conAnfitrion: boolean; equipo: string[]; manda: string | null }; /** Quién trae celular. */ celulares: string[]; /** Cuáles van directo por wifi. */ directos: string[]; /** Hay un cuadro abierto encima. */ caja?: boolean; /** Pestaña del menú que se ve; "" en perfil y ajustes. Sin esto, la pantalla no está en el menú. */ pestana?: SeccionForo | ""; /** Lo que pasó con el último juego que pidió un celular. */ respuesta: Respuesta | null; /** Hay un campo de texto elegido: el celular ofrece su teclado. */ texto: string | null; /** El mando del anfitrión: si lo cambia en la pantalla, le llega a su celular. */ mando?: AjustesMando }
export function leerAvisoPantalla(d: Record<string, unknown>): AvisoPantalla | null {
  const { ve, titulo, alcance, texto, celulares, directos, respuesta, mando, caja, pestana } = d as Partial<AvisoPantalla>;
  if (ve !== "menu" && ve !== "tv" && ve !== "mesa") return null;
  return { ve, titulo: typeof titulo === "string" ? titulo.slice(0, 60) : "", texto: typeof texto === "string" ? texto.slice(0, 120) : null,
    alcance: { anfitrion: String(alcance?.anfitrion ?? "").slice(0, 60), conAnfitrion: alcance?.conAnfitrion === true, equipo: ids(alcance?.equipo), manda: typeof alcance?.manda === "string" ? alcance.manda.slice(0, 60) : null },
    celulares: ids(celulares), directos: ids(directos), respuesta: leerRespuesta(respuesta), caja: caja === true, ...(pestana === "" || SECCIONES_FORO.includes(pestana!) ? { pestana } : {}), ...(mando ? { mando: limpiarAjustes(mando) } : {}) };
}
