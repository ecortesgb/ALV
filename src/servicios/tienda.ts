// Tienda nueva (Maestro v1.48, enfoque A).
// - Demostración sin nube: monedas, comodines y racha viven en este navegador y la tirada se hace aquí, solo para ver la tienda.
// - Con nube: las monedas, la tirada y lo ganado son del servidor (migración 036). Sin la 036 aplicada no se puede comprar.
import { useSyncExternalStore } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { escribirCapsulas, leerCapsulas } from "../app/figura3d";
import { ponerPieza } from "../app/equiparPieza";
import { sesionAhora } from "../app/sesion";
import { COMODINES, MONEDAS_DEMO, PAGO_REPETIDA, PRECIO_CARTA, TOPE_COMODIN, sobreAlvPorId, sobrePorId } from "../content/tienda";
import type { Rareza } from "../content/rarezas";
import { ACCESORIOS, type AccesorioTienda } from "../content/accesoriosTienda";
import { CARTAS_POR_SOBRE_PERSONAJES, esLibre, PESO_PERSONAJE, precioSobrePersonajes, type PersonajeEnVenta } from "../content/personajesTienda";
import { crearAzar } from "../engine/azar";
import { RACHA_CERO, abrirSobre, claveCarta, nivelRareza, tirarSobre, type Apertura, type Carta, type CartaSobre, type Pozo, type Racha, type TipoCarta } from "../engine/sobresTienda";
import { cliente, hayNube } from "./cliente";
import { agregarPiezasDemo, cargarPiezas, piezasAhora } from "./piezas";
import { enlace } from "./enlace";

export interface EstadoTienda {
  /** Se puede comprar (en demostración sí; en la nube cuando exista la migración). */ activa: boolean;
  demo: boolean;
  monedas: number;
  comodines: Record<string, number>;
  preciosReposicion: Record<string, number>;
  catalogoPersonajes: PersonajeEnVenta[] | null;
  personajes: ReadonlySet<string>;
  /** Cartas de accesorio a la venta (058) y las que ya tiene (desbloquean esa pieza en el personalizador). */
  catalogoAccesorios: AccesorioTienda[] | null;
  accesorios: ReadonlySet<string>;
  /** Cuántas tienes de cada carta, por `tipo:id` (083). null: la nube todavía no tiene la 083 y los sobres no se venden. */
  cartas: Readonly<Record<string, number>> | null;
  racha: Racha;
  /** Cartas (`tipo:id`) y piezas ganadas que todavía no se ven en la colección. */ nuevas: Set<string>;
}
let estado: EstadoTienda = { activa: !hayNube, demo: !hayNube, monedas: 0, comodines: {}, preciosReposicion: {}, catalogoPersonajes: null,
  personajes: new Set(), catalogoAccesorios: null, accesorios: new Set(), cartas: null, racha: RACHA_CERO, nuevas: new Set() };
const oyentes = new Set<() => void>();
const fijar = (e: Partial<EstadoTienda>) => { estado = { ...estado, ...e }; oyentes.forEach(f => f()); };
/** Para la tienda en 3D, que no dibuja con React: lee el estado y se entera de los cambios. */
export const tiendaAhora = (): EstadoTienda => estado;
export const suscribirTienda = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const useTienda = () => useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f); }, () => estado);

// ---------- Demostración ----------
type Demo = { monedas: number; comodines: Record<string, number>; cartas: Record<string, number>; racha: Racha; nuevas: string[]; personajes: string[]; accesorios: string[] };
const CLAVE = (uid: string) => "alv-tienda-demo-" + (uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "local");
function leerDemo(uid: string): Demo {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE(uid)) ?? "null") as Demo | null;
    if (d && typeof d.monedas === "number") return { monedas: d.monedas, comodines: d.comodines ?? {},
      cartas: d.cartas ?? Object.fromEntries((Array.isArray(d.personajes) ? d.personajes : []).map(id => [claveCarta("personaje", id), 1])), racha: d.racha ?? RACHA_CERO,
      nuevas: d.nuevas ?? [], personajes: Array.isArray(d.personajes) ? d.personajes : [],
      accesorios: Array.isArray(d.accesorios) ? d.accesorios : [] };
  } catch { /* nada */ }
  return { monedas: MONEDAS_DEMO, comodines: {}, cartas: {}, racha: RACHA_CERO, nuevas: [], personajes: [], accesorios: [] };
}
function escribirDemo(uid: string, d: Demo) { try { localStorage.setItem(CLAVE(uid), JSON.stringify(d)); } catch { /* sin espacio */ } }
const desdeDemo = (d: Demo): Partial<EstadoTienda> => ({ monedas: d.monedas, comodines: d.comodines, cartas: d.cartas, racha: d.racha, nuevas: new Set(d.nuevas), personajes: new Set(d.personajes), accesorios: new Set(d.accesorios) });

