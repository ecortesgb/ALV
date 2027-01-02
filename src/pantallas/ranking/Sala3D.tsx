// Puente entre la pantalla y la sala en 3D (escena3d.ts): monta UN solo lienzo detrás de los paneles, lo suelta al salir
// y le pasa los datos de cada parada. Si no hay WebGL o three.js no llega, `plana` queda en true y los paneles siguen igual.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { cargarTres } from "../../foro/Foro";
import { useTaparPared } from "../../foro/tapada";
import { calidadAzotea, movimientoReducido, suscribirPreferencias } from "../../app/preferencias";
import { useFoto, semillaDe, type Encuadre } from "../../app/figura3d";
import type { FiguraV2 } from "../../content/personaje";
import type { DatosSala, Parada, Sala } from "./escena3d";

export interface MandoSala { /** Sin 3D: la parada pone su propio respaldo. */ plana: boolean; pon(d: DatosSala): void; foto(sitio: string, url: string | null): void; ventana: RefObject<HTMLDivElement>; toca(x: number, y: number): string | null; mide(): void; paso(d: 1 | -1): void }
const Ctx = createContext<MandoSala>({ plana: true, pon() {}, foto() {}, ventana: { current: null }, toca: () => null, mide() {}, paso() {} });
export const useSala = () => useContext(Ctx);
export const ProveeSala = Ctx.Provider;

export function usarSala(parada: Parada, elegido: string | null, paso: (d: 1 | -1) => void) {
  const host = useRef<HTMLDivElement>(null), ventana = useRef<HTMLDivElement>(null), sala = useRef<Sala | null>(null), datos = useRef<DatosSala>({}), donde = useRef({ parada, elegido }), pasa = useRef(paso);
  const [plana, setPlana] = useState(false), [lista, setLista] = useState(false), [vuelta, setVuelta] = useState(0);
  useTaparPared(lista && !plana);
  donde.current = { parada, elegido }; pasa.current = paso;
  const mide = useCallback(() => {
    const h = host.current?.getBoundingClientRect(), v = ventana.current?.getBoundingClientRect(); if (!h || !h.width || !v || !v.width) return;
    sala.current?.mide(h.width, h.height, { x: v.left - h.left, y: v.top - h.top, w: v.width, h: v.height });
  }, []);
  useEffect(() => {
    let vivo = true, s: Sala | null = null; setLista(false);
    const falla = () => { if (!vivo) return; sala.current = null; s?.soltar(); s = null; setPlana(true); };
    void Promise.all([cargarTres(), import("./escena3d"), document.fonts?.load('italic 800 40px "Barlow Condensed"').catch(() => null)]).then(([T, m]) => {
      if (!vivo || !host.current) return;
      const c = document.createElement("canvas"); host.current.append(c);
      try { s = new m.Sala(T, c, { calidad: calidadAzotea(matchMedia("(pointer: coarse)").matches), quieto: movimientoReducido() }, falla); } catch (e) { c.remove(); throw e; }
      sala.current = s; s.pon(datos.current); s.irA(donde.current.parada, donde.current.elegido); mide(); setLista(true);
      if (import.meta.env.DEV) (window as unknown as { __sala?: Sala }).__sala = s;
    }).catch(falla);
    return () => { vivo = false; sala.current = null; s?.soltar(); };
  }, [vuelta, mide]);
  // Cambiar la calidad o las animaciones en Ajustes la rearma.
  useEffect(() => { const firma = () => `${calidadAzotea(false)}${movimientoReducido()}`; let antes = firma(); return suscribirPreferencias(() => { const f = firma(); if (f !== antes) { antes = f; setVuelta(n => n + 1); } }); }, []);
  useEffect(() => { sala.current?.irA(parada, elegido); mide(); }, [parada, elegido, mide]);
  useEffect(() => { const o = new ResizeObserver(mide); if (host.current) o.observe(host.current); return () => o.disconnect(); }, [mide]);
  const mando = useMemo<MandoSala>(() => ({
    plana, ventana, mide, paso: d => pasa.current(d),
    pon: d => { datos.current = { ...datos.current, ...d }; sala.current?.pon({ ...d, fotos: datos.current.fotos }); },
    foto: (k, url) => { datos.current.fotos = { ...datos.current.fotos, [k]: url }; sala.current?.pon({ fotos: datos.current.fotos }); },
    toca: (x, y) => { const r = host.current?.getBoundingClientRect(); return r ? sala.current?.toca(x - r.left, y - r.top) ?? null : null; },
  }), [plana, mide]);
  return { mando, lienzo: <div ref={host} className={"rk-sala" + (lista ? " lista" : "") + (plana ? " plana" : "")} aria-hidden="true" /> };
}

/** El hueco por donde se ve la sala. Deslizar pasa de parada (o lo que diga `alPasar`); un toque avisa qué hay debajo. */
export function Ventana({ children, alTocar, alPasar }: { children?: ReactNode; alTocar?: (que: string) => void; alPasar?: (d: 1 | -1) => void }) {
  const s = useSala(), de = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { const o = new ResizeObserver(s.mide); if (s.ventana.current) o.observe(s.ventana.current); s.mide(); return () => o.disconnect(); }, [s]);
  return (
    <div ref={s.ventana} className="rk-ventana" onPointerDown={e => { de.current = { x: e.clientX, y: e.clientY }; }} onPointerCancel={() => { de.current = null; }}
      onPointerUp={e => {
        const a = de.current; de.current = null; if (!a) return; const dx = e.clientX - a.x, dy = e.clientY - a.y;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.3) (alPasar ?? s.paso)(dx < 0 ? 1 : -1);
        else if (Math.hypot(dx, dy) < 10 && alTocar) { const q = s.toca(e.clientX, e.clientY); if (q) alTocar(q); }
      }}>{children}</div>
  );
}

/** Lleva la foto de una figura a un sitio de la sala. */
export function FotoEnSala({ sitio, figura, id, encuadre }: { sitio: string; figura: FiguraV2 | null; id: string; encuadre: Encuadre }) {
  const { foto } = useSala(), url = useFoto(figura, figura ? undefined : semillaDe(id), encuadre);
  useEffect(() => { foto(sitio, url); return () => foto(sitio, null); }, [foto, sitio, url]);
  return null;
}
