// Quién está en línea: canal privado de Realtime «alv-hub» (084), solo con presencia. Los mensajes van en chat.ts.
// Sin nube (demostración) usa un BroadcastChannel entre pestañas de este navegador.
import { cliente } from "./cliente";

export interface EnLinea { id: string; nombre: string }
const MAX_NOMBRE = 20;

/** Une la presencia: una fila por cuenta, ordenada por nombre. */
export function unirPresencia(filas: unknown[]): EnLinea[] {
  const m = new Map<string, EnLinea>();
  for (const f of filas) {
    const p = f as Partial<EnLinea> | null;
    if (p && typeof p.id === "string" && typeof p.nombre === "string" && p.id.length <= 64) m.set(p.id, { id: p.id, nombre: p.nombre.slice(0, MAX_NOMBRE) });
  }
  return [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Un canal privado se abre con la sesión puesta: el servidor revisa quién es antes de dejarlo entrar. */
export async function conSesion(): Promise<void> {
  const token = (await cliente?.auth.getSession())?.data.session?.access_token;
  if (token) cliente!.realtime.setAuth(token);
}

/** Devuelve cómo salir. */
export function conectarHub(yo: EnLinea, alEnLinea: (l: EnLinea[]) => void): () => void {
  if (cliente) {
    const canal = cliente.channel("alv-hub", { config: { private: true, presence: { key: yo.id } } });
    let cerrado = false;
    canal.on("presence", { event: "sync" }, () => alEnLinea(unirPresencia(Object.values(canal.presenceState()).flat())));
    void conSesion().then(() => { if (!cerrado) canal.subscribe(e => { if (e === "SUBSCRIBED") void canal.track({ id: yo.id, nombre: yo.nombre }); }); });
    return () => { cerrado = true; void canal.untrack(); void cliente!.removeChannel(canal); };
  }
  // Demostración: cada pestaña avisa que sigue aquí cada 2 s; se olvida a quien calla 6 s.
  if (typeof BroadcastChannel === "undefined") { alEnLinea([yo]); return () => {}; }
  const radio = new BroadcastChannel("alv-hub-demo");
  const vistos = new Map<string, { p: EnLinea; t: number }>([[yo.id, { p: yo, t: Date.now() }]]);
  const publicar = () => alEnLinea(unirPresencia([...vistos.values()].map(v => v.p)));
  const hola = () => { vistos.set(yo.id, { p: yo, t: Date.now() }); radio.postMessage({ tipo: "hola", p: yo }); };
  radio.onmessage = e => {
    const d = e.data as { tipo?: string; p?: EnLinea };
    if (d.tipo === "hola" && d.p) { vistos.set(d.p.id, { p: d.p, t: Date.now() }); publicar(); }
    if (d.tipo === "adios" && d.p) { vistos.delete(d.p.id); publicar(); }
  };
  const reloj = setInterval(() => {
    hola();
    for (const [id, v] of vistos) if (id !== yo.id && Date.now() - v.t > 6000) vistos.delete(id);
    publicar();
  }, 2000);
  hola(); publicar();
  return () => { clearInterval(reloj); radio.postMessage({ tipo: "adios", p: yo }); radio.close(); };
}
