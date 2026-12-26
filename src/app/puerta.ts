// La puerta de la pantalla grande (Elías, 25 dic 2026): en una tele o computadora no se entra al menú sin un celular de mando.
// Primero sale un QR, como en los juegos de Netflix. Los celulares entran como siempre.
import { useSyncExternalStore } from "react";
import { hayNube } from "../servicios/cliente";
import { esFiesta } from "../servicios/fiesta";
import type { Ruta } from "./rutas";

const CLAVE = "alv-pase-mando";
let pase = (() => { try { return sessionStorage.getItem(CLAVE) === "si"; } catch { return false; } })();
const oyentes = new Set<() => void>();
const poner = (si: boolean) => { if (pase === si) return; pase = si; try { if (si) sessionStorage.setItem(CLAVE, "si"); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } oyentes.forEach(f => f()); };
export const darPase = () => poner(true);
export const quitarPase = () => poner(false);
export const usePase = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => pase, () => false);

// Al empezar un minijuego los celulares se van a su control y dejan de contestar un momento: no es que se hayan desconectado.
let abriendo = 0;
export const abriendoJuego = () => { abriendo++; oyentes.forEach(f => f()); return () => { abriendo--; oyentes.forEach(f => f()); }; };
export const useAbriendoJuego = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => abriendo > 0, () => false);

/** El Modo Fiesta corre en la red de la casa y las pruebas sin nube pueden pedir `?mando=no`. En la página publicada no hay atajo. */
export const seExige = () => !esFiesta && (hayNube || new URLSearchParams(location.search).get("mando") !== "no");

/** Rutas que no pasan por la puerta: la pantalla que solo proyecta, el celular que conecta, y una sala abierta por su liga (puede ser un invitado). */
export const LIBRES: ReadonlySet<Ruta> = new Set<Ruta>(["tv", "control", "ds", "sala"]);
export const puertaCerrada = (o: { pantalla: boolean; exige: boolean; pase: boolean; ruta: Ruta; /** En «solo» y «rápido» la computadora se usa sin celular. */ forma?: string | null }) =>
  o.pantalla && o.exige && !o.pase && o.forma !== "solo" && o.forma !== "rapido" && !LIBRES.has(o.ruta);
