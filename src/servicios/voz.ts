// Voz entre aparatos (WebRTC): cada quien le manda su micrófono directo a los demás; por el servidor solo pasa el saludo que
// los conecta, en el canal privado «voz:<canal>» (084). No se graba nada.
// shortcut: sin servidor de relevo, dos redes muy cerradas (algunos datos celulares) no se conectan; agregar uno (TURN) si pasa.
import { cliente } from "./cliente";
import { conSesion } from "./hubVivo";

// shortcut: todos con todos; arriba de 8 un celular sufre. Con un servidor de voz cabrían los 14.
export const MAX_VOZ = 8;
const ICE: RTCConfiguration = { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] };
const INTENTOS = 3;

/** `con`: la conexión (una cuenta puede estar en dos aparatos). */
export interface EnVoz { con: string; id: string; nombre: string; mudo: boolean }
interface Senal { de: string; para: string; n: string; sdp: { type: "offer" | "answer"; sdp: string } }
interface Cable { decir: (e: EnVoz) => void; mandar: (s: Senal) => void; cerrar: () => void }

export function leerGente(filas: unknown[]): EnVoz[] {
  const m = new Map<string, EnVoz>();
  for (const f of filas) {
    const p = f as Partial<EnVoz> | null;
    if (p && typeof p.con === "string" && p.con.length <= 64 && typeof p.id === "string" && p.id.length <= 64 && typeof p.nombre === "string") m.set(p.con, { con: p.con, id: p.id, nombre: p.nombre.slice(0, 20), mudo: p.mudo === true });
  }
  return [...m.values()].sort((a, b) => a.con < b.con ? -1 : 1);
}
export function leerSenal(x: unknown, yo: string): Senal | null {
  const s = x as Partial<Senal> | null;
  return s && s.para === yo && typeof s.de === "string" && s.de !== yo && typeof s.n === "string" && s.n.length <= 64
    && (s.sdp?.type === "offer" || s.sdp?.type === "answer") && typeof s.sdp.sdp === "string" && s.sdp.sdp.length < 20000 ? s as Senal : null;
}
/** De cada par llama uno solo, para que no se crucen dos llamadas. */
export const leToca = (yo: string, otro: string) => yo < otro;

/** El canal de los saludos. Sin `yo` solo se mira quién está. `alListo(false)`: no dejó entrar. */
function abrirCable(canal: string, yo: string | null, al: { gente: (g: EnVoz[]) => void; senal?: (s: Senal) => void; listo?: (si: boolean) => void }): Cable {
  const llega = (x: unknown) => { const s = yo && leerSenal(x, yo); if (s) al.senal?.(s); };
  if (cliente) {
    let cerrado = false;
    const c = cliente.channel(`voz:${canal}`, { config: { private: true, presence: { key: yo ?? crypto.randomUUID() }, broadcast: { self: false } } });
    c.on("presence", { event: "sync" }, () => { if (!cerrado) al.gente(leerGente(Object.values(c.presenceState()).flat())); });
    c.on("broadcast", { event: "saludo" }, ({ payload }) => { if (!cerrado) llega(payload); });
    void conSesion().then(() => { if (!cerrado) c.subscribe(s => { if (cerrado) return; if (s === "SUBSCRIBED") al.listo?.(true); else if (s === "CHANNEL_ERROR") al.listo?.(false); }); });
    return { decir: e => { void c.track(e); }, mandar: s => { void c.send({ type: "broadcast", event: "saludo", payload: s }); }, cerrar: () => { cerrado = true; void c.untrack(); void cliente!.removeChannel(c); } };
  }
  const radio = new BroadcastChannel(`alv-voz-${canal}`), vistos = new Map<string, { e: EnVoz; t: number }>();
  let mio: EnVoz | null = null;
  const publicar = () => al.gente(leerGente([...vistos.values()].map(v => v.e)));
  const latir = () => { if (mio) { vistos.set(mio.con, { e: mio, t: Date.now() }); radio.postMessage({ e: mio }); } for (const [k, v] of vistos) if (Date.now() - v.t > 5000) vistos.delete(k); publicar(); };
  radio.onmessage = ev => { const d = ev.data as { e?: EnVoz; s?: unknown; adios?: string }; if (d.e) vistos.set(d.e.con, { e: d.e, t: Date.now() }); if (d.adios) vistos.delete(d.adios); if (d.s) llega(d.s); else publicar(); };
  const reloj = setInterval(latir, 1000);
  setTimeout(() => al.listo?.(true), 0);
  return { decir: e => { mio = e; latir(); }, mandar: s => radio.postMessage({ s }), cerrar: () => { clearInterval(reloj); if (mio) radio.postMessage({ adios: mio.con }); radio.close(); } };
}

/** Quién está en la voz de un canal, sin entrar. */
export const mirarVoz = (canal: string, al: (g: EnVoz[]) => void): (() => void) => { const c = abrirCable(canal, null, { gente: al }); return c.cerrar; };

interface Par { pc: RTCPeerConnection; n: string; audio: HTMLAudioElement; intentos: number; reloj?: ReturnType<typeof setTimeout> }
export interface Voz { mudo: (si: boolean) => void; salir: () => void }

/** Junta los caminos de red antes de saludar: un solo mensaje por lado en vez de decenas. */
const caminos = (pc: RTCPeerConnection) => new Promise<void>(r => {
  if (pc.iceGatheringState === "complete") { r(); return; }
  const t = setTimeout(r, 1500);
  pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); r(); } });
});

