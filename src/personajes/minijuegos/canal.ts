// Canal entre la TV y los celulares del prototipo de Mini-Juegos (zona aparte).
// Dos transportes con el mismo contrato:
// - WebSocket a la PC (Codex D8, herramientas-locales/sala-ws.mjs): por omisión; es el que sirve para celulares y TV
//   reales. El servidor pone el remitente, asigna al anfitrión y entrega lo que va «para» alguien solo a esa conexión.
// - Pestañas (BroadcastChannel, ?canal=pestanas): solo para pruebas en un mismo navegador; aquí el remitente lo pone
//   el propio mensaje, así que NO sirve para nada que deba ser secreto ni para saber quién es el anfitrión.
// Ambos aceptan latencia simulada al mandar (?lat=ms&jit=ms&perdida=0..1). Lo que llega de otro aparato no es confiable: `leer` revisa el sobre y `validar` el contrato de cada tipo;
// lo inválido se descarta sin lanzar excepciones (Codex O3).

import { azarCorto, crearDirecto, crearFiltro, type Directo } from "../../servicios/directo";

export interface Mensaje { de: string; tipo: string; d: Record<string, unknown> }
export interface Canal {
  enviar: (tipo: string, d?: Record<string, unknown>) => void;
  cerrar: () => void;
  /** Quién soy: en WebSocket lo dice el servidor al conectar («bienvenida»); en pestañas, el id local. */
  yo: () => string;
  tipo: "ws" | "pestanas" | "nube";
}
export interface Red { lat: number; jit: number; perdida: number }

export const TV = "tv";
export const ahora = () => performance.timeOrigin + performance.now();

export function redDeUrl(q: URLSearchParams): Red {
  const n = (k: string, def: number, max: number) => Math.max(0, Math.min(max, Number(q.get(k) ?? def) || 0));
  return { lat: n("lat", 0, 2000), jit: n("jit", 0, 1000), perdida: n("perdida", 0, 0.9) };
}

/** Revisa el sobre: remitente y tipo cortos, datos objeto plano y sin textos enormes. Nunca lanza. */
export function leer(crudo: unknown): Mensaje | null {
  try {
    if (!crudo || typeof crudo !== "object") return null;
    const m = crudo as { de?: unknown; tipo?: unknown; d?: unknown };
    if (typeof m.de !== "string" || !m.de || m.de.length > 40 || typeof m.tipo !== "string" || m.tipo.length > 20) return null;
    const d = m.d && typeof m.d === "object" && !Array.isArray(m.d) ? (m.d as Record<string, unknown>) : {};
    if (JSON.stringify(d).length > 20000) return null; // también falla (y se descarta) con datos circulares o BigInt
    return { de: m.de, tipo: m.tipo, d };
  } catch { return null; }
}

// ---------- Contrato de cada tipo ----------
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const ent = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e9 ? v : null);
const txt = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : null);
const BOTONES = new Set(["saltar", "golpe", "patada", "festejo", "agarrar", "poder", "poder2", "fijar", "nofijar"]);
const ACCIONES = new Set(["ronda", "revelar", "ocultar", "perdio", "puntos", "castigo", "reto", "escenario"]);
/** Lo que el mando puede hacer en las opciones de la pantalla (al terminar, en pausa y al cargar). */
const MENU = new Set(["arr", "aba", "izq", "der", "x", "o", "start"]);
const GESTOS = new Set(["saludo", "festejo", "derrota", "especial"]);
const id40 = (v: unknown) => (typeof v === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : null);

/**
 * Lo que manda un celular a la TV, ya limpio, o null si no cumple. Todos llevan `n` (número creciente por celular).
 * - hola {nombre, personaje} · ping {t0} · adios · empezar · otra · cerrar (el anfitrión saca a todos)
 * - salto {pid, s, inc}: pid = partida; s = hora del toque en el reloj de la TV; inc = incertidumbre del reloj (ms)
 * - corre {pid, s, inc, a}: a = aprieta | suelta | latido (Alto total)
 * - mando {x, z, c?} en [-1, 1]; c: 1 mientras se cubre · boton {b}; agarrar y fijar aceptan hacia dónde {x, z}
 * - Sala de Físico: fx {a, id?, n?, c?} (acción del anfitrión; la TV revisa que sea el anfitrión) · gesto {g} (anima a
 *   su propio personaje) · acepta {si} (respuesta a un castigo o reto de contacto) · pausa {si} (solo cuenta la del anfitrión)
 */
