// Los últimos personajes usados en este aparato. Los comparten el selector de siempre y el de niveles.
import type { Id } from "./tipos";

const RECIENTES = "alv-personajes-recientes";
export const leerRecientes = (): Id[] => {
  try { const x = JSON.parse(localStorage.getItem(RECIENTES) ?? "[]"); return Array.isArray(x) ? x.filter((i): i is string => typeof i === "string" && /^[a-z0-9][a-z0-9-]{1,59}$/.test(i)).slice(0, 5) : []; } catch { return []; }
};
export const anotarReciente = (id: Id) => { try { localStorage.setItem(RECIENTES, JSON.stringify([id, ...leerRecientes().filter(x => x !== id)].slice(0, 5))); } catch { /* sin almacenamiento */ } };