export async function cargarPersonajesTienda() {
  const uid = sesionAhora().uid;
  if (!hayNube) { const d = leerDemo(uid); fijar({ personajes: new Set(d.personajes), catalogoAccesorios: [...ACCESORIOS], accesorios: new Set(d.accesorios) }); return; }
  const { data, error } = await cliente!.rpc("estado_personajes_tienda");
  if (uid !== sesionAhora().uid) return;
  const resultado = !error && data as { catalogo: PersonajeEnVenta[]; personajes: string[]; accesorios?: AccesorioTienda[]; mis_accesorios?: string[] } | null;
  fijar({ catalogoPersonajes: resultado ? resultado.catalogo : null, personajes: new Set(resultado ? resultado.personajes : []),
    // Sin la 058 no vienen: la venta de accesorios y los sobres nuevos no se muestran.
    catalogoAccesorios: resultado && resultado.accesorios ? resultado.accesorios : null, accesorios: new Set(resultado ? resultado.mis_accesorios ?? [] : []) });
}

/** Las cartas que tienes (083). Sin ella aplicada, null. */
async function cargarCartas() {
  if (!hayNube) return; // la demostración las trae desdeDemo
  const uid = sesionAhora().uid;
  const { data, error } = await (cliente! as unknown as { rpc: (f: string) => PromiseLike<{ data: unknown; error: unknown }> }).rpc("mis_cartas");
  if (uid !== sesionAhora().uid) return;
  fijar({ cartas: error || !Array.isArray(data) ? null
    : Object.fromEntries((data as { tipo: TipoCarta; carta: string; cantidad: number }[]).map(c => [claveCarta(c.tipo, c.carta), c.cantidad])) });
}

/** Lee el saldo y lo ganado. Llamar al abrir la tienda. */
export async function cargarTienda(): Promise<void> {
  await Promise.all([cargarPiezas(), cargarPersonajesTienda(), cargarCartas()]);
  if (!hayNube) {
    fijar({ activa: true, demo: true, preciosReposicion: Object.fromEntries(COMODINES.map(c => [c.id, c.reposicion])), ...desdeDemo(leerDemo(sesionAhora().uid)) });
    return;
  }
  try {
    const { data, error } = await cliente!.rpc("estado_tienda");
    if (error) { fijar({ activa: false, demo: false, preciosReposicion: {} }); return; }
    const fila = (data as { monedas: number; sin_epica: number; sin_legendaria: number; comodines: Record<string, number> }[] | null)?.[0];
    fijar({
      activa: true, demo: false, monedas: fila?.monedas ?? 0, comodines: fila?.comodines ?? {},
      racha: { sinEpica: fila?.sin_epica ?? 0, sinLegendaria: fila?.sin_legendaria ?? 0 },
    });
    const { data: precios } = await cliente!.from("comodines_tienda").select().eq("activo", true);
    fijar({ preciosReposicion: Object.fromEntries((precios ?? []).flatMap(c =>
      typeof c.precio_reposicion === "number" ? [[c.id, c.precio_reposicion]] : [])) });
  } catch (e) { console.error("cargarTienda", e); fijar({ activa: false, demo: false, preciosReposicion: {} }); }
}

/** Comprar un traje también da su carta, si no la tenías (en la nube lo hace la 083). */
const conCompradas = (mias: Readonly<Record<string, number>>, compradas: readonly { id: string }[]) =>
  ({ ...Object.fromEntries(compradas.map(c => [claveCarta("personaje", c.id), 1])), ...mias });