/** Pide el micrófono y entra. Un texto es el aviso de por qué no se pudo. */
export async function entrarVoz(canal: string, yo: { id: string; nombre: string }, al: { gente: (g: EnVoz[]) => void; /** Con quiénes no se pudo conectar. */ fallan: (cons: string[]) => void; caida: () => void }): Promise<Voz | string> {
  if (typeof RTCPeerConnection === "undefined" || !navigator.mediaDevices?.getUserMedia) return "Este navegador no deja usar la voz.";
  let micro: MediaStream;
  try { micro = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { return (e as DOMException).name === "NotFoundError" ? "No encuentro un micrófono." : "Da permiso al micrófono para hablar."; }

  const con = crypto.randomUUID(), pares = new Map<string, Par>(), fallan = new Set<string>(), espera = new Map<string, Senal>();
  let gente: EnVoz[] = [], mudo = false, dentro = false, fuera = false;
  const estoy = (c: string) => gente.some(g => g.con === c);
  const avisarFallas = () => al.fallan([...fallan]);
  const soltar = (otro: string) => { const p = pares.get(otro); if (!p) return; pares.delete(otro); clearTimeout(p.reloj); p.pc.onconnectionstatechange = null; p.pc.close(); p.audio.srcObject = null; };
  const nuevo = (otro: string, n: string, intentos: number): Par => {
    soltar(otro);
    const pc = new RTCPeerConnection(ICE), audio = new Audio(), p: Par = { pc, n, audio, intentos };
    audio.autoplay = true;
    for (const t of micro.getTracks()) pc.addTrack(t, micro);
    pc.ontrack = e => { audio.srcObject = e.streams[0] ?? new MediaStream([e.track]); void audio.play().catch(() => { /* suena en cuanto toquen la pantalla */ }); };
    const revisar = () => {
      if (pares.get(otro) !== p) return;
      if (pc.connectionState === "connected") { p.intentos = 0; clearTimeout(p.reloj); if (fallan.delete(otro)) avisarFallas(); return; }
      if (pc.connectionState === "failed") fallar();
    };
    const fallar = () => {
      if (pares.get(otro) !== p || pc.connectionState === "connected") return;
      fallan.add(otro); avisarFallas();
      if (leToca(con, otro) && p.intentos < INTENTOS && estoy(otro)) void llamar(otro, p.intentos + 1);
    };
    pc.onconnectionstatechange = revisar;
    p.reloj = setTimeout(fallar, 15000); // el saludo pudo perderse
    pares.set(otro, p);
    return p;
  };
  const saludar = async (otro: string, p: Par) => { await caminos(p.pc); const d = p.pc.localDescription; if (d && pares.get(otro) === p) cable.mandar({ de: con, para: otro, n: p.n, sdp: { type: d.type as "offer" | "answer", sdp: d.sdp } }); };
  const llamar = async (otro: string, intentos = 0) => {
    const p = nuevo(otro, crypto.randomUUID(), intentos);
    try { await p.pc.setLocalDescription(await p.pc.createOffer()); await saludar(otro, p); } catch (e) { console.error("voz", e); }
  };
  const recibir = async (s: Senal) => {
    // Solo se contesta a quien se ve en la lista: nadie escucha escondido. Si su nombre aún no llega, se espera.
    if (!estoy(s.de)) { espera.set(s.de, s); return; }
    try {
      if (s.sdp.type === "answer") { const p = pares.get(s.de); if (p?.n === s.n && p.pc.signalingState === "have-local-offer") await p.pc.setRemoteDescription(s.sdp); return; }
      if (leToca(con, s.de)) return;
      const p = nuevo(s.de, s.n, 0);
      await p.pc.setRemoteDescription(s.sdp); await p.pc.setLocalDescription(await p.pc.createAnswer()); await saludar(s.de, p);
    } catch (e) { console.error("voz", e); }
  };
  const salir = () => { if (fuera) return; fuera = true; for (const k of [...pares.keys()]) soltar(k); for (const t of micro.getTracks()) t.stop(); cable.cerrar(); };
  let contestar: (r: Voz | string) => void = () => {};
  const resultado = new Promise<Voz | string>(r => { contestar = r; });
  const entrar = () => {
    if (dentro || fuera) return;
    if (gente.length >= MAX_VOZ) { salir(); contestar(`La voz está llena: caben ${MAX_VOZ}.`); return; }
    dentro = true; cable.decir({ con, ...yo, mudo });
    contestar({ salir, mudo: si => { mudo = si; for (const t of micro.getAudioTracks()) t.enabled = !si; cable.decir({ con, ...yo, mudo }); } });
  };
  const cable: Cable = abrirCable(canal, con, {
    gente: g => {
      if (fuera) return;
      gente = g; al.gente(g);
      if (!dentro) return;
      for (const k of [...pares.keys()]) if (!estoy(k)) { soltar(k); if (fallan.delete(k)) avisarFallas(); }
      for (const { con: otro } of g) {
        if (otro === con) continue;
        const s = espera.get(otro); if (s) { espera.delete(otro); void recibir(s); }
        if (!pares.has(otro) && estoy(con) && leToca(con, otro)) void llamar(otro);
      }
    },
    senal: s => { if (dentro && !fuera) void recibir(s); },
    // Primero llega quién está y luego se entra; si el canal se cae y vuelve, hay que decir otra vez que aquí sigo.
    listo: si => { if (!si) { if (!dentro) { salir(); contestar("No se pudo entrar a la voz."); } return; } if (dentro) cable.decir({ con, ...yo, mudo }); else setTimeout(entrar, 400); },
  });
  setTimeout(() => { if (!dentro && !fuera) { salir(); contestar("No se pudo entrar a la voz."); } }, 12000);
  // Desconectaron el micrófono o le quitaron el permiso.
  for (const t of micro.getTracks()) t.onended = () => { if (!fuera) { salir(); al.caida(); } };
  return resultado;
}
