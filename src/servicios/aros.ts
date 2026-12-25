// Aros de saga y nivel de cada jugador de la sala (diseño «Círculos de los personajes», migración 072).
// Sin la 072 aplicada todo falla en silencio: los demás salen sin medalla y sin aro de saga; nada se rompe.
// Sin nube (demostración) la compra y la elección viven en este navegador.
import { useEffect, useState, useSyncExternalStore } from "react";
import { esSaga, type Saga } from "../app/medallon";
import { sesionAhora } from "../app/sesion";
import { cliente, hayNube } from "./cliente";

type Respuesta = { data: unknown; error: { message: string } | null };
/** Lo único que este servicio usa del cliente de Supabase (así se prueba con uno falso). */
export interface ClienteRpc { rpc: (nombre: string, args?: Record<string, unknown>) => PromiseLike<Respuesta> }

export interface EstadoAros { precio: number; sagas: Saga[]; mios: Saga[]; elegido: Saga | null }
export interface NivelJugador { nivel: number; aro: Saga | null }
export type ResultadoCompra = { ok: true; monedas?: number } | { ok: false; motivo: "saldo" | "precio" | "red" };

/** El Perfil abre la tienda directo en «Aros» («Ver aros de saga»). */
export const CLAVE_PESTANA_TIENDA = "alv-tienda-pestana";
const PRECIO_DEMO = 250;
const SAGAS_DEMO: Saga[] = ["saga-magia", "saga-heroes", "saga-noche", "saga-galaxia", "saga-cuento", "saga-caricatura"];
const deNube = (): ClienteRpc | null => (hayNube && cliente ? cliente as unknown as ClienteRpc : null);
const sagas = (x: unknown): Saga[] => (Array.isArray(x) ? x.filter((s): s is Saga => typeof s === "string" && esSaga(s)) : []);
const deRed = (m: string) => /fetch|network|failed/i.test(m);

// ---------- Demostración ----------
type Demo = { mios: Saga[]; elegido: Saga | null };
const CLAVE = () => "alv-aros-demo-" + (sesionAhora().uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "local");
function leerDemo(): Demo {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE()) ?? "null") as Demo | null;
    if (d) return { mios: sagas(d.mios), elegido: d.elegido && SAGAS_DEMO.includes(d.elegido) ? d.elegido : null };
  } catch { /* nada */ }
  return { mios: [], elegido: null };
}
function escribirDemo(d: Demo) { try { localStorage.setItem(CLAVE(), JSON.stringify(d)); } catch { /* sin espacio */ } }

/** Qué sagas hay, cuáles son mías y cuál uso. null si no hay nube o falla (sin la 072). */
export async function estadoAros(c: ClienteRpc | null = deNube()): Promise<EstadoAros | null> {
  if (!c) {
    if (hayNube) return null;
    const d = leerDemo();
    return { precio: PRECIO_DEMO, sagas: SAGAS_DEMO, ...d, mios: [...SAGAS_DEMO] }; // 078: todos los aros son libres
  }
  try {
    const { data, error } = await c.rpc("estado_aros");
    if (error || !data || typeof data !== "object") return null;
    const e = data as { precio?: unknown; sagas?: unknown; mios?: unknown; elegido?: unknown };
    const elegido = typeof e.elegido === "string" && esSaga(e.elegido) ? e.elegido : null;
    return { precio: typeof e.precio === "number" ? e.precio : PRECIO_DEMO, sagas: sagas(e.sagas), mios: sagas(e.mios), elegido };
  } catch (err) { console.error("estadoAros", err); return null; }
}