export function validarDeCelular(m: Mensaje): Record<string, unknown> | null {
  if (m.de === TV) return null;
  const d = m.d, n = ent(d.n);
  if (n === null) return null;
  switch (m.tipo) {
    case "hola": {
      const nombre = txt(d.nombre, 40), personaje = txt(d.personaje, 40);
      if (nombre === null || personaje === null) return null;
      // cuenta (opcional): id de la cuenta de ALV del celular, para la XP desde la sala (049). El servidor la revisa.
      const cuenta = typeof d.cuenta === "string" && /^[0-9a-f-]{36}$/i.test(d.cuenta) ? d.cuenta : null;
      return { n, nombre, personaje, ...(cuenta ? { cuenta } : {}), ...(d.manda === true ? { manda: true } : {}) };
    }
    case "ping": { const t0 = num(d.t0); return t0 !== null ? { n, t0 } : null; }
    // adios {va}: se fue a propósito (con «Salir»); sin `va` se cayó y la TV lo espera.
    case "adios": return d.va === true ? { n, va: true } : { n };
    case "otra": case "cerrar": return { n };
    // empezar: en ALVacío el anfitrión elige modalidad (solos o equipos).
    case "empezar": { const e = txt(d.escenario, 12);
      return { n, ...(d.modalidad === "solos" || d.modalidad === "equipos" || d.modalidad === "parejas" ? { modalidad: d.modalidad } : {}), ...(e && /^[a-z]{3,12}$/.test(e) ? { escenario: e } : {}) }; }
    // ALVacío por equipos: con quién quiere ir (0 a 3).
    case "equipo": return Number.isInteger(d.e) && (d.e as number) >= 0 && (d.e as number) <= 3 ? { n, e: d.e } : null;
    case "salto": {
      const pid = txt(d.pid, 20), s = num(d.s), inc = num(d.inc);
      if (!pid || s === null || inc === null || inc < 0) return null;
      if (d.b === undefined) return { n, pid, s, inc };
      // b (Martillazo): cuál de los cuatro botones apretó.
      const b = txt(d.b, 1); return b && "abxy".includes(b) ? { n, pid, s, inc, b } : null;
    }
    case "corre": {
      const pid = txt(d.pid, 20), s = num(d.s), inc = num(d.inc), a = txt(d.a, 10);
      return pid !== null && s !== null && inc !== null && inc >= 0 && a !== null && ["aprieta", "suelta", "latido"].includes(a)
        ? { n, pid, s, inc, a } : null;
    }
    case "mando": {
      const x = num(d.x), z = num(d.z);
      return x !== null && z !== null && Math.abs(x) <= 1.5 && Math.abs(z) <= 1.5 ? { n, x, z, ...(d.c === 1 ? { c: 1 } : {}) } : null;
    }
    case "boton": {
      const b = txt(d.b, 10);
      if (!b || !BOTONES.has(b)) return null;
      if (d.x === undefined && d.z === undefined) return { n, b };
      if (b !== "agarrar" && b !== "fijar") return null;
      const x = num(d.x), z = num(d.z);
      return x !== null && z !== null && Math.abs(x) <= 1 && Math.abs(z) <= 1 ? { n, b, x, z } : null;
    }
    case "fx": {
      const a = txt(d.a, 12);
      if (!a || !ACCIONES.has(a)) return null;
      const fuera: Record<string, unknown> = { n, a };
      if (d.id !== undefined) { const id = id40(d.id); if (!id) return null; fuera.id = id; }
      if (d.n2 !== undefined) { const v = num(d.n2); if (v === null || !Number.isInteger(v) || Math.abs(v) > 10) return null; fuera.n2 = v; }
      if (d.c !== undefined) { const c = id40(d.c); if (!c) return null; fuera.c = c; }
      return fuera;
    }
    case "gesto": { const g = txt(d.g, 12); return g && GESTOS.has(g) ? { n, g } : null; }
    // menu {b}: moverse y elegir en las opciones de la pantalla (la TV revisa que sea el anfitrión).
    case "menu": { const b = txt(d.b, 5); return b && MENU.has(b) ? { n, b } : null; }
    // Movimiento de sus sets (rueda, 2ª página): «<set>-<mov>»; la TV revisa que el personaje lo tenga.
    case "mov": { const m = txt(d.m, 32); return m && /^[a-z0-9]+-[a-z0-9-]+$/.test(m) ? { n, m } : null; }
    case "acepta": return typeof d.si === "boolean" ? { n, si: d.si } : null;
    // pausa {si}: el anfitrión pausa o reanuda la partida (la TV revisa que sea el anfitrión).
    case "pausa": return typeof d.si === "boolean" ? { n, si: d.si } : null;
    default: return null;
  }
}

