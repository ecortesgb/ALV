// Jugar varios en un mismo aparato (053, pedido de Elías del 27 nov).
// En el lobby de un aparato se agrega una cuenta existente (usuario y contraseña) o un perfil rápido por su nombre (074):
// uno guardado en el aparato se toca y entra; uno nuevo solo pide nombre y personaje.
// Cada cuenta entra con SU sesión, en un cliente aparte que no guarda nada, a la sala espejo de la nube («ALV en un
// aparato»). Así el servidor sabe que esa persona está en la sala y le da sus puntos cuando el anfitrión termina la partida.
// La sesión aparte se cierra en cuanto entra: en el aparato no se guarda ninguna contraseña ni sesión ajena.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FiguraV2 } from "../content/personaje";
import { desdeBase, haciaBase } from "../personajes/integracion";
import { cliente, clienteAparte, clienteSostenido, fijarUsuario, hayNube } from "./cliente";
import { esInvitado } from "./invitados";
import { nickValido, passValida } from "./cuenta";
import { clavePerfil, correoPerfil, nombreLimpio, slugPerfil } from "./perfiles";

/** Nombre de la sala espejo en la nube. lobby_abierto (053) la ignora para que nadie entre solo a ella. */
export const NOMBRE_ESPEJO = "ALV en un aparato";
export interface Espejo { id: string; codigo: string }
export interface CuentaEnAparato { id: string; nombre: string; figura: FiguraV2 | null }

const log = (donde: string, e: unknown) => console.error(donde, e instanceof Error ? e.message : (e as { message?: string })?.message ?? e);
const correo = (nick: string) => `${nick.trim().toLowerCase()}@jugadores.alv.invalid`;
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
/** Contraseña aleatoria de 10 (letras y números sin los que se confunden), con al menos un número. */
export function claveAleatoria(n = 10): string {
  for (;;) {
    const c = Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ALFABETO[b % ALFABETO.length]).join("");
    if (/\d/.test(c) && /[A-Z]/.test(c) && /[a-z]/.test(c)) return c;
  }
}
/** El código se muestra en 3 grupos de 4 para copiarlo a mano. */
export const codigoLegible = (c: string) => c.replace(/(.{4})(?=.)/g, "$1-");

/** Abre la sala espejo con la cuenta del dueño del aparato (queda como anfitrión y miembro). */
export async function abrirEspejo(): Promise<Espejo | null> {
  if (!cliente) return null;
  try {
    let { data, error } = await cliente.rpc("crear_evento", { p_nombre: NOMBRE_ESPEJO, p_adulto: true, p_drunk: true });
    // Auditoría 28 nov: el servidor deja máximo 3 salas abiertas por anfitrión. Las espejo de sesiones locales que se
    // cerraron sin «Terminar sesión» (app cerrada, recarga) se quedaban abiertas y a la tercera ya no se podían agregar
    // cuentas en el aparato. Se cierran las espejo viejas de esta cuenta y se intenta otra vez.
    if (error && /demasiados/.test(error.message) && await cerrarEspejosViejos()) {
      ({ data, error } = await cliente.rpc("crear_evento", { p_nombre: NOMBRE_ESPEJO, p_adulto: true, p_drunk: true }));
    }
    const f = (data as { id: string; codigo: string }[] | null)?.[0];
    if (error || !f) { log("abrirEspejo", error); return null; }
    return { id: f.id, codigo: f.codigo };
  } catch (e) { log("abrirEspejo", e); return null; }
}

/** Cierra las salas espejo abiertas de la cuenta del aparato. true si cerró alguna. */
async function cerrarEspejosViejos(): Promise<boolean> {
  if (!cliente) return false;
  const { data: s } = await cliente.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) return false;
  const { data, error } = await cliente.from("eventos").select("id").eq("anfitrion", uid).eq("cerrado", false).eq("nombre", NOMBRE_ESPEJO);
  if (error || !data?.length) return false;
  const r = await Promise.all(data.map(e => cliente!.rpc("cerrar_evento", { p_evento: e.id as string })));
  return r.some(x => !x.error);
}

