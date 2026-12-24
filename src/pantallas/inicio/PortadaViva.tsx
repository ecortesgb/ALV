// La azotea en 3D de la portada (tools/personajes/minijuegos/portada.html, dentro de un marco). Encima de la foto y solo si
// este aparato puede: con sesión, con permiso para las figuras, sin ahorro de datos y con movimiento permitido.
import { useEffect, useRef, useState } from "react";
import { figuraActiva, useCapsulas } from "../../app/figura3d";
import { useMomentoDia } from "../../app/horaDelDia";
import { movimientoReducido, preferencias } from "../../app/preferencias";
import { useSesion } from "../../app/sesion";
import { banderaV3, fuenteDePersonajes, personajeDeFigura } from "../../personajes/integracion";
import { puedePortadaViva } from "./puede";

export type EstadoViva = "espera" | "preparando" | "lista" | "foto";
const enviar = (f: HTMLIFrameElement | null, m: object) => f?.contentWindow?.postMessage({ origen: "alv", ...m }, location.origin);

export function PortadaViva({ visible, entra, alCambiar }: { visible: boolean; entra: boolean; alCambiar: (e: EstadoViva) => void }) {
  const { fase, uid } = useSesion(), momento = useMomentoDia();
  const marco = useRef<HTMLIFrameElement>(null), mio = personajeDeFigura(figuraActiva(useCapsulas(uid || "nadie")));
  const [fuente, setFuente] = useState<string | null>(null), [quitada, setQuitada] = useState(false), [ambiente] = useState(momento);
  const avisa = useRef(alCambiar); avisa.current = alCambiar;
  const datos = useRef({ fuente, mio }); datos.current = { fuente, mio };
  /** Con qué personaje se armó (undefined: todavía no). */
  const mandado = useRef<string | null | undefined>(undefined);
  const aFoto = () => { setQuitada(true); avisa.current("foto"); };

  useEffect(() => {
    if (fase === "cargando") return;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (fase !== "dentro" || !banderaV3() || !puedePortadaViva({ quieto: movimientoReducido(), calidad: preferencias().calidad, memoria: nav.deviceMemory, ahorro: nav.connection?.saveData })) { avisa.current("foto"); return; }
    let vivo = true;
    // El marco se crea después de esto: así ya queda bajo el service worker que entrega las figuras privadas.
    fuenteDePersonajes().then(f => { if (!vivo) return; if (f) { avisa.current("preparando"); setFuente(f); } else avisa.current("foto"); }, () => { if (vivo) avisa.current("foto"); });
    return () => { vivo = false; };
  }, [fase]);
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.origin !== location.origin || !marco.current || e.source !== marco.current.contentWindow || e.data?.origen !== "portada") return;
      if (e.data.tipo === "puesta") { mandado.current = datos.current.mio; enviar(marco.current, { tipo: "elenco", ...datos.current }); }
      if (e.data.tipo === "listo") avisa.current("lista");
      if (e.data.tipo === "fallo" || e.data.tipo === "lento") aFoto();
    };
    const mirar = (e: PointerEvent) => { if (e.pointerType === "mouse") enviar(marco.current, { tipo: "mirar", x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }); };
    addEventListener("message", f); addEventListener("pointermove", mirar, { passive: true });
    return () => { removeEventListener("message", f); removeEventListener("pointermove", mirar); };
  }, []);
  // En un aparato nuevo tu personaje llega de la nube un poco después: se arma otra vez, ahora contigo al centro.
  useEffect(() => { if (mio && mandado.current === null) { mandado.current = mio; marco.current?.contentWindow?.location.reload(); } }, [mio]);
  useEffect(() => { if (entra) enviar(marco.current, { tipo: "entrar" }); }, [entra]);

  if (!fuente || quitada) return null;
  return <><iframe ref={marco} className={"ini-viva" + (visible ? " ya" : "")} title="La azotea de ALV" tabIndex={-1} aria-hidden="true"
    src={`${import.meta.env.BASE_URL}tools/personajes/minijuegos/portada.html?ambiente=${ambiente}&calidad=${matchMedia("(pointer: coarse)").matches || preferencias().calidad === "media" ? "media" : "alta"}`} /><div className="ini-velo" /></>;
}
