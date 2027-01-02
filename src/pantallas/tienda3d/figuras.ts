// Las minifiguras de verdad dentro del local: las arma el mismo motor del juego y quedan de pie en los pedestales.
import type { T3 } from "../mesa/escena";
import { cargarTres } from "../../foro/Foro";
import type { Plano } from "../../personajes/integracion";

export interface Motor { crear(p: unknown): Promise<Vivo>; }
export interface Vivo { obj: T3; tocar(cual: string, o?: object): unknown; tocarExt(glb: string, clip: string, o?: object): unknown; update(dt: number): void; alto(): number; quitar?(): void }
type Con = Window & { THREE?: T3; MotorPersonajes?: Motor | null };
const CDN = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/";
let motor: Promise<Motor | null> | null = null;
const guion = (src: string) => new Promise<void>((ok, mal) => { const s = document.createElement("script"); s.src = src; s.async = false; s.onload = () => ok(); s.onerror = () => { s.remove(); mal(new Error(src)); }; document.head.append(s); });

/** Carga una sola vez el motor de personajes sobre el Three que ya usa la Tienda. */
export function cargarMotor(): Promise<Motor | null> {
  return motor ??= (async () => {
    try {
      await cargarTres(); const w = window as unknown as Con, B = import.meta.env.BASE_URL;
      if (!w.THREE?.GLTFLoader) await guion(`${CDN}loaders/GLTFLoader.js`); if (!(w as { MeshoptDecoder?: unknown }).MeshoptDecoder) await guion(`${CDN}libs/meshopt_decoder.js`); if (!w.THREE?.SkeletonUtils) await guion(`${CDN}utils/SkeletonUtils.js`);
      await guion(`${B}personajes/logicas.js`); await guion(`${B}personajes/motor-personajes.js`); return w.MotorPersonajes ?? null;
    } catch { motor = null; return null; }
  })();
}
/** Gesto con el que saluda al ser elegido. */
export const gestoDe = (p: Plano) => (["victoria", "saludo", "entrada"] as const).find(g => (p as unknown as { clips?: Record<string, unknown> }).clips?.[g]);