/** Con la sesión aparte: entra a la sala espejo y lee su nombre y su figura activa. Siempre cierra la sesión aparte. */
async function entrarYLeer(c: SupabaseClient, uid: string, espejo: Espejo, cerrar = true): Promise<CuentaEnAparato | string> {
  try {
    const u = await c.rpc("unirse_evento", { p_codigo: espejo.codigo });
    if (u.error) {
      log("aparato unirse", u.error);
      return /mayores/.test(u.error.message) ? "Esa cuenta no ha completado su registro de mayor de edad. Que entre una vez en su celular."
        : /llena/.test(u.error.message) ? "El lobby está lleno (8)." : "No se pudo entrar al lobby. Intenta otra vez.";
    }
    const [p, f] = await Promise.all([
      c.from("perfiles").select("nombre").eq("id", uid).maybeSingle(),
      c.from("figuras_jugador").select("figura").eq("jugador", uid).eq("activa", true).maybeSingle(),
    ]);
    return { id: uid, nombre: String(p.data?.nombre ?? "Jugador").slice(0, 20), figura: (desdeBase(f.data?.figura) as FiguraV2 | null) ?? null };
  } finally {
    if (cerrar) try { await c.auth.signOut({ scope: "local" }); } catch { /* la sesión aparte no se guardó en ningún lado */ }
  }
}

/** Cuenta existente: usuario y contraseña. Devuelve la cuenta o el mensaje para la persona. */
export async function entrarCuentaEnAparato(nick: string, pass: string, espejo: Espejo, yaDentro: string[], sostener = false): Promise<CuentaEnAparato | string> {
  // Con `sostener`, la sesión queda en esta pestaña mientras dura el lobby (para usar sus comodines en su turno).
  const claveSesion = `alv-sost-${nick.trim().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20)}-${Math.random().toString(36).slice(2, 8)}`;
  const c = (sostener ? clienteSostenido(claveSesion) : null) ?? clienteAparte();
  if (!c) return "Sin servidor no se pueden agregar cuentas.";
  if (!nickValido(nick) || !passValida(pass)) return "Usuario o contraseña incorrectos.";
  try {
    const { data, error } = await c.auth.signInWithPassword({ email: correo(nick), password: pass });
    if (error || !data.user) return "Usuario o contraseña incorrectos.";
    if (yaDentro.includes(data.user.id)) { await c.auth.signOut({ scope: "local" }); return "Esa cuenta ya está en el lobby."; }
    const r = await entrarYLeer(c, data.user.id, espejo, !sostener);
    if (sostener) {
      if (typeof r === "string") { try { await c.auth.signOut({ scope: "local" }); } catch { /* nada */ } }
      else sostenidos.registrar(espejo.id, data.user.id, claveSesion, c);
    }
    return r;
  } catch (e) { log("entrarCuentaEnAparato", e); return "No se pudo. Intenta otra vez."; }
}

const claveNueva = (slug: string) => `alv-sost-perfil-${slug}-${Math.random().toString(36).slice(2, 8)}`;
const marcarListo = async (c: SupabaseClient, sala: string) => {
  try { const r = await c.rpc("marcar_en_sala", { p_evento: sala, p_listo: true, p_gesto: null, p_a: null }); if (r.error) log("marcar_en_sala", r.error); } catch (e) { log("marcar_en_sala", e); /* el anfitrión le da listo */ }
};
const soltarSesion = async (c: SupabaseClient) => { try { await c.auth.signOut({ scope: "local" }); } catch { /* nada */ } };

/**
 * Jugador por nombre (Elías, 24 dic 2026): un perfil rápido (074) que ya existe entra al lobby y juega en este aparato, con
 * su propia sesión. «no-existe» si nadie ha creado ese nombre.
 */
export async function entrarPerfilEnAparato(nombre: string, espejo: Espejo, yaDentro: string[]): Promise<CuentaEnAparato | "no-existe" | { error: string }> {
  const slug = slugPerfil(nombre);
  if (!slug) return { error: "Escribe un nombre de 2 a 16 letras o números." };
  const claveSesion = claveNueva(slug), c = clienteSostenido(claveSesion);
  if (!c) return { error: "Sin servidor no se pueden agregar perfiles." };
  try {
    const { data, error } = await c.auth.signInWithPassword({ email: correoPerfil(slug), password: clavePerfil(slug) });
    if (error || !data.user) {
      if (error && /invalid login credentials/i.test(error.message)) return "no-existe";
      log("entrarPerfilEnAparato", error); return { error: "No se pudo. Revisa tu internet e intenta otra vez." };
    }
    if (yaDentro.includes(data.user.id)) { await soltarSesion(c); return { error: "Ese jugador ya está en el lobby." }; }
    const r = await entrarYLeer(c, data.user.id, espejo, false);
    if (typeof r === "string") { await soltarSesion(c); return { error: r }; }
    sostenidos.registrar(espejo.id, data.user.id, claveSesion, c);
    await marcarListo(c, espejo.id);
    return r;
  } catch (e) { log("entrarPerfilEnAparato", e); return { error: "No se pudo. Intenta otra vez." }; }
}

