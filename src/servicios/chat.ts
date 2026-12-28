// Chat guardado (migración 084): general, entre dos, de grupo y de sala; amigos y bloqueos (085). Todo pasa por funciones del servidor, que toman al
// remitente de la sesión; aquí no se decide quién puede. Sin nube (demostración) se guarda en este navegador (chatDemo.ts).
import type { FiguraV2 } from "../content/personaje";
import { desdeBase } from "../personajes/integracion";
import { cliente } from "./cliente";
import { chatDemo } from "./chatDemo";

export type TipoCanal = "general" | "directo" | "grupo" | "sala";
export interface Canal { id: string; tipo: TipoCanal; nombre: string | null; evento: string | null; miembros: string[]; texto: string | null; t: number | null; sinLeer: number }
export interface PerfilChat { id: string; nombre: string; figura: FiguraV2 | null; nivel: number; visto: number | null; rapida: boolean }
/** Qué es cada quien para mí. `pedida`: le pedí amistad. Quien me bloqueó solo deja de salir en los perfiles. */
export type Relacion = "amigo" | "pedida" | "te_pide" | "bloqueado";
export interface Mensaje { id: string; canal: string; de: string; texto: string; t: number; nombre?: string }

export const MAX_TEXTO = 200, MAX_GRUPO = 14;
/** Los mensajes que deja el servidor en el chat de los dos (085). */
export const AMISTAD = { pide: "Te mandé una solicitud de amistad.", acepta: "Acepté tu solicitud. ¡Ya somos amigos!" };
/** La invitación a una sala es un mensaje normal con su código: quien lo recibe ve «Entrar a la sala». */
export const invitacion = (codigo: string) => `Ven a mi sala: ${codigo}`;
export const codigoInvitado = (texto: string) => /^Ven a mi sala: ([A-Z0-9]{6})$/.exec(texto)?.[1] ?? null;
export const limpiarTexto = (x: string) => x.replace(/\s+/g, " ").trim().slice(0, MAX_TEXTO);

/** Null = no se pudo leer. En `enviar`, un texto es el aviso para la persona. */
export interface ServicioChat {
  perfiles(): Promise<PerfilChat[] | null>; lista(): Promise<Canal[] | null>; mensajes(canal: string): Promise<Mensaje[] | null>;
  enviar(canal: string, texto: string): Promise<Mensaje | string>; leido(canal: string): Promise<void>; visita(): Promise<void>;
  directo(con: string): Promise<string | null>; deSala(evento: string): Promise<string | null>;
  crearGrupo(nombre: string, gente: string[]): Promise<string | null>; agregar(canal: string, gente: string[]): Promise<boolean>; salir(canal: string): Promise<boolean>;
  relaciones(): Promise<Record<string, Relacion> | null>; bloquear(con: string, si: boolean): Promise<boolean>;
  /** Pide amistad o acepta la que me pidieron; un texto es el aviso de por qué no. */ amigo(con: string): Promise<string | null>;
  /** Quita, rechaza o cancela. */ dejarAmigo(con: string): Promise<boolean>;
  /** Mensajes nuevos al momento. `alVivo` avisa cada vez que se conecta: puede haberse perdido algo. */
  oir(al: (m: Mensaje) => void, alVivo: () => void): () => void;
}

interface FilaMensaje { id: string; canal: string; de: string; texto: string; creado: string; perfiles?: { nombre: string } | null }
const deFila = (f: FilaMensaje): Mensaje => ({ id: f.id, canal: f.canal, de: f.de, texto: f.texto, t: Date.parse(f.creado), nombre: f.perfiles?.nombre });
async function rpc<T>(nombre: string, datos?: Record<string, unknown>): Promise<{ ok: true; d: T } | { ok: false; e: string }> {
  const { data, error } = await cliente!.rpc(nombre, datos);
  if (error) { console.error(nombre, error); return { ok: false, e: error.message }; }
  return { ok: true, d: data as T };
}
const valor = async <T>(nombre: string, datos?: Record<string, unknown>) => { const r = await rpc<T>(nombre, datos); return r.ok ? r.d : null; };

