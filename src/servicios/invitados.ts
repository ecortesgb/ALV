import { useEffect, useState } from "react";
import type { FiguraV2 } from "../content/personaje";
import { CUPO_LOBBY } from "../app/cupo";
import { abrirDifusion, type Difusion } from "./difusion";

export interface Invitado { id: string; nombre: string; figura: FiguraV2 | null }
export interface AjustesInvitados { anfitrion: boolean; miembrosReales?: number; enPartida?: boolean }

const PREFIJO = "alv-invitados-";
const VERSION = "alv-invitados-version-";
const ID = /^(cpu|inv)-[a-z0-9]{10}$/;
const NOMBRE_MAX = 20;
const FIGURA_MAX = 60000;
const oyentes = new Map<string, Set<(lista: Invitado[]) => void>>();
const salas = new Map<string, { anfitrion: boolean; reales: number; enPartida: boolean; difusion?: Difusion; reloj?: ReturnType<typeof setInterval>; enviando?: boolean }>();
const versiones = new Map<string, number>();

export const esInvitado = (id: string) => /^(inv|cpu)-[a-z0-9]{10}$/.test(id);
export const esCpu = (id: string) => /^cpu-[a-z0-9]{10}$/.test(id);

const clave = (salaId: string) => `${PREFIJO}${salaId}`;
const versionKey = (salaId: string) => `${VERSION}${salaId}`;
const nombreValido = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.trim().length <= NOMBRE_MAX;
const figuraValida = (v: unknown): v is FiguraV2 | null => {
  if (v === null) return true;
  if (!v || typeof v !== "object" || Array.isArray(v) || (v as { version?: unknown }).version !== 2) return false;
  try { return JSON.stringify(v).length <= FIGURA_MAX; } catch { return false; }
};
const validarInvitado = (v: unknown): Invitado | null => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const x = v as Record<string, unknown>;
  if (typeof x.id !== "string" || !ID.test(x.id) || !nombreValido(x.nombre) || !figuraValida(x.figura)) return null;
  return { id: x.id, nombre: x.nombre.trim().replace(/\s+/g, " "), figura: x.figura };
};
const leerVersion = (salaId: string) => {
  const cache = versiones.get(salaId);
  if (cache !== undefined) return cache;
  let n = 0;
  try { n = Number(localStorage.getItem(versionKey(salaId))) || 0; } catch { /* sin almacenamiento */ }
  versiones.set(salaId, n);
  return n;
};
const guardarVersion = (salaId: string, n: number) => {
  versiones.set(salaId, n);
  try { localStorage.setItem(versionKey(salaId), String(n)); } catch { /* sin almacenamiento */ }
};

export function leerInvitados(salaId: string): Invitado[] {
  if (!salaId) return [];
  try {
    const valor = localStorage.getItem(clave(salaId));
    if (!valor) return [];
    const lista: unknown = JSON.parse(valor);
    if (!Array.isArray(lista)) return [];
    const salida: Invitado[] = [], ids = new Set<string>();
    for (const x of lista) {
      const p = validarInvitado(x);
      if (!p || ids.has(p.id)) continue;
      ids.add(p.id); salida.push(p);
      if (salida.length >= CUPO_LOBBY - 1) break;
    }
    return salida;
  } catch { return []; }
}

function notificar(salaId: string) {
  const lista = leerInvitados(salaId);
  for (const f of [...(oyentes.get(salaId) ?? [])]) f(lista);
}

function persistir(salaId: string, lista: Invitado[], difundir = true) {
  const ajustada = lista.slice(0, Math.max(0, Math.min(CUPO_LOBBY - 1, CUPO_LOBBY - (salas.get(salaId)?.reales ?? 1))));
  try { localStorage.setItem(clave(salaId), JSON.stringify(ajustada)); } catch { /* sin almacenamiento */ }
  notificar(salaId);
  const s = salas.get(salaId);
  if (difundir && s?.anfitrion) emitirEstado(salaId, ajustada, true);
  else if (difundir && !s) guardarVersion(salaId, Math.max(Date.now() * 1000, leerVersion(salaId) + 1)); // se contará al abrir la sala
  return ajustada;
}

