// Robo de regalos: tres vueltas de dado, con regalos del centro o de otra persona.
import { crearAzar, type Azar } from "../azar";

export const MAX_HISTORIAL = 48;
export interface Regalo { id: string; de: string | null; color: number }
export interface EstadoRegalos {
  juego: "regalos";
  orden: string[];
  vuelta: 1 | 2 | 3;
  turno: number;
  activo: string | null;
  etapa: "tirar" | "elegir" | "final";
  regalos: Regalo[];
  ultimo: { n: number; jugador: string; valor: number; que: "nada" | "eligiendo" | "tomo" | "sin-regalos"; regalo?: string; de?: string | null } | null;
  semillaDado: number;
  tiradas: number;
  historial: Omit<EstadoRegalos, "historial">[];
}
export type ControlRegalos = "tirar" | "tomar" | "deshacer";

/** También protege las pantallas y controles al recuperar una partida del formato anterior. */
export function esEstadoRegalos(x: unknown): x is EstadoRegalos {
  if (!x || typeof x !== "object") return false;
  const t = x as EstadoRegalos;
  return t.juego === "regalos" && ["tirar", "elegir", "final"].includes(t.etapa)
    && Array.isArray(t.orden) && t.orden.every(j => typeof j === "string")
    && Number.isInteger(t.vuelta) && t.vuelta >= 1 && t.vuelta <= 3
    && Number.isInteger(t.turno) && Number.isInteger(t.tiradas) && t.tiradas >= 0 && t.tiradas <= 24
    && Number.isInteger(t.semillaDado) && Array.isArray(t.historial)
    && (t.activo === null || typeof t.activo === "string")
    && Array.isArray(t.regalos) && t.regalos.every(r => !!r && typeof r.id === "string" && Number.isInteger(r.color) && (r.de === null || typeof r.de === "string"))
    && (t.ultimo === null || (!!t.ultimo && Number.isInteger(t.ultimo.n) && typeof t.ultimo.jugador === "string" && Number.isInteger(t.ultimo.valor) && t.ultimo.valor >= 1 && t.ultimo.valor <= 6 && ["nada", "eligiendo", "tomo", "sin-regalos"].includes(t.ultimo.que)));
}

export function crearRegalos(jugadores: string[], azar: Azar): EstadoRegalos {
  const orden = azar.mezclar(jugadores);
  return {
    juego: "regalos", orden, vuelta: 1, turno: 0, activo: orden[0] ?? null,
    etapa: orden.length ? "tirar" : "final", regalos: orden.map((_, i) => ({ id: `r${i + 1}`, de: null, color: i })),
    ultimo: null, semillaDado: azar.entero(0x100000000), tiradas: 0, historial: [],
  };
}

export function puedeTomar(t: EstadoRegalos, regaloId: string): boolean {
  return esEstadoRegalos(t) && t.etapa === "elegir" && !!t.activo && t.regalos.some(r => r.id === regaloId && r.de !== t.activo);
}

function siguienteTurno(t: EstadoRegalos): EstadoRegalos {
  if (t.turno + 1 < t.orden.length) return { ...t, turno: t.turno + 1, activo: t.orden[t.turno + 1]!, etapa: "tirar" };
  if (t.vuelta < 3) return { ...t, vuelta: t.vuelta === 1 ? 2 : 3, turno: 0, activo: t.orden[0]!, etapa: "tirar" };
  return { ...t, etapa: "final", activo: null };
}

function conHistorial(antes: EstadoRegalos, despues: EstadoRegalos): EstadoRegalos {
  const { historial, ...foto } = antes;
  return { ...despues, historial: [...historial, foto].slice(-MAX_HISTORIAL) };
}

/** Lo inválido conserva identidad. Deshacer y repetir usa la misma semilla y el mismo n. */
export function controlRegalos(t: EstadoRegalos, que: ControlRegalos, datos: Record<string, unknown>): EstadoRegalos {
  if (!esEstadoRegalos(t)) return t;
  if (que === "deshacer") {
    const previo = t.historial.at(-1);
    return previo ? { ...previo, historial: t.historial.slice(0, -1) } : t;
  }
  if (t.etapa === "final" || !t.activo) return t;
  if (que === "tirar") {
    if (t.etapa !== "tirar" || t.tiradas >= Math.min(24, t.orden.length * 3)) return t;
    const n = t.tiradas + 1, valor = crearAzar(t.semillaDado + n * 7907).entero(6) + 1;
    const disponibles = t.regalos.some(r => r.de !== t.activo);
    const ultimo: EstadoRegalos["ultimo"] = { n, jugador: t.activo, valor, que: valor % 2 ? "nada" : disponibles ? "eligiendo" : "sin-regalos" };
    const nuevo: EstadoRegalos = { ...t, tiradas: n, ultimo, etapa: "elegir" };
    return conHistorial(t, ultimo.que === "eligiendo" ? nuevo : siguienteTurno(nuevo));
  }
  if (que === "tomar") {
    const id = typeof datos.regalo === "string" ? datos.regalo : "";
    if (!puedeTomar(t, id) || !t.ultimo) return t;
    const regalo = t.regalos.find(r => r.id === id)!;
    return conHistorial(t, siguienteTurno({ ...t, regalos: t.regalos.map(r => r.id === id ? { ...r, de: t.activo } : r), ultimo: { ...t.ultimo, que: "tomo", regalo: id, de: regalo.de } }));
  }
  return t;
}
