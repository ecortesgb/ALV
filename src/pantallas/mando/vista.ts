// «Ver aquí»: quien está en otra casa, o quiere revisar lo suyo, ve el juego completo en su celular en vez del mando.
import { useSyncExternalStore } from "react";
let aqui = false, hay = false;
const oyentes = new Set<() => void>(), avisar = () => oyentes.forEach(f => f());
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const verAqui = (si: boolean) => { if (aqui !== si) { aqui = si; avisar(); } };
/** Hay una pantalla que manejar (lo dice la sala). */
export const hayPantalla = (si: boolean) => { if (hay !== si) { hay = si; if (!si) aqui = false; avisar(); } };
export const useVerAqui = () => useSyncExternalStore(suscribir, () => aqui, () => false);
export const useHayPantalla = () => useSyncExternalStore(suscribir, () => hay, () => false);

// Desde el mando se puede ir a los menús normales (personaje, tienda, ajustes) y volver: se recuerda de qué sala venía.
export interface SalaRecordada { id: string; codigo: string }
const CLAVE = "alv-mando-de";
let sala: SalaRecordada | null = (() => { try { const x = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null") as SalaRecordada | null; return x && typeof x.id === "string" && /^[A-Z0-9]{6}$/i.test(x.codigo) ? { id: x.id, codigo: x.codigo } : null; } catch { return null; } })();
const ponerSala = (x: SalaRecordada | null) => { sala = x; try { if (x) sessionStorage.setItem(CLAVE, JSON.stringify(x)); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } avisar(); };
export const recordarMando = (x: SalaRecordada) => { if (sala?.id !== x.id) ponerSala(x); };
export const olvidarMando = () => { if (sala) ponerSala(null); };
export const useSalaRecordada = () => useSyncExternalStore(suscribir, () => sala, () => null);
/** El mando se acomoda a como se tenga el celular. Quien lo tenga bloqueado en vertical puede pedirlo dibujado de lado. */
const PARADO = "alv-mando-parado";
export const leerParado = () => { try { return localStorage.getItem(PARADO) !== "no"; } catch { return true; } };
export const guardarParado = (si: boolean) => { try { localStorage.setItem(PARADO, si ? "si" : "no"); } catch { /* sin almacenamiento */ } };
