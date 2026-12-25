// Tarjeta de los retos de vasos, globos y pelotas dentro del menú de NALVideños: igual que las demás categorías.
import type { CSSProperties } from "react";
import { RETOS_FIESTA } from "../../content/fiestaVivo";
import { LienzoReto } from "../../juegos/navidad/MesaReto";

/** Abanico de retos en movimiento, con el mismo marco que las portadas. */
export const AbanicoRetos = ({ ids }: { ids: readonly string[] }) => (
  <span className="vt-cat-fan" aria-hidden="true">
    {ids.slice(0, 3).map((id, k, xs) => <span key={id} className="vt-cat-carta vt-reto" style={{ "--k": k - (xs.length - 1) / 2, zIndex: 3 - Math.abs(k - (xs.length - 1) / 2) * 2 } as CSSProperties}><LienzoReto id={id} /></span>)}
  </span>
);
export function TarjetaRetos({ indice, onClick }: { indice: number; onClick: () => void }) {
  return (
    <button type="button" role="listitem" className="vt-cat" style={{ "--vc": "#8e5bd8", "--i": indice } as CSSProperties} onClick={onClick}
      aria-label={`Vasos, globos y pelotas: ${RETOS_FIESTA.length} retos con cronómetro`}>
      <AbanicoRetos ids={["piramide", "derriba", "pong"]} />
      <span className="vt-cat-txt"><b>Vasos, globos y pelotas</b><small>{RETOS_FIESTA.length}</small></span>
    </button>
  );
}
