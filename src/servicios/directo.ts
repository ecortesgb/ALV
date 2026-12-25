// Conexión directa entre la pantalla y cada celular por el wifi de la casa (WebRTC), con la de internet de respaldo (Elías, 25 dic 2026).
// Módulo sin dependencias: quien lo usa presta su canal de siempre para saludarse (`mandar`/`senal`) y sigue mandando por ahí lo importante.
// No usa servidores de ayuda (STUN/TURN): si el celular no está en la misma red, no conecta y todo sigue por internet.
// Lo que llega por aquí vale lo mismo que lo del canal: quien lo recibe lo valida igual.

/** El saludo para conectarse. `p` pantalla, `c` celular, `k` intento. */
export interface Senal { p: string; c: string; k: string; t: "oferta" | "respuesta"; sdp: string }
const corto = (x: unknown): x is string => typeof x === "string" && x.length > 0 && x.length <= 60;
export function leerSenal(x: unknown): Senal | null {
  const s = x as Partial<Senal> | null;
  return s && typeof s === "object" && corto(s.p) && corto(s.c) && corto(s.k) && (s.t === "oferta" || s.t === "respuesta")
    && typeof s.sdp === "string" && s.sdp.startsWith("v=0") && s.sdp.length <= 8000 ? { p: s.p, c: s.c, k: s.k, t: s.t, sdp: s.sdp } : null;
}

export const PULSO_MS = 700, /** Sin oírlo este tiempo, lo pesado vuelve a ir por internet. */ SANO_MS = 2200, /** Y con este, se corta y se intenta de nuevo. */ CORTE_MS = 6000,
  ESPERA_CONEXION_MS = 8000, MAX_ENLACES = 20, MAX_TEXTO = 24000;
export const azarCorto = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

export interface Directo {
  /** La pantalla oyó a este celular por el canal de siempre: si no hay enlace, lo intenta. */
  oir: (id: string) => void;
  senal: (x: unknown) => void;
  /** Manda a uno o a todos los que responden bien; devuelve a quiénes. `rapido`: sin reintentos (la palanca). */
  enviar: (texto: string, a?: string, rapido?: boolean) => string[];
  sanos: () => string[];
  cerrar: () => void;
}
interface Enlace { k: string; par: RTCPeerConnection; f: RTCDataChannel | null; r: RTCDataChannel | null; nace: number; visto: number }