const nube = (yo: string): ServicioChat => ({
  async perfiles() {
    const l = await valor<{ id: string; nombre: string; figura: unknown; nivel: number; visto: string | null; rapida: boolean }[]>("chat_perfiles");
    return l && l.map(p => ({ ...p, figura: p.figura ? desdeBase(p.figura) as FiguraV2 | null : null, visto: p.visto ? Date.parse(p.visto) : null }));
  },
  async lista() {
    const l = await valor<{ id: string; tipo: TipoCanal; nombre: string | null; evento: string | null; miembros: string[] | null; texto: string | null; creado: string | null; sin_leer: number }[]>("chat_lista");
    return l && l.map(c => ({ id: c.id, tipo: c.tipo, nombre: c.nombre, evento: c.evento, miembros: c.miembros ?? [], texto: c.texto, t: c.creado ? Date.parse(c.creado) : null, sinLeer: c.sin_leer }));
  },
  async mensajes(canal) {
    const { data, error } = await cliente!.from("chat_mensajes").select("id, canal, de, texto, creado, perfiles(nombre)").eq("canal", canal).order("creado", { ascending: false }).limit(60);
    if (error) { console.error("chat_mensajes", error); return null; }
    return (data as unknown as FilaMensaje[]).map(deFila).reverse();
  },
  async enviar(canal, texto) {
    const r = await rpc<{ id: string; creado: string }[]>("chat_enviar", { p_canal: canal, p_texto: texto });
    if (!r.ok) return r.e.includes("muy seguido") ? "Vas muy rápido. Espera un poco." : "No se pudo enviar.";
    const f = r.d[0]; return f ? { id: f.id, canal, de: yo, texto, t: Date.parse(f.creado) } : "No se pudo enviar.";
  },
  async leido(canal) { await rpc("chat_leido", { p_canal: canal }); },
  async visita() { await rpc("chat_visita"); },
  directo: con => valor<string>("chat_directo", { p_con: con }),
  deSala: evento => valor<string>("chat_de_sala", { p_evento: evento }),
  crearGrupo: (nombre, gente) => valor<string>("chat_grupo_crear", { p_nombre: nombre, p_gente: gente }),
  async agregar(canal, gente) { return (await rpc("chat_grupo_agregar", { p_canal: canal, p_gente: gente })).ok; },
  async salir(canal) { return (await rpc("chat_grupo_salir", { p_canal: canal })).ok; },
  async relaciones() {
    const l = await valor<{ jugador: string; relacion: Relacion }[]>("chat_relaciones");
    return l && Object.fromEntries(l.map(r => [r.jugador, r.relacion]));
  },
  async amigo(con) {
    const r = await rpc("chat_amigo", { p_con: con });
    return r.ok ? null : r.e.includes("muy seguido") ? "Vas muy rápido. Espera un poco." : r.e.includes("demasiadas") ? "Tienes muchas solicitudes sin contestar." : "No se pudo. Inténtalo otra vez.";
  },
  async dejarAmigo(con) { return (await rpc("chat_amigo_quitar", { p_con: con })).ok; },
  async bloquear(con, si) { return (await rpc("chat_bloquear", { p_con: con, p_si: si })).ok; },
  oir(al, alVivo) {
    const c = cliente!.channel(`chat-${yo}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_mensajes" }, e => al(deFila(e.new as FilaMensaje)));
    c.subscribe(s => { if (s === "SUBSCRIBED") alVivo(); });
    return () => { void cliente!.removeChannel(c); };
  },
});

/** Avisa a los demás de ese chat aunque tengan ALV cerrado. Si falla, el mensaje de todos modos ya está guardado. */
export const avisarFuera = (canal: string) => { void cliente?.functions.invoke("avisar-chat", { body: { canal } }); };

export const abrirServicio = (yo: { id: string; nombre: string }): ServicioChat => cliente ? nube(yo.id) : chatDemo(yo);
