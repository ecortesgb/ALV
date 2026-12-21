// Escenario intercambiable del HUB: la azotea (una imagen por momento del día) y el velo de legibilidad.
import type { CSSProperties } from "react";
import type { Ambiente, MomentoAzotea } from "./paquetes";

const url = (nombre: string) => `url("${new URL(`${import.meta.env.BASE_URL}arte/${nombre}`, document.baseURI).href}")`;
const arte = (base: string) => ({ "--arte-g": url(`${base}-1920.webp`), "--arte-c": url(`${base}-1100.webp`) }) as CSSProperties;

export function EscenarioFondo({ ambiente, momento, velo, tema }: { ambiente: Ambiente; momento: MomentoAzotea; velo: number;
  /** url() del fondo del tema de tu personaje (temas.ts): reemplaza la azotea entera. */ tema?: string | null }) {
  return (
    <div className={`az-escenario m-${momento}`} style={{ "--az-velo": velo } as CSSProperties} aria-hidden="true">
      {/* Con pedestal pintado el fondo no se mueve con el cursor: la figura va clavada encima. */}
      {tema ? <div className="az-capa az-fondo az-p2 az-tema" style={{ "--arte-g": tema, "--arte-c": tema } as CSSProperties} />
      : ambiente.fondo ? <div className={"az-capa az-fondo" + (ambiente.pedestal ? "" : " az-p2")} style={arte(ambiente.fondo)} /> : null}
      <div className="az-velo" />
    </div>
  );
}