export async function comprarPersonajes(modo: "sobre" | "carta", destino: string, precio: number,
  catalogoDemo: readonly PersonajeEnVenta[]): Promise<Apertura | string> {
  const uid = sesionAhora().uid;
  let cartas: Extract<Carta, { tipo: "personaje" }>[];
  if (estado.demo) {
    const d = leerDemo(uid), adquiridos = new Set(d.personajes);
    const lista = catalogoDemo.filter(x => (modo === "sobre" ? x.saga === destino : x.id === destino) && !adquiridos.has(x.id));
    if (!lista.length) return "Ya no quedan personajes disponibles.";
    if (precio !== (modo === "sobre" ? precioSobrePersonajes(lista.length) : lista[0]!.precio)) return "El precio cambió. Revisa el saldo y vuelve a intentar.";
    if (d.monedas < precio) return "No te alcanzan las monedas.";
    const cantidad = modo === "sobre" ? Math.min(CARTAS_POR_SOBRE_PERSONAJES, lista.length) : 1;
    cartas = Array.from({ length: cantidad }, () => {
      let tiro = Math.random() * lista.reduce((suma, c) => suma + PESO_PERSONAJE[c.rareza], 0);
      const i = lista.findIndex(c => (tiro -= PESO_PERSONAJE[c.rareza]) < 0);
      const [c] = lista.splice(i, 1);
      return { tipo: "personaje", id: c!.id, rareza: c!.rareza };
    });
    const nuevo = { ...d, monedas: d.monedas - precio, personajes: [...d.personajes, ...cartas.map(c => c.id)], cartas: conCompradas(d.cartas, cartas) };
    escribirDemo(uid, nuevo);
    fijar(desdeDemo(nuevo));
  } else {
    if (!estado.catalogoPersonajes || !cliente) return "La venta de personajes todavía no está activa.";
    const datos = { p_modo: modo, p_destino: destino, p_precio: precio, p_pedido: crypto.randomUUID() };
    let r = await cliente.rpc("comprar_personajes", datos);
    if (r.error && /fetch|network|failed/i.test(r.error.message)) r = await cliente.rpc("comprar_personajes", datos);
    if (uid !== sesionAhora().uid) return "Cambió la sesión.";
    if (r.error) {
      if (/precio|disponibles/.test(r.error.message)) { await cargarPersonajesTienda(); return "Cambió la disponibilidad. Revisa la colección."; }
      return r.error.message.includes("saldo") ? "No te alcanzan las monedas." : "No se pudo completar la compra.";
    }
    const compra = r.data as { cartas: typeof cartas; monedas: number };
    cartas = compra.cartas;
    fijar({ monedas: compra.monedas, personajes: new Set([...estado.personajes, ...cartas.map(c => c.id)]), cartas: estado.cartas && conCompradas(estado.cartas, cartas) });
  }
  return comoApertura(cartas);
}