/** El celular solo le cree a la TV: cualquier otro remitente se ignora. */
export function deLaTv(m: Mensaje): boolean { return m.de === TV; }

/** Descarta repetidos y atrasados: por remitente, solo pasa un `n` mayor que el último visto. */
export function crearSecuencias() {
  const ultimo = new Map<string, number>();
  return {
    nueva(de: string, n: number): boolean {
      const u = ultimo.get(de);
      if (u !== undefined && n <= u) return false;
      ultimo.set(de, n);
      return true;
    },
    /** Borra lo de ese remitente con todos sus tipos (`de` y `de|tipo`): un celular recargado empieza en 1 (Codex W2). */
    olvidar(de: string) { for (const k of [...ultimo.keys()]) if (k === de || k.startsWith(de + "|")) ultimo.delete(k); },
  };
}

/** Lo que espera a que vuelva la conexión. De la palanca y del estado solo sirve el último: los viejos llegaban todos juntos al volver. */
export function encolar<T>(cola: { tipo: string; x: T }[], tipo: string, x: T) {
  const i = tipo === "mando" || tipo === "estado" ? cola.findIndex(y => y.tipo === tipo) : -1;
  if (i >= 0) cola.splice(i, 1);
  if (cola.length < 50) cola.push({ tipo, x });
}

/** Abre el canal de la sala. La latencia simulada se aplica al mandar (cada lado la suya). */
export function abrirCanal(sala: string, yo: string, alMensaje: (m: Mensaje) => void, red: Red = { lat: 0, jit: 0, perdida: 0 }): Canal {
  const bc = new BroadcastChannel(`alv-minijuegos-${sala}`);
  bc.onmessage = ev => { const m = leer(ev.data); if (m && m.de !== yo) alMensaje(m); };
  let cerrado = false, n = 0;
  return {
    enviar: (tipo, d = {}) => {
      if (cerrado) return;
      const msj: Mensaje = { de: yo, tipo, d: { ...d, n: typeof d.n === "number" ? d.n : ++n } };
      if (red.perdida && Math.random() < red.perdida) return;
      const espera = red.lat + (red.jit ? (Math.random() * 2 - 1) * red.jit : 0);
      if (espera <= 0) bc.postMessage(msj);
      else setTimeout(() => { if (!cerrado) bc.postMessage(msj); }, espera);
    },
    cerrar: () => { cerrado = true; bc.close(); },
    yo: () => yo, tipo: "pestanas",
  };
}

/** Mensaje del servidor de sala (no de la TV ni de un celular). */
export const SERVIDOR = "servidor";

/**
 * Canal por WebSocket al servidor de sala. Se reconecta solo (cada 1.5 s) y guarda hasta 50 mensajes mientras tanto.
 * `llave` (solo celulares): secreto local con el que el servidor le da siempre el mismo id a ese celular.
 */