/** Compra un aro de saga al precio que se le mostró al jugador (el servidor lo vuelve a revisar). */
export async function comprarAro(a: Saga, precio: number, c: ClienteRpc | null = deNube()): Promise<ResultadoCompra> {
  if (!c) {
    if (hayNube) return { ok: false, motivo: "red" };
    const d = leerDemo();
    if (d.mios.includes(a)) return { ok: true };
    const { cobrarDemo } = await import("./tienda");
    if (!cobrarDemo(precio)) return { ok: false, motivo: "saldo" };
    escribirDemo({ ...d, mios: [...d.mios, a] });
    return { ok: true };
  }
  const args = { p_aro: a, p_precio: precio, p_pedido: crypto.randomUUID() };
  try {
    let r = await c.rpc("comprar_aro", args);
    if (r.error && deRed(r.error.message)) r = await c.rpc("comprar_aro", args);
    if (r.error) {
      const m = r.error.message;
      return { ok: false, motivo: m.includes("saldo") ? "saldo" : /precio|disponible/.test(m) ? "precio" : "red" };
    }
    const monedas = (r.data as { monedas?: unknown } | null)?.monedas;
    return typeof monedas === "number" ? { ok: true, monedas } : { ok: true };
  } catch (err) { console.error("comprarAro", err); return { ok: false, motivo: "red" }; }
}

/** Elige el aro que se ve en mi medallón (null = el de mi rango). */
export async function elegirAro(a: Saga | null, c: ClienteRpc | null = deNube()): Promise<boolean> {
  if (!c) {
    if (hayNube) return false;
    const d = leerDemo();
    if (a && !SAGAS_DEMO.includes(a)) return false;
    escribirDemo({ ...d, elegido: a });
    return true;
  }
  try {
    const { error } = await c.rpc("elegir_aro", { p_aro: a });
    if (error) { console.error("elegirAro", error.message); return false; }
    return true;
  } catch (err) { console.error("elegirAro", err); return false; }
}

/** Nivel y aro de cada miembro de la sala. Vacío si no hay nube o falla. */
export async function nivelesSala(evento: string, c: ClienteRpc | null = deNube()): Promise<Map<string, NivelJugador>> {
  const m = new Map<string, NivelJugador>();
  if (!c || !evento) return m;
  try {
    const { data, error } = await c.rpc("niveles_sala", { p_evento: evento });
    if (error || !Array.isArray(data)) return m;
    for (const f of data as { jugador?: unknown; nivel?: unknown; aro?: unknown }[]) {
      if (typeof f?.jugador !== "string" || typeof f.nivel !== "number") continue;
      m.set(f.jugador, { nivel: f.nivel, aro: typeof f.aro === "string" && esSaga(f.aro) ? f.aro : null });
    }
  } catch (err) { console.error("nivelesSala", err); }
  return m;
}

/** Niveles de la sala; vuelve a pedirlos cuando cambia quién está. */
export function useNivelesSala(evento: string | null, ids: readonly string[]): Map<string, NivelJugador> {
  const [mapa, setMapa] = useState<Map<string, NivelJugador>>(() => new Map());
  const clave = [...ids].sort().join(",");
  useEffect(() => {
    if (!evento) { setMapa(new Map()); return; }
    let vivo = true;
    void nivelesSala(evento).then(m => { if (vivo) setMapa(m); });
    return () => { vivo = false; };
  }, [evento, clave]);
  return mapa;
}

/** Nivel y aro con que se pinta a un jugador: el de la sala; si no está y es quien usa el aparato, el suyo; si no, nada. */
export function nivelYAro(sala: ReadonlyMap<string, NivelJugador>, id: string, yo: string, miNivel: number, miAro: Saga | null): { nivel: number | null; aro: Saga | null } {
  const n = sala.get(id);
  if (n) return { nivel: n.nivel, aro: n.aro };
  return id === yo ? { nivel: miNivel, aro: miAro } : { nivel: null, aro: null };
}

// ---------- Mi aro elegido (una sola carga por cuenta) ----------
let miAro: Saga | null = null;
let cargadoPara: string | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach(f => f());
/** Cambia mi aro en pantalla (tras elegirlo o comprarlo). */
export function fijarMiAro(a: Saga | null) { miAro = a; avisar(); }
/** El aro que elegí (null = el de mi rango). Se carga una vez por cuenta. */
export function useMiAro(): Saga | null {
  const uid = sesionAhora().uid;
  useEffect(() => {
    if (cargadoPara === uid) return;
    cargadoPara = uid; miAro = null; avisar();
    void estadoAros().then(e => { if (cargadoPara === uid) fijarMiAro(e?.elegido ?? null); });
  }, [uid]);
  return useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f); }, () => miAro);
}
