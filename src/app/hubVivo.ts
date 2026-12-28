// Estado compartido de «en línea» y chat: una sola conexión mientras la sesión esté abierta (se ve desde cualquier pantalla).
import { useEffect, useState, useSyncExternalStore } from "react";
import type { FiguraV2 } from "../content/personaje";
import { aviso } from "../pantallas/comun";
import { AMISTAD, abrirServicio, avisarFuera, limpiarTexto, type Canal, type Mensaje, type PerfilChat, type Relacion, type ServicioChat } from "../servicios/chat";
import { cliente, hayNube } from "../servicios/cliente";
import { conectarHub, type EnLinea } from "../servicios/hubVivo";
import { figuraActiva, leerCapsulas } from "./figura3d";
import { leerForma } from "./forma";
import { leerPantallaMando, sirveDePantalla } from "./pantallaMando";
import { useSesion } from "./sesion";
import { esTele } from "./tele";
import { salirDeVoz } from "./voz";
import { desdeBase } from "../personajes/integracion";

const GUARDAR = 100;      // mensajes de cada chat que se quedan en memoria
const VISITA_MS = 300_000, REPASO_MS = 60_000;

/** `viendo`: el chat que está abierto. `persona`: alguien a quien todavía no se le escribe (su canal nace con el primer mensaje). */
interface Estado { enLinea: EnLinea[]; canales: Canal[]; perfiles: PerfilChat[]; relaciones: Record<string, Relacion>; mensajes: Record<string, Mensaje[]>; nombres: Record<string, string>; sinLeer: number; abierto: boolean; viendo: string | null; persona: string | null; falla: boolean }
const VACIO: Estado = { enLinea: [], canales: [], perfiles: [], relaciones: {}, mensajes: {}, nombres: {}, sinLeer: 0, abierto: false, viendo: null, persona: null, falla: false };
let estado = VACIO;
const oyentes = new Set<() => void>();
const fijar = (e: Partial<Estado>) => { estado = { ...estado, ...e }; estado.sinLeer = sinLeerDe(estado.canales); oyentes.forEach(f => f()); };
/** Todos los conectados, aun quien no debe verse; `estado.enLinea` ya viene sin ellos. */
let presentes: EnLinea[] = [];
const buscados = new Set<string>(); // conectados que no estaban en los perfiles: se repasa una vez por cada uno
let con: { s: ServicioChat; cerrar: () => void } | null = null, conDe = "", yoId = "";

/** Una pantalla que ven todos (la tele, o la computadora con el celular de mando) no enseña chats privados ni de grupo. */
export const pantallaDeTodos = () => esTele() || sirveDePantalla() && (leerForma() === "mando" || leerPantallaMando().activa);
export const seEnsena = (c: Pick<Canal, "tipo">, deTodos = pantallaDeTodos()) => !deTodos || c.tipo === "general" || c.tipo === "sala";
export const sinLeerDe = (l: Canal[], deTodos = pantallaDeTodos()) => l.reduce((n, c) => n + (seEnsena(c, deTodos) ? c.sinLeer : 0), 0);
/** Con quién es un chat de dos. */
export const otroDe = (c: Canal, yo = yoId) => c.tipo === "directo" ? c.miembros.find(m => m !== yo) ?? null : null;
export const nombreDe = (id: string, e: Pick<Estado, "nombres"> = estado) => e.nombres[id] ?? "Alguien";
export const tituloDe = (c: Canal, e: Pick<Estado, "nombres"> = estado) => c.tipo === "general" ? "General" : c.tipo === "sala" ? "Sala" : c.tipo === "grupo" ? c.nombre ?? "Grupo" : nombreDe(otroDe(c) ?? "", e);

