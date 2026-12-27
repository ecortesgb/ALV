// La cuenta con contraseña que se dejó a un lado al entrar con un perfil (Elías, 26 dic 2026). Antes, cambiar de perfil cerraba
// la sesión del administrador y ya no se podía regresar sin contraseña: se quedaba dando vueltas entre perfiles sin permisos.
// Se guarda la misma sesión que Supabase ya guarda en este aparato, nunca la contraseña, y se borra al volver o al salir.
import type { FiguraV2 } from "../content/personaje";
import { cliente, cuentaActiva, fijarUsuario, hayNube } from "./cliente";
import { esNickPerfil, slugPerfil, type Almacen, type PerfilGuardado } from "./perfiles";

const CLAVE = "alv-cuenta-aparte";
/** Con este «slug» viaja en las listas de perfiles; ningún perfil puede llamarse así. */
export const SLUG_CUENTA = "-cuenta-";
export interface CuentaAparte { nombre: string; figura: FiguraV2 | null; /** Vacíos sin nube. */ a: string; r: string }
const local = (): Almacen | null => (typeof localStorage !== "undefined" ? localStorage : null);

export function leerCuentaAparte(al: Almacen | null = local()): CuentaAparte | null {
  try {
    const x = JSON.parse(al?.getItem(CLAVE) ?? "null") as Partial<CuentaAparte> | null;
    return x && typeof x.nombre === "string" && x.nombre && typeof x.a === "string" && typeof x.r === "string" ? { nombre: x.nombre.slice(0, 20), figura: x.figura ?? null, a: x.a, r: x.r } : null;
  } catch { return null; }
}
export const guardarCuentaAparte = (c: CuentaAparte | null, al: Almacen | null = local()) => { try { if (c) al?.setItem(CLAVE, JSON.stringify(c)); else al?.removeItem(CLAVE); } catch { /* sin almacenamiento */ } };
/** La cuenta guardada como un perfil más de la lista, o nada si es la que está puesta. */
export const perfilDeCuenta = (c: CuentaAparte | null, puesto: string): PerfilGuardado[] => (c && slugPerfil(c.nombre) !== slugPerfil(puesto) ? [{ slug: SLUG_CUENTA, nombre: c.nombre, figura: c.figura }] : []);

/** Antes de entrar con un perfil: si lo que está puesto es una cuenta con contraseña, se deja a un lado. */
export async function apartarCuenta(nombre: string, figura: FiguraV2 | null): Promise<void> {
  if (!hayNube || !cliente) { if (!leerCuentaAparte()) guardarCuentaAparte({ nombre, figura, a: "", r: "" }); return; }
  const nick = cuentaActiva();
  if (!nick || esNickPerfil(nick) || nick.startsWith("inv_")) return;
  const s = (await cliente.auth.getSession()).data.session;
  if (s) guardarCuentaAparte({ nombre, figura, a: s.access_token, r: s.refresh_token });
}
/** Regresa a la cuenta. false: su sesión ya venció y hay que entrar con la contraseña. */
export async function volverACuenta(): Promise<boolean> {
  const c = leerCuentaAparte();
  if (!c || !cliente) return false;
  try {
    const { data, error } = await cliente.auth.setSession({ access_token: c.a, refresh_token: c.r });
    if (error || !data.session) { console.error("volverACuenta", error?.message ?? "sin sesión"); if (!error || error.name !== "AuthRetryableFetchError") guardarCuentaAparte(null); return false; }
    fijarUsuario(data.session.user.email?.split("@")[0] ?? null); guardarCuentaAparte(null);
    return true;
  } catch (e) { console.error("volverACuenta", e); return false; }
}