export function abrirCanalWs(url: string, alMensaje: (m: Mensaje) => void, red: Red = { lat: 0, jit: 0, perdida: 0 },
  alConexion?: (abierto: boolean, motivo?: string) => void): Canal {
  let ws: WebSocket | null = null, cerrado = false, n = 0, yo = "";
  const cola: { tipo: string; x: string }[] = [];
  const conectar = () => {
    if (cerrado) return;
    ws = new WebSocket(url);
    ws.onopen = () => { alConexion?.(true); for (const { x } of cola.splice(0)) ws!.send(x); };
    ws.onmessage = ev => {
      let crudo: unknown;
      try { crudo = JSON.parse(String(ev.data)); } catch { return; }
      const m = leer(crudo);
      if (!m) return;
      if (m.de === SERVIDOR && m.tipo === "bienvenida" && typeof m.d.yo === "string") yo = m.d.yo;
      alMensaje(m);
    };
    ws.onclose = ev => { alConexion?.(false, ev.reason || String(ev.code)); if (!cerrado && ev.code < 4000) setTimeout(conectar, 1500); };
  };
  conectar();
  const salir = (tipo: string, texto: string) => {
    if (ws && ws.readyState === 1) ws.send(texto);
    else encolar(cola, tipo, texto);
  };
  return {
    enviar: (tipo, d = {}) => {
      if (cerrado) return;
      const texto = JSON.stringify({ tipo, d: { ...d, n: typeof d.n === "number" ? d.n : ++n } });
      if (red.perdida && Math.random() < red.perdida) return;
      const espera = red.lat + (red.jit ? (Math.random() * 2 - 1) * red.jit : 0);
      if (espera <= 0) salir(tipo, texto); else setTimeout(() => { if (!cerrado) salir(tipo, texto); }, espera);
    },
    cerrar: () => { cerrado = true; ws?.close(); },
    yo: () => yo, tipo: "ws",
  };
}

/** Lo mínimo de un canal de Realtime de Supabase que usa `abrirCanalNube` (así se prueba sin la librería). */
export interface CanalRealtime {
  on(tipo: "broadcast", filtro: { event: string }, f: (m: { payload: unknown }) => void): CanalRealtime;
  on(tipo: "presence", filtro: { event: "join" | "leave" }, f: (m: { newPresences?: unknown[]; leftPresences?: unknown[] }) => void): CanalRealtime;
  subscribe(f?: (estado: string) => void): unknown;
  send(m: { type: "broadcast"; event: string; payload: unknown }): unknown;
  track(datos: Record<string, unknown>): unknown;
}
export interface ClienteRealtime {
  channel(nombre: string, op: { config: { broadcast: { self: boolean }; presence: { key: string } } }): CanalRealtime;
  removeChannel(c: CanalRealtime): unknown;
}

/** id estable del celular a partir de su llave local (FNV-1a de 48 bits; en la nube el id no es secreto). */
export function idDeLlave(llave: string): string {
  let a = 0x811c9dc5, b = 0x050c5d1f;
  for (let i = 0; i < llave.length; i++) {
    const c = llave.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c ^ (a & 0xff), 0x01000193) >>> 0;
  }
  return "c" + a.toString(16).padStart(8, "0") + (b & 0xffff).toString(16).padStart(4, "0");
}

/**
 * Canal por Realtime de Supabase (difusión + presencia), para la app publicada: no necesita la PC.
 * Imita lo que hacía el servidor de la PC: avisa «bienvenida» con mi id, «entro» y «salio» (por presencia).
 * Ojo: aquí el remitente lo pone el propio mensaje (como en pestañas). Sirve para juegos de reflejos sin secretos ni
 * premios; el anfitrión lo elige la TV (primer celular de la fila). Nada que deba ser secreto viaja por aquí.
 */