/** Solo un cambio (`nuevo`) sube la versión. El anfitrión puede estar en dos aparatos, su celular y la pantalla: si repetir la
 *  lista la hiciera «más nueva», la vieja de uno borraba a los rivales que acababa de agregar el otro (26 dic). */
function emitirEstado(salaId: string, invitados = leerInvitados(salaId), nuevo = false) {
  const s = salas.get(salaId);
  if (!s?.anfitrion || !s.difusion) return;
  let n = leerVersion(salaId);
  if (nuevo || !n && invitados.length) { n = Math.max(Date.now() * 1000, n + 1); guardarVersion(salaId, n); }
  if (!n) return;
  s.difusion.enviar("estado", { version: n, invitados });
}

function recibir(salaId: string, evento: string, datos: Record<string, unknown>) {
  const s = salas.get(salaId);
  if (!s) return;
  if (evento === "preguntar") {
    if (s.anfitrion) emitirEstado(salaId);
    return;
  }
  if (evento !== "estado" || typeof datos.version !== "number" || !Number.isSafeInteger(datos.version) || datos.version <= leerVersion(salaId)) return;
  if (!Array.isArray(datos.invitados)) return;
  const invitados: Invitado[] = [], ids = new Set<string>();
  for (const p0 of datos.invitados) {
    const p = validarInvitado(p0);
    if (!p || ids.has(p.id)) return;
    ids.add(p.id); invitados.push(p);
    if (invitados.length > CUPO_LOBBY - 1) return;
  }
  guardarVersion(salaId, datos.version);
  persistir(salaId, invitados, false);
}

/** Configura la autoridad del aparato y el número real de cuentas que ocupan lugares. */
export function configurarInvitadosSala(salaId: string, ajustes: AjustesInvitados) {
  if (!salaId) return;
  let s = salas.get(salaId);
  if (!s) { s = { anfitrion: ajustes.anfitrion, reales: 1, enPartida: false }; salas.set(salaId, s); }
  s.anfitrion = ajustes.anfitrion;
  if (typeof ajustes.miembrosReales === "number" && Number.isFinite(ajustes.miembrosReales)) s.reales = Math.max(1, Math.floor(ajustes.miembrosReales));
  if (typeof ajustes.enPartida === "boolean") s.enPartida = ajustes.enPartida;
  if (!s.difusion) {
    s.difusion = abrirDifusion(`invitados-${salaId}`, (e, d) => recibir(salaId, e, d));
    if (s.anfitrion) s.reloj = setInterval(() => emitirEstado(salaId), 5000);
    else s.difusion.enviar("preguntar", { version: leerVersion(salaId) });
  } else if (s.anfitrion && !s.reloj) {
    s.reloj = setInterval(() => emitirEstado(salaId), 5000);
    emitirEstado(salaId);
  } else if (!s.anfitrion && s.reloj) {
    clearInterval(s.reloj); s.reloj = undefined;
  }
  const max = Math.max(0, CUPO_LOBBY - s.reales);
  const lista = leerInvitados(salaId);
  if (lista.length > max) {
    const recorte = [...lista];
    while (recorte.length > max) {
      let cpu = -1;
      for (let i = recorte.length - 1; i >= 0; i--) if (esCpu(recorte[i]!.id)) { cpu = i; break; }
      recorte.splice(cpu >= 0 ? cpu : recorte.length - 1, 1);
    }
    persistir(salaId, recorte);
  } else if (s.anfitrion) emitirEstado(salaId, lista);
}

export function cerrarInvitadosSala(salaId: string) {
  const s = salas.get(salaId);
  if (!s) return;
  if (s.reloj) clearInterval(s.reloj);
  s.difusion?.cerrar();
  salas.delete(salaId);
}

export function useInvitados(salaId: string): Invitado[] {
  const [invitados, setInvitados] = useState(() => leerInvitados(salaId));
  useEffect(() => {
    setInvitados(leerInvitados(salaId));
    const set = oyentes.get(salaId) ?? new Set<(lista: Invitado[]) => void>();
    const escuchar = (lista: Invitado[]) => setInvitados(lista);
    set.add(escuchar); oyentes.set(salaId, set);
    return () => { set.delete(escuchar); if (!set.size) oyentes.delete(salaId); };
  }, [salaId]);
  return invitados;
}

