// Administración: solo cuentas en privado.administradores. El servidor valida el permiso en cada función.
import { passValida } from "./cuenta";
import { cliente, cuentaActiva } from "./cliente";

/** ¿La cuenta abierta es administradora? */
// Si la red falla se repite la última respuesta de esta cuenta: solo cambia lo que se enseña, la base valida cada permiso.
const CLAVE = "alv-anfitrion";
const ultima = () => { try { return localStorage.getItem(CLAVE) === cuentaActiva(); } catch { return false; } };
const recordar = (si: boolean) => { try { if (si) localStorage.setItem(CLAVE, cuentaActiva() ?? ""); else if (ultima()) localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } return si; };
export async function soyAdmin(): Promise<boolean> {
  if (!cliente || !cuentaActiva()) return false;
  try {
    const { data, error } = await cliente.rpc("soy_admin");
    if (error) console.error("soyAdmin", error.message); // una falla de red no es lo mismo que «no soy admin»: queda en el registro
    return error ? ultima() : recordar(data === true);
  } catch (e) { console.error("soyAdmin", e); return ultima(); }
}

export interface CuentaAdmin { id: string; nombre: string; acumulada: number; disponible: number; delEvento: number }

/** Todas las cuentas con su XP (el servidor rechaza si no eres administrador). */
export async function adminJugadores(): Promise<CuentaAdmin[] | null> {
  if (!cliente || !cuentaActiva()) return null;
  try {
    const { data, error } = await cliente.rpc("admin_jugadores");
    if (error) { console.error("adminJugadores", error.message); return null; }
    return ((data ?? []) as { id: string; nombre: string; acumulada: number; disponible: number; del_evento: number }[])
      .map(x => ({ id: x.id, nombre: x.nombre, acumulada: x.acumulada, disponible: x.disponible, delEvento: x.del_evento }));
  } catch (e) { console.error("adminJugadores", e); return null; }
}

/** Suma o quita XP a una cuenta. Devuelve null si salió bien, o el motivo. */
export async function adminAjustarXp(jugador: string, xp: number, motivo: string): Promise<string | null> {
  if (!cliente || !cuentaActiva()) return "No hay cuenta abierta.";
  try {
    const { error } = await cliente.rpc("admin_ajustar_xp", { p_jugador: jugador, p_xp: xp, p_motivo: motivo });
    if (!error) return null;
    console.error("adminAjustarXp", error.message);
    return error.message.includes("no tiene xp") ? "No tiene XP para quitar." : "No se pudo ajustar.";
  } catch (e) { console.error("adminAjustarXp", e); return "No se pudo ajustar."; }
}

/** Pone una contraseña nueva a otra cuenta (función del servidor; solo administradores). */
export async function restablecerClave(jugador: string, clave: string): Promise<string | null> {
  if (!cliente || !cuentaActiva()) return "No hay cuenta abierta.";
  if (!passValida(clave)) return "La contraseña va de 8 a 72 caracteres.";
  try {
    const { error } = await cliente.functions.invoke("restablecer-clave", { body: { jugador, clave } });
    if (error) { console.error("restablecerClave", error.message); return "No se pudo cambiar la contraseña."; }
    return null;
  } catch (e) { console.error("restablecerClave", e); return "No se pudo cambiar la contraseña."; }
}

/** Borra la cuenta de otro jugador con todo lo suyo (039; el servidor no deja borrar administradores). Null si salió bien. */
export async function adminBorrarCuenta(jugador: string): Promise<string | null> {
  if (!cliente || !cuentaActiva()) return "No hay cuenta abierta.";
  try {
    const { error } = await cliente.rpc("admin_borrar_cuenta", { p_jugador: jugador });
    if (!error) return null;
    if (error.message.includes("es administrador")) return "No se puede borrar a un administrador.";
    if (error.message.includes("no válido")) return "No puedes borrar tu propia cuenta desde aquí.";
    console.error("adminBorrarCuenta", error.message);
    return "No se pudo borrar.";
  } catch (e) { console.error("adminBorrarCuenta", e); return "No se pudo borrar."; }
}

/** Cambia el nombre que se ve de un perfil (079). Con el que se entra no cambia. Null si salió bien. */
export async function adminRenombrarPerfil(jugador: string, nombre: string): Promise<string | null> {
  if (!cliente || !cuentaActiva()) return "No hay cuenta abierta.";
  try {
    const { error } = await cliente.rpc("admin_renombrar_perfil", { p_jugador: jugador, p_nombre: nombre });
    if (!error) return null;
    if (error.message.includes("no válido")) return "El nombre va de 2 a 20 letras.";
    console.error("adminRenombrarPerfil", error.message); return "No se pudo cambiar el nombre.";
  } catch (e) { console.error("adminRenombrarPerfil", e); return "No se pudo cambiar el nombre."; }
}

/** Borra todas las cuentas de invitado con su XP, figuras y salas. Devuelve cuántas borró, o null si no se pudo. */
export async function adminBorrarInvitados(): Promise<number | null> {
  if (!cliente || !cuentaActiva()) return null;
  try {
    const { data, error } = await cliente.rpc("admin_borrar_invitados");
    if (error) { console.error("adminBorrarInvitados", error.message); return null; }
    return typeof data === "number" ? data : 0;
  } catch (e) { console.error("adminBorrarInvitados", e); return null; }
}
