// Ficha de jugador en la partida: el medallón del HUB teñido con su color del lobby, su busto y su número en la estrella
// (Elías, 28 nov: los círculos son los del HUB o, en juegos, del color que tocó en el lobby).
import type { CSSProperties, ReactNode } from "react";
import { claveArchivo, varsColor, type ColorJugador } from "../../app/colorJugador";
import { apodoDe } from "../../app/figura3d";
import type { FiguraV2 } from "../../content/personaje";
import { urlArte } from "../comun";
import { useNivelDe } from "../medallon/nivelesPantalla";
import type { Saga } from "../../app/medallon";
import { MedallonNivel } from "../medallon/MedallonNivel";
import "../azotea/azotea.css";
import { carpetaLobby } from "./version";

/** Fondo de la ficha: la cabina del color (sin color, la vacía). */
export const cabinaDe = (c: ColorJugador | null) => urlArte(`${carpetaLobby}/cabina-${c ? claveArchivo(c) : "vacia"}.webp`);

export function FichaJugador({ id, figura, nombre, color, tamano = 64, className = "", yo, soloCara, nuevo, children }: {
  id: string; figura: FiguraV2 | null | undefined; nombre: string; color: ColorJugador | null; tamano?: number; className?: string; yo?: boolean;
  /** Solo la cabina con el busto (sin nombre), para podios. */ soloCara?: boolean;
  /** Medallón nuevo con aro y nivel (ficha propia de la partida); sin esto, el viejo. */ nuevo?: { nivel: number | null; aro: Saga | null; resaltar?: boolean };
  children?: ReactNode;
}) {
  const apodo = apodoDe(figura ?? null);
  const nivelDe = useNivelDe();
  return (
    <span className={"fj" + (yo ? " yo" : "") + (className ? " " + className : "")} style={{ ...varsColor(color), "--fj-t": `${tamano}px`, "--fj-cab": cabinaDe(color) } as CSSProperties}>
      {/* Medallón nuevo en todas las fichas (Elías, 22 dic): el nivel viene de la sala abierta si no se pasa. */}
      <span className="fj-cab fj-nuevo" aria-hidden="true"><MedallonNivel id={id} figura={figura} nombre={soloCara || tamano < 56 ? undefined : apodo ?? nombre}
        {...(nuevo ?? nivelDe(id))} color={color} resaltar={nuevo?.resaltar} tamano={Math.round(tamano * 1.25)} /></span>
      {soloCara ? <span className="a-oculto">{apodo ?? nombre}</span> : <span className="fj-txt"><span className="fj-nom">{apodo ?? nombre}</span>{children}</span>}
    </span>
  );
}
