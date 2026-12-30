/** Qué sala va a Arena: al «Continuar» del lobby se abre su configurador en vez de las modalidades. */
const CLAVE = "alv-sala-arena";
export const vaAArena = (codigo: string): boolean => { try { return sessionStorage.getItem(CLAVE) === codigo; } catch { return false; } };
export const elegirArena = (codigo: string | null) => { try { if (codigo) sessionStorage.setItem(CLAVE, codigo); else sessionStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } };
