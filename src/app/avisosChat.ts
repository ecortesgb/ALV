// Avisos del chat con ALV cerrado (086): el navegador de este aparato se apunta y el servidor le avisa (avisar-chat).
// Los enciende cada cuenta en cada aparato. Si entra otra o se cierra la sesión, el aparato deja de recibir los de la anterior.
import { useEffect, useState } from "react";
import { cliente, hayNube } from "../servicios/cliente";
import { aviso, confirmar } from "../pantallas/comun";
import { pantallaDeTodos } from "./hubVivo";
import { sesionAhora, useSesion } from "./sesion";

const CLAVE = "alv-avisos", PREGUNTA = "alv-avisos-pregunta";
/** quienes: cuentas que los encendieron aquí. de: de quién son los que llegan ahora. */
interface Guardado { quienes: string[]; de: string | null }
export const leerAvisos = (): Guardado => { try { return { quienes: [], de: null, ...JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<Guardado> }; } catch { return { quienes: [], de: null }; } };
const guardar = (g: Partial<Guardado>) => { try { localStorage.setItem(CLAVE, JSON.stringify({ ...leerAvisos(), ...g })); } catch { /* sin almacenamiento */ } };

export const avisosPosibles = () => hayNube && typeof window !== "undefined" && isSecureContext && "PushManager" in window && "Notification" in window && !!navigator.serviceWorker;
const encendidos = (uid: string) => avisosPosibles() && Notification.permission === "granted" && leerAvisos().quienes.includes(uid);

const suscripcion = async () => (await (await navigator.serviceWorker.getRegistration(new URL("./", document.baseURI).href))?.pushManager.getSubscription()) ?? null;
async function soltar() { await (await suscripcion())?.unsubscribe(); guardar({ de: null }); }
const bytes = (b64: string) => Uint8Array.from(atob(b64.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));

async function apuntar(uid: string): Promise<boolean> {
  const r = await cliente!.functions.invoke<{ llave?: string }>("avisar-chat", { body: { llave: true } }), llave = r.data?.llave;
  if (r.error || !llave) { console.error("avisos", r.error); return false; }
  const base = new URL("./", document.baseURI).href;
  // El mismo service worker de los personajes privados: solo puede haber uno por página.
  await navigator.serviceWorker.register(new URL("sw-privados.js", base).href, { scope: base });
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<null>(f => setTimeout(() => f(null), 8000))]);
  if (!reg) return false;
  let sub = await reg.pushManager.getSubscription();
  const suya = sub?.options.applicationServerKey;
  if (sub && suya && String(new Uint8Array(suya)) !== String(bytes(llave))) { await sub.unsubscribe(); sub = null; } // cambió la llave del servidor
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(llave) });
  const k = sub.toJSON().keys, { error } = await cliente!.rpc("chat_avisos_guardar", { p_endpoint: sub.endpoint, p_p256dh: k?.p256dh, p_auth: k?.auth });
  if (error) { console.error("avisos", error.message); await soltar(); return false; }
  guardar({ de: uid }); return true;
}

// Uno a la vez: encender justo cuando cambia la cuenta no debe dejar apuntado a quien ya salió.
let fila: Promise<unknown> = Promise.resolve();
const enFila = <T,>(f: () => Promise<T>, siFalla: T): Promise<T> => { const p = fila.then(f).catch(e => { console.error("avisos", e); return siFalla; }); fila = p; return p; };

/** Al entrar, cambiar de cuenta o salir: que los avisos de este aparato sean de quien está. */
export const sincronizarAvisos = (uid: string | null) => enFila(async () => {
  if (!avisosPosibles()) return;
  const { de } = leerAvisos();
  if (!uid) {
    // Sin internet también se ve como «fuera»: solo se sueltan si de verdad no hay sesión.
    const r = await cliente!.auth.getSession(); if (r.error || r.data.session) return;
  }
  if (de && de !== uid) await soltar();
  if (uid && uid === sesionAhora().uid && encendidos(uid)) await apuntar(uid);
}, undefined);

export async function encenderAvisos(uid: string): Promise<boolean> {
  // El permiso se pide antes que nada: algunos navegadores solo lo aceptan pegado al toque.
  if (await Notification.requestPermission() !== "granted") { aviso(Notification.permission === "denied" ? "El navegador tiene bloqueados los avisos de ALV. Se cambian en los permisos de la página." : "Sin tu permiso no llegan avisos."); return false; }
  const si = await enFila(() => uid === sesionAhora().uid ? apuntar(uid) : Promise.resolve(false), false);
  if (si) guardar({ quienes: [...new Set([...leerAvisos().quienes, uid])] });
  aviso(si ? "Listo. Te avisaremos cuando te escriban." : "No se pudieron encender los avisos."); return si;
}
export const apagarAvisos = (uid: string) => enFila(async () => {
  guardar({ quienes: leerAvisos().quienes.filter(x => x !== uid) });
  const e = (await suscripcion())?.endpoint; await soltar();
  if (e) await cliente!.rpc("chat_avisos_quitar", { p_endpoint: e });
}, undefined);

export function useAvisosChat() {
  const { uid } = useSesion(), [si, setSi] = useState(() => encendidos(uid)), [ocupado, setOcupado] = useState(false);
  useEffect(() => setSi(encendidos(uid)), [uid]);
  const cambiar = async (v: boolean) => { if (ocupado) return; setOcupado(true); if (v) await encenderAvisos(uid); else await apagarAvisos(uid); setSi(encendidos(uid)); setOcupado(false); };
  return { si, cambiar, ocupado };
}

/** Después de escribirle a alguien se ofrece una sola vez en cada aparato. */
export async function ofrecerAvisos() {
  const s = sesionAhora();
  if (!avisosPosibles() || s.invitado || pantallaDeTodos() || Notification.permission === "denied" || encendidos(s.uid)) return;
  try { if (localStorage.getItem(PREGUNTA)) return; localStorage.setItem(PREGUNTA, "1"); } catch { return; }
  if (await confirmar({ titulo: "¿Te avisamos cuando te contesten?", texto: "Te llega un aviso a este aparato aunque ALV esté cerrado. Solo dice quién te escribió. Se cambia en Configuración.", si: "Avisarme" })) await encenderAvisos(s.uid);
}
