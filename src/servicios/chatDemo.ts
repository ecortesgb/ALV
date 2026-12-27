// El chat sin nube (demostración): vive en el almacenamiento de este navegador y se ve entre sus pestañas.
import { figuraActiva, leerCapsulas } from "../app/figura3d";
import { AMISTAD, MAX_GRUPO, type Canal, type Mensaje, type Relacion, type ServicioChat } from "./chat";

const CLAVE = "alv-chat-demo";
interface Datos { perfiles: Record<string, { nombre: string; visto: number }>; canales: Omit<Canal, "texto" | "t" | "sinLeer">[]; mensajes: Mensaje[]; leidos: Record<string, number>; amigos: { de: string; para: string; si: boolean }[]; bloqueos: { de: string; a: string }[] }
const VACIO: Datos = { perfiles: {}, canales: [{ id: "general", tipo: "general", nombre: null, evento: null, miembros: [] }], mensajes: [], leidos: {}, amigos: [], bloqueos: [] };
const leer = (): Datos => { try { return { ...structuredClone(VACIO), ...JSON.parse(localStorage.getItem(CLAVE) ?? "{}") as Partial<Datos> }; } catch { return structuredClone(VACIO); } };

export function chatDemo(yo: { id: string; nombre: string }): ServicioChat {
  const cambiar = <T>(f: (d: Datos) => T): T => { const d = leer(), r = f(d); try { localStorage.setItem(CLAVE, JSON.stringify({ ...d, mensajes: d.mensajes.slice(-200) })); } catch { /* sin espacio */ } return r; };
  const bloquee = (d: Datos, a: string, de = yo.id) => d.bloqueos.some(b => b.de === de && b.a === a), entre = (con: string) => (a: { de: string; para: string }) => a.de === yo.id && a.para === con || a.de === con && a.para === yo.id;
  const mio = (d: Datos, c: Datos["canales"][number]) => c.tipo === "general" || c.tipo === "sala" || c.miembros.includes(yo.id) && !(c.tipo === "directo" && c.miembros.some(m => bloquee(d, m) || bloquee(d, yo.id, m)));
  const poner = (c: Datos["canales"][number]) => cambiar(d => { if (!d.canales.some(x => x.id === c.id)) d.canales.push(c); return c.id; });
  const nada = { nombre: null, evento: null };
  return {
    perfiles: async () => Object.entries(leer().perfiles).filter(([id]) => id !== yo.id && !bloquee(leer(), yo.id, id)).map(([id, p]) => ({ id, ...p, figura: figuraActiva(leerCapsulas(id)), nivel: 1, rapida: false })),
    lista: async () => {
      const d = leer();
      return d.canales.filter(c => mio(d, c)).map(c => {
        const ms = d.mensajes.filter(m => m.canal === c.id && !bloquee(d, m.de)), u = ms.at(-1), hasta = d.leidos[`${c.id} ${yo.id}`] ?? 0;
        return { ...c, texto: u?.texto ?? null, t: u?.t ?? null, sinLeer: ms.filter(m => m.de !== yo.id && m.t > hasta).length };
      }).filter(c => c.tipo !== "directo" || c.t).sort((a, b) => (b.t ?? 0) - (a.t ?? 0));
    },
    mensajes: async canal => { const d = leer(); return d.mensajes.filter(m => m.canal === canal && !bloquee(d, m.de)).slice(-60); },
    enviar: async (canal, texto) => {
      const d0 = leer(), c = d0.canales.find(x => x.id === canal); if (!c || !mio(d0, c)) return "No se pudo enviar.";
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
    relaciones: async () => {
      const d = leer(), r: Record<string, Relacion> = {};
      for (const a of d.amigos) if (a.de === yo.id) r[a.para] = a.si ? "amigo" : "pedida"; else if (a.para === yo.id) r[a.de] = a.si ? "amigo" : "te_pide";
      for (const b of d.bloqueos) if (b.de === yo.id) r[b.a] = "bloqueado";
      return r;
    },
    async amigo(con) {
      const texto = cambiar(d => {
        const a = d.amigos.find(entre(con));
        if (!a) { d.amigos.push({ de: yo.id, para: con, si: false }); return AMISTAD.pide; }
        if (a.si || a.de === yo.id) return null;
        a.si = true; return AMISTAD.acepta;
      });
      if (texto) await this.enviar((await this.directo(con))!, texto);
      return null;
    },
    dejarAmigo: async con => cambiar(d => { d.amigos = d.amigos.filter(a => !entre(con)(a)); return true; }),
    bloquear: async (con, si) => cambiar(d => { d.bloqueos = d.bloqueos.filter(b => !(b.de === yo.id && b.a === con)); if (si) { d.bloqueos.push({ de: yo.id, a: con }); d.amigos = d.amigos.filter(a => !entre(con)(a)); } return true; }),
    oir(al, alVivo) {
      alVivo();
      const oye = (e: StorageEvent) => {
        if (e.key !== CLAVE || !e.newValue) return;
        const antes = new Set(((JSON.parse(e.oldValue ?? "{}") as Partial<Datos>).mensajes ?? []).map(m => m.id)), d = { ...VACIO, ...JSON.parse(e.newValue) as Datos };
        for (const m of d.mensajes) if (!antes.has(m.id) && m.de !== yo.id && !bloquee(d, m.de) && d.canales.some(c => c.id === m.canal && mio(d, c))) al(m);
      };
      addEventListener("storage", oye);
      return () => removeEventListener("storage", oye);
    },
  };
}