function nuevoId(cpu: boolean) {
  const fuente = typeof crypto !== "undefined" && crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(10)) : Array.from({ length: 10 }, () => Math.floor(Math.random() * 36));
  const alfabeto = "abcdefghijklmnopqrstuvwxyz0123456789";
  const codigo = Array.from(fuente, b => alfabeto[b % 36]).join("");
  return `${cpu ? "cpu" : "inv"}-${codigo}`;
}
const cupo = (salaId: string) => Math.max(0, Math.min(CUPO_LOBBY - 1, CUPO_LOBBY - (salas.get(salaId)?.reales ?? 1)));
const puedeEditar = (salaId: string) => salas.get(salaId)?.anfitrion !== false;
const nombreLibre = (lista: Invitado[], base: string) => {
  const ya = new Set(lista.map(x => x.nombre.toLocaleLowerCase()));
  if (!ya.has(base.toLocaleLowerCase())) return base;
  for (let i = 2; i < 100; i++) { const n = `${base.slice(0, NOMBRE_MAX - String(i).length - 1)} ${i}`; if (!ya.has(n.toLocaleLowerCase())) return n; }
  return base.slice(0, NOMBRE_MAX);
};

export function agregarInvitado(salaId: string, datos: { nombre: string; figura: FiguraV2 | null; cpu: boolean }): Invitado | null {
  if (!puedeEditar(salaId) || typeof datos?.cpu !== "boolean" || !nombreValido(datos.nombre) || !figuraValida(datos.figura)) return null;
  const lista = leerInvitados(salaId);
  if (lista.length >= cupo(salaId)) return null;
  const nombre = nombreLibre(lista, datos.nombre.trim().replace(/\s+/g, " "));
  const p: Invitado = { id: nuevoId(datos.cpu), nombre, figura: datos.figura };
  persistir(salaId, [...lista, p]);
  return p;
}

export function quitarInvitado(salaId: string, id: string) {
  if (!puedeEditar(salaId) || !esInvitado(id)) return;
  persistir(salaId, leerInvitados(salaId).filter(p => p.id !== id));
}

export function cambiarControl(salaId: string, id: string, cpu: boolean): Invitado | null {
  const s = salas.get(salaId);
  if (!puedeEditar(salaId) || s?.enPartida || typeof cpu !== "boolean") return null;
  const lista = leerInvitados(salaId), i = lista.findIndex(p => p.id === id);
  if (i < 0) return null;
  const viejo = lista[i]!;
  const cambiado = { ...viejo, id: `${cpu ? "cpu" : "inv"}-${viejo.id.slice(4)}` };
  if (lista.some((p, n) => n !== i && p.id === cambiado.id)) return null;
  lista[i] = cambiado; persistir(salaId, lista);
  return cambiado;
}

export function cambiarFiguraInvitado(salaId: string, id: string, figura: FiguraV2 | null): boolean {
  if (!puedeEditar(salaId) || !esInvitado(id) || !figuraValida(figura)) return false;
  const lista = leerInvitados(salaId), i = lista.findIndex(p => p.id === id);
  if (i < 0) return false;
  lista[i] = { ...lista[i]!, figura }; persistir(salaId, lista); return true;
}

export function llenarConCpu(salaId: string, cuantos: number, nombres: string[], figuras: (FiguraV2 | null)[]): Invitado[] {
  if (!puedeEditar(salaId) || !Number.isFinite(cuantos) || cuantos <= 0) return [];
  const lista = leerInvitados(salaId), faltan = Math.min(Math.floor(cuantos), cupo(salaId) - lista.length);
  const salida: Invitado[] = [];
  for (let i = 0; i < faltan; i++) {
    const base = nombreValido(nombres[i % Math.max(1, nombres.length)]) ? nombres[i % Math.max(1, nombres.length)]!.trim().replace(/\s+/g, " ") : `CPU ${lista.length + i + 1}`;
    const figura = figuras.length ? figuras[i % figuras.length] ?? null : null;
    const p: Invitado = { id: nuevoId(true), nombre: nombreLibre([...lista, ...salida], base), figura: figuraValida(figura) ? figura : null };
    salida.push(p);
  }
  if (salida.length) persistir(salaId, [...lista, ...salida]);
  return salida;
}
