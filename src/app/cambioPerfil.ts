// Cambiar de perfil sin cerrar la sesión de antes: un toque y listo, y mientras se escoge siempre se puede regresar.
import { useSyncExternalStore } from "react";
import type { FiguraV2 } from "../content/personaje";
import { cuentaActiva, hayNube, uidActual } from "../servicios/cliente";
import { apartarCuenta, guardarCuentaAparte, SLUG_CUENTA, volverACuenta } from "../servicios/cuentaAparte";
import { almacenDemo, entrarPerfil, esNickPerfil, recordarPerfil, type PerfilGuardado } from "../servicios/perfiles";
import { entrarDemo, refrescarSesion } from "./sesion";

export interface Cambio { nombre: string; figura: FiguraV2 | null; /** Quien no es el anfitrión sale de la sala antes de cambiar. */ salirSala?: () => Promise<unknown>; /** El anfitrión le pasa el control de la pantalla a su otro perfil. */ alEntrar?: (uid: string) => void }
let cambio: Cambio | null = null;
const oyentes = new Set<() => void>(), poner = (c: Cambio | null) => { cambio = c; oyentes.forEach(f => f()); };
/** Abre la lista de perfiles encima de lo que haya. */
export const abrirCambio = (c: Cambio) => poner(c);
export const cerrarCambio = () => poner(null);
export const useCambio = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => cambio, () => null);

/** Lo de antes de soltar la sesión actual. */
export async function prepararCambio(c: Cambio) { await apartarCuenta(c.nombre, c.figura); await c.salirSala?.(); }
/** Ya se entró: el control de la pantalla lo sigue y se quita la lista. */
export async function terminarCambio(c: Cambio) {
  if (hayNube && c.alEntrar) { const id = await uidActual(); if (id) c.alEntrar(id); }
  await refrescarSesion(); cerrarCambio();
}
/** Regresa a como estaba, si se entró a uno que no era (`antes`: el usuario de antes). */
export async function deshacerCambio(antes: string | null): Promise<void> {
  if (esNickPerfil(antes)) await entrarPerfil(antes!.slice(7)); else await volverACuenta();
}
/** Entra con ese perfil o con la cuenta que se dejó a un lado. null si salió bien, o el motivo. */
export async function cambiarA(p: PerfilGuardado, c: Cambio): Promise<string | null> {
  if (!hayNube) {
    await apartarCuenta(c.nombre, c.figura); await c.salirSala?.();
    if (p.slug === SLUG_CUENTA) guardarCuentaAparte(null); else recordarPerfil(p, almacenDemo());
    const u = new URL(location.href); if (u.searchParams.has("yo")) { u.searchParams.delete("yo"); history.replaceState(history.state, "", u); } // la dirección mandaba sobre el cambio
    c.alEntrar?.("demo-" + p.nombre.toLowerCase().replace(/[^a-z0-9]/g, "")); entrarDemo(p.nombre); cerrarCambio(); return null;
  }
  const antes = cuentaActiva();
  if (p.slug === SLUG_CUENTA) {
    await c.salirSala?.();
    if (!await volverACuenta()) return "Tu cuenta pide la contraseña otra vez. Entra con «Administrador».";
  } else {
    await prepararCambio(c);
    const r = await entrarPerfil(p.slug);
    if (r !== "ok") { if (cuentaActiva() !== antes) await deshacerCambio(antes); return r === "no-existe" ? `El perfil «${p.nombre}» ya no existe.` : r.error; }
    recordarPerfil(p);
  }
  await terminarCambio(c); return null;
}
