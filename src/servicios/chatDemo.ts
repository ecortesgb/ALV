// El chat sin nube (demostración): vive en el almacenamiento de este navegador y se ve entre sus pestañas.
import { figuraActiva, leerCapsulas } from "../app/figura3d";
import { MAX_GRUPO, type Canal, type Mensaje, type ServicioChat } from "./chat";

const CLAVE = "alv-chat-demo";
interface Datos { perfiles: Record<string, { nombre: string; visto: number }>; canales: Omit<Canal, "texto" | "t" | "sinLeer">[]; mensajes: Mensaje[]; leidos: Record<string, number> }
const VACIO: Datos = { perfiles: {}, canales: [{ id: "general", tipo: "general", nombre: null, evento: null, miembros: [] }], mensajes: [], leidos: {} };
const leer = (): Datos => { try { return { ...structuredClone(VACIO), ...JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<Datos> }; } catch { return structuredClone(VACIO); } };

export function chatDemo(yo: { id: string; nombre: string }): ServicioChat {
  const cambiar = <T>(f: (d: Datos) => T): T => { const d = leer(), r = f(d); try { localStorage.setItem(CLAVE, JSON.stringify({ ...d, mensajes: d.mensajes.slice(-200) })); } catch { /* sin espacio */ } return r; };
  const mio = (c: Datos["canales"][number]) => c.tipo === "general" || c.tipo === "sala" || c.miembros.includes(yo.id);
  const poner = (c: Datos["canales"][number]) => cambiar(d => { if (!d.canales.some(x => x.id === c.id)) d.canales.push(c); return c.id; });
  const nada = { nombre: null, evento: null };
  return {
    perfiles: async () => Object.entries(leer().perfiles).filter(([id]) => id !== yo.id).map(([id, p]) => ({ id, ...p, figura: figuraActiva(leerCapsulas(id)), nivel: 1, rapida: false })),
    lista: async () => {
      const d = leer();
      return d.canales.filter(mio).map(c => {
        const ms = d.mensajes.filter(m => m.canal === c.id), u = ms.at(-1), hasta = d.leidos[`${c.id} ${yo.id}`] ?? 0;
        return { ...c, texto: u?.texto ?? null, t: u?.t ?? null, sinLeer: ms.filter(m => m.de !== yo.id && m.t > hasta).length };
      }).filter(c => c.tipo !== "directo" || c.t).sort((a, b) => (b.t ?? 0) - (a.t ?? 0));
    },
    mensajes: async canal => leer().mensajes.filter(m => m.canal === canal).slice(-60),
    enviar: async (canal, texto) => {
      const m: Mensaje = { id: crypto.randomUUID(), canal, de: yo.id, nombre: yo.nombre, texto, t: Date.now() };
      cambiar(d => { d.mensajes.push(m); d.leidos[`${canal} ${yo.id}`] = m.t; });
      return m;
    },
    leido: async canal => { cambiar(d => { d.leidos[`${canal} ${yo.id}`] = Date.now(); }); },
    visita: async () => { cambiar(d => { d.perfiles[yo.id] = { nombre: yo.nombre, visto: Date.now() }; }); },
    directo: async con => poner({ ...nada, id: [yo.id, con].sort().join(":"), tipo: "directo", miembros: [yo.id, con] }),
    deSala: async evento => poner({ ...nada, id: `sala:${evento}`, tipo: "sala", evento, miembros: [] }),
    crearGrupo: async (nombre, gente) => poner({ ...nada, id: crypto.randomUUID(), tipo: "grupo", nombre, miembros: [yo.id, ...gente] }),
    agregar: async (canal, gente) => cambiar(d => { const c = d.canales.find(x => x.id === canal); if (!c || c.miembros.length + gente.length > MAX_GRUPO) return false; c.miembros.push(...gente); return true; }),
    salir: async canal => cambiar(d => { const c = d.canales.find(x => x.id === canal); if (c) c.miembros = c.miembros.filter(x => x !== yo.id); return !!c; }),
    oir(al, alVivo) {
      alVivo();
      const oye = (e: StorageEvent) => {
        if (e.key !== CLAVE || !e.newValue) return;
        const antes = new Set(((JSON.parse(e.oldValue ?? "{}") as Partial<Datos>).mensajes ?? []).map(m => m.id)), d = JSON.parse(e.newValue) as Datos;
        for (const m of d.mensajes) if (!antes.has(m.id) && m.de !== yo.id && d.canales.some(c => c.id === m.canal && mio(c))) al(m);
      };
      addEventListener("storage", oye);
      return () => removeEventListener("storage", oye);
    },
  };
}
