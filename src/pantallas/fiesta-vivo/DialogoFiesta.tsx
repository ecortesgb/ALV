import { useEffect, useRef, type ReactNode } from "react";
import { BotonMando } from "../azotea/Mando";

export function DialogoFiesta({ titulo, children, cerrar, atras = "Atrás" }: { titulo: string; atras?: string; children: ReactNode; cerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="fv-dialogo" role="dialog" aria-modal="true" aria-label={titulo}
    onClose={cerrar} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
    <h2>{titulo}</h2><div className="fv-dialogo-cuerpo">{children}</div>
    <BotonMando b="o" onClick={() => ref.current?.close()}>{atras}</BotonMando>
  </dialog>;
}