export function abrirCanalNube(cli: ClienteRealtime, sala: string, yo: string, alMensaje: (m: Mensaje) => void,
  red: Red = { lat: 0, jit: 0, perdida: 0 }, alConexion?: (abierto: boolean, motivo?: string) => void): Canal {
  let cerrado = false, listo = false, n = 0, c: CanalRealtime | null = null, vuelta = 0, reloj: ReturnType<typeof setTimeout> | undefined;
  const cola: { tipo: string; x: unknown }[] = [];
  const deServidor = (tipo: string, d: Record<string, unknown>) => { if (!cerrado) alMensaje({ de: SERVIDOR, tipo, d }); };
  const llaves = (lista: unknown[] | undefined) =>
    (lista || []).map(p => (p as { id?: unknown })?.id).filter((x): x is string => typeof x === "string" && x !== yo && x.length <= 40);
  // Si el servidor cierra el canal o se va la red, se levanta otra vez solo (Elías, 26 dic): antes el control quedaba muerto.
  const reabrir = (ms: number) => { clearTimeout(reloj); reloj = setTimeout(() => { if (!cerrado && !listo) levantar(); }, ms); };
  const levantar = () => {
    const mia = ++vuelta, viejo = c; c = null;
    if (!viejo) { abrir(); return; }
    void Promise.resolve(cli.removeChannel(viejo)).catch(() => { /* ya estaba cerrado */ }).then(() => { if (!cerrado && mia === vuelta) abrir(); });
  };
  const abrir = () => {
  const x = c = cli.channel(`alv-mj-${sala}`, { config: { broadcast: { self: false }, presence: { key: yo } } });
  x.on("broadcast", { event: "mj" }, ({ payload }) => {
    if (cerrado || c !== x) return;
    const m = leer(payload);
    if (m && m.de !== yo && m.de !== SERVIDOR) alMensaje(m);
  });
  x.on("presence", { event: "join" }, ({ newPresences }) => llaves(newPresences).forEach(id => deServidor("entro", { id })));
  x.on("presence", { event: "leave" }, ({ leftPresences }) => { if (c === x) llaves(leftPresences).forEach(id => deServidor("salio", { id })); });
  x.subscribe(estado => {
    if (cerrado || c !== x) return;
    if (estado === "SUBSCRIBED") {
      listo = true; clearTimeout(reloj);
      void x.track({ id: yo });
      deServidor("bienvenida", { yo });
      alConexion?.(true);
      for (const p of cola.splice(0)) void x.send({ type: "broadcast", event: "mj", payload: p.x });
    } else if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT" || estado === "CLOSED") { listo = false; alConexion?.(false, estado); reabrir(estado === "CLOSED" ? 1000 : 5000); }
  });
  if (!listo) reabrir(10_000);
  };
  const volver = () => { if (!listo && !(typeof document !== "undefined" && document.hidden)) reabrir(200); };
  globalThis.addEventListener?.("online", volver);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", volver);
  levantar();
  const salir = (tipo: string, p: unknown) => {
    if (listo && c) void c.send({ type: "broadcast", event: "mj", payload: p });
    else encolar(cola, tipo, p);
  };
  return {
    enviar: (tipo, d = {}) => {
      if (cerrado) return;
      const p = { de: yo, tipo, d: { ...d, n: typeof d.n === "number" ? d.n : ++n } };
      if (red.perdida && Math.random() < red.perdida) return;
      const espera = red.lat + (red.jit ? (Math.random() * 2 - 1) * red.jit : 0);
      if (espera <= 0) salir(tipo, p); else setTimeout(() => { if (!cerrado) salir(tipo, p); }, espera);
    },
    cerrar: () => {
      cerrado = true; clearTimeout(reloj); globalThis.removeEventListener?.("online", volver);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", volver);
      if (c) void cli.removeChannel(c);
    },
    yo: () => yo, tipo: "nube",
  };
}

const SEGUIDOS: ReadonlySet<string> = new Set(["mando", "estado"]);
/** Cada cuánto va el estado también por internet cuando todos están por wifi (por si alguien nuevo entra). */
export const ESTADO_NUBE_MS = 1000;
export interface CanalConDirecto extends Canal { /** Con quién hay wifi directo ahora. */ directos: () => string[] }

