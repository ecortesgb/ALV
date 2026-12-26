// Perfiles rápidos (Elías, 22 dic 2026): entrar por el QR sin registrarse. Cada quien escribe su nombre; ese nombre es su
// usuario y su llave (la cuenta vive en el servidor con su XP, monedas y personaje). El aparato recuerda los perfiles que
// entraron en él, como Netflix: al volver se elige el perfil. Migración 074 (crear_perfil_rapido).
// OJO (aceptado por diseño): quien sepa el nombre de un perfil puede entrar a él. Las cuentas con contraseña no cambian.
import type { FiguraV2 } from "../content/personaje";
import { desdeBase } from "../personajes/integracion";
import { cliente, clienteAparte, fijarUsuario, hayNube } from "./cliente";

export interface Almacen { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
export interface PerfilGuardado { slug: string; nombre: string; figura?: FiguraV2 | null; nivel?: number; aro?: string | null }

const CLAVE = "alv-perfiles-aparato";
const MAX = 8;
const SLUG = /^[a-z0-9]{2,16}$/;
const local = (): Almacen | null => (typeof localStorage !== "undefined" ? localStorage : null);

/** Usuario que sale del nombre: sin acentos, espacios ni signos, en minúsculas (2 a 16). */
export function slugPerfil(nombre: string): string | null {
  const s = nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return SLUG.test(s) ? s : null;
}
export const nombreLimpio = (n: string) => n.replace(/\s+/g, " ").trim();
export const nickPerfil = (slug: string) => `perfil_${slug}`;
export const esNickPerfil = (nick: string | null | undefined) => !!nick && /^perfil_[a-z0-9]{2,16}$/.test(nick);
/** La llave del perfil sale del mismo nombre (Elías: «ese mismo les sirva de contraseña»). */
export const clavePerfil = (slug: string) => `alv-perfil-${slug}`;
export const correoPerfil = (slug: string) => `${nickPerfil(slug)}@jugadores.alv.invalid`;

// ---------- Perfiles que recuerda este aparato ----------
export function leerGuardados(a: Almacen | null = local()): PerfilGuardado[] {
  try {
    const crudo = JSON.parse(a?.getItem(CLAVE) ?? "[]") as unknown;
    if (!Array.isArray(crudo)) return [];
    return crudo.filter((p): p is PerfilGuardado => !!p && typeof p === "object" && typeof (p as PerfilGuardado).slug === "string"
      && SLUG.test((p as PerfilGuardado).slug) && typeof (p as PerfilGuardado).nombre === "string").slice(0, MAX);
  } catch { return []; }
}
function escribir(lista: PerfilGuardado[], a: Almacen | null) {
  try { a?.setItem(CLAVE, JSON.stringify(lista.slice(0, MAX))); } catch { /* sin espacio: no se recuerda */ }
}
/** Lo pone primero; si ya estaba, conserva su figura cuando no llega una nueva. */
export function recordarPerfil(p: PerfilGuardado, a: Almacen | null = local()) {
  const antes = leerGuardados(a);
  const viejo = antes.find(x => x.slug === p.slug);
  escribir([{ ...p, figura: p.figura ?? viejo?.figura ?? null }, ...antes.filter(x => x.slug !== p.slug)], a);
}
export function olvidarPerfil(slug: string, a: Almacen | null = local()) {
  escribir(leerGuardados(a).filter(x => x.slug !== slug), a);
}

/** Los que puede ofrecer «Agregar jugador»: los guardados que todavía no están en el lobby. */
export const perfilesLibres = (guardados: PerfilGuardado[], enLobby: string[]) => {
  const dentro = new Set(enLobby.map(slugPerfil));
  return guardados.filter(p => !dentro.has(slugPerfil(p.nombre)) && !dentro.has(p.slug));
};
/** Sin servidor (demostración) los perfiles viven aparte: no son cuentas y no deben salir en «¿Quién va a jugar?». */
export const almacenDemo = (a: Almacen | null = local()): Almacen | null => a && {
  getItem: k => a.getItem(k + "-demo"), setItem: (k, v) => a.setItem(k + "-demo", v), removeItem: k => a.removeItem(k + "-demo"),
};

// ---------- Todos los perfiles (079) ----------
export interface PerfilNube extends PerfilGuardado { /** Solo lo recibe un administrador. */ id: string | null }
/** Lo que manda el servidor, ya revisado. */
export function leerPerfilesNube(x: unknown): PerfilNube[] {
  return (Array.isArray(x) ? x as Record<string, unknown>[] : []).filter(p => p && typeof p.slug === "string" && SLUG.test(p.slug) && typeof p.nombre === "string" && p.nombre.trim())
    .map(p => ({ id: typeof p.id === "string" ? p.id : null, slug: p.slug as string, nombre: (p.nombre as string).slice(0, 20), figura: (desdeBase(p.figura) as unknown as FiguraV2 | null) ?? null,
      nivel: Number.isFinite(p.nivel) ? Math.max(1, Math.min(100, Number(p.nivel))) : 1, aro: typeof p.aro === "string" ? p.aro : null }));
}
/** Los perfiles que existen, o null si no se pueden ver (sin red, sin código de sala o con la 079 sin aplicar). */
export async function perfilesNube(codigo?: string | null): Promise<PerfilNube[] | null> {
  if (!cliente) return null;
  try {
    const { data, error } = await cliente.rpc("perfiles_para_elegir", { p_codigo: codigo ?? null });
    if (error) { if (error.code !== "PGRST202") console.error("perfiles_para_elegir", error.message); return null; }
    const l = leerPerfilesNube(data); return l.length ? l : null;
  } catch (e) { console.error("perfiles_para_elegir", e); return null; }
}
/** Primero los de este aparato; luego los demás. Con la lista del servidor a la mano, los que ya se borraron no salen. */
export function juntarPerfiles(guardados: PerfilGuardado[], nube: PerfilGuardado[] | null): PerfilGuardado[] {
  if (!nube) return guardados;
  const de = new Map(nube.map(p => [p.slug, p])), aqui = guardados.filter(p => de.has(p.slug)).map(p => ({ ...p, ...de.get(p.slug)!, figura: de.get(p.slug)!.figura ?? p.figura ?? null }));
  const ya = new Set(aqui.map(p => p.slug));
  return [...aqui, ...nube.filter(p => !ya.has(p.slug))];
}
/** El administrador crea un perfil para alguien, sin salir de su cuenta. Null si salió bien, o el motivo. */
export async function crearPerfilPara(nombre: string): Promise<string | null> {
  const limpio = nombreLimpio(nombre), slug = slugPerfil(limpio), c = clienteAparte();
  if (!slug || limpio.length > 20) return "Escribe un nombre de 2 a 16 letras o números.";
  if (!c) return "Sin servidor no se pueden crear perfiles.";
  try {
    const { data, error } = await c.auth.signUp({ email: correoPerfil(slug), password: clavePerfil(slug) });
    if (error || !data.session) return error && /registered|exists/i.test(error.message) ? `Ya hay un perfil «${limpio}».` : "No se pudo crear. Intenta otra vez.";
    const r = await c.rpc("crear_perfil_rapido", { p_nombre: limpio });
    await c.auth.signOut({ scope: "local" });
    if (r.error) { console.error("crear_perfil_rapido", r.error.message); return "No se pudo crear. Intenta otra vez."; }
    return null;
  } catch (e) { console.error("crearPerfilPara", e); return "No se pudo crear. Intenta otra vez."; }
}

// ---------- Entrar y crear ----------
export type ResultadoEntrar = "ok" | "no-existe" | { error: string };
const FALLO = "No se pudo. Revisa tu internet e intenta otra vez.";

/** Entra al perfil con ese nombre. «no-existe» si nadie lo ha creado. */
export async function entrarPerfil(nombre: string): Promise<ResultadoEntrar> {
  const slug = slugPerfil(nombre);
  if (!slug) return { error: "Escribe un nombre de 2 a 16 letras o números." };
  if (!cliente || !hayNube) return { error: "Sin servidor no se puede entrar." };
  try {
    const { error } = await cliente.auth.signInWithPassword({ email: correoPerfil(slug), password: clavePerfil(slug) });
    if (error) {
      if (/invalid login credentials/i.test(error.message)) return "no-existe";
      console.error("entrarPerfil", error.message); return { error: FALLO };
    }
    fijarUsuario(nickPerfil(slug));
    return "ok";
  } catch (e) { console.error("entrarPerfil", e); return { error: FALLO }; }
}

/** Crea el perfil y deja la sesión abierta. Devuelve null si salió bien, o un mensaje. */
export async function crearPerfil(nombre: string): Promise<string | null> {
  const limpio = nombreLimpio(nombre);
  const slug = slugPerfil(limpio);
  if (!slug || limpio.length > 20) return "Escribe un nombre de 2 a 16 letras o números.";
  if (!cliente || !hayNube) return "Sin servidor no se pueden crear perfiles.";
  try {
    const { data, error } = await cliente.auth.signUp({ email: correoPerfil(slug), password: clavePerfil(slug) });
    if (error || !data.session) {
      if (error && /registered|exists/i.test(error.message)) return `Ya hay un jugador «${limpio}». Si eres tú, entra con tu nombre; si no, agrega tu apellido o un número.`;
      console.error("crearPerfil", error?.message ?? "sin sesión"); return FALLO;
    }
    const r = await cliente.rpc("crear_perfil_rapido", { p_nombre: limpio });
    if (r.error) { console.error("crear_perfil_rapido", r.error.message); await cliente.auth.signOut({ scope: "local" }); return FALLO; }
    fijarUsuario(nickPerfil(slug));
    return null;
  } catch (e) { console.error("crearPerfil", e); return FALLO; }
}

/** Nombre con que el perfil quedó en el servidor (el que se escribió al crearlo), para recordarlo igual en el aparato. */
export async function miNombrePerfil(): Promise<string | null> {
  if (!cliente) return null;
  try {
    const uid = (await cliente.auth.getUser()).data.user?.id;
    if (!uid) return null;
    const r = await cliente.from("perfiles").select("nombre").eq("id", uid).maybeSingle();
    return typeof r.data?.nombre === "string" ? r.data.nombre : null;
  } catch { return null; }
}
