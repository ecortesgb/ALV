// La computadora o la TV del anfitrión es la pantalla de todos y los celulares solo mandan botones (Elías, 24 dic 2026).
// Aquí vive lo que sabe la pantalla: de qué sala es, si ya la manejan desde celulares y qué está enseñando.
import { useSyncExternalStore } from "react";
import type { BotonMando } from "./mando";
import { esTele } from "./tele";

/** Qué enseña la pantalla: «menu» (lobby y configurar), «tv» (la partida, sin secretos) o «mesa» (alguien juega en este aparato). */
export type VePantalla = "menu" | "tv" | "mesa";
export interface SalaMando { id: string; codigo: string; anfitrion: string }
export interface EstadoPantallaMando { sala: SalaMando | null; activa: boolean; ve: VePantalla; /** Quién trae celular conectado. */ celulares: string[]; /** A quién le toca elegir en la pantalla sin ser el anfitrión. */ equipo: string[] }

const CLAVE = "alv-pantalla-mando";
const VACIO: EstadoPantallaMando = { sala: null, activa: false, ve: "menu", celulares: [], equipo: [] };
const leer = (): EstadoPantallaMando => {
  try {
    const x = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null") as { sala?: SalaMando; activa?: boolean } | null;
    return x?.sala && typeof x.sala.id === "string" && typeof x.sala.codigo === "string" ? { ...VACIO, sala: x.sala, activa: x.activa === true } : VACIO;
  } catch { return VACIO; }
};
let estado = leer();
const oyentes = new Set<() => void>();
const poner = (c: Partial<EstadoPantallaMando>) => {
  const n = { ...estado, ...c };
  if (JSON.stringify(n) === JSON.stringify(estado)) return;
  estado = n;
  try { if (n.sala) sessionStorage.setItem(CLAVE, JSON.stringify({ sala: n.sala, activa: n.activa })); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  oyentes.forEach(f => f());
};
export const leerPantallaMando = () => estado;
export const usePantallaMando = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => estado, () => VACIO);

/** ¿Este aparato puede ser la pantalla? La tele (se abrió con #/tele) o una computadora: ancha y con ratón. Un celular o tableta no. */
export const sirveDePantalla = () => esTele() || typeof matchMedia !== "undefined" && matchMedia("(min-width: 900px) and (pointer: fine)").matches;

/** El anfitrión abrió su sala en este aparato. */
export const anotarSala = (sala: SalaMando) => { if (estado.sala?.id !== sala.id) poner({ ...VACIO, sala }); };
export const olvidarSala = (id: string) => { if (estado.sala?.id === id) poner(VACIO); };
export const activarPantalla = (si: boolean) => poner({ activa: si, ...(si ? {} : { ve: "menu", equipo: [] }) });
export const ponerCelulares = (celulares: string[]) => poner({ celulares });
export const ponerVe = (ve: VePantalla, equipo: string[] = []) => poner({ ve, equipo });

/** Qué puede mover ese celular: todo (el anfitrión, o cualquiera si el anfitrión no trae celular), solo lo de su turno, o nada. */
export function alcanceDe(id: string, e: Pick<EstadoPantallaMando, "sala" | "celulares" | "equipo">): "todo" | "turno" | "nada" {
  if (!id || !e.sala) return "nada";
  if (id === e.sala.anfitrion || !e.celulares.includes(e.sala.anfitrion)) return "todo";
  return e.equipo.includes(id) ? "turno" : "nada";
}

const BOTONES: ReadonlySet<string> = new Set<BotonMando>(["x", "o", "c", "t", "l1", "r1", "arr", "aba", "izq", "der"]);
/** Lo que llega de un celular no es confiable: solo pasan los botones que existen. */
export const leerBoton = (x: unknown): BotonMando | null => (typeof x === "string" && BOTONES.has(x) ? (x as BotonMando) : null);

/** Lo que la pantalla les cuenta a los celulares. */
export interface AvisoPantalla { ve: VePantalla; titulo: string; alcance: { anfitrion: string; conAnfitrion: boolean; equipo: string[] }; /** Hay un campo de texto elegido: el celular ofrece su teclado. */ texto: string | null }
export function leerAvisoPantalla(d: Record<string, unknown>): AvisoPantalla | null {
  const { ve, titulo, alcance, texto } = d as Partial<AvisoPantalla>;
  if (ve !== "menu" && ve !== "tv" && ve !== "mesa") return null;
  return { ve, titulo: typeof titulo === "string" ? titulo.slice(0, 60) : "", texto: typeof texto === "string" ? texto.slice(0, 120) : null,
    alcance: { anfitrion: String(alcance?.anfitrion ?? "").slice(0, 60), conAnfitrion: alcance?.conAnfitrion === true, equipo: Array.isArray(alcance?.equipo) ? alcance.equipo.filter((x): x is string => typeof x === "string").slice(0, 8) : [] } };
}
