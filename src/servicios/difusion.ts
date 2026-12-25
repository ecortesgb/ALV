// Difusión entre aparatos de una sala, sin tablas ni guardar nada (Elías, 24 nov: «dónde se juega»).
// Con nube: un canal de difusión de Realtime por nombre. Sin nube (demostración): BroadcastChannel entre pestañas.
// Lo que se manda aquí es solo aviso visual (la configuración en vivo, «deja de proyectar»): nunca decide nada del juego,
// y quien lo recibe lo valida (forma y largo) antes de mostrarlo.
import { cliente } from "./cliente";
import { difusionFiesta, esFiesta } from "./fiesta";
import { celularesEnSala, crearDetectorPantalla, LATIDO_CELULAR_MS, LATIDO_PANTALLA_MS, REVISION_PANTALLA_MS, SILENCIO_CELULAR_MS, type PresenciaPantalla } from "./tiempoReal";

export interface Difusion { enviar: (evento: string, datos?: Record<string, unknown>) => void; cerrar: () => void }

type Oyente = (evento: string, datos: Record<string, unknown>) => void;
interface Linea { usos: number; lista: boolean; pendiente: [string, Record<string, unknown>] | null; oyentes: Set<Oyente>; fin?: ReturnType<typeof setTimeout>; mandar: (e: string, d: Record<string, unknown>) => void; apagar: () => void }
export const ESPERA_CIERRE_MS = 600, REABRIR_MS = 1000, PACIENCIA_MS = 5000;
/** Un solo canal de Realtime por nombre, compartido por todo lo que lo use en este aparato. */
const lineas = new Map<string, Linea>();

/**
 * Canal que se levanta solo. Si el servidor lo cerraba o se iba la red, la pantalla seguía mandando pero ya no oía a los
 * celulares: los botones no hacían nada hasta recargar (Elías, 25 dic, 13 personas).
 */
function abrirLinea(nombre: string): Linea {
  type Canal = ReturnType<NonNullable<typeof cliente>["channel"]>;
  let canal: Canal | null = null, reloj: ReturnType<typeof setTimeout> | undefined, vuelta = 0;
  const viva = () => lineas.get(nombre) === l;
  const reabrir = (ms: number) => {
    clearTimeout(reloj);
    reloj = setTimeout(() => { if (viva() && !l.lista) void levantar(); }, ms);
  };
  const levantar = async () => {
    const mia = ++vuelta, viejo = canal;
    canal = null; l.lista = false;
    if (viejo) try { await cliente!.removeChannel(viejo); } catch { /* ya estaba cerrado */ }
    if (mia !== vuelta || !viva()) return;
    const c = cliente!.channel(nombre);
    canal = c;
    c.on("broadcast", { event: "m" }, ({ payload }) => {
      const m = payload as { e?: unknown; d?: unknown };
      if (canal === c && typeof m?.e === "string") for (const f of [...l.oyentes]) f(m.e, (m.d ?? {}) as Record<string, unknown>);
    });
    c.subscribe(s => {
      if (canal !== c) return;
      l.lista = s === "SUBSCRIBED";
      if (!l.lista) { reabrir(s === "CLOSED" ? REABRIR_MS : PACIENCIA_MS); return; }
      clearTimeout(reloj);
      const p = l.pendiente; l.pendiente = null;
      if (p) l.mandar(...p);
    });
    reabrir(PACIENCIA_MS * 2);
  };
  // Al desbloquear el celular o recuperar la red, no se espera al siguiente intento.
  const volver = () => { if (typeof document !== "undefined" && document.hidden) return; if (!l.lista) reabrir(200); };
  const l: Linea = {
    usos: 0, lista: false, pendiente: null, oyentes: new Set(),
    mandar: (e, d) => { void canal?.send({ type: "broadcast", event: "m", payload: { e, d } }); },
    apagar: () => {
      if (l.usos > 0) return;
      if (viva()) lineas.delete(nombre);
      clearTimeout(reloj); vuelta++;
      globalThis.removeEventListener?.("online", volver);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", volver);
      const c = canal; canal = null; l.lista = false;
      if (c) void cliente?.removeChannel(c);
    },
  };
  lineas.set(nombre, l);
  globalThis.addEventListener?.("online", volver);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", volver);
  void levantar();
  return l;
}

