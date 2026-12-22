// Robo de regalos (Navidad en familia, 22 dic 2026). Cada quien trae un regalo envuelto. En su turno, quien está activo
// abre uno nuevo o roba uno ya abierto; a quien le roban queda activo y elige igual (no puede recuperar en ese momento el
// que le quitaron). Un regalo robado 3 veces se congela. Al final, si está la opción, el primero del orden puede cambiar.
// Puro: lo lleva el anfitrión con filas `control` («navidad-abrir», «navidad-robar»…); todo es público.
import type { Azar } from "../azar";

export const MAX_ROBOS = 3;
export const MAX_HISTORIAL = 20;
export const LARGO_DESC = 40;

export interface Regalo { id: string; desc: string; /** Dueño actual. */ de: string; robos: number }
export interface EstadoRegalos {
  juego: "regalos";
  orden: string[];
  /** Índice en `orden` de quien empezó la cadena de este turno. */
  turno: number;
  /** Quien elige ahora (null al terminar). */
  activo: string | null;
  /** Regalo que el activo no puede robar ahora (se lo acaban de quitar). */
  prohibido: string | null;
  regalos: Regalo[];
  etapa: "jugando" | "cambio-final" | "final";
  primeroCambia: boolean;
  historial: Omit<EstadoRegalos, "historial">[];
}
export type ControlRegalos = "abrir" | "robar" | "quedarse" | "deshacer";

export function crearRegalos(jugadores: string[], azar: Azar, primeroCambia: boolean): EstadoRegalos {
  const orden = azar.mezclar(jugadores);
  return { juego: "regalos", orden, turno: 0, activo: orden[0] ?? null, prohibido: null, regalos: [], etapa: "jugando", primeroCambia, historial: [] };
}

/** Lo que escribió el anfitrión: sin espacios a los lados y hasta 40 letras; null si queda vacío. */
export function limpiarDesc(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const t = x.replace(/\s+/g, " ").trim();
  return t ? Array.from(t).slice(0, LARGO_DESC).join("").trim() : null;
}

export function puedeRobar(t: EstadoRegalos, regaloId: string): boolean {
  const r = t.regalos.find(x => x.id === regaloId);
  return !!r && t.etapa !== "final" && !!t.activo && r.de !== t.activo && r.robos < MAX_ROBOS && r.id !== t.prohibido;
}

/** Pasa al siguiente del orden; si ya todos tienen regalo, al cambio final o al final. */
function siguienteTurno(t: EstadoRegalos): EstadoRegalos {
  const turno = t.turno + 1;
  if (turno < t.orden.length) return { ...t, turno, activo: t.orden[turno]!, prohibido: null };
  return t.primeroCambia ? { ...t, turno, etapa: "cambio-final", activo: t.orden[0]!, prohibido: null } : { ...t, turno, etapa: "final", activo: null, prohibido: null };
}

const conHistorial = (antes: EstadoRegalos, despues: EstadoRegalos): EstadoRegalos => {
  const { historial, ...foto } = antes;
  return { ...despues, historial: [...historial, foto].slice(-MAX_HISTORIAL) };
};

/** Aplica lo que decidió el anfitrión. Si no vale en este momento, devuelve el mismo objeto. */
export function controlRegalos(t: EstadoRegalos, que: ControlRegalos, datos: Record<string, unknown>): EstadoRegalos {
  if (que === "deshacer") {
    const previo = t.historial.at(-1);
    return previo ? { ...previo, historial: t.historial.slice(0, -1) } : t;
  }
  if (t.etapa === "final" || !t.activo) return t;
  const activo = t.activo;
  if (que === "abrir") {
    const desc = limpiarDesc(datos.desc);
    if (t.etapa !== "jugando" || !desc || t.regalos.some(r => r.de === activo) || t.regalos.length >= t.orden.length) return t;
    const regalos = [...t.regalos, { id: `r${t.regalos.length + 1}`, desc, de: activo, robos: 0 }];
    return conHistorial(t, siguienteTurno({ ...t, regalos }));
  }
  if (que === "robar") {
    const id = typeof datos.regalo === "string" ? datos.regalo : "";
    if (!puedeRobar(t, id)) return t;
    const victima = t.regalos.find(r => r.id === id)!.de;
    if (t.etapa === "cambio-final") {
      // Intercambio: el primero se queda con ese y su regalo pasa a quien se lo quitó.
      const regalos = t.regalos.map(r => (r.id === id ? { ...r, de: activo, robos: r.robos + 1 } : r.de === activo ? { ...r, de: victima } : r));
      return conHistorial(t, { ...t, regalos, etapa: "final", activo: null, prohibido: null });
    }
    const regalos = t.regalos.map(r => (r.id === id ? { ...r, de: activo, robos: r.robos + 1 } : r));
    return conHistorial(t, { ...t, regalos, activo: victima, prohibido: id });
  }
  if (que === "quedarse" && t.etapa === "cambio-final") return conHistorial(t, { ...t, etapa: "final", activo: null, prohibido: null });
  return t;
}
