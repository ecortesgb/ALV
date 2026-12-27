// Lo que se ve del chat fuera de él: el botón de una sala en línea y la voz abierta mientras se juega.
import { abrirChat, useHubVivo } from "../../app/hubVivo";
import { silenciar, useVoz } from "../../app/voz";
import { Gatillo } from "../azotea/Mando";
import "./botones-chat.css";

export const Globo = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>;
export const Contador = ({ n }: { n: number }) => n > 0 ? <i className="chb-n" aria-hidden="true">{n > 9 ? "9+" : n}</i> : null;

export function BotonChatSala({ sala }: { sala: string }) {
  const { sinLeer } = useHubVivo();
  return <button type="button" className="chb-sala" data-b="r2" onClick={() => void abrirChat(true, sala)} aria-label={sinLeer ? `Chat y voz, ${sinLeer} sin leer` : "Chat y voz de la sala"}><Gatillo b="r2" /><Globo /><Contador n={sinLeer} /></button>;
}

/** Tocar silencia. Con control se hace dentro del chat. */
export function VozAbierta() {
  const v = useVoz(), { abierto } = useHubVivo();
  if (!v.canal || abierto) return null;
  return <div className="D chb-capa"><button type="button" className={"chb-voz" + (v.mudo ? " mudo" : "")} data-gestos="" tabIndex={-1} onClick={silenciar} aria-label={v.mudo ? "Activar tu micrófono" : "Silenciar tu micrófono"}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />{v.mudo && <path d="M4 4l16 16" />}</svg>
    <b>{v.entrando ? "Entrando…" : v.mudo ? "Silenciado" : `En la voz: ${v.gente.length}`}</b></button></div>;
}
