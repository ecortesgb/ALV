// Foto de la figura parada en la columna mientras carga su visor 3D; se quita sola cuando la escena dice «listo» (CSS).
import { useEffect, useRef } from "react";
import { semillaDe, useFoto } from "../../app/figura3d";
import type { FiguraV2 } from "../../content/personaje";
import { sitioMenu } from "../../foro/ForoMenu";
import "./foto-mientras.css";

export function FotoMientras({ id, figura }: { id: string; figura: FiguraV2 | null }) {
  const url = useFoto(figura, figura ? undefined : semillaDe(id));
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => sitioMenu(p => {
    const el = ref.current; if (!el) return;
    const zoom = (el as HTMLImageElement & { currentCSSZoom?: number }).currentCSSZoom || 1;
    el.style.height = `${p.alto / zoom}px`;
    el.style.transform = `translate(${p.x / zoom}px, ${p.y / zoom}px) translate(-50%, -100%)`;
  }), [url]);
  return url ? <img ref={ref} className="pf-mientras" src={url} alt="" decoding="async" draggable={false} /> : null;
}