/** Abre un canal `nombre`. `alMensaje` recibe los avisos de los demás (nunca los propios). */
export function abrirDifusion(nombre: string, alMensaje?: (evento: string, datos: Record<string, unknown>) => void): Difusion {
  if (!cliente) {
    if (esFiesta) return difusionFiesta(nombre, alMensaje);
    if (typeof BroadcastChannel === "undefined") return { enviar: () => { /* nada */ }, cerrar: () => { /* nada */ } };
    const bc = new BroadcastChannel(`alv-${nombre}`);
    if (alMensaje) bc.onmessage = e => { const m = e.data as { e?: unknown; d?: unknown }; if (typeof m?.e === "string") alMensaje(m.e, (m.d ?? {}) as Record<string, unknown>); };
    return { enviar: (e, d = {}) => bc.postMessage({ e, d }), cerrar: () => bc.close() };
  }
  const l = lineas.get(nombre) ?? abrirLinea(nombre);
  l.usos++; clearTimeout(l.fin);
  let cerrado = false;
  if (alMensaje) l.oyentes.add(alMensaje);
  return {
    enviar: (e, d = {}) => { if (cerrado) return; if (l.lista) l.mandar(e, d); else l.pendiente = [e, d]; },
    cerrar: () => {
      if (cerrado) return;
      cerrado = true;
      if (alMensaje) l.oyentes.delete(alMensaje);
      // Al cambiar de pantalla se cierra y se abre el mismo canal casi a la vez: se espera un poco para no tumbar el nuevo.
      if (--l.usos <= 0) l.fin = setTimeout(l.apagar, ESPERA_CIERRE_MS);
    },
  };
}

/**
 * Presencia de la Pantalla sin nube (demostración, Local en el mismo aparato): la misma lógica del latido de P-02,
 * pero por BroadcastChannel. Con nube se usa `vigilarPantalla` de tiempoReal.
 */
export function vigilarPantallaSinNube(salaId: string, soyPantalla: boolean, alEstado: (p: PresenciaPantalla) => void, relevo = false): () => void {
  if (typeof BroadcastChannel === "undefined" && !esFiesta) return () => { /* nada */ };
  const det = crearDetectorPantalla(alEstado);
  const emite = soyPantalla || relevo, aviso = relevo ? "relevo" : "tv";
  const d = abrirDifusion(`pantalla-${salaId}`, e => { if (emite) return; if (e === "tv") det.latido(); else if (e === "relevo") det.relevo(); });
  const reloj = emite ? setInterval(() => d.enviar(aviso), LATIDO_PANTALLA_MS) : setInterval(() => det.revisar(), REVISION_PANTALLA_MS);
  if (emite) d.enviar(aviso); else det.perdido();
  return () => { clearInterval(reloj); d.cerrar(); };
}

/** Quién se oye en la sala ahora (`celularesEnSala`), también sin nube. `latir`: este aparato avisa que sigue aquí. */
export function latidosEnSala(salaId: string, yo: string, latir: boolean, alOir: (ids: string[]) => void): () => void {
  if (cliente) return celularesEnSala(salaId, yo, latir, alOir);
  const vistos = new Map<string, number>();
  const avisar = () => { const ahora = Date.now(); alOir([...vistos].filter(([, t]) => ahora - t < SILENCIO_CELULAR_MS).map(([id]) => id).sort()); };
  const d = abrirDifusion(`celulares-${salaId}`, (e, x) => { if (e === "aqui" && typeof x.id === "string" && x.id) { vistos.set(x.id.slice(0, 40), Date.now()); avisar(); } });
  const decir = () => { if (latir) d.enviar("aqui", { id: yo }); avisar(); };
  decir();
  const reloj = setInterval(decir, LATIDO_CELULAR_MS);
  return () => { clearInterval(reloj); d.cerrar(); };
}

/** Pide a la Pantalla de la sala que deje de proyectar (vuelve a ser un aparato normal). */
export function pedirSalirPantalla(salaId: string) {
  const d = abrirDifusion(`proyectar-${salaId}`);
  d.enviar("salir");
  setTimeout(() => d.cerrar(), 3000);
}

/** La Pantalla oye si le piden dejar de proyectar. */
export function escucharSalirPantalla(salaId: string, alSalir: () => void): () => void {
  const d = abrirDifusion(`proyectar-${salaId}`, e => { if (e === "salir") alSalir(); });
  return d.cerrar;
}