const conNombres = (l: { id: string; nombre?: string }[]) => ({ ...estado.nombres, ...Object.fromEntries(l.filter(x => x.nombre).map(x => [x.id, x.nombre!])) });
/** En línea solo salen los perfiles que puedo ver: ni a quien bloqueé ni a quien me bloqueó. Sin lista (invitado) salen todos. */
export const enLineaVisible = (l: EnLinea[], e: Pick<Estado, "perfiles" | "relaciones">, yo = yoId) => l.filter(x => x.id === yo || e.relaciones[x.id] !== "bloqueado" && (!e.perfiles.length || e.perfiles.some(p => p.id === x.id)));
function ponerPresentes(l: EnLinea[]) {
  presentes = l; fijar({ enLinea: enLineaVisible(l, estado), nombres: conNombres(l) });
  const nuevos = l.filter(x => x.id !== yoId && !buscados.has(x.id) && !estado.perfiles.some(p => p.id === x.id));
  if (nuevos.length && estado.perfiles.length) { nuevos.forEach(x => buscados.add(x.id)); void repasar(); }
}
async function repasar() {
  const c = con; if (!c) return;
  const [canales, perfiles, relaciones] = await Promise.all([c.s.lista(), c.s.perfiles(), c.s.relaciones()]);
  if (con !== c) return;
  // El chat que veía ya no es mío (me bloquearon o me salí en otro aparato): de vuelta a General.
  const perdido = !!canales && !!estado.viendo && estado.canales.some(x => x.id === estado.viendo) && !canales.some(x => x.id === estado.viendo);
  fijar({ falla: !canales, ...(canales ? { canales: canales.map(x => estado.abierto && x.id === estado.viendo ? { ...x, sinLeer: 0 } : x) } : {}), ...(perfiles ? { perfiles, nombres: conNombres(perfiles) } : {}), ...(relaciones ? { relaciones } : {}) });
  fijar({ enLinea: enLineaVisible(presentes, estado) });
  if (perdido) aGeneral();
}
function aGeneral() { const g = estado.canales.find(c => c.tipo === "general"); if (g) verCanal(g.id); else fijar({ viendo: null }); }
async function traer(canal: string) {
  const c = con, l = await c?.s.mensajes(canal);
  if (!l || con !== c) return;
  // Lo que llegó mientras se leía no se pierde.
  const ya = new Set(l.map(m => m.id)), nuevos = (estado.mensajes[canal] ?? []).filter(m => !ya.has(m.id) && m.t > (l.at(-1)?.t ?? 0));
  fijar({ mensajes: { ...estado.mensajes, [canal]: [...l, ...nuevos] }, nombres: conNombres(l.map(m => ({ id: m.de, nombre: m.nombre }))) });
}
function agregar(m: Mensaje) {
  const lista = estado.mensajes[m.canal] ?? [];
  if (lista.some(x => x.id === m.id)) return;
  const canal = estado.canales.find(c => c.id === m.canal), mio = m.de === yoId, visto = estado.abierto && estado.viendo === m.canal && !document.hidden;
  fijar({ mensajes: { ...estado.mensajes, [m.canal]: [...lista, m].slice(-GUARDAR) },
    canales: estado.canales.map(c => c.id !== m.canal ? c : { ...c, texto: m.texto, t: m.t, sinLeer: mio || visto ? 0 : c.sinLeer + 1 }).sort((a, b) => (b.t ?? 0) - (a.t ?? 0)) });
  if (visto && !mio) void con?.s.leido(m.canal);
  if (mio) return;
  const avisar = () => { const c = estado.canales.find(x => x.id === m.canal); if (c && !visto && c.tipo !== "general" && seEnsena(c)) aviso(`${nombreDe(m.de)}${c.tipo === "directo" ? "" : ` en ${tituloDe(c)}`}: ${m.texto.length > 60 ? m.texto.slice(0, 57) + "…" : m.texto}`); };
  // Un chat o una persona que aún no conozco: primero la lista.
  if (!canal || !estado.nombres[m.de] || canal.tipo === "directo" && (m.texto === AMISTAD.pide || m.texto === AMISTAD.acepta)) void Promise.all([repasar(), estado.nombres[m.de] ? null : traer(m.canal)]).then(avisar); else avisar();
}