/** Crea el perfil de un jugador nuevo (solo su nombre), le guarda su figura y lo mete al lobby. «existe» si el nombre ya es de alguien. */
export async function crearPerfilEnAparato(nombre: string, figura: FiguraV2 | null, espejo: Espejo): Promise<CuentaEnAparato | "existe" | { error: string }> {
  const limpio = nombreLimpio(nombre), slug = slugPerfil(limpio), FALLO = { error: "No se pudo crear el perfil. Intenta otra vez." };
  if (!slug || limpio.length > 20) return { error: "Escribe un nombre de 2 a 16 letras o números." };
  const claveSesion = claveNueva(slug), c = clienteSostenido(claveSesion);
  if (!c) return { error: "Sin servidor no se pueden crear perfiles." };
  try {
    const { data, error } = await c.auth.signUp({ email: correoPerfil(slug), password: clavePerfil(slug) });
    if (error || !data.user || !data.session) {
      if (error && /registered|exists/i.test(error.message)) return "existe";
      log("crearPerfilEnAparato", error ?? "sin sesión"); return FALLO;
    }
    const r = await c.rpc("crear_perfil_rapido", { p_nombre: limpio });
    if (r.error) { log("crear_perfil_rapido", r.error); await soltarSesion(c); return FALLO; }
    const h = figura ? haciaBase(figura) : null;
    if (h?.tipo === "subir") {
      const g = await c.from("figuras_jugador").upsert([{ jugador: data.user.id, capsula: 1, nombre: limpio.slice(0, 24), figura: h.figura, actualizado: new Date().toISOString() }], { onConflict: "jugador,capsula" });
      if (g.error) log("figura del perfil", g.error); else await c.rpc("activar_capsula", { p_capsula: 1 });
    }
    const dentro = await entrarYLeer(c, data.user.id, espejo, false);
    if (typeof dentro === "string") { await soltarSesion(c); return { error: dentro }; }
    sostenidos.registrar(espejo.id, data.user.id, claveSesion, c);
    await marcarListo(c, espejo.id);
    return { ...dentro, figura: dentro.figura ?? figura };
  } catch (e) { log("crearPerfilEnAparato", e); return FALLO; }
}

/**
 * Modo Fiesta: mete al lobby el grupo fijo de la laptop (tools/fiesta/servidor.mjs, /fiesta/grupo; Elías, 28 nov). Cada
 * cuenta entra con su propia sesión, queda lista y este aparato juega por ella (como un personaje rápido). Devuelve
 * cuántas entraron. Solo funciona con la sesión de un administrador.
 */
export async function traerGrupoFiesta(sala: Espejo, yaDentro: string[]): Promise<number> {
  if (!cliente) return 0;
  const llave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  const token = (await cliente.auth.getSession()).data.session?.access_token;
  if (!token || !llave) return 0;
  let cuentas: { id: string; nombre: string; access_token: string; refresh_token: string }[] = [];
  try {
    const r = await fetch(`${location.origin}/fiesta/grupo`, { method: "POST", headers: { authorization: `Bearer ${token}`, apikey: llave } });
    if (!r.ok) return 0;
    const d = await r.json() as { cuentas?: typeof cuentas };
    cuentas = Array.isArray(d.cuentas) ? d.cuentas : [];
  } catch (e) { log("grupo fiesta", e); return 0; }
  let n = 0;
  for (const g of cuentas) {
    if (yaDentro.includes(g.id) || typeof g.access_token !== "string" || typeof g.refresh_token !== "string") continue;
    const claveSesion = `alv-sost-grupo-${g.id.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`;
    const c = clienteSostenido(claveSesion);
    if (!c) return n;
    try {
      const s = await c.auth.setSession({ access_token: g.access_token, refresh_token: g.refresh_token });
      if (s.error) { log("grupo sesión", s.error); continue; }
      const u = await c.rpc("unirse_evento", { p_codigo: sala.codigo });
      if (u.error) { log("grupo unirse", u.error); try { await c.auth.signOut({ scope: "local" }); } catch { /* nada */ } if (/llena/.test(u.error.message)) break; continue; }
      sostenidos.registrar(sala.id, g.id, claveSesion, c);
      try { const r = await c.rpc("marcar_en_sala", { p_evento: sala.id, p_listo: true, p_gesto: null, p_a: null }); if (r.error) log("marcar_en_sala", r.error); } catch (e) { log("marcar_en_sala", e); /* el anfitrión le da listo */ }
      n++;
    } catch (e) { log("grupo fiesta", e); }
  }
  return n;
}