/**
 * El mismo canal con un camino directo por wifi encima (directo.ts). Lo de una sola vez va por los dos; la palanca, los pings y
 * el estado dejan de ir por internet mientras el wifi responda: con 13 celulares, cada palanca le llegaba a los otros 12.
 */
export function conDirecto(abrir: (alMensaje: (m: Mensaje) => void) => Canal, yo: string, alMensaje: (m: Mensaje) => void,
  alCambio?: (ids: string[]) => void, crearPar?: () => RTCPeerConnection): CanalConDirecto {
  const esTv = yo === TV, v = azarCorto(), pasa = crearFiltro(SEGUIDOS), vistos = new Map<string, number>();
  let n = 0, estadoNube = 0, soltada = true, base: Canal | null = null;
  const recibir = (m: Mensaje) => { if (pasa(m.d._v, m.d.n, m.tipo)) alMensaje(m); };
  const dir: Directo = crearDirecto({
    lado: esTv ? "pantalla" : "celular", yo, alCambio, crearPar,
    mandar: s => base?.enviar("rtc", { ...s }),
    alMensaje: (de, texto) => {
      let x: { tipo?: unknown; d?: unknown }; try { x = JSON.parse(texto); } catch { return; }
      const m = leer({ de, tipo: x?.tipo, d: x?.d }); // el remitente lo pone el enlace, no el mensaje
      if (!m || m.tipo === "rtc") return;
      vistos.set(de, Date.now()); recibir(m);
    },
  });
  base = abrir(m => {
    if (m.de === SERVIDOR) { if (m.tipo === "salio" && typeof m.d.id === "string") vistos.delete(m.d.id); alMensaje(m); return; }
    if (m.tipo === "rtc") { if (esTv ? m.d.c === m.de : m.de === TV) dir.senal(m.d); return; }
    if (esTv) { vistos.set(m.de, Date.now()); dir.oir(m.de); }
    recibir(m);
  });
  const canal = base;
  return {
    enviar: (tipo, d = {}) => {
      const x = { ...d, n: ++n, _v: v }, texto = JSON.stringify({ tipo, d: x }), para = esTv && typeof d.para === "string" ? d.para : undefined;
      // La palanca suelta (0,0) sí se asegura: perderla dejaría al personaje caminando solo.
      const quieta = tipo === "mando" && d.x === 0 && d.z === 0 && !soltada;
      if (tipo === "mando") soltada = d.x === 0 && d.z === 0;
      const rapido = tipo === "mando" && !quieta || tipo === "ping" || tipo === "pong";
      const fueron = dir.enviar(texto, para, rapido);
      if (rapido && fueron.length) return;
      if (tipo === "estado" && fueron.length) {
        const ya = Date.now(), todos = [...vistos].every(([id, t]) => ya - t > 8000 || fueron.includes(id));
        if (todos && ya - estadoNube < ESTADO_NUBE_MS) return;
        estadoNube = ya;
      }
      canal.enviar(tipo, x);
    },
    cerrar: () => { dir.cerrar(); canal.cerrar(); },
    yo: canal.yo, tipo: canal.tipo, directos: dir.sanos,
  };
}

/** Dirección del servidor de sala para esta página: el mismo aparato que sirvió la página, puerto 4200 (o ?ws=puerto). */
export function urlSala(q: URLSearchParams, sala: string, rol: "tv" | "cel", llave = ""): string {
  const puerto = /^\d{2,5}$/.test(q.get("ws") || "") ? q.get("ws") : "4200";
  const p = new URLSearchParams({ sala, rol, ...(llave ? { llave } : {}) });
  return `ws://${location.hostname}:${puerto}/?${p.toString()}`;
}

/** Número de sala corto para el prototipo (4 letras sin las que se confunden). */
export function salaNueva(azar = Math.random): string {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  return Array.from({ length: 4 }, () => L[Math.floor(azar() * L.length)]).join("");
}