export function crearDirecto(o: {
  lado: "pantalla" | "celular"; yo: string; mandar: (s: Senal) => void; alMensaje: (de: string, texto: string) => void;
  alCambio?: (ids: string[]) => void; crearPar?: () => RTCPeerConnection;
}): Directo {
  const nada: Directo = { oir: () => {}, senal: () => {}, enviar: () => [], sanos: () => [], cerrar: () => {} };
  const crearPar = o.crearPar ?? (typeof RTCPeerConnection === "undefined" ? null : () => new RTCPeerConnection({ iceServers: [] }));
  if (!crearPar) return nada;
  const enlaces = new Map<string, Enlace>(), intentos = new Map<string, { veces: number; proximo: number }>();
  let cerrado = false, antes = "";
  const abierto = (e: Enlace) => e.f?.readyState === "open";
  const sano = (e: Enlace) => abierto(e) && Date.now() - e.visto < SANO_MS;
  const sanos = () => [...enlaces].filter(([, e]) => sano(e)).map(([id]) => id).sort();
  const avisar = () => { const s = sanos(), t = s.join(); if (t !== antes) { antes = t; o.alCambio?.(s); } };
  const cortar = (id: string, e: Enlace) => {
    if (enlaces.get(id) === e) enlaces.delete(id);
    try { e.par.close(); } catch { /* ya estaba cerrado */ }
    avisar();
  };
  const oirCanal = (id: string, e: Enlace, c: RTCDataChannel, confiable: boolean) => {
    if (confiable) e.f = c; else e.r = c;
    c.onmessage = ev => {
      if (enlaces.get(id) !== e) return;
      e.visto = Date.now(); avisar();
      if (typeof ev.data === "string" && ev.data !== "." && ev.data.length <= MAX_TEXTO) o.alMensaje(id, ev.data);
    };
    const abre = () => { if (enlaces.get(id) !== e || !confiable) return; e.visto = Date.now(); intentos.delete(id); avisar(); };
    c.onopen = abre; if (c.readyState === "open") abre();
    c.onclose = () => { if (confiable) cortar(id, e); };
  };
  const nuevo = (id: string, k: string) => {
    const viejo = enlaces.get(id); if (viejo) cortar(id, viejo);
    const e: Enlace = { k, par: crearPar(), f: null, r: null, nace: Date.now(), visto: 0 };
    enlaces.set(id, e);
    e.par.onconnectionstatechange = () => { if (e.par.connectionState === "failed" || e.par.connectionState === "closed") cortar(id, e); };
    return e;
  };
  /** Las direcciones van dentro del mismo saludo: un solo mensaje por lado. */
  const juntar = (p: RTCPeerConnection) => new Promise<void>(si => {
    if (p.iceGatheringState === "complete") return si();
    const t = setTimeout(si, 1500);
    p.addEventListener("icegatheringstatechange", () => { if (p.iceGatheringState === "complete") { clearTimeout(t); si(); } });
  });
  const saludar = async (id: string, e: Enlace, t: Senal["t"]) => {
    await e.par.setLocalDescription(t === "oferta" ? await e.par.createOffer() : await e.par.createAnswer());
    await juntar(e.par);
    const sdp = e.par.localDescription?.sdp;
    if (!cerrado && sdp && enlaces.get(id) === e) o.mandar({ p: t === "oferta" ? o.yo : id, c: t === "oferta" ? id : o.yo, k: e.k, t, sdp });
  };
  const reloj = setInterval(() => {
    const ya = Date.now();
    for (const [id, e] of [...enlaces]) {
      if (abierto(e)) { if (ya - e.visto > CORTE_MS) { cortar(id, e); continue; } try { e.f!.send("."); } catch { /* se corta solo */ } }
      else if (ya - e.nace > ESPERA_CONEXION_MS) cortar(id, e);
    }
    avisar();
  }, PULSO_MS);
  return {
    oir: id => {
      if (cerrado || o.lado !== "pantalla" || !corto(id) || enlaces.has(id) || enlaces.size >= MAX_ENLACES) return;
      const ya = Date.now(), i = intentos.get(id) ?? { veces: 0, proximo: 0 };
      if (ya < i.proximo) return;
      // Si no se puede (otra red, wifi que separa aparatos), se intenta cada vez menos.
      i.veces++; i.proximo = ya + Math.min(120000, 5000 * 2 ** i.veces); intentos.set(id, i);
      if (intentos.size > 200) intentos.delete(intentos.keys().next().value!);
      const e = nuevo(id, azarCorto());
      void (async () => {
        try {
          oirCanal(id, e, e.par.createDataChannel("f"), true);
          oirCanal(id, e, e.par.createDataChannel("r", { ordered: false, maxRetransmits: 0 }), false);
          await saludar(id, e, "oferta");
        } catch { cortar(id, e); }
      })();
    },
    senal: x => {
      const s = leerSenal(x); if (!s || cerrado) return;
      if (o.lado === "pantalla") {
        const e = enlaces.get(s.c);
        if (s.t !== "respuesta" || s.p !== o.yo || !e || e.k !== s.k || e.par.signalingState !== "have-local-offer") return;
        e.par.setRemoteDescription({ type: "answer", sdp: s.sdp }).catch(() => cortar(s.c, e));
        return;
      }
      if (s.t !== "oferta" || s.c !== o.yo || !enlaces.has(s.p) && enlaces.size >= 4) return;
      const e = nuevo(s.p, s.k);
      e.par.ondatachannel = ev => oirCanal(s.p, e, ev.channel, ev.channel.label === "f");
      void (async () => { try { await e.par.setRemoteDescription({ type: "offer", sdp: s.sdp }); await saludar(s.p, e, "respuesta"); } catch { cortar(s.p, e); } })();
    },
    enviar: (texto, a, rapido = false) => {
      const fueron: string[] = [];
      if (cerrado || texto.length > MAX_TEXTO) return fueron;
      for (const [id, e] of enlaces) {
        if (a !== undefined && id !== a || !sano(e)) continue;
        const c = rapido && e.r?.readyState === "open" ? e.r : e.f!;
        try { if (c.bufferedAmount > 200000) continue; c.send(texto); fueron.push(id); } catch { /* sigue por internet */ }
      }
      return fueron;
    },
    sanos,
    cerrar: () => { if (cerrado) return; cerrado = true; clearInterval(reloj); for (const e of enlaces.values()) { e.par.onconnectionstatechange = null; if (e.f) e.f.onclose = null; try { e.par.close(); } catch { /* ya */ } } enlaces.clear(); },
  };
}

/**
 * Lo importante viaja por los dos caminos y cuenta el que llegue primero. `v` es cada vez que un aparato abre su canal y `n` su
 * cuenta. En lo que se repite sin parar (palanca, estado) solo pasa lo más nuevo: lo atrasado del otro camino se tira.
 */
export function crearFiltro(seguidos: ReadonlySet<string>) {
  const de = new Map<string, { max: number; vistos: Set<number>; tipos: Map<string, number> }>();
  return (v: unknown, n: unknown, tipo: string): boolean => {
    if (!corto(v) || typeof n !== "number") return true; // versión anterior de la app: un solo camino
    let e = de.get(v);
    if (!e) { e = { max: 0, vistos: new Set(), tipos: new Map() }; de.set(v, e); if (de.size > 60) de.delete(de.keys().next().value!); }
    if (e.vistos.has(n) || n < e.max - 500) return false;
    if (seguidos.has(tipo)) { if (n <= (e.tipos.get(tipo) ?? 0)) return false; e.tipos.set(tipo, n); }
    e.vistos.add(n); e.max = Math.max(e.max, n);
    if (e.vistos.size > 1000) for (const x of e.vistos) if (x < e.max - 500) e.vistos.delete(x);
    return true;
  };
}