/** Conecta (una vez por cuenta) y devuelve el estado. */
export function useHubVivo() {
  const s = useSesion();
  useEffect(() => {
    if (s.fase !== "dentro" || !s.uid) { if (con && s.fase !== "cargando") desconectar(); return; }
    if (con && conDe === s.uid + s.nombre) return;
    desconectar();
    conDe = s.uid + s.nombre; yoId = s.uid;
    const yo = { id: s.uid, nombre: s.nombre }, serv = abrirServicio(yo);
    fijar({ nombres: { [yo.id]: yo.nombre } });
    const fin = [conectarHub(yo, ponerPresentes), serv.oir(agregar, () => { void repasar(); if (estado.viendo) void traer(estado.viendo); })];
    const visitar = () => { void serv.visita(); }, volver = () => { if (document.hidden) visitar(); else { void repasar(); if (estado.abierto && estado.viendo) void traer(estado.viendo); } };
    const r1 = setInterval(() => { if (!document.hidden) visitar(); }, VISITA_MS), r2 = setInterval(() => { if (!document.hidden && estado.abierto) void repasar(); }, REPASO_MS);
    document.addEventListener("visibilitychange", volver);
    con = { s: serv, cerrar: () => { fin.forEach(f => f()); clearInterval(r1); clearInterval(r2); document.removeEventListener("visibilitychange", volver); } };
    void serv.visita().then(repasar).then(abrirPendiente);
  }, [s.fase, s.uid, s.nombre]);
  return useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f); }, () => estado);
}
/** Otra cuenta en el mismo aparato no hereda nada: ni mensajes ni la voz abierta. */
function desconectar() { con?.cerrar(); con = null; conDe = ""; presentes = []; buscados.clear(); salirDeVoz(); fijar(VACIO); }

export function verCanal(canal: string) {
  fijar({ viendo: canal, persona: null, canales: estado.canales.map(c => c.id === canal ? { ...c, sinLeer: 0 } : c) });
  void traer(canal); void con?.s.leido(canal);
}
export function verPersona(id: string) {
  const c = estado.canales.find(x => otroDe(x) === id);
  if (c) verCanal(c.id); else fijar({ viendo: null, persona: id });
}
/** El canal que se ve; con alguien nuevo, lo crea. */
export async function canalAbierto(): Promise<string | null> {
  if (estado.viendo || !estado.persona) return estado.viendo;
  const p = estado.persona, id = await con?.s.directo(p) ?? null;
  if (id && estado.persona === p) fijar({ viendo: id, persona: null });
  return id;
}
/** Manda un mensaje al chat que se ve. Devuelve un aviso si no se pudo. */
export async function enviarChat(texto: string): Promise<string | null> {
  const limpio = limpiarTexto(texto); if (!limpio) return "Escribe algo.";
  const c = con, canal = await canalAbierto(); if (!c || !canal) return "No se pudo enviar.";
  const r = await c.s.enviar(canal, limpio);
  if (typeof r === "string") return r;
  agregar(r); if (!estado.canales.some(x => x.id === canal)) void repasar();
  if (!["general", "sala"].includes(estado.canales.find(x => x.id === canal)?.tipo ?? "")) avisarFuera(canal);
  return null;
}
export async function abrirChat(abierto: boolean, /** Sala en línea: abre su chat. */ sala?: string) {
  fijar({ abierto });
  if (!abierto || !con) return;
  void repasar();
  const c = con, deSala = sala ? await c.s.deSala(sala) : null;
  if (con !== c || !estado.abierto) return;
  if (deSala) { await repasar(); verCanal(deSala); return; }
  const visibles = estado.canales.filter(x => seEnsena(x)), v = visibles.find(x => x.id === estado.viendo) ?? visibles.find(x => x.sinLeer) ?? visibles[0];
  if (v && !(estado.persona && !pantallaDeTodos())) verCanal(v.id);
}
// Al tocar un aviso: si ALV estaba cerrado, el chat viene en la dirección (?chat=); si estaba abierto, lo dice el service worker.
let pendiente = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("chat");
if (pendiente) { const u = new URL(location.href); u.searchParams.delete("chat"); history.replaceState(history.state, "", u); }
async function abrirPendiente() {
  if (!pendiente || !con) return;
  const id = pendiente; pendiente = null;
  await repasar(); await abrirChat(true);
  // Si el aviso era para otra cuenta de este aparato, ese chat no está en la lista y se queda en el de siempre.
  if (estado.canales.some(c => c.id === id && seEnsena(c))) verCanal(id);
}
if (typeof navigator !== "undefined") navigator.serviceWorker?.addEventListener("message", e => {
  const d = e.data as { tipo?: string; canal?: string } | null;
  if (d?.tipo === "abre-chat" && typeof d.canal === "string") { pendiente = d.canal; void abrirPendiente(); }
});
/** Crea el grupo o agrega gente al que se ve. */
export async function hacerGrupo(nombre: string, gente: string[], canal?: string): Promise<boolean> {
  const c = con; if (!c || !gente.length) return false;
  const id = canal ? (await c.s.agregar(canal, gente) ? canal : null) : await c.s.crearGrupo(nombre, gente);
  if (!id) return false;
  // El aviso hace que a los demás les aparezca el grupo al momento.
  await repasar(); verCanal(id); void enviarChat(canal ? `Agregué a ${gente.map(g => nombreDe(g)).join(", ")}` : "Armé este grupo"); return true;
}
export async function dejarGrupo(canal: string): Promise<boolean> {
  if (!await con?.s.salir(canal)) return false;
  await repasar(); aGeneral(); return true;
}
/** Pide amistad o acepta la suya. Devuelve un aviso si no se pudo. */
export async function hacerAmigo(id: string): Promise<string | null> {
  const r = con ? await con.s.amigo(id) : "No se pudo."; if (r) return r;
  await repasar(); verPersona(id); if (estado.viendo) avisarFuera(estado.viendo); return null;
}
/** Quita, rechaza o cancela. */
export async function dejarAmigo(id: string): Promise<boolean> { if (!await con?.s.dejarAmigo(id)) return false; await repasar(); return true; }
export async function bloquear(id: string, si: boolean): Promise<boolean> {
  if (!await con?.s.bloquear(id, si)) return false;
  fijar({ viendo: null, persona: id, mensajes: {} }); // los suyos en grupos y General también se van
  await repasar(); if (!si) verPersona(id); return true;
}