/** Una carta suelta al precio de su rareza. Solo en demostración: en la nube hace falta la función del servidor, que aún no existe. */
export function comprarCartaDemo(tipo: "personaje" | "coleccionable" | "comodin", id: string, rareza: Rareza): string | null {
  if (!estado.demo) return "Las cartas sueltas llegan muy pronto.";
  const uid = sesionAhora().uid, d = leerDemo(uid), precio = PRECIO_CARTA[rareza], comodin = tipo === "comodin", clave = tipo === "comodin" ? "" : claveCarta(tipo, id);
  if (comodin ? (d.comodines[id] ?? 0) >= TOPE_COMODIN : (d.cartas[clave] ?? 0) > 0) return comodin ? `Ya tienes ${TOPE_COMODIN} copias, el máximo.` : "Esa carta ya es tuya.";
  if (d.monedas < precio) return `Te faltan ${precio - d.monedas} monedas.`;
  const nuevo: Demo = { ...d, monedas: d.monedas - precio, ...(comodin ? { comodines: { ...d.comodines, [id]: (d.comodines[id] ?? 0) + 1 } } : { cartas: { ...d.cartas, [clave]: 1 }, nuevas: [...new Set([...d.nuevas, clave])] }),
    personajes: tipo === "personaje" && !esLibre(id) ? [...new Set([...d.personajes, id])] : d.personajes };
  escribirDemo(uid, nuevo); fijar(desdeDemo(nuevo)); return null;
}
export async function reponerComodin(id: string): Promise<string | null> {
  const precio = estado.preciosReposicion[id];
  if (!precio) return "Esta carta todavía no está disponible.";
  if (estado.demo) {
    const uid = sesionAhora().uid, d = leerDemo(uid);
    if ((d.comodines[id] ?? 0) >= TOPE_COMODIN) return `Ya tienes ${TOPE_COMODIN} copias, el máximo.`;
    if (d.monedas < precio) return `Te faltan ${precio - d.monedas} monedas.`;
    const nuevo = { ...d, monedas: d.monedas - precio, comodines: { ...d.comodines, [id]: (d.comodines[id] ?? 0) + 1 } };
    escribirDemo(uid, nuevo);
    fijar(desdeDemo(nuevo));
    return null;
  }
  const pedido = crypto.randomUUID();
  const parametros = { p_comodin: id, p_pedido: pedido };
  let r = await cliente!.rpc("reponer_comodin", parametros);
  if (r.error && /fetch|network|failed/i.test(r.error.message)) r = await cliente!.rpc("reponer_comodin", parametros);
  if (r.error) {
    const m = r.error.message;
    if (m.includes("saldo")) return "No te alcanzan las monedas.";
    if (m.includes("tope")) return `Ya tienes ${TOPE_COMODIN} copias, el máximo.`;
    if (m.includes("copias")) return "Todavía tienes copias de esta carta."; // sin la 058
    if (m.includes("sobre")) return "Primero consigue la carta en un sobre."; // sin la 058
    return "No se pudo comprar la carta. Intenta otra vez.";
  }
  const d = r.data as { monedas: number; cantidad: number };
  fijar({ monedas: d.monedas, comodines: { ...estado.comodines, [id]: d.cantidad } });
  return null;
}

/** ¿Ya se pueden jugar las 26 cartas nuevas? En la nube, cuando el servidor las tenga activas; en la demostración, siempre. */
export const conCartasNuevas = () => estado.demo || "magnetico" in estado.preciosReposicion;

/** Dónde y con qué cuenta se usa el comodín. Sin `cliente`, la sesión de este aparato. `espejo`: lobby de un solo aparato. */
export interface DondeComodin { partida: string; cliente?: SupabaseClient | null; espejo?: string | null }
export interface Inventario { monedas: number; comodines: Record<string, number>; precios: Record<string, number> }

/** Colección y monedas de otra cuenta que juega en este aparato (su propia sesión). */
export async function inventarioDe(c: SupabaseClient): Promise<Inventario | null> {
  try {
    const [{ data, error }, { data: precios }] = await Promise.all([c.rpc("estado_tienda"), c.from("comodines_tienda").select().eq("activo", true)]);
    if (error) return null;
    const fila = (data as { monedas: number; comodines: Record<string, number> }[] | null)?.[0];
    return { monedas: fila?.monedas ?? 0, comodines: fila?.comodines ?? {},
      precios: Object.fromEntries((precios ?? []).flatMap(x => typeof x.precio_reposicion === "number" ? [[x.id, x.precio_reposicion]] : [])) };
  } catch (e) { console.error("inventarioDe", e); return null; }
}

/**
 * Usa un comodín de la colección en la partida (Maestro v1.72). Si no quedan copias y `comprar`, lo paga con monedas
 * al precio de reposición y se usa de una vez, aunque nunca haya salido en un sobre. En línea, el servidor descuenta o
 * cobra y escribe la jugada en un solo paso; en un solo aparato descuenta o cobra y la jugada la escribe el teléfono.
 * Devuelve el inventario nuevo de esa carta, o el mensaje para el jugador.
 */