/** El siguiente UsuarioN libre. Sin la 057 (pantalla de acceso, sin sesión) no se puede preguntar: se usa un número al azar. */
async function numeroLibre(): Promise<number> {
  try {
    const sig = await cliente!.rpc("siguiente_usuario");
    if (!sig.error && typeof sig.data === "number") return sig.data;
    log("siguiente_usuario", sig.error);
  } catch (e) { log("siguiente_usuario", e); }
  return 10000 + (crypto.getRandomValues(new Uint32Array(1))[0]! % 90000);
}

export interface MiCuentaRapida { usuario: string; clave: string; codigo: string }

/**
 * «Entrar sin cuenta» en la pantalla de acceso (Elías, 27 nov): crea una cuenta UsuarioN con contraseña aleatoria y código
 * de recuperación, y la deja abierta en este aparato. Ya no hay entradas sin historial. Devuelve los datos o un mensaje.
 */
export async function crearMiCuentaRapida(apodo: string): Promise<MiCuentaRapida | string> {
  const limpio = apodo.replace(/\s+/g, " ").trim();
  if (limpio.length < 2 || limpio.length > 20) return "El apodo va de 2 a 20 letras.";
  if (!cliente || !hayNube) return "Sin servidor no se pueden crear cuentas.";
  const FALLO = "No se pudo crear tu cuenta. Intenta otra vez.";
  const primero = await numeroLibre();
  const clave = claveAleatoria();
  for (let n = primero, intento = 0; intento < 5; n++, intento++) {
    const nick = `usuario${n}`;
    try {
      const { data, error } = await cliente.auth.signUp({ email: correo(nick), password: clave });
      if (error || !data.user || !data.session) { if (error && /registered|exists/i.test(error.message)) continue; log("crearMiCuentaRapida", error ?? "sin sesión"); return FALLO; }
      const r = await cliente.rpc("crear_cuenta_rapida", { p_apodo: limpio });
      if (r.error || typeof r.data !== "string") { log("crear_cuenta_rapida", r.error); await cliente.auth.signOut({ scope: "local" }); return FALLO; }
      fijarUsuario(nick);
      return { usuario: `Usuario${n}`, clave, codigo: r.data };
    } catch (e) { log("crearMiCuentaRapida", e); return FALLO; }
  }
  return FALLO;
}

/** Olvidó la contraseña de su personaje rápido: usuario + código de recuperación + contraseña nueva (función recuperar-cuenta). */
export async function recuperarCuenta(usuario: string, codigo: string, clave: string): Promise<string | null> {
  if (!cliente) return "Sin servidor no se puede.";
  const cod = codigo.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!nickValido(usuario) || cod.length !== 12) return "Revisa tu usuario y tu código (12 letras y números).";
  if (!passValida(clave)) return "La contraseña nueva va de 8 a 72 caracteres.";
  try {
    const { error } = await cliente.functions.invoke("recuperar-cuenta", { body: { usuario: usuario.trim().toLowerCase(), codigo: cod, clave } });
    if (error) { log("recuperarCuenta", error); return "No se pudo. Revisa tu usuario y tu código."; }
    return null;
  } catch (e) { log("recuperarCuenta", e); return "No se pudo. Revisa tu usuario y tu código."; }
}

