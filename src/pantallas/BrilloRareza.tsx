import type { CSSProperties } from "react";
import { capasBrillo, destellosBrillo } from "../app/brilloRareza";
import { brilloPersonaje } from "../app/portadas";
import type { Rareza } from "../content/rarezas";
import "./brillo-rareza.css";

/** Va dentro de una caja con `br-carta`, `data-rareza` y posición relativa, después de la imagen. `mascara`: la de una carta que no es
 *  de personaje. Sin máscara no brilla. */
export function BrilloRareza({ id, nivel, mascara = brilloPersonaje(id) }: { id: string; nivel: Rareza; mascara?: string | null }) {
  const capas = capasBrillo(nivel);
  if (!mascara || !capas.length) return null;
  return <span className="br" aria-hidden="true" style={{ "--m": `url("${mascara}")` } as CSSProperties}>
    {capas.map(c => <i key={c} className={c} />)}
    {destellosBrillo(nivel).map(([x, y], k) => <b key={k} style={{ left: x + "%", top: y + "%", animationDelay: -k * .37 + "s" }} />)}
  </span>;
}