export async function usarComodin(d: DondeComodin, comodin: string, comprar: boolean): Promise<{ monedas: number; cantidad: number } | string> {
  const accion = crypto.randomUUID();
  if (estado.demo && !d.cliente) {
    const uid = sesionAhora().uid, x = leerDemo(uid), tengo = x.comodines[comodin];
    const precio = estado.preciosReposicion[comodin] ?? 0;
    let nuevo: Demo;
    if (tengo && tengo > 0) nuevo = { ...x, comodines: { ...x.comodines, [comodin]: tengo - 1 } };
    else if (!comprar) return "Ya no te quedan copias.";
    else if (x.monedas < precio) return `Te faltan ${precio - x.monedas} monedas.`;
    else nuevo = { ...x, monedas: x.monedas - precio, comodines: { ...x.comodines, [comodin]: 0 } };
    if (!(await enlace.enviar(d.partida, accion, "comodin", { carta: comodin }))) return "No se pudo usar. Intenta otra vez.";
    if (comodin === "anillos") nuevo = { ...nuevo, monedas: nuevo.monedas + 3 }; // en la nube las paga el servidor
    escribirDemo(uid, nuevo);
    fijar(desdeDemo(nuevo));
    return { monedas: nuevo.monedas, cantidad: nuevo.comodines[comodin] ?? 0 };
  }
  const c = d.cliente ?? cliente;
  if (!c) return "No se pudo usar. Intenta otra vez.";
  const [fn, parametros] = d.espejo
    ? ["usar_comodin_aparato", { p_espejo: d.espejo, p_accion: accion, p_comodin: comodin, p_comprar: comprar }] as const
    : ["usar_comodin", { p_partida: d.partida, p_accion: accion, p_comodin: comodin, p_comprar: comprar }] as const;
  let r = await c.rpc(fn, parametros);
  if (r.error && /fetch|network|failed/i.test(r.error.message)) r = await c.rpc(fn, parametros);
  if (r.error) {
    const m = r.error.message;
    console.warn("[tienda] usarComodin", r.error);
    if (m.includes("saldo")) return "No te alcanzan las monedas.";
    if (m.includes("copias")) return "Ya no te quedan copias.";
    return "No se pudo usar. Intenta otra vez.";
  }
  const res = r.data as { monedas: number; cantidad: number };
  // Un solo aparato: ya se pagó; la jugada va a la partida del teléfono.
  if (d.espejo && !(await enlace.enviar(d.partida, accion, "comodin", { carta: comodin }))) return "No se pudo usar. Intenta otra vez.";
  if (c === cliente) fijar({ monedas: res.monedas, comodines: { ...estado.comodines, [comodin]: res.cantidad } });
  return res;
}

/** Nube: el servidor cobra, tira y entrega (abrir_sobre de la 036). Un reintento con el mismo pedido no cobra dos veces. */
async function abrirEnNube(id: string): Promise<Apertura | string> {
  const pedido = crypto.randomUUID();
  let r = await cliente!.rpc("abrir_sobre", { p_sobre: id, p_pedido: pedido });
  if (r.error && /fetch|network|Failed/i.test(r.error.message)) r = await cliente!.rpc("abrir_sobre", { p_sobre: id, p_pedido: pedido });
  if (r.error) {
    console.error("abrir_sobre", r.error.message);
    const m = r.error.message;
    return m.includes("saldo") ? "No te alcanzan las monedas." : m.includes("ya tienes todo") ? "¡Ya tienes todo lo de este sobre!" : "No se pudo abrir el sobre. Intenta otra vez.";
  }
  const d = r.data as { cartas: Carta[]; mejor: Apertura["mejor"]; racha: Racha; monedas: number };
  const piezas = d.cartas.filter((c): c is Extract<Carta, { tipo: "pieza" }> => c.tipo === "pieza").map(c => c.id);
  const comodines = { ...estado.comodines };
  for (const c of d.cartas) if (c.tipo === "comodin") comodines[c.id] = (comodines[c.id] ?? 0) + 1;
  fijar({ monedas: d.monedas, racha: d.racha, comodines, nuevas: new Set([...estado.nuevas, ...piezas]) });
  await cargarPiezas(); // el personalizador ya las ve desbloqueadas
  return { cartas: d.cartas, mejor: d.mejor, racha: d.racha };
}