// ---------- Figuras de quienes están en línea ----------
// Con nube solo se pueden leer las de quien ha compartido sala contigo (RLS de figuras_jugador); los demás salen con su inicial.

const figuras = new Map<string, FiguraV2 | null>();
// Cuándo se leyó cada una: pasado este tiempo se vuelve a leer al montar, para que un cambio de figura se vea en el chat.
const leidas = new Map<string, number>();
const VIGENCIA_MS = 60_000;
export function useFigurasDe(ids: string[]): Map<string, FiguraV2 | null> {
  const clave = [...ids].sort().join(",");
  const [, setN] = useState(0);
  useEffect(() => {
    const ahora = Date.now();
    const faltan = ids.filter(id => !figuras.has(id) || ahora - (leidas.get(id) ?? 0) > VIGENCIA_MS);
    if (!faltan.length) return;
    for (const id of faltan) leidas.set(id, ahora);
    if (!hayNube) { for (const id of faltan) figuras.set(id, figuraActiva(leerCapsulas(id))); setN(n => n + 1); return; }
    // Mientras llega la nueva lectura se queda la anterior (o la inicial si no había).
    for (const id of faltan) if (!figuras.has(id)) figuras.set(id, null);
    let vivo = true;
    void cliente!.from("figuras_jugador").select("jugador, figura").eq("activa", true).in("jugador", faltan).then(({ data, error }) => {
      if (error) { for (const id of faltan) leidas.delete(id); return; }
      const llegaron = new Map(((data ?? []) as { jugador: string; figura: unknown }[]).map(f => [f.jugador, desdeBase(f.figura) as FiguraV2 | null])); // frontera v3
      for (const id of faltan) figuras.set(id, llegaron.get(id) ?? null);
      if (vivo) setN(n => n + 1);
    });
    return () => { vivo = false; };
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return figuras;
}
