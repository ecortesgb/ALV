// Conectar una tele con el celular (Elías, 24 dic 2026: «una liga especial para la TV que pida un QR y yo me conecto»).
// La tele abre #/tele y enseña un QR con una clave al azar; el celular la escanea y le abre ahí su propia sesión.
// Seguridad: la clave solo viaja en el QR (después del «#», nunca al servidor). El canal usa su principio como nombre y todo
// lo que pasa por él va cifrado (AES-GCM) con la clave completa. La contraseña nunca sale del celular: él abre una sesión
// aparte para la tele y le manda solo esa sesión. Un perfil rápido no pide nada, como siempre.
import { cliente, clienteAparte, cuentaActiva, hayNube } from "./cliente";
import { ligaApp } from "../app/liga";
import { clavePerfil, correoPerfil, esNickPerfil } from "./perfiles";

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", LARGO = 24; // 32 letras: 5 bits cada una
export const claveNueva = () => [...crypto.getRandomValues(new Uint8Array(LARGO))].map(x => LETRAS[x % 32]).join("");
export const leerClaveTele = (x: string | undefined) => { const c = (x ?? "").toUpperCase(); return /^[A-HJ-NP-Z2-9]{24}$/.test(c) ? c : null; };
export const canalTele = (clave: string) => `tele-${clave.slice(0, 8)}`;
export const enlaceTele = (clave: string) => ligaApp(`control/${clave}`);

const bytes = (t: string) => new TextEncoder().encode(t);
const a64 = (b: Uint8Array) => btoa(Array.from(b, x => String.fromCharCode(x)).join("")), de64 = (t: string) => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const huella = async (t: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(t)));
/** Cuatro números que salen iguales en la tele y en el celular, para comprobar que es la que se tiene enfrente. */
export const numeroTele = async (clave: string) => { const h = await huella("numero" + clave); return String(((h[0]! << 8) | h[1]!) % 10000).padStart(4, "0"); };
const llave = async (clave: string) => crypto.subtle.importKey("raw", await huella("llave" + clave), "AES-GCM", false, ["encrypt", "decrypt"]);
export async function cifrar(clave: string, dato: unknown): Promise<{ i: string; d: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { i: a64(iv), d: a64(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await llave(clave), bytes(JSON.stringify(dato))))) };
}
/** null si no viene de quien tiene el QR. */
export async function descifrar(clave: string, x: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  if (typeof x.i !== "string" || typeof x.d !== "string" || x.d.length > 12000) return null;
  try {
    const r = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: de64(x.i) }, await llave(clave), de64(x.d)))) as unknown;
    return r && typeof r === "object" ? r as Record<string, unknown> : null;
  } catch { return null; }
}

/** ¿Hay que pedir la contraseña para abrir la sesión de la tele? Los perfiles rápidos entran con su nombre. */
export const teleConClave = () => hayNube && !esNickPerfil(cuentaActiva());

/** Abre una sesión nueva para la tele con la cuenta de este celular. No toca la sesión del celular. */
export async function sesionParaTele(pass?: string): Promise<{ a: string; r: string } | { error: string }> {
  const nick = cuentaActiva(), c = clienteAparte();
  if (!nick || !c) return { error: "Entra con tu cuenta en este celular." };
  const slug = esNickPerfil(nick) ? nick.slice(7) : null;
  try {
    const { data, error } = await c.auth.signInWithPassword(slug ? { email: correoPerfil(slug), password: clavePerfil(slug) } : { email: `${nick}@jugadores.alv.invalid`, password: pass ?? "" });
    if (error || !data.session) return { error: slug ? "No se pudo. Intenta otra vez." : "Esa contraseña no es." };
    return { a: data.session.access_token, r: data.session.refresh_token };
  } catch (e) { console.error("sesionParaTele", e); return { error: "No se pudo. Revisa tu internet." }; }
}

/** En la tele: entra con la sesión que mandó el celular. */
export async function entrarConSesion(x: Record<string, unknown>): Promise<boolean> {
  if (!cliente || typeof x.a !== "string" || typeof x.r !== "string") return false;
  const { error } = await cliente.auth.setSession({ access_token: x.a, refresh_token: x.r });
  if (error) console.error("entrarConSesion", error.message);
  return !error;
}