/** Abre un sobre. Devuelve lo que salió o el motivo para mostrar. */
export async function abrir(id: string): Promise<Apertura | string> {
  const s = sobrePorId(id);
  if (!s) return "Ese sobre no existe.";
  if (!estado.activa) return "La tienda abre pronto.";
  if (estado.monedas < s.precio) return `Te faltan ${s.precio - estado.monedas} monedas.`;
  if (!estado.demo) return abrirEnNube(id);
  const uid = sesionAhora().uid, d = leerDemo(uid);
  const azar = crearAzar((Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0);
  const a = abrirSobre(s, piezasAhora().tengo, d.comodines, d.racha, azar);
  if (!a) return "¡Ya tienes todo lo de este sobre!";
  const piezas: string[] = [];
  const comodines = { ...d.comodines };
  let monedas = d.monedas - s.precio;
  for (const c of a.cartas) {
    if (c.tipo === "pieza") piezas.push(c.id);
    else if (c.tipo === "comodin") comodines[c.id] = (comodines[c.id] ?? 0) + 1;
    else if (c.tipo === "monedas") monedas += c.cantidad;
  }
  const nuevo: Demo = { ...d, monedas, comodines, racha: a.racha, nuevas: [...new Set([...d.nuevas, ...piezas])] };
  escribirDemo(uid, nuevo);
  agregarPiezasDemo(piezas);
  fijar(desdeDemo(nuevo));
  return a;
}

// ---------- Los tres sobres de cartas y las repetidas (083) ----------
/** Lo mejor al final y la luz de esa carta. */
function comoApertura(cartas: CartaSobre[]): Apertura {
  const nivel = (c: CartaSobre) => "rareza" in c ? nivelRareza(c.rareza) + 1 : 0;
  const orden = cartas.slice().sort((a, b) => nivel(a) - nivel(b));
  const ult = orden.at(-1);
  return { cartas: orden, racha: estado.racha, mejor: ult && "rareza" in ult && ult.rareza !== "comun" ? ult.rareza : "rara" };
}
const nuevasDe = (cartas: readonly CartaSobre[]) => cartas.flatMap(c => "rareza" in c && c.cantidad === 1 ? [claveCarta(c.tipo, c.id)] : []);
type Rpc = (f: string, datos: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
/** Con el mismo pedido, un reintento no cobra ni paga dos veces. */
async function pedir(f: string, datos: Record<string, unknown>) {
  const rpc = ((g, d) => (cliente as unknown as { rpc: Rpc }).rpc(g, d)) as Rpc, todo = { ...datos, p_pedido: crypto.randomUUID() };
  const r = await rpc(f, todo);
  return r.error && /fetch|network|failed/i.test(r.error.message) ? rpc(f, todo) : r;
}

/** Abre un sobre. El servidor cobra, tira y entrega. */
export async function abrirAlv(id: string, pozo: Pozo): Promise<Apertura | string> {
  const s = sobreAlvPorId(id);
  if (!s) return "Ese sobre no existe.";
  if (!estado.activa || !estado.cartas) return "Los sobres nuevos todavía no están activos.";
  if (estado.monedas < s.precio) return `Te faltan ${s.precio - estado.monedas} monedas.`;
  const uid = sesionAhora().uid;
  const trajes = (cartas: readonly CartaSobre[]) => cartas.flatMap(c => c.tipo === "personaje" && !esLibre(c.id) ? [c.id] : []);
  if (estado.demo) {
    const d = leerDemo(uid), r = tirarSobre(s, pozo, d);
    const nuevo: Demo = { ...d, monedas: d.monedas - s.precio + r.extra, comodines: r.comodines, cartas: r.mias,
      personajes: [...new Set([...d.personajes, ...trajes(r.cartas)])], nuevas: [...new Set([...d.nuevas, ...nuevasDe(r.cartas)])] };
    escribirDemo(uid, nuevo);
    fijar(desdeDemo(nuevo));
    return comoApertura(r.cartas);
  }
  const r = await pedir("abrir_sobre_cartas", { p_sobre: id, p_precio: s.precio });
  if (uid !== sesionAhora().uid) return "Cambió la sesión.";
  if (r.error) {
    console.error("abrir_sobre_cartas", r.error.message);
    const m = r.error.message;
    if (m.includes("precio")) return "El precio cambió. Vuelve a abrir la tienda.";
    return m.includes("saldo") ? "No te alcanzan las monedas." : "No se pudo abrir el sobre. Intenta otra vez.";
  }
  const res = r.data as { cartas: CartaSobre[]; monedas: number };
  const comodines = { ...estado.comodines }, cartas = { ...estado.cartas };
  for (const c of res.cartas) {
    if (c.tipo === "comodin") comodines[c.id] = (comodines[c.id] ?? 0) + 1;
    else if (c.tipo !== "monedas") cartas[claveCarta(c.tipo, c.id)] = c.cantidad ?? 1;
  }
  fijar({ monedas: res.monedas, comodines, cartas, personajes: new Set([...estado.personajes, ...trajes(res.cartas)]), nuevas: new Set([...estado.nuevas, ...nuevasDe(res.cartas)]) });
  return comoApertura(res.cartas);
}

/** Una carta suelta al precio que se ve. El servidor cobra y entrega: `reponer_comodin` las tácticas, `comprar_carta` (096) personajes y artes. */
export async function comprarCarta(tipo: TipoCarta | "comodin", id: string, rareza: Rareza): Promise<string | null> {
  if (estado.demo) return comprarCartaDemo(tipo, id, rareza);
  if (tipo === "comodin") return reponerComodin(id);
  const clave = claveCarta(tipo, id), precio = PRECIO_CARTA[rareza], uid = sesionAhora().uid;
  if (!estado.activa || !estado.cartas) return "La tienda todavía no está activa.";
  if (estado.cartas[clave]) return "Esa carta ya es tuya.";
  if (estado.monedas < precio) return `Te faltan ${precio - estado.monedas} monedas.`;
  const r = await pedir("comprar_carta", { p_tipo: tipo, p_carta: id, p_precio: precio });
  if (uid !== sesionAhora().uid) return "Cambió la sesión.";
  if (r.error) {
    const m = r.error.message;
    console.error("comprar_carta", m);
    if (/could not find|does not exist|schema cache/i.test(m)) return "Las cartas sueltas llegan muy pronto.";
    if (m.includes("saldo")) return "No te alcanzan las monedas.";
    if (m.includes("tienes")) { void cargarTienda(); return "Esa carta ya es tuya."; }
    return m.includes("precio") ? "El precio cambió. Vuelve a abrir la tienda." : "No se pudo comprar la carta. Intenta otra vez.";
  }
  const d = r.data as { monedas: number };
  fijar({ monedas: d.monedas, cartas: { ...estado.cartas, [clave]: 1 }, nuevas: new Set([...estado.nuevas, clave]),
    personajes: tipo === "personaje" && !esLibre(id) ? new Set([...estado.personajes, id]) : estado.personajes });
  return null;
}

/** Lo que se cambia por monedas: siempre repetidas, nunca la última. */
export interface Descarte { tipo: TipoCarta | "comodin"; id: string; rareza: Rareza; cuantas: number }
export const pagoDescarte = (lista: readonly Descarte[]) => lista.reduce((t, x) => t + PAGO_REPETIDA[x.rareza] * x.cuantas, 0);

/** Descarta repetidas. Devuelve las monedas ganadas o el mensaje para el jugador. */
export async function descartarRepetidas(lista: readonly Descarte[]): Promise<number | string> {
  const uid = sesionAhora().uid, tengo = (x: Descarte, e: Pick<EstadoTienda, "comodines" | "cartas">) => (x.tipo === "comodin" ? e.comodines[x.id] : e.cartas?.[claveCarta(x.tipo, x.id)]) ?? 0;
  if (!lista.length || lista.some(x => x.cuantas < 1 || tengo(x, estado) <= x.cuantas)) return "Ya no tienes esas repetidas.";
  const quitar = (e: { comodines: Readonly<Record<string, number>>; cartas: Readonly<Record<string, number>> | null }) => {
    const comodines = { ...e.comodines }, cartas = { ...e.cartas };
    for (const x of lista) if (x.tipo === "comodin") comodines[x.id] = tengo(x, e) - x.cuantas; else cartas[claveCarta(x.tipo, x.id)] = tengo(x, e) - x.cuantas;
    return { comodines, cartas };
  };
  if (estado.demo) {
    const d = leerDemo(uid);
    if (lista.some(x => tengo(x, d) <= x.cuantas)) return "Ya no tienes esas repetidas.";
    const gano = pagoDescarte(lista), nuevo: Demo = { ...d, ...quitar(d), monedas: d.monedas + gano };
    escribirDemo(uid, nuevo);
    fijar(desdeDemo(nuevo));
    return gano;
  }
  const r = await pedir("descartar_repetidas", { p_lista: lista.map(x => ({ tipo: x.tipo, id: x.id, cuantas: x.cuantas })) });
  if (uid !== sesionAhora().uid) return "Cambió la sesión.";
  if (r.error) {
    console.error("descartar_repetidas", r.error.message);
    await cargarTienda();
    return r.error.message.includes("repetidas") ? "Ya no tienes esas repetidas." : "No se pudieron descartar. Intenta otra vez.";
  }
  const res = r.data as { monedas: number; gano: number };
  fijar({ ...quitar(estado), monedas: res.monedas });
  return res.gano;
}
/** Compra directa de una carta de accesorio. Devuelve null si salió bien o el mensaje para el jugador. */
export async function comprarAccesorio(a: AccesorioTienda): Promise<string | null> {
  const uid = sesionAhora().uid;
  if (estado.accesorios.has(a.id) || estado.personajes.has(a.donante)) return "Ya tienes esta pieza.";
  if (estado.monedas < a.precio) return `Te faltan ${a.precio - estado.monedas} monedas.`;
  if (estado.demo) {
    const d = leerDemo(uid), nuevo = { ...d, monedas: d.monedas - a.precio, accesorios: [...d.accesorios, a.id] };
    escribirDemo(uid, nuevo);
    fijar(desdeDemo(nuevo));
    return null;
  }
  if (!cliente) return "No se pudo completar la compra.";
  const datos = { p_pieza: a.id, p_precio: a.precio, p_pedido: crypto.randomUUID() };
  let r = await cliente.rpc("comprar_accesorio", datos);
  if (r.error && /fetch|network|failed/i.test(r.error.message)) r = await cliente.rpc("comprar_accesorio", datos);
  if (uid !== sesionAhora().uid) return "Cambió la sesión.";
  if (r.error) {
    const m = r.error.message;
    if (/precio|disponibles/.test(m)) { await cargarPersonajesTienda(); return "Cambió la disponibilidad. Revisa la colección."; }
    return m.includes("saldo") ? "No te alcanzan las monedas." : "No se pudo completar la compra.";
  }
  fijar({ monedas: (r.data as { monedas: number }).monedas, accesorios: new Set([...estado.accesorios, a.id]) });
  return null;
}

/** Quita el punto azul de las piezas ya vistas en la colección. */
export function marcarVistas() {
  if (!estado.nuevas.size) return;
  const uid = sesionAhora().uid;
  if (estado.demo) { const d = leerDemo(uid); d.nuevas = []; escribirDemo(uid, d); }
  fijar({ nuevas: new Set() });
}

/** «Ponérmelo»: pone la pieza en la figura que está en juego (o en el primer espacio). Devuelve el número de espacio o null. */
export function ponermelo(id: string): number | null {
  const uid = sesionAhora().uid, e = leerCapsulas(uid);
  const k = e.activa ?? 0;
  const figura = ponerPieza(e.slots[k]?.figura, id);
  if (!figura) return null;
  const slots = e.slots.slice();
  slots[k] = { nombre: slots[k]?.nombre ?? "Mi figura", figura, actualizado: new Date().toISOString() };
  escribirCapsulas(uid, { ...e, slots, activa: e.activa ?? k });
  return k + 1;
}
