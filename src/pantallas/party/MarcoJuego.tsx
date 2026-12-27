// El minijuego (en la pantalla) o su mando (en el celular), encima de todo y sin salir de ALV. Mientras está abierto, lo demás
// de la app no se monta: ni gasta memoria ni contesta botones. Al cerrarse, la app se arma otra vez donde estaba.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { alCambiarJuego, cerrarJuego, juegoAbierto, recordarJuego } from "../../app/marco";
import { useMusicaPartida } from "../../app/musica";
import { callarVoz } from "../../app/vozNarrador";
import "./marco.css";

export function ConJuego({ children }: { children: ReactNode }) {
  const url = useSyncExternalStore(alCambiarJuego, juegoAbierto, () => null);
  return url ? <MarcoJuego key={url} url={url} /> : <>{children}</>;
}

function MarcoJuego({ url }: { url: string }) {
  const ref = useRef<HTMLIFrameElement>(null), [listo, setListo] = useState(false), mando = /\/control\.html/.test(url);
  useMusicaPartida("calla");
  useEffect(() => {
    callarVoz();
    const oir = (e: MessageEvent) => {
      const d = e.data as { origen?: unknown; tipo?: unknown; a?: unknown } | null;
      if (e.origin === location.origin && e.source === ref.current?.contentWindow && d?.origen === "juego" && d.tipo === "salir") cerrarJuego(typeof d.a === "string" ? d.a : null);
    };
    const anotar = () => { try { const u = ref.current?.contentWindow?.location.href; if (u && u !== "about:blank") recordarJuego(u); } catch { /* todavía carga */ } };
    addEventListener("message", oir); const r = setInterval(anotar, 5000);
    return () => { removeEventListener("message", oir); clearInterval(r); };
  }, []);
  // El teclado y los controles los oye la página del juego.
  const cargo = () => { setListo(true); ref.current?.focus(); ref.current?.contentWindow?.focus(); };
  return <div className={"mj-marco" + (mando ? " mando" : "")} data-en-juego="">
    {!listo && <p role="status">Abriendo el juego…</p>}
    <iframe ref={ref} src={url} title={mando ? "Mando del juego" : "Juego"} allow="fullscreen; autoplay; gamepad; screen-wake-lock" onLoad={cargo} />
  </div>;
}
