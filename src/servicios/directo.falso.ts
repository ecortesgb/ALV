// Solo para pruebas: conexiones WebRTC de mentira (directo.test.ts y canal.test.ts).
/** Dos aparatos de mentira: se conectan al cruzar los saludos y se les puede cortar el wifi. */
export const aire = { vivo: true };
export class CanalFalso {
  readyState = "connecting"; bufferedAmount = 0; otro: CanalFalso | null = null;
  onmessage: ((e: { data: string }) => void) | null = null; onopen: (() => void) | null = null; onclose: (() => void) | null = null;
  constructor(public label: string) {}
  send(x: string) { const o = this.otro; if (aire.vivo) queueMicrotask(() => o?.onmessage?.({ data: x })); }
}
export const pares = new Map<string, ParFalso>(); let cuenta = 0;
export class ParFalso {
  id = `par${++cuenta}`; canales: CanalFalso[] = []; signalingState = "stable"; connectionState = "new"; iceGatheringState = "complete";
  localDescription: { sdp: string } | null = null; onconnectionstatechange: (() => void) | null = null; ondatachannel: ((e: { channel: CanalFalso }) => void) | null = null; con: ParFalso | null = null;
  constructor() { pares.set(this.id, this); }
  createDataChannel(l: string) { const c = new CanalFalso(l); this.canales.push(c); return c; }
  async createOffer() { return { type: "offer", sdp: `v=0 ${this.id}` }; }
  async createAnswer() { return { type: "answer", sdp: `v=0 ${this.id}` }; }
  async setLocalDescription(d: { type: string; sdp: string }) { this.localDescription = d; this.signalingState = d.type === "offer" ? "have-local-offer" : "stable"; }
  async setRemoteDescription(d: { type: string; sdp: string }) {
    this.con = pares.get(d.sdp.slice(4))!; this.signalingState = "stable"; if (d.type !== "answer" || !aire.vivo) return;
    for (const c of this.canales) { const o = new CanalFalso(c.label); c.otro = o; o.otro = c; c.readyState = o.readyState = "open"; this.con.ondatachannel?.({ channel: o }); c.onopen?.(); }
  }
  addEventListener() { /* ya juntó todo */ }
  close() { this.connectionState = "closed"; }
}
export const crearPar = () => new ParFalso() as unknown as RTCPeerConnection;
