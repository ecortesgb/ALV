import type { CSSProperties } from "react";
import { capasBrillo, destellosBrillo } from "../app/brilloRareza";
import { brilloPersonaje } from "../app/portadas";
import type { Rareza } from "../content/rarezas";
import "./brillo-rareza.css";

/** Va dentro de una caja con `br-carta`, `data-rareza` y posición relativa, después de la imagen. Sin máscara no brilla. */
export function BrilloRareza({ id, nivel }: { id: string; nivel: Rareza }) {
  const m = brilloPersonaje(id), capas = capasBrillo(nivel);
  if (!m || !capas.length) return null;
  return <span className="br" aria-hidden="true" style={{ "--m": `url("${m}")` } as CSSProperties}>
    {capas.map(c => <i key={c} className={c} />)}
    {destellosBrillo(nivel).map(([x, y], k) => <b key={k} style={{ left: x + "%", top: y + "%", animationDelay: -k * .37 + "s" }} />)}
  </span>;
}