// ---------- Personajes que juegan en el celular del anfitrión (sala en línea, Elías 27 nov) ----------
// «Si lo creé y no entra con su usuario, que se quede para jugar en mi celular; si no, que entre con el suyo.»
// El celular del anfitrión guarda la sesión de cada personaje rápido que creó en esa sala (solo en esta pestaña) y, cuando le
// toca y no está en su propio celular, manda sus jugadas con SU sesión: el servidor sigue sabiendo quién contesta.
interface Registro { sala: string; jugadores: { id: string; clave: string }[] }
const REGISTRO = "alv-sostenidos";
const clientes = new Map<string, SupabaseClient>();
let enMano = "";
const leerRegistro = (): Registro | null => { try { return JSON.parse(sessionStorage.getItem(REGISTRO) ?? "null") as Registro | null; } catch { return null; } };
const guardarRegistro = (r: Registro | null) => { try { if (r) sessionStorage.setItem(REGISTRO, JSON.stringify(r)); else sessionStorage.removeItem(REGISTRO); } catch { /* sin almacenamiento */ } };

export const sostenidos = {
  registrar(sala: string, id: string, clave: string, c: SupabaseClient) {
    const r = leerRegistro();
    const base: Registro = r && r.sala === sala ? r : { sala, jugadores: [] };
    if (!base.jugadores.some(j => j.id === id)) base.jugadores.push({ id, clave });
    guardarRegistro(base); clientes.set(id, c);
  },
  /** Ids de los personajes que este celular sostiene en la sala. */
  de(sala: string): string[] { const r = leerRegistro(); return r && r.sala === sala ? r.jugadores.map(j => j.id) : []; },
  /** Cliente con la sesión del personaje (se rearma tras recargar la página). */
  cliente(id: string): SupabaseClient | null {
    const ya = clientes.get(id); if (ya) return ya;
    const j = leerRegistro()?.jugadores.find(x => x.id === id); if (!j) return null;
    const c = clienteSostenido(j.clave); if (c) clientes.set(id, c);
    return c;
  },
  /** Deja de jugar por él en este celular (lo sacaron de la sala). */
  async soltar(id: string) {
    const c = sostenidos.cliente(id);
    if (c) try { await c.auth.signOut({ scope: "local" }); } catch { /* nada */ }
    clientes.delete(id); if (enMano === id) enMano = "";
    const r = leerRegistro(); if (r) guardarRegistro({ ...r, jugadores: r.jugadores.filter(j => j.id !== id) });
  },
  /** Se cerró la sala: suelta a todos. */
  async soltarTodos() { for (const id of (leerRegistro()?.jugadores ?? []).map(j => j.id)) await sostenidos.soltar(id); guardarRegistro(null); },
  /**
   * El anfitrión le cambia la figura a un personaje que juega en su aparato (Elías, 28 nov: «jugar solo con mi compu y
   * cambiarles ahí los personajes»). Se guarda en la cápsula activa de SU cuenta, con su sesión. false si no se pudo.
   */
  async cambiarFigura(id: string, figura: FiguraV2 | null): Promise<boolean> {
    const c = sostenidos.cliente(id);
    if (!c || !figura) return false;
    const h = haciaBase(figura);
    if (h.tipo !== "subir") return false;
    try {
      const act = await c.from("figuras_jugador").select("capsula, nombre").eq("jugador", id).eq("activa", true).maybeSingle();
      const capsula = typeof act.data?.capsula === "number" ? act.data.capsula : 1;
      const nombre = typeof act.data?.nombre === "string" && act.data.nombre ? act.data.nombre : "Mi figura";
      const g = await c.from("figuras_jugador").upsert([{ jugador: id, capsula, nombre, figura: h.figura, actualizado: new Date().toISOString() }], { onConflict: "jugador,capsula" });
      if (g.error) { log("cambiarFigura", g.error); return false; }
      const a = await c.rpc("activar_capsula", { p_capsula: capsula });
      if (a.error) log("cambiarFigura activar", a.error);
      return true;
    } catch (e) { log("cambiarFigura", e); return false; }
  },
  /** Quién tiene el celular del anfitrión en este momento ("" = el anfitrión). */
  pasarA(id: string) { enMano = id && (esInvitado(id) || sostenidos.cliente(id)) ? id : ""; },
  enMano: () => enMano,
};
