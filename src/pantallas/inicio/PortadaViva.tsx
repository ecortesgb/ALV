// La azotea en 3D de la portada (tools/personajes/minijuegos/portada.html, dentro de un marco). Sin sesión no
// hay figuras (son privadas): se ve la azotea sola, con luces y confeti. Si va lenta se dibuja más sencilla. Ya no hay foto.
import { useEffect, useRef, useState } from "react";
import { figuraActiva, useCapsulas } from "../../app/figura3d";
import { useMomentoDia } from "../../app/horaDelDia";
import { movimientoReducido, preferencias } from "../../app/preferencias";
import { useSesion } from "../../app/sesion";
import { banderaV3, fuenteDePersonajes, personajeDeFigura } from "../../personajes/integracion";
import { calidadPortada, masSencilla, puedePortadaViva } from "./puede";

export type EstadoViva = "espera" | "preparando" | "lista" | "sin";
const enviar = (f: HTMLIFrameElement | null, m: object) => f?.contentWindow?.postMessage({ origen: "alv", ...m }, location.origin);

export function PortadaViva({ visible, entra, alCambiar }: { visible: boolean; entra: boolean; alCambiar: (e: EstadoViva) => void }) {
  const { fase, uid } = useSesion(), momento = useMomentoDia();
  const marco = useRef<HTMLIFrameElement>(null), mio = personajeDeFigura(figuraActiva(useCapsulas(uid || "nadie")));
  const [fuente, setFuente] = useState<string | null | undefined>(undefined), [quitada, setQuitada] = useState(false), [ambiente] = useState(momento);
  const avisa = useRef(alCambiar); avisa.current = alCambiar;
  const datos = useRef({ fuente, mio }); datos.current = { fuente, mio };
  /** Con qué personaje se armó (undefined: todavía no). */
  const mandado = useRef<string | null | undefined>(undefined);
  const [calidad, setCalidad] = useState(() => calidadPortada(preferencias().calidad, matchMedia("(pointer: coarse)").matches));
  const quitar = () => { setQuitada(true); avisa.current("sin"); };
  const lento = useRef(() => {}); lento.current = () => { const c = masSencilla(calidad); if (c) { mandado.current = undefined; setCalidad(c); } else quitar(); };

  useEffect(() => {
    if (fase === "cargando") return;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (!puedePortadaViva({ quieto: movimientoReducido(), memoria: nav.deviceMemory, ahorro: nav.connection?.saveData })) { avisa.current("sin"); return; }
    if (fase !== "dentro" || !banderaV3()) { avisa.current("preparando"); setFuente(null); return; }
    let vivo = true;
    // El marco se crea después de esto: así ya queda bajo el service worker que entrega las figuras privadas.
    fuenteDePersonajes().then(f => { if (!vivo) return; avisa.current("preparando"); setFuente(f || null); }, () => { if (vivo) { avisa.current("preparando"); setFuente(null); } });
    return () => { vivo = false; };
  }, [fase]);
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.origin !== location.origin || !marco.current || e.source !== marco.current.contentWindow || e.data?.origen !== "portada") return;
      if (e.data.tipo === "puesta") { mandado.current = datos.current.mio; enviar(marco.current, { tipo: "elenco", ...datos.current }); }
      if (e.data.tipo === "listo") avisa.current("lista");
      if (e.data.tipo === "fallo") quitar();
      if (e.data.tipo === "lento") lento.current();
    };
    const mirar = (e: PointerEvent) => { if (e.pointerType === "mouse") enviar(marco.current, { tipo: "mirar", x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }); };
    addEventListener("message", f); addEventListener("pointermove", mirar, { passive: true });
    return () => { removeEventListener("message", f); removeEventListener("pointermove", mirar); };
  }, []);
  // En un aparato nuevo tu personaje llega de la nube un poco después: se arma otra vez, ahora contigo al centro.
  useEffect(() => { if (mio && mandado.current === null) { mandado.current = mio; marco.current?.contentWindow?.location.reload(); } }, [mio]);
  useEffect(() => { if (entra) enviar(marco.current, { tipo: "entrar" }); }, [entra]);

  if (fuente === undefined || quitada) return null;
  return <><iframe key={calidad} ref={marco} className={"ini-viva" + (visible ? " ya" : "")} title="La azotea de ALV" tabIndex={-1} aria-hidden="true"
    src={`${import.meta.env.BASE_URL}tools/personajes/minijuegos/portada.html?ambiente=${ambiente}&calidad=${calidad}`} /><div className="ini-velo" /></>;
}
